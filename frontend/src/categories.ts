// Predefined quest categories. Keep this list stable; ids are persisted on quests.

export interface Category {
  id: string;
  label: string;
  icon: string; // emoji
  color: string; // accent color
  soft: string; // background tint
}

export const CATEGORIES: Category[] = [
  { id: "hygiene", label: "Hygiene", icon: "🦷", color: "#06B6D4", soft: "#CFFAFE" },
  { id: "bedroom", label: "Bedroom", icon: "🛏️", color: "#8B5CF6", soft: "#F3E8FF" },
  { id: "kitchen", label: "Kitchen", icon: "🍽️", color: "#F97316", soft: "#FFEDD5" },
  { id: "learning", label: "Learning", icon: "📚", color: "#10B981", soft: "#D1FAE5" },
  { id: "pets", label: "Pets", icon: "🐕", color: "#EC4899", soft: "#FCE7F3" },
  { id: "outdoor", label: "Outdoor", icon: "🌳", color: "#22C55E", soft: "#DCFCE7" },
  { id: "chores", label: "Chores", icon: "🧹", color: "#F59E0B", soft: "#FEF3C7" },
  { id: "other", label: "Other", icon: "⭐", color: "#64748B", soft: "#F1F5F9" },
];

export const DEFAULT_CATEGORY: Category = CATEGORIES[CATEGORIES.length - 1];

export const categoryById = (id?: string | null): Category => {
  if (!id) return DEFAULT_CATEGORY;
  return CATEGORIES.find((c) => c.id === id) ?? DEFAULT_CATEGORY;
};
