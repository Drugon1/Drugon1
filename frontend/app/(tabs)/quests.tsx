import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { LevelUpModal } from "@/src/components/LevelUpModal";
import { StreakBadge } from "@/src/components/StreakBadge";
import { Quest, avatarEmoji, computeLevel, useGame } from "@/src/store/GameContext";
import { colors, radii, spacing, typography } from "@/src/theme";

export default function QuestsScreen() {
  const { state, completeQuest } = useGame();
  const [levelUp, setLevelUp] = useState<{ visible: boolean; level: number }>({ visible: false, level: 1 });

  const { level, xpInLevel, xpToNext } = computeLevel(state.xp);
  const progressPct = Math.min(100, (xpInLevel / xpToNext) * 100);
  const remainingQuests = state.quests.filter((q) => !q.completedAt).length;

  // Animated progress bar fill
  const progressW = useSharedValue(progressPct);
  useEffect(() => {
    progressW.value = withTiming(progressPct, { duration: 600 });
  }, [progressPct, progressW]);
  const progressStyle = useAnimatedStyle(() => ({ width: `${progressW.value}%` }));

  const handleComplete = (questId: string) => {
    const res = completeQuest(questId);
    if (res?.leveledUp) {
      setLevelUp({ visible: true, level: res.newLevel });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Dashboard Header */}
        <View style={styles.header} testID="kid-dashboard-header">
          <View style={styles.heroRow}>
            <View style={styles.avatarBubble}>
              <Text style={styles.avatarEmoji}>{avatarEmoji(state.avatar)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>Hi, {state.kidName}!</Text>
              <View style={styles.levelRow}>
                <View style={styles.levelPill}>
                  <Text style={styles.levelPillText} testID="level-display">
                    LVL {level}
                  </Text>
                </View>
                <View style={styles.coinPill} testID="coin-display">
                  <Ionicons name="star" size={16} color={colors.primaryDark} />
                  <Text style={styles.coinPillText}>{state.coins}</Text>
                </View>
                <StreakBadge count={state.streakCount} compact />
              </View>
            </View>
          </View>

          <View style={styles.xpRow}>
            <Text style={styles.xpLabel}>XP</Text>
            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressFill, progressStyle]} testID="xp-progress-bar" />
            </View>
            <Text style={styles.xpText} testID="xp-text">
              {xpInLevel}/{xpToNext}
            </Text>
          </View>
        </View>

        {/* Quest List */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Today&apos;s Quests</Text>
          <Text style={styles.sectionSub}>
            {remainingQuests > 0 ? `${remainingQuests} left to conquer` : "All done! 🎉"}
          </Text>
        </View>

        {state.quests.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📜</Text>
            <Text style={styles.emptyText}>No quests yet. Ask a grown-up to add some!</Text>
          </View>
        ) : (
          state.quests.map((q) => <QuestCard key={q.id} quest={q} onComplete={handleComplete} />)
        )}

        <View style={{ height: spacing.xl }} />
      </ScrollView>

      <LevelUpModal
        visible={levelUp.visible}
        level={levelUp.level}
        onClose={() => setLevelUp({ visible: false, level: 1 })}
      />
    </SafeAreaView>
  );
}

interface QuestCardProps {
  quest: Quest;
  onComplete: (id: string) => void;
}

const QuestCard: React.FC<QuestCardProps> = ({ quest, onComplete }) => {
  const done = !!quest.completedAt;
  const scale = useSharedValue(1);
  const checkScale = useSharedValue(done ? 1 : 0);

  useEffect(() => {
    checkScale.value = withSpring(done ? 1 : 0, { damping: 8, stiffness: 180 });
  }, [done, checkScale]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: checkScale.value }] }));

  const handlePress = () => {
    if (done) return;
    scale.value = withSequence(withSpring(0.96, { damping: 6 }), withSpring(1.04, { damping: 6 }), withSpring(1));
    setTimeout(() => onComplete(quest.id), 120);
  };

  return (
    <Animated.View style={[cardStyle]}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handlePress}
        disabled={done}
        style={[styles.quest, done && styles.questDone]}
        testID={`quest-card-${quest.id}`}
      >
        <View style={[styles.checkbox, done && styles.checkboxDone]}>
          <Animated.View style={checkStyle}>
            <Ionicons name="checkmark" size={28} color="#fff" />
          </Animated.View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.questTitle, done && styles.questTitleDone]} numberOfLines={2}>
            {quest.title}
          </Text>
          <View style={styles.rewardRow}>
            <View style={[styles.rewardChip, { backgroundColor: colors.purpleSoft }]}>
              <Ionicons name="flash" size={14} color={colors.purpleDark} />
              <Text style={[styles.rewardChipText, { color: colors.purpleDark }]}>+{quest.xp} XP</Text>
            </View>
            <View style={[styles.rewardChip, { backgroundColor: colors.yellowSoft }]}>
              <Ionicons name="star" size={14} color={colors.primaryDark} />
              <Text style={[styles.rewardChipText, { color: colors.primaryDark }]}>+{quest.coins}</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg },

  header: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 6,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  heroRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatarBubble: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: colors.purple,
  },
  avatarEmoji: { fontSize: 44 },
  greeting: { ...typography.h2 },
  levelRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  levelPill: {
    backgroundColor: colors.purple,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  levelPillText: { color: "#fff", fontWeight: "900", fontSize: 13, letterSpacing: 0.5 },
  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.yellowSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.secondary,
  },
  coinPillText: { color: colors.primaryDark, fontWeight: "900", fontSize: 13 },

  xpRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md },
  xpLabel: { ...typography.caption, color: colors.purpleDark, width: 28 },
  progressTrack: {
    flex: 1,
    height: 18,
    backgroundColor: colors.trackBg,
    borderRadius: 9,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.success,
    borderRadius: 9,
  },
  xpText: { ...typography.caption, color: colors.textPrimary, minWidth: 60, textAlign: "right" },

  sectionHead: { marginBottom: spacing.md },
  sectionTitle: { ...typography.h2 },
  sectionSub: { ...typography.body, marginTop: 2 },

  quest: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 6,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  questDone: {
    backgroundColor: colors.greenSoft,
    borderColor: colors.success,
  },
  checkbox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxDone: {
    backgroundColor: colors.success,
    borderColor: colors.successDark,
  },
  questTitle: { ...typography.h3, marginBottom: 6 },
  questTitleDone: { color: colors.textSecondary, textDecorationLine: "line-through" },
  rewardRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  rewardChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  rewardChipText: { fontWeight: "800", fontSize: 13 },

  empty: { alignItems: "center", padding: spacing.xl },
  emptyEmoji: { fontSize: 64, marginBottom: spacing.md },
  emptyText: { ...typography.body, textAlign: "center" },
});
