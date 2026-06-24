import React, { useEffect, useMemo } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withRepeat,
} from "react-native-reanimated";

const EMOJIS = ["🎉", "⭐", "✨", "🎊", "💫", "🌟", "🪄", "💎"];
const NUM_PIECES = 24;

interface PieceProps {
  emoji: string;
  startX: number;
  delay: number;
  duration: number;
  drift: number;
  rotateDir: 1 | -1;
}

const Piece: React.FC<PieceProps> = ({ emoji, startX, delay, duration, drift, rotateDir }) => {
  const screenH = Dimensions.get("window").height;
  const translateY = useSharedValue(-60);
  const translateX = useSharedValue(0);
  const rotate = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(delay, withTiming(screenH + 100, { duration, easing: Easing.in(Easing.quad) }));
    translateX.value = withDelay(
      delay,
      withRepeat(withTiming(drift, { duration: duration / 4, easing: Easing.inOut(Easing.sin) }), -1, true)
    );
    rotate.value = withDelay(delay, withTiming(rotateDir * 720, { duration }));
  }, [delay, drift, duration, rotateDir, screenH, rotate, translateX, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { rotate: `${rotate.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.piece, { left: startX }, animStyle]} pointerEvents="none">
      <Text style={styles.emoji}>{emoji}</Text>
    </Animated.View>
  );
};

export const Confetti: React.FC<{ visible: boolean }> = ({ visible }) => {
  const screenW = Dimensions.get("window").width;
  const pieces = useMemo(
    () =>
      Array.from({ length: NUM_PIECES }).map((_, i) => ({
        emoji: EMOJIS[i % EMOJIS.length],
        startX: Math.random() * (screenW - 40),
        delay: Math.random() * 400,
        duration: 1800 + Math.random() * 1200,
        drift: (Math.random() - 0.5) * 80,
        rotateDir: (Math.random() > 0.5 ? 1 : -1) as 1 | -1,
        key: `${i}-${visible ? "on" : "off"}`,
      })),
    // re-randomize every time visible flips on
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [visible, screenW]
  );

  if (!visible) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" testID="confetti-overlay">
      {pieces.map((p) => (
        <Piece
          key={p.key}
          emoji={p.emoji}
          startX={p.startX}
          delay={p.delay}
          duration={p.duration}
          drift={p.drift}
          rotateDir={p.rotateDir}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  piece: {
    position: "absolute",
    top: 0,
  },
  emoji: {
    fontSize: 28,
  },
});
