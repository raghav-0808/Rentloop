import {
  Armchair,
  Bike,
  Camera,
  Dumbbell,
  Laptop,
  Music2,
  Tent,
  Wrench,
} from "lucide-react";

export const categories = [
  { name: "Cameras", value: "Cameras and photography", Icon: Camera },
  { name: "Bikes", value: "Bicycles", Icon: Bike },
  { name: "Tech", value: "Electronics", Icon: Laptop },
  { name: "Home", value: "Furniture", Icon: Armchair },
  { name: "Sports", value: "Sports equipment", Icon: Dumbbell },
  { name: "Travel", value: "Travel equipment", Icon: Tent },
  { name: "Tools", value: "Tools and machinery", Icon: Wrench },
  { name: "Music", value: "Musical instruments", Icon: Music2 },
];

export const categoryImages = {
  camera: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1000&q=85",
  bike: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=1000&q=85",
  laptop: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1000&q=85",
  home: "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1000&q=85",
  outdoors: "https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1000&q=85",
  tools: "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1000&q=85",
  music: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1000&q=85",
  default: "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=1000&q=85",
};

export function imageForProduct(product) {
  if (product.images?.length) return product.images[0];
  const category = `${product.category || ""} ${product.title || ""}`.toLowerCase();
  if (category.includes("camera") || category.includes("photo")) return categoryImages.camera;
  if (category.includes("bike") || category.includes("bicycle")) return categoryImages.bike;
  if (category.includes("laptop") || category.includes("electronic") || category.includes("tech")) return categoryImages.laptop;
  if (category.includes("furniture") || category.includes("home")) return categoryImages.home;
  if (category.includes("travel") || category.includes("camp")) return categoryImages.outdoors;
  if (category.includes("tool") || category.includes("machinery")) return categoryImages.tools;
  if (category.includes("music") || category.includes("instrument")) return categoryImages.music;
  return categoryImages.default;
}

export function formatPrice(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}
