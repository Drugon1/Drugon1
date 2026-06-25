import React, { useEffect } from "react";
import { StyleSheet, Text } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";

import { colors } from "@/src/theme";

interface Props {
  count: number;
  compact?: boolean;
}

// Visual tier driven by streak length
const tierFor = (n: number) => {
  if (n >= 30) return { bg: "#FCE7F3", border: "#EC4899", text: "#9D174D", glow: true, scale: 1.1 };
  if (n >= 14) return { bg: "#FEE2E2", border: "#DC2626", text: "#991B1B", glow: true, scale: 1.05 };
  if (n >= 7) return { bg: "#FFEDD5", border: "#F97316", text: "#9A3412", glow: true, scale: 1.0 };
  if (n >= 3) return { bg: "#FFF7D6", border: "#F59E0B", text: "#92400E", glow: false, scale: 1.0 };
  return { bg: colors.yellowSoft, border: colors.secondary, text: colors.primaryDark, glow: false, scale: 1.0 };
};

export const StreakBadge: React.FC<Props> = ({ count, compact }) => {
  const tier = tierFor(count);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (tier.glow) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 700, easing: Easing.inOut(Easing.quad) }),
          withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) })
        ),
        -1,
        false
      );
    } else {
      pulse.value = 1;
    }
  }, [tier.glow, pulse]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value * tier.scale }],
  }));

  if (count === 0) return null;

  return (
    <Animated.View
      style={[
        styles.badge,
        { backgroundColor: tier.bg, borderColor: tier.border },
        compact && styles.badgeCompact,
        animStyle,
      ]}
      testID="streak-badge"
    >
      <Text style={[styles.flame, compact && styles.flameCompact]}>🔥</Text>
      <Text style={[styles.count, { color: tier.text }, compact && styles.countCompact]}>{count}</Text>
      {!compact && <Text style={[styles.label, { color: tier.text }]}>day{count === 1 ? "" : "s"}</Text>}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 100,
    borderWidth: 1.5,
  },
  badgeCompact: { paddingHorizontal: 8, paddingVertical: 2 },
  flame: { fontSize: 18 },
  flameCompact: { fontSize: 14 },
  count: { fontWeight: "900", fontSize: 14 },
  countCompact: { fontSize: 12 },
  label: { fontWeight: "800", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5 },
});
