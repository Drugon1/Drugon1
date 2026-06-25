import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ClaimedReward, Reward, useGame } from "@/src/store/GameContext";
import { colors, radii, spacing, typography } from "@/src/theme";

export default function ShopScreen() {
  const { state, activeKid, buyReward } = useGame();
  const [toast, setToast] = useState<string | null>(null);

  const coins = activeKid?.coins ?? 0;
  const claimed = activeKid?.claimed ?? [];

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const handleBuy = (r: Reward) => {
    if (coins < r.cost) {
      showToast(`Need ${r.cost - coins} more coins!`);
      return;
    }
    const ok = buyReward(r.id);
    if (ok) showToast(`🎉 Claimed: ${r.title}`);
  };

  const pendingClaims = claimed.filter((c) => !c.shown);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>TREASURE SHOP</Text>
            <Text style={styles.title}>Spend Your Coins</Text>
            {activeKid && state.kids.length >= 2 && (
              <Text style={styles.kidHint}>For {activeKid.name}</Text>
            )}
          </View>
          <View style={styles.coinBadge} testID="shop-coin-balance">
            <Ionicons name="star" size={20} color={colors.primaryDark} />
            <Text style={styles.coinBadgeText}>{coins}</Text>
          </View>
        </View>

        {state.rewards.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🏪</Text>
            <Text style={styles.emptyText}>No rewards yet. Ask a grown-up to add some!</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {state.rewards.map((r) => {
              const canAfford = coins >= r.cost;
              return (
                <View key={r.id} style={styles.card} testID={`reward-card-${r.id}`}>
                  <View style={styles.cardIconWrap}>
                    <Text style={styles.cardIcon}>🎁</Text>
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={3}>
                    {r.title}
                  </Text>
                  <View style={styles.priceRow}>
                    <Ionicons name="star" size={16} color={colors.primaryDark} />
                    <Text style={styles.priceText}>{r.cost}</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.buyBtn, !canAfford && styles.buyBtnDisabled]}
                    onPress={() => handleBuy(r)}
                    activeOpacity={0.85}
                    testID={`buy-reward-${r.id}`}
                  >
                    <Text style={styles.buyBtnText}>{canAfford ? "Buy" : "Locked"}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        {pendingClaims.length > 0 && (
          <View style={styles.claimSection} testID="claimed-rewards-section">
            <Text style={styles.claimHeader}>📣 Show Mom/Dad!</Text>
            <Text style={styles.claimSub}>These rewards are waiting to be redeemed:</Text>
            {pendingClaims.map((c) => (
              <ClaimedCard key={c.id} claim={c} />
            ))}
          </View>
        )}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>

      {toast && (
        <View style={styles.toast} pointerEvents="none" testID="shop-toast">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const ClaimedCard: React.FC<{ claim: ClaimedReward }> = ({ claim }) => (
  <View style={styles.claimCard}>
    <Text style={styles.claimEmoji}>🎟️</Text>
    <View style={{ flex: 1 }}>
      <Text style={styles.claimTitle}>{claim.title}</Text>
      <Text style={styles.claimMeta}>Paid {claim.cost} coins</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg },
  header: { flexDirection: "row", alignItems: "center", marginBottom: spacing.lg, gap: spacing.md },
  eyebrow: { ...typography.caption, color: colors.pink, marginBottom: 4 },
  title: { ...typography.h1 },
  kidHint: { ...typography.body, fontSize: 13, color: colors.purpleDark, marginTop: 2 },
  coinBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.yellowSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.secondary,
    borderBottomWidth: 4,
  },
  coinBadgeText: { fontWeight: "900", fontSize: 18, color: colors.primaryDark },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md, justifyContent: "space-between" },
  card: {
    width: "48%",
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 6,
    padding: spacing.md,
    alignItems: "center",
    marginBottom: spacing.md,
  },
  cardIconWrap: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.pinkSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  cardIcon: { fontSize: 40 },
  cardTitle: { ...typography.h3, textAlign: "center", minHeight: 50, marginBottom: spacing.sm },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: spacing.md },
  priceText: { fontSize: 18, fontWeight: "900", color: colors.primaryDark },
  buyBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.primaryDark,
    borderBottomWidth: 4,
    width: "100%",
  },
  buyBtnDisabled: { backgroundColor: colors.border, borderColor: colors.textSecondary },
  buyBtnText: { color: "#fff", fontWeight: "900", fontSize: 15 },
  claimSection: {
    marginTop: spacing.lg,
    backgroundColor: colors.yellowSoft,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.secondary,
    borderBottomWidth: 6,
    padding: spacing.md,
  },
  claimHeader: { ...typography.h3, color: colors.primaryDark, marginBottom: 2 },
  claimSub: { ...typography.body, marginBottom: spacing.md },
  claimCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.secondary,
  },
  claimEmoji: { fontSize: 32 },
  claimTitle: { ...typography.h3 },
  claimMeta: { ...typography.body, fontSize: 14 },
  empty: { alignItems: "center", padding: spacing.xl },
  emptyEmoji: { fontSize: 64, marginBottom: spacing.md },
  emptyText: { ...typography.body, textAlign: "center" },
  toast: {
    position: "absolute",
    bottom: 24,
    left: 24,
    right: 24,
    backgroundColor: colors.textPrimary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    alignItems: "center",
  },
  toastText: { color: "#fff", fontWeight: "800", fontSize: 15 },
});
