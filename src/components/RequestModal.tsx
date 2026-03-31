import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send } from "lucide-react";

interface RequestModalProps {
  open: boolean;
  onClose: () => void;
  foodName: string;
  onConfirm?: (message: string) => void;
}

const RequestModal = ({ open, onClose, foodName, onConfirm }: RequestModalProps) => {
  const [message, setMessage] = useState("Hi! Is this still available? I'd love to pick it up.");
  const [sent, setSent] = useState(false);

  const handleSend = () => {
    if (onConfirm) {
      onConfirm(message);
    } else {
      // Fallback for local testing if no onConfirm passed
      setSent(true);
      setTimeout(() => {
        setSent(false);
        setMessage("Hi! Is this still available? I'd love to pick it up.");
        onClose();
      }, 1500);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-foreground/30 backdrop-blur-sm px-4 pb-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 25 }}
            className="bg-card rounded-2xl w-full max-w-md p-6 shadow-xl border border-border/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground text-lg">Request Food</h3>
              <button onClick={onClose} className="p-1 rounded-full hover:bg-secondary transition-colors">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {sent ? (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center py-8"
              >
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <Send className="w-7 h-7 text-primary" />
                </div>
                <p className="font-semibold text-foreground">Request Sent!</p>
                <p className="text-sm text-muted-foreground mt-1">You'll be notified when the owner responds.</p>
              </motion.div>
            ) : (
              <>
                <p className="text-sm text-muted-foreground mb-4">
                  Ask the owner if <span className="font-medium text-foreground">{foodName}</span> is still available?
                </p>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
                <button
                  onClick={handleSend}
                  className="w-full mt-4 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Send Request
                </button>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default RequestModal;
