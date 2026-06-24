import { useRouter } from "expo-router";
import { useState } from "react";
import { Keyboard, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AvatarKind, useGame } from "@/src/store/GameContext";
import { colors, radii, spacing, typography } from "@/src/theme";

const AVATARS: { kind: AvatarKind; emoji: string; label: string; tint: string }[] = [
  { kind: "knight", emoji: "⚔️", label: "Brave Knight", tint: colors.primary },
  { kind: "wizard", emoji: "🧙", label: "Wise Wizard", tint: colors.purple },
  { kind: "fairy", emoji: "🧚", label: "Sparkle Fairy", tint: colors.pink },
];

export default function Onboarding() {
  const router = useRouter();
  const { completeOnboarding } = useGame();
  const [selected, setSelected] = useState<AvatarKind | null>(null);
  const [name, setName] = useState("");

  const start = () => {
    if (!selected) return;
    Keyboard.dismiss();
    completeOnboarding(selected, name);
    router.replace("/(tabs)/quests");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>WELCOME, ADVENTURER</Text>
        <Text style={styles.title}>Choose Your Hero</Text>
        <Text style={styles.subtitle}>Pick the character that fits your style!</Text>

        <View style={styles.grid}>
          {AVATARS.map((a) => {
            const active = selected === a.kind;
            return (
              <TouchableOpacity
                key={a.kind}
                activeOpacity={0.85}
                onPress={() => setSelected(a.kind)}
                style={[styles.avatarCard, active && { borderColor: a.tint, backgroundColor: a.tint + "1A" }]}
                testID={`avatar-${a.kind}`}
              >
                <Text style={styles.avatarEmoji}>{a.emoji}</Text>
                <Text style={styles.avatarLabel}>{a.label}</Text>
                {active && (
                  <View style={[styles.activeBadge, { backgroundColor: a.tint }]}>
                    <Text style={styles.activeBadgeText}>✓ Picked</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Your hero name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Sparky, Luna, Max…"
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          maxLength={20}
          returnKeyType="done"
          testID="hero-name-input"
        />

        <TouchableOpacity
          style={[styles.cta, !selected && styles.ctaDisabled]}
          onPress={start}
          disabled={!selected}
          activeOpacity={0.85}
          testID="start-adventure-button"
        >
          <Text style={styles.ctaText}>Let&apos;s Play! 🚀</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  eyebrow: { ...typography.caption, color: colors.purple, marginBottom: spacing.sm },
  title: { ...typography.h1 },
  subtitle: { ...typography.body, marginTop: spacing.xs, marginBottom: spacing.lg },
  grid: {
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  avatarCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 3,
    borderColor: colors.border,
    borderBottomWidth: 8,
    padding: spacing.lg,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
  },
  avatarEmoji: { fontSize: 56 },
  avatarLabel: { ...typography.h3, flex: 1 },
  activeBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  activeBadgeText: { color: "#fff", fontWeight: "800", fontSize: 12 },
  label: { ...typography.caption, marginBottom: spacing.sm, color: colors.textPrimary },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 4,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 18,
    fontWeight: "700",
    color: colors.textPrimary,
    marginBottom: spacing.xl,
  },
  cta: {
    backgroundColor: colors.success,
    borderRadius: radii.pill,
    minHeight: 64,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.successDark,
    borderBottomWidth: 6,
  },
  ctaDisabled: {
    backgroundColor: colors.border,
    borderColor: colors.textSecondary,
  },
  ctaText: { color: "#fff", fontSize: 20, fontWeight: "900", letterSpacing: 0.5 },
});
