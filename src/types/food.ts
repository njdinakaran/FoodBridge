export interface FoodItem {
  id: string;
  name: string;
  image: string;
  type: "veg" | "nonveg";
  serves: number;
  location: string;
  distance: string;
  expiresIn: string;
  postedBy: string;
  postedByAvatar: string;
  available: boolean;
  description?: string;
  postedTime?: string;
  notes?: string;
}

export interface Notification {
  id: string;
  message: string;
  time: string;
  type: "accepted" | "requested" | "expiring" | "confirmed";
  read: boolean;
}

export interface ChatMessage {
  id: string;
  text: string;
  sender: "me" | "other";
  time: string;
}
