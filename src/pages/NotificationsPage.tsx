import { ArrowLeft, CheckCircle2, Clock, AlertTriangle, Package, Loader2, Check } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import BottomNav from "@/components/BottomNav";
import { apiFetch } from "@/lib/api";

const iconMap = {
  accepted: CheckCircle2,
  requested: Package,
  expiring: AlertTriangle,
  confirmed: CheckCircle2,
  info: CheckCircle2,
};

const colorMap = {
  accepted: "text-green-600 bg-green-50",
  requested: "text-blue-600 bg-blue-50",
  expiring: "text-amber-600 bg-amber-50",
  confirmed: "text-emerald-600 bg-emerald-50",
  info: "text-primary bg-primary/10",
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mockUserId = "00000000-0000-0000-0000-000000000000";

  const { data: notifications, isLoading } = useQuery<any[]>({
    queryKey: ["notifications", mockUserId],
    queryFn: () => apiFetch(`/api/notifications/${mockUserId}`),
  });

  const markReadMutation = useMutation({
    mutationFn: () => apiFetch(`/api/notifications/${mockUserId}/read`, { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", mockUserId] });
    },
  });

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border/40 px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-3 py-3">
          <button onClick={() => navigate(-1)} className="p-1 rounded-full hover:bg-secondary transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-lg font-semibold text-foreground">Notifications</h1>
          <button 
            onClick={() => markReadMutation.mutate()}
            className="ml-auto text-xs font-medium text-primary flex items-center gap-1 p-1 hover:bg-primary/5 rounded-md transition-colors"
          >
            <Check className="w-3 h-3" /> Mark All Read
          </button>
        </div>
      </div>

      <div className="px-4 pt-4 max-w-lg mx-auto space-y-3">
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
            <p className="text-sm">Loading notifications...</p>
          </div>
        )}

        {notifications?.length === 0 && !isLoading && (
          <div className="text-center py-20 bg-card rounded-2xl border border-dashed border-border mx-2">
            <p className="text-muted-foreground text-sm">No notifications yet.</p>
          </div>
        )}

        {notifications?.map((n: any, i: number) => {
          const Icon = iconMap[n.type as keyof typeof iconMap] || iconMap.info;
          const color = colorMap[n.type as keyof typeof colorMap] || colorMap.info;
          return (
            <motion.div
              key={n.notification_id || i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className={`flex items-start gap-3 p-4 rounded-2xl bg-card border border-border/50 transition-all hover:shadow-sm ${
                !n.read ? "border-l-4 border-l-primary ring-1 ring-primary/5" : ""
              }`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm leading-relaxed ${!n.read ? "font-semibold text-foreground" : "text-foreground/80"}`}>
                  {n.message}
                </p>
                <div className="flex items-center gap-1.5 mt-2 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground/60">
                   <Clock className="w-3 h-3" />
                   <span>
                      {new Date(n.created_at).toLocaleDateString()} at {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' })}
                   </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <BottomNav />
    </div>
  );
};

export default NotificationsPage;
