import { useState } from "react";
import { ArrowLeft, Camera, MapPin, Clock, FileText, Phone, ToggleLeft, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import { apiUpload } from "@/lib/api";

const AddFoodPage = () => {
  const navigate = useNavigate();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [availability, setAvailability] = useState(true);
  
  // Form state
  const [name, setName] = useState("");
  const [type, setType] = useState("Veg");
  const [serves, setServes] = useState("1");
  const [location, setLocation] = useState("");
  const [expiresAt, setExpiresAt] = useState("20:00");
  const [notes, setNotes] = useState("");

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const mutation = useMutation({
    mutationFn: (formData: FormData) => apiUpload("/api/food", formData),
    onSuccess: (data) => {
      toast.success("Food posted successfully!");
      navigate("/");
    },
    onError: (error) => {
      toast.error("Failed to post food. Check your connection.");
      console.error(error);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile || !name || !location) {
      toast.error("Please fill in the name, location and upload a photo.");
      return;
    }

    const formData = new FormData();
    formData.append("image", imageFile);
    formData.append("name", name);
    formData.append("type", type.toLowerCase());
    formData.append("serves", serves);
    formData.append("location", location);
    formData.append("notes", notes);
    
    // For now, using a mock user_id until Auth is fully wired
    const mockUserId = "00000000-0000-0000-0000-000000000000"; 
    formData.append("user_id", mockUserId);

    mutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border/40 px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-3 py-3">
          <button onClick={() => navigate(-1)} className="p-1 rounded-full hover:bg-secondary transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-semibold text-foreground">Add Food</h1>
        </div>
      </div>

      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="px-4 pt-4 max-w-lg mx-auto space-y-4"
      >
        {/* Image Upload */}
        <label className="block cursor-pointer">
          <div className="w-full h-48 rounded-2xl border-2 border-dashed border-border bg-card flex flex-col items-center justify-center overflow-hidden">
            {imagePreview ? (
              <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <>
                <Camera className="w-8 h-8 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">Upload food photo</span>
              </>
            )}
          </div>
          <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
        </label>

        {/* Form Fields */}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Food Name</label>
            <input
              placeholder="e.g. Veg Biryani"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Type</label>
              <select 
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring appearance-none"
              >
                <option>Veg</option>
                <option>Non-Veg</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Serves</label>
              <input
                type="number"
                placeholder="3"
                value={serves}
                onChange={(e) => setServes(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Pickup Location
            </label>
            <input
              placeholder="T Nagar, Chennai"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Available Till
            </label>
            <input
              type="time"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
              <FileText className="w-3 h-3" /> Notes
            </label>
            <textarea
              placeholder="Bring your own container, call on arrival, etc."
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
              <Phone className="w-3 h-3" /> Contact Preference
            </label>
            <select className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring appearance-none">
              <option>In-app chat</option>
              <option>Phone call</option>
              <option>WhatsApp</option>
            </select>
          </div>

          <div className="flex items-center justify-between bg-card rounded-xl border border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <ToggleLeft className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-foreground">Available for pickup</span>
            </div>
            <button
              type="button"
              onClick={() => setAvailability(!availability)}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                availability ? "bg-primary" : "bg-muted"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-card shadow-sm absolute top-0.5 transition-transform ${
                  availability ? "translate-x-5.5 left-[22px]" : "left-[2px]"
                }`}
              />
            </button>
          </div>
        </div>

        <button 
          disabled={mutation.isPending}
          className="w-full py-3.5 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {mutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Posting Listing...
            </>
          ) : (
            "Post Food"
          )}
        </button>
      </motion.form>

      <BottomNav />
    </div>
  );
};

export default AddFoodPage;
