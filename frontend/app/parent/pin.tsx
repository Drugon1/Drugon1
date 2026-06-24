import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PinPad } from "@/src/components/PinPad";
import { useGame } from "@/src/store/GameContext";
import { colors, radii, spacing, typography } from "@/src/theme";

export default function ParentPin() {
  const router = useRouter();
  const { state } = useGame();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (pin: string) => {
    if (pin === state.parentPin) {
      router.replace("/parent/dashboard");
    } else {
      setError("Oops! Wrong PIN. Try again.");
      setTimeout(() => setError(null), 2500);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="pin-back-button" style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.lockBubble}>
        <Text style={styles.lockEmoji}>🔒</Text>
      </View>

      <PinPad
        title="Parent Mode"
        subtitle="Enter the 4-digit PIN to continue"
        onSubmit={handleSubmit}
        errorText={error}
      />

      <Text style={styles.hint}>Default PIN: 1234</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background, alignItems: "center", padding: spacing.lg },
  header: { width: "100%", alignItems: "flex-start" },
  backBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  backText: { ...typography.h3, fontSize: 16 },
  lockBubble: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 3,
    borderColor: colors.purple,
  },
  lockEmoji: { fontSize: 56 },
  hint: { ...typography.body, fontSize: 13, marginTop: spacing.md },
});
