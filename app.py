import os
import json
import uuid
import traceback
from datetime import datetime, timezone

from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from google import genai
from google.genai import types
from google.cloud import storage
from sqlalchemy import create_engine, text

# ---------------------------------------------------------------------------
# Bootstrap
# ---------------------------------------------------------------------------
load_dotenv()

app = Flask(__name__)
CORS(app)  # Allow React frontend (Vite dev server) to call the API

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
GEMINI_API_KEY   = os.getenv("GEMINI_API_KEY")
DATABASE_URL     = os.getenv("DATABASE_URL")
GCS_BUCKET_NAME  = os.getenv("GCS_BUCKET_NAME")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")  # For verifying Google ID tokens

# ---------------------------------------------------------------------------
# Init clients
# ---------------------------------------------------------------------------
genai_client    = None
storage_client  = None
engine          = None

try:
    genai_client   = genai.Client(api_key=GEMINI_API_KEY)
    storage_client = storage.Client()

    if not DATABASE_URL:
        raise ValueError("DATABASE_URL is not set in environment variables.")

    engine = create_engine(DATABASE_URL, pool_pre_ping=True, pool_size=5, max_overflow=10)
    print("✅ All clients initialised successfully.")
except Exception:
    print(f"⚠️  Initialisation Error:\n{traceback.format_exc()}")


# ===========================================================================
# Helpers
# ===========================================================================

def upload_to_gcs(file_bytes: bytes, filename: str, content_type: str = "image/jpeg") -> str:
    """Uploads bytes to GCS and returns the public URL."""
    bucket = storage_client.bucket(GCS_BUCKET_NAME)
    blob   = bucket.blob(f"food/{uuid.uuid4()}-{filename}")
    blob.upload_from_string(file_bytes, content_type=content_type)
    blob.make_public()
    return blob.public_url


def db_required(fn):
    """Decorator – returns 500 if DB engine failed to initialise."""
    from functools import wraps
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if engine is None:
            return jsonify({"error": "Database engine not initialised."}), 500
        return fn(*args, **kwargs)
    return wrapper


# ===========================================================================
# Auth  –  POST /api/auth/google
# ===========================================================================

@app.route("/api/auth/google", methods=["POST"])
@db_required
def auth_google():
    """
    Receives the Google ID-token from the frontend, verifies it,
    upserts the user row and returns basic profile.

    Body JSON: { "id_token": "<google_id_token>" }
    """
    data     = request.json or {}
    id_token = data.get("id_token")
    if not id_token:
        return jsonify({"error": "id_token is required"}), 400

    try:
        from google.oauth2 import id_token as google_id_token
        from google.auth.transport import requests as grequests
        info = google_id_token.verify_oauth2_token(
            id_token, grequests.Request(), GOOGLE_CLIENT_ID
        )
    except Exception as e:
        return jsonify({"error": "Invalid Google token", "details": str(e)}), 401

    google_sub  = info["sub"]
    email       = info.get("email", "")
    name        = info.get("name", "")
    avatar      = info.get("picture", "")

    try:
        with engine.connect() as conn:
            # Upsert user
            conn.execute(text("""
                INSERT INTO users (google_sub, email, name, avatar_url)
                VALUES (:sub, :email, :name, :avatar)
                ON CONFLICT (google_sub) DO UPDATE
                    SET email      = EXCLUDED.email,
                        name       = EXCLUDED.name,
                        avatar_url = EXCLUDED.avatar_url,
                        last_login = NOW()
                RETURNING user_id, name, email, avatar_url,
                          posts_count, claimed_count, sustainability_score
            """), {"sub": google_sub, "email": email, "name": name, "avatar": avatar})

            row = conn.execute(text("""
                SELECT user_id, name, email, avatar_url,
                       posts_count, claimed_count, sustainability_score
                FROM users WHERE google_sub = :sub
            """), {"sub": google_sub}).fetchone()
            conn.commit()

        return jsonify({
            "user_id":              str(row[0]),
            "name":                 row[1],
            "email":                row[2],
            "avatar_url":           row[3],
            "posts_count":          row[4],
            "claimed_count":        row[5],
            "sustainability_score": row[6],
        })
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


# ===========================================================================
# Food Listings
# ===========================================================================

