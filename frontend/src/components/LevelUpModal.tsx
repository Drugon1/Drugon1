import React, { useEffect } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";

import { colors, radii, spacing, typography } from "@/src/theme";

import { Confetti } from "./Confetti";

interface Props {
  visible: boolean;
  level: number;
  onClose: () => void;
}

export const LevelUpModal: React.FC<Props> = ({ visible, level, onClose }) => {
  const scale = useSharedValue(0.4);
  const rotate = useSharedValue(-8);

  useEffect(() => {
    if (visible) {
      scale.value = 0.4;
      rotate.value = -8;
      scale.value = withSequence(
        withSpring(1.15, { damping: 6 }),
        withSpring(1, { damping: 8 })
      );
      rotate.value = withSequence(
        withTiming(6, { duration: 220, easing: Easing.out(Easing.quad) }),
        withTiming(-3, { duration: 180 }),
        withTiming(0, { duration: 140 })
      );
    }
  }, [visible, scale, rotate]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Confetti visible={visible} />
        <Animated.View style={[styles.card, animStyle]} testID="level-up-modal">
          <Text style={styles.starBig}>🌟</Text>
          <Text style={styles.title}>LEVEL UP!</Text>
          <Text style={styles.levelText}>
            You are now Level <Text style={styles.levelNum}>{level}</Text>
          </Text>
          <Text style={styles.subtitle}>Way to go, champion!</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={onClose}
            activeOpacity={0.8}
            testID="level-up-continue-button"
          >
            <Text style={styles.buttonText}>Keep Going! 🚀</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(30, 41, 59, 0.65)",
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    width: "100%",
    maxWidth: 360,
    borderWidth: 3,
    borderColor: colors.secondary,
    borderBottomWidth: 8,
  },
  starBig: {
    fontSize: 72,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.h1,
    color: colors.primary,
    letterSpacing: 2,
  },
  levelText: {
    ...typography.h3,
    marginTop: spacing.sm,
    color: colors.textPrimary,
  },
  levelNum: {
    color: colors.purple,
    fontSize: 28,
    fontWeight: "900",
  },
  subtitle: {
    ...typography.body,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  button: {
    backgroundColor: colors.success,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    minHeight: 60,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.successDark,
    borderBottomWidth: 6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
});
