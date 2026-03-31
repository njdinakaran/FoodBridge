import { useState } from "react";
import { ArrowLeft, MapPin, Clock, Users, Leaf, MessageCircle, CalendarCheck, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import RequestModal from "@/components/RequestModal";
import { apiFetch } from "@/lib/api";
import { FoodItem } from "@/types/food";

const FoodDetailPage = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [requestOpen, setRequestOpen] = useState(false);
  const [imgIndex, setImgIndex] = useState(0);

  const { data: item, isLoading, error } = useQuery<FoodItem>({
    queryKey: ["foodItem", id],
    queryFn: () => apiFetch(`/api/food/${id}`),
    enabled: !!id,
  });

  const reserveMutation = useMutation({
    mutationFn: (message: string) => 
      apiFetch("/api/requests", {
        method: "POST",
        body: JSON.stringify({ 
          food_id: id, 
          requester_id: "00000000-0000-0000-0000-000000000000", // Mock ID
          message 
        }),
      }),
    onSuccess: () => {
      toast.success("Request sent! Check your notifications.");
      setRequestOpen(false);
    },
    onError: () => {
      toast.error("Failed to send request.");
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
        <p className="text-sm text-muted-foreground">Fetching delicious details...</p>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
        <p className="text-destructive mb-4">Item not found or disappeared.</p>
        <button onClick={() => navigate("/")} className="text-primary font-medium">Back Home</button>
      </div>
    );
  }

  const images = [item.image]; // In real app, could be multiple

  return (
    <div className="min-h-screen bg-background pb-8">
      {/* Image Carousel */}
      <div className="relative">
        <img src={images[imgIndex]} alt={item.name} className="w-full h-72 object-cover" />
        <button
          onClick={() => navigate(-1)}
          className="absolute top-4 left-4 w-9 h-9 rounded-full bg-card/80 backdrop-blur-sm flex items-center justify-center border border-border/40"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        {images.length > 1 && (
          <div className="absolute bottom-4 right-4 flex gap-2">
            <button
              onClick={() => setImgIndex((i) => (i > 0 ? i - 1 : images.length - 1))}
              className="w-8 h-8 rounded-full bg-card/80 backdrop-blur-sm flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setImgIndex((i) => (i < images.length - 1 ? i + 1 : 0))}
              className="w-8 h-8 rounded-full bg-card/80 backdrop-blur-sm flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
          {images.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full ${i === imgIndex ? "bg-primary" : "bg-card/60"}`} />
          ))}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 pt-5 max-w-lg mx-auto"
      >
        <div className="flex items-start justify-between mb-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{item.name}</h1>
            <span className="text-xs text-muted-foreground">{item.postedTime}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-primary-foreground ${
              item.type === "veg" ? "bg-veg" : "bg-nonveg"
            }`}
          >
            <Leaf className="w-3 h-3" />
            {item.type === "veg" ? "Veg" : "Non-Veg"}
          </span>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
          <span className="flex items-center gap-1">
            <Users className="w-4 h-4 text-primary" />
            Serves {item.serves}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="w-4 h-4 text-primary" />
            {item.distance}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-4 h-4 text-warning" />
            {item.expiresIn}
          </span>
        </div>

        {/* Location */}
        <div className="bg-card rounded-2xl border border-border p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Pickup Location</span>
          </div>
          <p className="text-sm text-muted-foreground">{item.location}</p>
          <div className="mt-3 w-full h-32 rounded-xl bg-secondary/60 flex items-center justify-center text-xs text-muted-foreground">
            Map Preview
          </div>
        </div>

        {/* Description */}
        {item.description && (
          <div className="bg-card rounded-2xl border border-border p-4 mb-4">
            <h3 className="text-sm font-medium text-foreground mb-1">Description</h3>
            <p className="text-sm text-muted-foreground">{item.description}</p>
            {item.notes && <p className="text-sm text-muted-foreground/80 mt-2 italic">Note: {item.notes}</p>}
          </div>
        )}

        {/* Owner */}
        <div className="bg-card rounded-2xl border border-border p-4 mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
            {item.postedBy.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">{item.postedBy}</p>
            <p className="text-xs text-muted-foreground">Posted {item.postedTime}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => setRequestOpen(true)}
            className="flex-1 py-3.5 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <CalendarCheck className="w-4 h-4" />
            Reserve Now
          </button>
          <button
            onClick={() => navigate("/chat")}
            className="py-3.5 px-5 rounded-2xl border border-border bg-card text-foreground font-semibold text-sm hover:bg-secondary transition-colors flex items-center gap-2"
          >
            <MessageCircle className="w-4 h-4" />
            Chat
          </button>
        </div>
      </motion.div>

      <RequestModal 
        open={requestOpen} 
        onClose={() => setRequestOpen(false)} 
        foodName={item.name} 
        // Adding dummy confirm for now
        onConfirm={(msg) => reserveMutation.mutate(msg)}
      />
      {reserveMutation.isPending && (
         <div className="fixed inset-0 z-[110] bg-black/20 flex items-center justify-center backdrop-blur-[2px]">
           <Loader2 className="w-10 h-10 animate-spin text-primary" />
         </div>
      )}
    </div>
  );
};

export default FoodDetailPage;
