import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { colors, radii, spacing, typography } from "@/src/theme";

interface Props {
  title?: string;
  subtitle?: string;
  onSubmit: (pin: string) => void;
  errorText?: string | null;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export const PinPad: React.FC<Props> = ({ title = "Enter Parent PIN", subtitle, onSubmit, errorText }) => {
  const [pin, setPin] = useState("");

  const handleKey = (k: string) => {
    if (k === "del") {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (k === "") return;
    setPin((p) => {
      if (p.length >= 4) return p;
      const next = p + k;
      if (next.length === 4) {
        // submit shortly after final key, then clear so user can retry
        setTimeout(() => {
          onSubmit(next);
          setPin("");
        }, 100);
      }
      return next;
    });
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

      <View style={styles.dots} testID="pin-dots">
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.dot, i < pin.length && styles.dotFilled]} />
        ))}
      </View>

      {errorText ? (
        <Text style={styles.error} testID="pin-error">
          {errorText}
        </Text>
      ) : null}

      <View style={styles.grid}>
        {KEYS.map((k, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.key, k === "" && styles.keyHidden]}
            onPress={() => handleKey(k)}
            disabled={k === ""}
            activeOpacity={0.7}
            testID={`pin-key-${k || "blank"}`}
          >
            <Text style={styles.keyText}>{k === "del" ? "⌫" : k}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { alignItems: "center", width: "100%" },
  title: { ...typography.h2, marginBottom: spacing.xs },
  subtitle: { ...typography.body, marginBottom: spacing.lg },
  dots: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  dotFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  error: { color: colors.danger, fontWeight: "700", marginBottom: spacing.sm },
  grid: {
    width: 280,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  key: {
    width: 80,
    height: 80,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 6,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  keyHidden: { opacity: 0, borderWidth: 0 },
  keyText: { fontSize: 28, fontWeight: "800", color: colors.textPrimary },
});
