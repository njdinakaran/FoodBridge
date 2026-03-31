import { MapPin, Clock, Users, Bookmark, Leaf } from "lucide-react";
import { motion } from "framer-motion";
import type { FoodItem } from "@/types/food";

interface FoodCardProps {
  item: FoodItem;
  onRequest: () => void;
  onViewDetails: () => void;
  index?: number;
}

const FoodCard = ({ item, onRequest, onViewDetails, index = 0 }: FoodCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4 }}
      className="bg-card rounded-2xl overflow-hidden food-card-shadow border border-border/40"
    >
      <div className="relative cursor-pointer" onClick={onViewDetails}>
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-44 object-cover"
          loading="lazy"
          width={640}
          height={512}
        />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold text-primary-foreground ${
              item.type === "veg" ? "bg-veg" : "bg-nonveg"
            }`}
          >
            {item.type === "veg" ? <Leaf className="w-3 h-3" /> : "●"}
            {item.type === "veg" ? "Veg" : "Non-Veg"}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <button className="w-8 h-8 rounded-full bg-card/80 backdrop-blur-sm flex items-center justify-center border border-border/40 hover:bg-card transition-colors">
            <Bookmark className="w-4 h-4 text-foreground/70" />
          </button>
        </div>
        <div className="absolute bottom-3 right-3">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-card/90 backdrop-blur-sm text-foreground border border-border/30">
            <Clock className="w-3 h-3 text-warning" />
            {item.expiresIn}
          </span>
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-foreground text-base">{item.name}</h3>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Users className="w-3 h-3" />
            Serves {item.serves}
          </span>
        </div>

        <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
          <MapPin className="w-3.5 h-3.5 text-primary" />
          <span>{item.location}</span>
          <span className="text-primary font-medium ml-auto">{item.distance}</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs font-semibold text-secondary-foreground">
              {item.postedBy.charAt(0)}
            </div>
            <span className="text-xs text-muted-foreground">{item.postedBy}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onViewDetails}
              className="px-3 py-1.5 text-xs font-medium rounded-full border border-border text-foreground hover:bg-secondary transition-colors"
            >
              Details
            </button>
            <button
              onClick={onRequest}
              className="px-3 py-1.5 text-xs font-semibold rounded-full bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Request
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default FoodCard;
