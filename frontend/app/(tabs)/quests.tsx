import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { StreakBadge } from "@/src/components/StreakBadge";
import { CATEGORIES, categoryById } from "@/src/categories";
import { Quest, avatarEmoji, computeLevel, useGame } from "@/src/store/GameContext";
import { colors, radii, spacing, typography } from "@/src/theme";
const ALL_FILTER = "__all__";

export default function QuestsScreen() {
  const { state, activeKid, completeQuest, setActiveKid } = useGame();
  const [filter, setFilter] = useState<string>(ALL_FILTER);

  const xp = activeKid?.xp ?? 0;
  const coins = activeKid?.coins ?? 0;
  const streakCount = activeKid?.streakCount ?? 0;
  const progress = activeKid?.questProgress ?? {};
  const pending = activeKid?.questPending ?? {};
  const { level, xpInLevel, xpToNext } = computeLevel(xp);
  const progressPct = Math.min(100, (xpInLevel / xpToNext) * 100);

  // Available categories (only ones in use)
  const usedCategoryIds = useMemo(() => {
    const set = new Set<string>();
    state.quests.forEach((q) => set.add(q.categoryId));
    return set;
  }, [state.quests]);
  const filterChips = useMemo(
    () => [
      { id: ALL_FILTER, label: "All", icon: "✨", color: colors.purple, soft: colors.purpleSoft },
      ...CATEGORIES.filter((c) => usedCategoryIds.has(c.id)).map((c) => ({
        id: c.id,
        label: c.label,
        icon: c.icon,
        color: c.color,
        soft: c.soft,
      })),
    ],
    [usedCategoryIds]
  );

  const visibleQuests = useMemo(() => {
    if (filter === ALL_FILTER) return state.quests;
    return state.quests.filter((q) => q.categoryId === filter);
  }, [state.quests, filter]);
  const remainingVisible = visibleQuests.filter((q) => !progress[q.id] && !pending[q.id]).length;
  const pendingVisible = visibleQuests.filter((q) => pending[q.id]).length;

  const progressW = useSharedValue(progressPct);
  useEffect(() => {
    progressW.value = withTiming(progressPct, { duration: 600 });
  }, [progressPct, progressW]);
  const progressStyle = useAnimatedStyle(() => ({ width: `${progressW.value}%` }));

  const handleComplete = (questId: string) => {
    completeQuest(questId);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Kid switcher (only when 2+ kids) */}
        {state.kids.length >= 2 && (
          <View style={styles.kidSwitcher} testID="kid-switcher">
            {state.kids.map((k) => {
              const active = k.id === activeKid?.id;
              return (
                <TouchableOpacity
                  key={k.id}
                  onPress={() => setActiveKid(k.id)}
                  activeOpacity={0.8}
                  style={[styles.kidChip, active && styles.kidChipActive]}
                  testID={`kid-chip-${k.id}`}
                >
                  <Text style={styles.kidChipEmoji}>{avatarEmoji(k.avatar)}</Text>
                  <Text style={[styles.kidChipName, active && styles.kidChipNameActive]} numberOfLines={1}>
                    {k.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Dashboard Header */}
        <View style={styles.header} testID="kid-dashboard-header">
          <View style={styles.heroRow}>
            <View style={styles.avatarBubble}>
              <Text style={styles.avatarEmoji}>{avatarEmoji(activeKid?.avatar)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting} numberOfLines={1}>
                Hi, {activeKid?.name ?? "Hero"}!
              </Text>
              <View style={styles.levelRow}>
                <View style={styles.levelPill}>
                  <Text style={styles.levelPillText} testID="level-display">
                    LVL {level}
                  </Text>
                </View>
                <View style={styles.coinPill} testID="coin-display">
                  <Ionicons name="star" size={16} color={colors.primaryDark} />
                  <Text style={styles.coinPillText}>{coins}</Text>
                </View>
                <StreakBadge count={streakCount} compact />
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

        {/* Section title */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Today&apos;s Quests</Text>
          <Text style={styles.sectionSub}>
            {remainingVisible > 0
              ? `${remainingVisible} left to conquer${pendingVisible > 0 ? ` · ${pendingVisible} awaiting approval` : ""}`
              : pendingVisible > 0
              ? `${pendingVisible} awaiting parent approval`
              : "All done! 🎉"}
          </Text>
        </View>

        {/* Category filter row */}
        {filterChips.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
            style={styles.filterScroll}
          >
            {filterChips.map((c) => {
              const active = c.id === filter;
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setFilter(c.id)}
                  activeOpacity={0.8}
                  style={[
                    styles.filterChip,
                    { backgroundColor: active ? c.color : c.soft, borderColor: c.color },
                  ]}
                  testID={`filter-chip-${c.id}`}
                >
                  <Text style={styles.filterChipIcon}>{c.icon}</Text>
                  <Text style={[styles.filterChipText, { color: active ? "#fff" : c.color }]}>{c.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Quest List */}
        {visibleQuests.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📜</Text>
            <Text style={styles.emptyText}>
              {filter === ALL_FILTER ? "No quests yet. Ask a grown-up to add some!" : "No quests in this category."}
            </Text>
          </View>
        ) : (
          visibleQuests.map((q) => (
            <QuestCard
              key={q.id}
              quest={q}
              done={!!progress[q.id]}
              pending={!!pending[q.id]}
              onComplete={handleComplete}
            />
          ))
        )}

        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

interface QuestCardProps {
  quest: Quest;
  done: boolean;
  pending: boolean;
  onComplete: (id: string) => void;
}

const QuestCard: React.FC<QuestCardProps> = ({ quest, done, pending, onComplete }) => {
  const cat = categoryById(quest.categoryId);
  const scale = useSharedValue(1);
  const checkScale = useSharedValue(done ? 1 : 0);

  useEffect(() => {
    checkScale.value = withSpring(done ? 1 : 0, { damping: 8, stiffness: 180 });
  }, [done, checkScale]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const checkStyle = useAnimatedStyle(() => ({ transform: [{ scale: checkScale.value }] }));

  const handlePress = () => {
    if (done || pending) return;
    scale.value = withSequence(withSpring(0.96, { damping: 6 }), withSpring(1.04, { damping: 6 }), withSpring(1));
    setTimeout(() => onComplete(quest.id), 120);
  };

  return (
    <Animated.View style={[cardStyle]}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handlePress}
        disabled={done || pending}
        style={[
          styles.quest,
          done && styles.questDone,
          pending && styles.questPending,
          { borderLeftColor: cat.color, borderLeftWidth: 8 },
        ]}
        testID={`quest-card-${quest.id}`}
      >
        <View
          style={[
            styles.checkbox,
            done && styles.checkboxDone,
            pending && styles.checkboxPending,
          ]}
        >
          {pending ? (
            <Text style={styles.hourglass}>⏳</Text>
          ) : (
            <Animated.View style={checkStyle}>
              <Ionicons name="checkmark" size={28} color="#fff" />
            </Animated.View>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.questTitle, done && styles.questTitleDone]} numberOfLines={2}>
            {quest.title}
          </Text>
          {pending ? (
            <View style={styles.pendingNoteRow}>
              <Text style={styles.pendingNote} testID={`quest-pending-${quest.id}`}>
                Waiting for parent to confirm…
              </Text>
            </View>
          ) : (
            <View style={styles.rewardRow}>
              <View style={[styles.catPill, { backgroundColor: cat.soft }]}>
                <Text style={styles.catIcon}>{cat.icon}</Text>
                <Text style={[styles.catText, { color: cat.color }]}>{cat.label}</Text>
              </View>
              <View style={[styles.rewardChip, { backgroundColor: colors.purpleSoft }]}>
                <Ionicons name="flash" size={14} color={colors.purpleDark} />
                <Text style={[styles.rewardChipText, { color: colors.purpleDark }]}>+{quest.xp} XP</Text>
              </View>
              <View style={[styles.rewardChip, { backgroundColor: colors.yellowSoft }]}>
                <Ionicons name="star" size={14} color={colors.primaryDark} />
                <Text style={[styles.rewardChipText, { color: colors.primaryDark }]}>+{quest.coins}</Text>
              </View>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg },

  kidSwitcher: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md, flexWrap: "wrap" },
  kidChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  kidChipActive: { backgroundColor: colors.purple, borderColor: colors.purpleDark },
  kidChipEmoji: { fontSize: 18 },
  kidChipName: { fontWeight: "800", color: colors.textPrimary, fontSize: 13, maxWidth: 100 },
  kidChipNameActive: { color: "#fff" },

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
  levelRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs, flexWrap: "wrap" },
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
  progressTrack: { flex: 1, height: 18, backgroundColor: colors.trackBg, borderRadius: 9, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: colors.success, borderRadius: 9 },
  xpText: { ...typography.caption, color: colors.textPrimary, minWidth: 60, textAlign: "right" },

  sectionHead: { marginBottom: spacing.sm },
  sectionTitle: { ...typography.h2 },
  sectionSub: { ...typography.body, marginTop: 2 },

  // Filter chip row: horizontal scrollable, chips stay sized (flexShrink:0)
  filterScroll: { marginBottom: spacing.md, marginHorizontal: -spacing.lg },
  filterRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: "center" },
  filterChip: {
    flexShrink: 0,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  filterChipIcon: { fontSize: 14 },
  filterChipText: { fontWeight: "800", fontSize: 13 },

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
  questDone: { backgroundColor: colors.greenSoft, borderColor: colors.success },
  questPending: { backgroundColor: colors.yellowSoft, borderColor: colors.secondary },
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
  checkboxDone: { backgroundColor: colors.success, borderColor: colors.successDark },
  checkboxPending: { backgroundColor: colors.secondary, borderColor: colors.primaryDark },
  hourglass: { fontSize: 22 },
  questTitle: { ...typography.h3, marginBottom: 6 },
  questTitleDone: { color: colors.textSecondary, textDecorationLine: "line-through" },
  rewardRow: { flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" },
  pendingNoteRow: { marginTop: 2 },
  pendingNote: { fontWeight: "800", fontSize: 13, color: colors.primaryDark },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  catIcon: { fontSize: 13 },
  catText: { fontWeight: "800", fontSize: 12 },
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
