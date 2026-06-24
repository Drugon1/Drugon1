// Centralized theme tokens for the kids RPG chores app.
// Vibrant Play archetype – chunky, bento-style, big touch targets.

export const colors = {
  background: "#F0F8FF",
  surface: "#FFFFFF",
  primary: "#FF9F1C",
  primaryDark: "#E68910",
  secondary: "#FFD166",
  purple: "#8B5CF6",
  purpleDark: "#6D28D9",
  pink: "#EC4899",
  success: "#4CAF50",
  successDark: "#388E3C",
  danger: "#EF4444",
  dangerDark: "#B91C1C",
  textPrimary: "#1E293B",
  textSecondary: "#64748B",
  border: "#CBD5E1",
  trackBg: "#E2E8F0",
  yellowSoft: "#FFF7D6",
  greenSoft: "#E6F8E8",
  purpleSoft: "#F3E8FF",
  pinkSoft: "#FCE7F3",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radii = {
  md: 16,
  lg: 24,
  pill: 100,
};

export const shadow = {
  card: {
    shadowColor: "#1E293B",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
};

export const typography = {
  h1: { fontSize: 32, fontWeight: "900" as const, color: colors.textPrimary, letterSpacing: 0.3 },
  h2: { fontSize: 24, fontWeight: "800" as const, color: colors.textPrimary },
  h3: { fontSize: 18, fontWeight: "700" as const, color: colors.textPrimary },
  body: { fontSize: 16, fontWeight: "600" as const, color: colors.textSecondary },
  caption: { fontSize: 12, fontWeight: "800" as const, color: colors.textSecondary, letterSpacing: 0.8 },
};
