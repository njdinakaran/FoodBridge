import { useState } from "react";
import { Search, Sparkles, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import FoodCard from "@/components/FoodCard";
import RequestModal from "@/components/RequestModal";
import BottomNav from "@/components/BottomNav";
import { apiFetch } from "@/lib/api";
import { FoodItem } from "@/types/food";

const filters = ["Veg", "Non-Veg", "Nearby", "Available now", "Serves 2+"];

const HomePage = () => {
  const navigate = useNavigate();
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [requestModal, setRequestModal] = useState<{ open: boolean; foodName: string }>({
    open: false,
    foodName: "",
  });

  const { data: items, isLoading, error } = useQuery<FoodItem[]>({
    queryKey: ["foodItems"],
    queryFn: () => apiFetch("/api/food"),
  });

  const toggleFilter = (f: string) => {
    setActiveFilters((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border/40 px-4 pt-[env(safe-area-inset-top)] pb-3">
        <div className="flex items-center justify-between mb-3 pt-3">
          <div>
            <h1 className="text-xl font-bold text-foreground">FreshBridge</h1>
            <p className="text-xs text-muted-foreground">Discover food near you</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-sm font-bold text-primary">A</span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            placeholder="Search meals near you"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* AI Search */}
        <div className="relative mb-3">
          <Sparkles className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-accent" />
          <input
            placeholder="Show vegetarian dinner options near me"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-accent/10 border border-accent/20 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => toggleFilter(f)}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                activeFilters.includes(f)
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-secondary"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Food Cards */}
      <div className="px-4 pt-4 space-y-4 max-w-lg mx-auto">
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
            <p className="text-sm">Finding fresh food nearby...</p>
          </div>
        )}

        {error && (
          <div className="p-8 text-center bg-destructive/10 rounded-2xl border border-destructive/20">
            <p className="text-sm text-destructive font-medium mb-2">Connection Issue</p>
            <p className="text-xs text-destructive/70">Make sure your Flask backend is running on port 8080.</p>
          </div>
        )}

        {items && items.length === 0 && !isLoading && (
          <div className="p-12 text-center bg-card rounded-2xl border border-border">
            <Sparkles className="w-10 h-10 mx-auto mb-4 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No food listed yet. Be the first to share!</p>
          </div>
        )}

        {items?.map((item, i) => (
          <FoodCard
            key={item.id}
            item={item}
            index={i}
            onRequest={() => setRequestModal({ open: true, foodName: item.name })}
            onViewDetails={() => navigate(`/food/${item.id}`)}
          />
        ))}
      </div>

      <RequestModal
        open={requestModal.open}
        onClose={() => setRequestModal({ open: false, foodName: "" })}
        foodName={requestModal.foodName}
      />

      <BottomNav />
    </div>
  );
};

export default HomePage;
