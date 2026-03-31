import foodBiryani from "@/assets/food-biryani.jpg";
import foodSandwich from "@/assets/food-sandwich.jpg";
import foodPasta from "@/assets/food-pasta.jpg";
import foodFruit from "@/assets/food-fruit.jpg";
import type { FoodItem, Notification, ChatMessage } from "@/types/food";

export const mockFoodItems: FoodItem[] = [
  {
    id: "1",
    name: "Veg Biryani",
    image: foodBiryani,
    type: "veg",
    serves: 3,
    location: "T Nagar, Chennai",
    distance: "1.2 km",
    expiresIn: "2h left",
    postedBy: "Priya Sharma",
    postedByAvatar: "",
    available: true,
    description: "Homemade veg biryani with fresh vegetables and aromatic spices. Cooked today morning.",
    postedTime: "1 hour ago",
    notes: "Please bring your own container.",
  },
  {
    id: "2",
    name: "Sandwich Platter",
    image: foodSandwich,
    type: "nonveg",
    serves: 5,
    location: "Anna Nagar, Chennai",
    distance: "2.5 km",
    expiresIn: "4h left",
    postedBy: "Rahul Kumar",
    postedByAvatar: "",
    available: true,
    description: "Assorted sandwich platter from a team lunch. Contains both veg and chicken variants.",
    postedTime: "30 mins ago",
    notes: "Office building, call on arrival.",
  },
  {
    id: "3",
    name: "Pasta Marinara",
    image: foodPasta,
    type: "veg",
    serves: 2,
    location: "Adyar, Chennai",
    distance: "0.8 km",
    expiresIn: "1h left",
    postedBy: "Meena R",
    postedByAvatar: "",
    available: true,
    description: "Fresh pasta with homemade marinara sauce and basil.",
    postedTime: "45 mins ago",
  },
  {
    id: "4",
    name: "Fresh Fruit Salad",
    image: foodFruit,
    type: "veg",
    serves: 4,
    location: "Velachery, Chennai",
    distance: "3.1 km",
    expiresIn: "3h left",
    postedBy: "Anita Desai",
    postedByAvatar: "",
    available: true,
    description: "Mixed fruit salad with seasonal fruits — mango, berries, kiwi.",
    postedTime: "2 hours ago",
  },
];

export const mockNotifications: Notification[] = [
  { id: "1", message: "Your request for Veg Biryani was accepted", time: "5 mins ago", type: "accepted", read: false },
  { id: "2", message: "Rahul requested your sandwich platter", time: "15 mins ago", type: "requested", read: false },
  { id: "3", message: "Food item expires in 30 mins", time: "30 mins ago", type: "expiring", read: true },
  { id: "4", message: "Pickup confirmed for Pasta Marinara", time: "1 hour ago", type: "confirmed", read: true },
];

export const mockChatMessages: ChatMessage[] = [
  { id: "1", text: "Hi! Is the Veg Biryani still available?", sender: "me", time: "10:30 AM" },
  { id: "2", text: "Yes, it is! You can pick it up anytime before 8 PM.", sender: "other", time: "10:32 AM" },
  { id: "3", text: "Great! I'll be there around 6 PM. What's the exact address?", sender: "me", time: "10:33 AM" },
  { id: "4", text: "42, South Usman Road, T Nagar. Ground floor.", sender: "other", time: "10:35 AM" },
  { id: "5", text: "Please bring a container if possible 🙏", sender: "other", time: "10:35 AM" },
  { id: "6", text: "Sure! See you then. Thanks! 😊", sender: "me", time: "10:36 AM" },
];
