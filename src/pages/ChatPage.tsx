import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Send, Image, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { ChatMessage } from "@/types/food";

const ChatPage = () => {
  const navigate = useNavigate();
  const { id: foodId } = useParams();
  const [input, setInput] = useState("");
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const mockUserId = "00000000-0000-0000-0000-000000000000";

  const { data: messages, isLoading } = useQuery<any[]>({
    queryKey: ["chat", foodId],
    queryFn: () => apiFetch(`/api/chat/${foodId}?user_id=${mockUserId}`),
    refetchInterval: 3000, // Poor man's real-time: poll every 3s
  });

  const mutation = useMutation({
    mutationFn: (text: string) => 
      apiFetch(`/api/chat/${foodId}`, {
        method: "POST",
        body: JSON.stringify({ sender_id: mockUserId, text }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chat", foodId] });
    },
  });

  const sendMessage = () => {
    if (!input.trim() || mutation.isPending) return;
    mutation.mutate(input);
    setInput("");
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border/40 px-4 pt-[env(safe-area-inset-top)]">
        <div className="flex items-center gap-3 py-3">
          <button onClick={() => navigate(-1)} className="p-1 rounded-full hover:bg-secondary transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
            P
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Priya Sharma</p>
            <p className="text-xs text-muted-foreground">Online</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {!isLoading && messages?.length === 0 && (
          <div className="text-center py-20 text-muted-foreground italic text-xs">
             No messages yet. Say hi to start the coordination!
          </div>
        )}

        {messages?.map((msg: any, i: number) => {
          const isMe = msg.sender_id === mockUserId;
          return (
            <motion.div
              key={msg.message_id || i}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`flex ${isMe ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
                  isMe
                    ? "bg-primary text-primary-foreground rounded-br-md"
                    : "bg-card border border-border text-foreground rounded-bl-md"
                }`}
              >
                <p>{msg.text}</p>
                <p
                  className={`text-[10px] mt-1 ${
                    isMe ? "text-primary-foreground/60" : "text-muted-foreground"
                  }`}
                >
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute:'2-digit' })}
                </p>
              </div>
            </motion.div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="sticky bottom-0 bg-background border-t border-border/40 px-4 py-3 pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center gap-2 max-w-lg mx-auto">
          <button className="p-2 rounded-full hover:bg-secondary transition-colors">
            <Image className="w-5 h-5 text-muted-foreground" />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={sendMessage}
            className="w-10 h-10 rounded-full bg-primary flex items-center justify-center hover:opacity-90 transition-opacity"
          >
            <Send className="w-4 h-4 text-primary-foreground" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
