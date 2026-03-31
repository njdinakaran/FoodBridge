import { ArrowLeft, Clock, CheckCircle2, XCircle, AlertTriangle, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import BottomNav from "@/components/BottomNav";
import { apiFetch } from "@/lib/api";

const statusIcon = {
  Active: CheckCircle2,
  Pending: Clock,
  Accepted: CheckCircle2,
  Expired: XCircle,
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const mockUserId = "00000000-0000-0000-0000-000000000000";

  const { data: profile, isLoading } = useQuery<any>({
    queryKey: ["dashboard", mockUserId],
    queryFn: () => apiFetch(`/api/profile/${mockUserId}`),
  });

  const listings = profile?.listings ?? [];

  const sections = [
    {
      title: "Active Posts",
      badge: "bg-primary/10 text-primary",
      items: listings.filter((li: any) => li.available),
    },
    {
      title: "Accepted / Completed",
      badge: "bg-green-100 text-green-700",
      items: listings.filter((li: any) => !li.available),
    }
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border/40 px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-3 py-3">
          <button onClick={() => navigate(-1)} className="p-1 rounded-full hover:bg-secondary transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-semibold text-foreground">My Dashboard</h1>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-4 pt-4 max-w-lg mx-auto space-y-5"
      >
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
             <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
             <p className="text-sm">Fetching your listings...</p>
          </div>
        ) : (
          sections.map((section) => (
            <div key={section.title}>
              <h2 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${section.badge}`}>
                  {section.items.length}
                </span>
                {section.title}
              </h2>
              <div className="space-y-2">
                {section.items.length === 0 && (
                  <p className="text-xs text-muted-foreground py-4 text-center border border-dashed rounded-xl">No items in this section.</p>
                )}
                {section.items.map((item: any, i: number) => {
                  const status = item.available ? "Active" : "Accepted";
                  const Icon = statusIcon[status as keyof typeof statusIcon] || AlertTriangle;
                  return (
                    <div
                      key={item.food_id || i}
                      className="flex items-center gap-3 p-3.5 rounded-2xl bg-card border border-border/50"
                    >
                      <Icon className={`w-5 h-5 shrink-0 ${
                        status === "Active" ? "text-primary" :
                        status === "Accepted" ? "text-emerald-600" :
                        "text-muted-foreground"
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Serves {item.serves} · {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                        status === "Active" ? "bg-primary/10 text-primary" :
                        status === "Accepted" ? "bg-emerald-50 text-emerald-600" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </motion.div>

      <BottomNav />
    </div>
  );
};

export default DashboardPage;
