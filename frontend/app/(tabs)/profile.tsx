import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { StreakBadge } from "@/src/components/StreakBadge";
import { avatarEmoji, avatarLabel, computeLevel, useGame } from "@/src/store/GameContext";
import { colors, radii, spacing, typography } from "@/src/theme";

export default function ProfileScreen() {
  const router = useRouter();
  const { state } = useGame();
  const { level, xpInLevel, xpToNext } = computeLevel(state.xp);
  const completedToday = state.quests.filter((q) => !!q.completedAt).length;
  const totalClaimed = state.claimed.length;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>My Hero</Text>

        <View style={styles.heroCard} testID="profile-hero-card">
          <View style={styles.avatarBig}>
            <Text style={styles.avatarBigEmoji}>{avatarEmoji(state.avatar)}</Text>
          </View>
          <Text style={styles.heroName}>{state.kidName}</Text>
          {state.avatar && <Text style={styles.heroClass}>The {avatarLabel(state.avatar)}</Text>}
          {state.streakCount > 0 && (
            <View style={{ marginTop: spacing.sm }}>
              <StreakBadge count={state.streakCount} />
            </View>
          )}

          <View style={styles.statsRow}>
            <Stat label="Level" value={String(level)} color={colors.purple} />
            <Stat label="XP" value={`${xpInLevel}/${xpToNext}`} color={colors.success} />
            <Stat label="Coins" value={String(state.coins)} color={colors.primary} />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Stats</Text>
        <View style={styles.gridRow}>
          <InfoTile emoji="✅" label="Quests done today" value={String(completedToday)} />
          <InfoTile emoji="🎁" label="Rewards claimed" value={String(totalClaimed)} />
        </View>

        <TouchableOpacity
          style={styles.shareBtn}
          activeOpacity={0.85}
          onPress={() => router.push("/share-card")}
          testID="share-hero-card-button"
        >
          <Ionicons name="share-social" size={20} color="#fff" />
          <Text style={styles.shareBtnText}>Share Hero Card</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.parentBtn}
          activeOpacity={0.85}
          onPress={() => router.push("/parent/pin")}
          testID="open-parent-mode-button"
        >
          <Ionicons name="lock-closed" size={20} color="#fff" />
          <Text style={styles.parentBtnText}>Parent Mode</Text>
        </TouchableOpacity>

        <Text style={styles.tip}>For grown-ups only. Default PIN is 1234.</Text>
        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const Stat: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
  <View style={[styles.statBox, { borderColor: color }]}>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const InfoTile: React.FC<{ emoji: string; label: string; value: string }> = ({ emoji, label, value }) => (
  <View style={styles.tile}>
    <Text style={styles.tileEmoji}>{emoji}</Text>
    <Text style={styles.tileValue}>{value}</Text>
    <Text style={styles.tileLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg },

  title: { ...typography.h1, marginBottom: spacing.lg },

  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 6,
    padding: spacing.lg,
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  avatarBig: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: colors.purple,
    marginBottom: spacing.md,
  },
  avatarBigEmoji: { fontSize: 72 },
  heroName: { ...typography.h1, fontSize: 28 },
  heroClass: { ...typography.body, color: colors.purpleDark, marginTop: 2, marginBottom: spacing.md },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
    width: "100%",
    marginTop: spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 2,
    paddingVertical: spacing.sm,
    alignItems: "center",
  },
  statValue: { fontSize: 22, fontWeight: "900" },
  statLabel: { ...typography.caption, marginTop: 2 },

  sectionTitle: { ...typography.h2, marginBottom: spacing.md },
  gridRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.lg },
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 6,
    padding: spacing.md,
    alignItems: "center",
  },
  tileEmoji: { fontSize: 36, marginBottom: 4 },
  tileValue: { fontSize: 22, fontWeight: "900", color: colors.textPrimary },
  tileLabel: { ...typography.caption, textAlign: "center", marginTop: 2 },

  parentBtn: {
    backgroundColor: colors.purple,
    borderRadius: radii.pill,
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: colors.purpleDark,
    borderBottomWidth: 6,
    marginTop: spacing.sm,
  },
  parentBtnText: { color: "#fff", fontWeight: "900", fontSize: 18 },
  shareBtn: {
    backgroundColor: colors.pink,
    borderRadius: radii.pill,
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: "#BE185D",
    borderBottomWidth: 6,
    marginBottom: spacing.md,
  },
  shareBtnText: { color: "#fff", fontWeight: "900", fontSize: 18 },
  tip: { ...typography.body, fontSize: 13, textAlign: "center", marginTop: spacing.md },
});