@app.route("/api/food", methods=["GET"])
@db_required
def get_food():
    """
    GET /api/food
    Optional query params:
      - type   : "veg" | "nonveg"
      - serves : minimum number of servings (int)
      - q      : plain-text search (uses AlloyDB vector similarity)
      - limit  : default 20
    """
    food_type = request.args.get("type")
    min_serves = request.args.get("serves", type=int)
    query_text = request.args.get("q")
    limit      = request.args.get("limit", 20, type=int)

    try:
        with engine.connect() as conn:

            if query_text:
                # ── Semantic search via AlloyDB built-in embedding + ai.if reranker ──
                sql = text("""
                    SELECT
                        food_id, name, image_url, type, serves, location,
                        expires_at, posted_by_name, posted_by_avatar,
                        available, description, notes, created_at,
                        1 - (food_vector <=> embedding('text-embedding-005', :q)::vector) AS score
                    FROM food_items
                    WHERE available = TRUE
                      AND expires_at > NOW()
                      AND food_vector IS NOT NULL
                      AND ai.if(
                            prompt   => 'Does this food listing: "' || name || ' – ' || COALESCE(description,'') || '"'
                                        || ' match the user request: "' || :q || '", at least 50%? ',
                            model_id => 'gemini-2.0-flash-lite'
                          )
                    ORDER BY food_vector <=> embedding('text-embedding-005', :q)::vector
                    LIMIT :lim
                """)
                result = conn.execute(sql, {"q": query_text, "lim": limit})
            else:
                # ── Standard filtered fetch ──
                filters = ["available = TRUE", "expires_at > NOW()"]
                params  = {"lim": limit}
                if food_type in ("veg", "nonveg"):
                    filters.append("type = :type")
                    params["type"] = food_type
                if min_serves:
                    filters.append("serves >= :serves")
                    params["serves"] = min_serves

                where = " AND ".join(filters)
                sql = text(f"""
                    SELECT food_id, name, image_url, type, serves, location,
                           expires_at, posted_by_name, posted_by_avatar,
                           available, description, notes, created_at, NULL AS score
                    FROM food_items
                    WHERE {where}
                    ORDER BY created_at DESC
                    LIMIT :lim
                """)
                result = conn.execute(sql, params)

            items = []
            for r in result:
                expires_at  = r[6]
                created_at  = r[12]
                now         = datetime.now(timezone.utc)

                # Human-readable "X h left"
                if expires_at:
                    if expires_at.tzinfo is None:
                        expires_at = expires_at.replace(tzinfo=timezone.utc)
                    delta_h = max(0, int((expires_at - now).total_seconds() // 3600))
                    expires_in = f"{delta_h}h left" if delta_h > 0 else "Expiring soon"
                else:
                    expires_in = "Unknown"

                # Human-readable "X mins ago"
                if created_at:
                    if created_at.tzinfo is None:
                        created_at = created_at.replace(tzinfo=timezone.utc)
                    delta_m = int((now - created_at).total_seconds() // 60)
                    if delta_m < 60:
                        posted_time = f"{delta_m} mins ago"
                    else:
                        posted_time = f"{delta_m // 60} hours ago"
                else:
                    posted_time = ""

                items.append({
                    "id":              str(r[0]),
                    "name":            r[1],
                    "image":           r[2],
                    "type":            r[3],
                    "serves":          r[4],
                    "location":        r[5],
                    "expiresIn":       expires_in,
                    "postedBy":        r[7],
                    "postedByAvatar":  r[8] or "",
                    "available":       r[9],
                    "description":     r[10] or "",
                    "notes":           r[11] or "",
                    "postedTime":      posted_time,
                    "score":           round(float(r[13]), 3) if r[13] is not None else None,
                })

            return jsonify(items)

    except Exception:
        return jsonify({"error": "Failed to fetch food items", "traceback": traceback.format_exc()}), 500


@app.route("/api/food/<food_id>", methods=["GET"])
@db_required
def get_food_detail(food_id):
    """GET /api/food/<food_id>  – single item detail."""
    try:
        with engine.connect() as conn:
            row = conn.execute(text("""
                SELECT food_id, name, image_url, type, serves, location,
                       expires_at, posted_by_name, posted_by_avatar,
                       available, description, notes, created_at, user_id
                FROM food_items WHERE food_id = :id
            """), {"id": food_id}).fetchone()

        if not row:
            return jsonify({"error": "Not found"}), 404

        now       = datetime.now(timezone.utc)
        expires_at = row[6]
        created_at = row[12]
        if expires_at and expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if created_at and created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)

        delta_h = max(0, int((expires_at - now).total_seconds() // 3600)) if expires_at else 0
        expires_in = f"{delta_h}h left" if delta_h > 0 else "Expiring soon"

        delta_m = int((now - created_at).total_seconds() // 60) if created_at else 0
        posted_time = f"{delta_m} mins ago" if delta_m < 60 else f"{delta_m // 60} hours ago"

        return jsonify({
            "id":             str(row[0]),
            "name":           row[1],
            "image":          row[2],
            "type":           row[3],
            "serves":         row[4],
            "location":       row[5],
            "expiresIn":      expires_in,
            "postedBy":       row[7],
            "postedByAvatar": row[8] or "",
            "available":      row[9],
            "description":    row[10] or "",
            "notes":          row[11] or "",
            "postedTime":     posted_time,
            "posterId":       str(row[13]),
        })
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


@app.route("/api/food", methods=["POST"])
@db_required
def add_food():
    """
    POST /api/food (multipart/form-data)
    Fields:
      - image         : file (required)
      - user_id       : UUID string (required)
      - name          : food name (required)
      - type          : "veg" | "nonveg"
      - serves        : int
      - location      : string
      - expires_at    : ISO datetime string  e.g. "2025-04-01T20:00:00"
      - description   : string
      - notes         : string
    """
    required = ["user_id", "name"]
    for field in required:
        if not request.form.get(field):
            return jsonify({"error": f"'{field}' is required"}), 400
    if "image" not in request.files:
        return jsonify({"error": "image file is required"}), 400

    user_id     = request.form["user_id"]
    name        = request.form["name"]
    food_type   = request.form.get("type", "veg").lower()
    serves      = int(request.form.get("serves", 1))
    location    = request.form.get("location", "")
    expires_at  = request.form.get("expires_at")
    description = request.form.get("description", "")
    notes       = request.form.get("notes", "")

    image_file  = request.files["image"]
    image_bytes = image_file.read()

    # 1. Upload image to GCS
    try:
        image_url = upload_to_gcs(image_bytes, image_file.filename, image_file.content_type or "image/jpeg")
    except Exception:
        return jsonify({"error": "GCS upload failed", "traceback": traceback.format_exc()}), 500

    # 2. Use Gemini to generate a short AI description if none provided
    ai_description = description
    if genai_client and not description:
        try:
            prompt = (
                "You are a helpful assistant for a food-sharing app. "
                "The user uploaded a photo of surplus food. "
                "Write ONE short sentence (max 20 words) describing the food attractively. "
                "Return only the sentence, no extra text."
            )
            resp = genai_client.models.generate_content(
                model="gemini-2.0-flash-lite",
                contents=[
                    types.Part.from_bytes(data=image_bytes, mime_type=image_file.content_type or "image/jpeg"),
                    prompt,
                ],
            )
            ai_description = resp.text.strip()
        except Exception:
            ai_description = description  # fallback silently

    # 3. Fetch poster name / avatar from users table
    try:
        with engine.connect() as conn:
            user_row = conn.execute(
                text("SELECT name, avatar_url FROM users WHERE user_id = :uid"),
                {"uid": user_id}
            ).fetchone()
            poster_name   = user_row[0] if user_row else "Anonymous"
            poster_avatar = user_row[1] if user_row else ""

            # Insert food item with in-DB vector embedding
            result = conn.execute(text("""
                INSERT INTO food_items
                    (user_id, name, image_url, type, serves, location,
                     expires_at, posted_by_name, posted_by_avatar,
                     description, notes, available, food_vector)
                VALUES
                    (:uid, :name, :img, :type, :serves, :loc,
                     :exp, :pname, :pavatar,
                     :desc, :notes, TRUE,
                     embedding('text-embedding-005', :name || ' ' || :desc)::vector)
                RETURNING food_id
            """), {
                "uid":     user_id,
                "name":    name,
                "img":     image_url,
                "type":    food_type,
                "serves":  serves,
                "loc":     location,
                "exp":     expires_at,
                "pname":   poster_name,
                "pavatar": poster_avatar,
                "desc":    ai_description,
                "notes":   notes,
            })
            food_id = str(result.fetchone()[0])

            # Increment user post count
            conn.execute(text("""
                UPDATE users SET posts_count = posts_count + 1 WHERE user_id = :uid
            """), {"uid": user_id})
            conn.commit()

        return jsonify({"status": "success", "food_id": food_id, "image_url": image_url, "ai_description": ai_description})

    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


# ===========================================================================
# Requests / Reservations
# ===========================================================================

@app.route("/api/requests", methods=["POST"])
@db_required
def create_request():
    """
    POST /api/requests
    Body JSON:
      { "food_id": "...", "requester_id": "...", "message": "..." }
    """
    data         = request.json or {}
    food_id      = data.get("food_id")
    requester_id = data.get("requester_id")
    message      = data.get("message", "")

    if not food_id or not requester_id:
        return jsonify({"error": "food_id and requester_id are required"}), 400

    try:
        with engine.connect() as conn:
            # Check food is still available
            row = conn.execute(
                text("SELECT available, posted_by_name, user_id FROM food_items WHERE food_id = :id"),
                {"id": food_id}
            ).fetchone()
            if not row:
                return jsonify({"error": "Food item not found"}), 404
            if not row[0]:
                return jsonify({"error": "Food item is no longer available"}), 409

            result = conn.execute(text("""
                INSERT INTO food_requests (food_id, requester_id, message, status)
                VALUES (:fid, :rid, :msg, 'pending')
                RETURNING request_id
            """), {"fid": food_id, "rid": requester_id, "msg": message})
            req_id = str(result.fetchone()[0])

            # Create notification for the food poster
            conn.execute(text("""
                INSERT INTO notifications (user_id, message, type)
                VALUES (:uid, :msg, 'requested')
            """), {
                "uid": str(row[2]),
                "msg": f"Someone requested your food listing!"
            })
            conn.commit()

        return jsonify({"status": "success", "request_id": req_id})
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


@app.route("/api/requests/<request_id>/accept", methods=["POST"])
@db_required
def accept_request(request_id):
    """POST /api/requests/<request_id>/accept  – food owner accepts."""
    try:
        with engine.connect() as conn:
            req = conn.execute(
                text("SELECT food_id, requester_id FROM food_requests WHERE request_id = :rid"),
                {"rid": request_id}
            ).fetchone()
            if not req:
                return jsonify({"error": "Request not found"}), 404

            food_id      = req[0]
            requester_id = req[1]

            # Mark food unavailable + request accepted
            conn.execute(text("UPDATE food_items SET available = FALSE WHERE food_id = :fid"), {"fid": food_id})
            conn.execute(text("UPDATE food_requests SET status = 'accepted' WHERE request_id = :rid"), {"rid": request_id})

            # Notify requester
            conn.execute(text("""
                INSERT INTO notifications (user_id, message, type)
                VALUES (:uid, 'Your food request was accepted! 🎉', 'accepted')
            """), {"uid": str(requester_id)})

            # Credit claimer
            conn.execute(text("""
                UPDATE users
                SET claimed_count        = claimed_count + 1,
                    sustainability_score = sustainability_score + 5
                WHERE user_id = :uid
            """), {"uid": str(requester_id)})

            conn.commit()
        return jsonify({"status": "accepted"})
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


# ===========================================================================
# Notifications
# ===========================================================================

@app.route("/api/notifications/<user_id>", methods=["GET"])
@db_required
def get_notifications(user_id):
    """GET /api/notifications/<user_id>"""
    try:
        with engine.connect() as conn:
            rows = conn.execute(text("""
                SELECT notification_id, message, type, read, created_at
                FROM notifications
                WHERE user_id = :uid
                ORDER BY created_at DESC
                LIMIT 50
            """), {"uid": user_id}).fetchall()

        notifications = []
        now = datetime.now(timezone.utc)
        for r in rows:
            created = r[4]
            if created and created.tzinfo is None:
                created = created.replace(tzinfo=timezone.utc)
            delta_m = int((now - created).total_seconds() // 60) if created else 0
            time_str = f"{delta_m} mins ago" if delta_m < 60 else f"{delta_m // 60}h ago"
            notifications.append({
                "id":      str(r[0]),
                "message": r[1],
                "type":    r[2],
                "read":    r[3],
                "time":    time_str,
            })

        return jsonify(notifications)
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


@app.route("/api/notifications/<user_id>/read", methods=["POST"])
@db_required
def mark_notifications_read(user_id):
    """POST /api/notifications/<user_id>/read  – mark all as read."""
    try:
        with engine.connect() as conn:
            conn.execute(
                text("UPDATE notifications SET read = TRUE WHERE user_id = :uid"),
                {"uid": user_id}
            )
            conn.commit()
        return jsonify({"status": "ok"})
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


# ===========================================================================
# Chat
# ===========================================================================

@app.route("/api/chat/<food_id>", methods=["GET"])
@db_required
def get_chat(food_id):
    """GET /api/chat/<food_id>?user_id=<uuid>  – fetch messages for a food item."""
    user_id = request.args.get("user_id")
    try:
        with engine.connect() as conn:
            rows = conn.execute(text("""
                SELECT message_id, sender_id, text, created_at
                FROM chat_messages
                WHERE food_id = :fid
                ORDER BY created_at ASC
                LIMIT 200
            """), {"fid": food_id}).fetchall()

        messages = []
        for r in rows:
            created = r[3]
            if created and created.tzinfo is None:
                created = created.replace(tzinfo=timezone.utc)
            time_str = created.strftime("%I:%M %p") if created else ""
            messages.append({
                "id":     str(r[0]),
                "text":   r[2],
                "sender": "me" if str(r[1]) == user_id else "other",
                "time":   time_str,
            })
        return jsonify(messages)
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


@app.route("/api/chat/<food_id>", methods=["POST"])
@db_required
def send_chat(food_id):
    """
    POST /api/chat/<food_id>
    Body JSON: { "sender_id": "...", "text": "..." }
    """
    data      = request.json or {}
    sender_id = data.get("sender_id")
    text_msg  = data.get("text", "").strip()
    if not sender_id or not text_msg:
        return jsonify({"error": "sender_id and text are required"}), 400

    try:
        with engine.connect() as conn:
            result = conn.execute(text("""
                INSERT INTO chat_messages (food_id, sender_id, text)
                VALUES (:fid, :sid, :txt)
                RETURNING message_id, created_at
            """), {"fid": food_id, "sid": sender_id, "txt": text_msg})
            row = result.fetchone()
            conn.commit()

        created = row[1]
        if created and created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        return jsonify({
            "id":     str(row[0]),
            "text":   text_msg,
            "sender": "me",
            "time":   created.strftime("%I:%M %p") if created else "Now",
        })
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


# ===========================================================================
# Profile / Dashboard
# ===========================================================================

@app.route("/api/profile/<user_id>", methods=["GET"])
@db_required
def get_profile(user_id):
    """GET /api/profile/<user_id>"""
    try:
        with engine.connect() as conn:
            user = conn.execute(text("""
                SELECT user_id, name, email, avatar_url,
                       posts_count, claimed_count, sustainability_score
                FROM users WHERE user_id = :uid
            """), {"uid": user_id}).fetchone()

            if not user:
                return jsonify({"error": "User not found"}), 404

            # Active listings
            listings = conn.execute(text("""
                SELECT food_id, name, image_url, available, created_at
                FROM food_items WHERE user_id = :uid
                ORDER BY created_at DESC LIMIT 10
            """), {"uid": user_id}).fetchall()

        return jsonify({
            "user_id":              str(user[0]),
            "name":                 user[1],
            "email":                user[2],
            "avatar_url":           user[3],
            "posts_count":          user[4],
            "claimed_count":        user[5],
            "sustainability_score": user[6],
            "listings": [
                {"id": str(r[0]), "name": r[1], "image": r[2], "available": r[3]}
                for r in listings
            ],
        })
    except Exception:
        return jsonify({"error": "DB error", "traceback": traceback.format_exc()}), 500


# ===========================================================================
# Health check
# ===========================================================================

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "FreshBridge API"})


# ===========================================================================
# Entry point
# ===========================================================================

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    app.run(host="0.0.0.0", port=port, threaded=True)
