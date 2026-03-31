import { ArrowLeft, LogOut, Edit, Leaf, Award, UtensilsCrossed, Package, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import BottomNav from "@/components/BottomNav";
import { apiFetch } from "@/lib/api";

const ProfilePage = () => {
  const navigate = useNavigate();
  const mockUserId = "00000000-0000-0000-0000-000000000000";

  const { data: profile, isLoading } = useQuery<any>({
    queryKey: ["profile", mockUserId],
    queryFn: () => apiFetch(`/api/profile/${mockUserId}`),
  });

  const statsList = [
    { icon: Package, label: "Posted", value: profile?.posts_count ?? 0, color: "text-primary bg-primary/10" },
    { icon: UtensilsCrossed, label: "Claimed", value: profile?.claimed_count ?? 0, color: "text-accent bg-accent/10" },
    { icon: Award, label: "Rescued", value: (profile?.posts_count ?? 0) + (profile?.claimed_count ?? 0), color: "text-success bg-primary/10" },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border/40 px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate(-1)} className="p-1 rounded-full hover:bg-secondary transition-colors">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <h1 className="text-lg font-semibold text-foreground">Profile</h1>
          </div>
          <button className="p-2 rounded-full hover:bg-secondary transition-colors">
            <Edit className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 pt-6 max-w-lg mx-auto"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
             <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
             <p className="text-sm">Rounding up your achievements...</p>
          </div>
        ) : (
          <>
            {/* Avatar */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary mb-3">
                {profile?.name?.charAt(0) ?? "U"}
              </div>
              <h2 className="text-xl font-bold text-foreground">{profile?.name ?? "User"}</h2>
              <p className="text-sm text-muted-foreground">{profile?.email ?? "Not logged in"}</p>
            </div>

            {/* Sustainability Score */}
            <div className="bg-card rounded-2xl border border-border p-4 mb-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Leaf className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{profile?.sustainability_score ?? 0}</p>
                <p className="text-xs text-muted-foreground">Sustainability Score</p>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {statsList.map((s) => (
                <div key={s.label} className="bg-card rounded-2xl border border-border p-4 text-center">
                  <div className={`w-10 h-10 rounded-full ${s.color} flex items-center justify-center mx-auto mb-2`}>
                    <s.icon className="w-5 h-5" />
                  </div>
                  <p className="text-xl font-bold text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Actions */}
        <div className="space-y-2">
          <button
            onClick={() => navigate("/dashboard")}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-card border border-border text-sm font-medium text-foreground hover:bg-secondary transition-colors"
          >
            <Package className="w-4 h-4 text-primary" />
            My Dashboard
          </button>
          <button
            onClick={() => navigate("/auth")}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-card border border-border text-sm font-medium text-destructive hover:bg-destructive/5 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </motion.div>

      <BottomNav />
    </div>
  );
};

export default ProfilePage;
