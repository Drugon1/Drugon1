import { Ionicons } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { captureRef } from "react-native-view-shot";
import { SafeAreaView } from "react-native-safe-area-context";import { StreakBadge } from "@/src/components/StreakBadge";
import { avatarEmoji, avatarLabel, computeLevel, useGame } from "@/src/store/GameContext";
import { colors, radii, spacing, typography } from "@/src/theme";

export default function ShareCardScreen() {
  const router = useRouter();
  const { activeKid } = useGame();
  const cardRef = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const xp = activeKid?.xp ?? 0;
  const coins = activeKid?.coins ?? 0;
  const streak = activeKid?.streakCount ?? 0;
  const progress = activeKid?.questProgress ?? {};
  const { level, xpInLevel, xpToNext } = computeLevel(xp);
  const completedToday = Object.keys(progress).length;
  const kidName = activeKid?.name ?? "Hero";

  const handleShare = async () => {
    if (!cardRef.current) return;
    setBusy(true);
    setStatus(null);
    try {
      if (Platform.OS === "web") {
        // On web: use html2canvas directly against the underlying DOM node
        // (react-native-view-shot's captureRef relies on findNodeHandle which isn't
        // supported on web).
        const node = cardRef.current as unknown as HTMLElement | null;
        if (!node) throw new Error("Card ref missing");
        // Dynamic import to avoid pulling html2canvas into the native bundle
        const html2canvas = (await import("html2canvas")).default;
        const canvas = await html2canvas(node, { backgroundColor: null, scale: 2, useCORS: true });
        const blob: Blob = await new Promise((resolve, reject) => {
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png");
        });
        const filename = `${kidName.replace(/\s+/g, "-").toLowerCase() || "hero"}-card.png`;
        const file = new File([blob], filename, { type: "image/png" });

        // Try Web Share API first
        // @ts-ignore - canShare is optional
        if (typeof navigator !== "undefined" && navigator.share && navigator.canShare?.({ files: [file] })) {
          // @ts-ignore
          await navigator.share({
            files: [file],
            title: `${kidName}'s Hero Card`,
            text: `${kidName} is Level ${level} in Quest Quest! 🎮`,
          });
          setStatus("Shared! 🎉");
        } else {
          // Fallback: download
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          setStatus("Downloaded! Saved to your device.");
        }
      } else {
        // Native: save to tmp file, open native share sheet
        const uri = await captureRef(cardRef, {
          format: "png",
          quality: 1,
          result: "tmpfile",
        });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share Hero Card" });
          setStatus("Shared! 🎉");
        } else {
          setStatus("Sharing not available on this device.");
        }
      }
    } catch (e) {
      setStatus("Couldn't capture the card. Try again.");
      console.warn("share-card error:", e);
    } finally {
      setBusy(false);
      setTimeout(() => setStatus(null), 3000);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} testID="share-back-button">
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Share Hero Card</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.intro}>Send this card to grandma, grandpa, or your friends! 📣</Text>

        {/* The captureable card */}
        <View collapsable={false} ref={cardRef} style={styles.cardOuter} testID="hero-card">
          <View style={styles.cardInner}>
            <View style={styles.cardHeader}>
              <Text style={styles.brand}>⚔️ QUEST QUEST</Text>
              <StreakBadge count={streak} compact />
            </View>

            <View style={styles.avatarWrap}>
              <Text style={styles.avatarEmoji}>{avatarEmoji(activeKid?.avatar)}</Text>
            </View>

            <Text style={styles.heroName} numberOfLines={1}>
              {kidName}
            </Text>
            {activeKid?.avatar && <Text style={styles.heroClass}>The {avatarLabel(activeKid.avatar)}</Text>}

            <View style={styles.statRow}>
              <Stat label="LEVEL" value={String(level)} accent={colors.purple} />
              <Stat label="COINS" value={String(coins)} accent={colors.primary} />
              <Stat label="STREAK" value={String(streak)} accent="#F97316" />
            </View>

            <View style={styles.xpBlock}>
              <View style={styles.xpRow}>
                <Text style={styles.xpLabel}>XP {xpInLevel}/{xpToNext}</Text>
                <Text style={styles.xpQuests}>{completedToday} quests today</Text>
              </View>
              <View style={styles.xpTrack}>
                <View style={[styles.xpFill, { width: `${Math.min(100, (xpInLevel / xpToNext) * 100)}%` }]} />
              </View>
            </View>

            <Text style={styles.footer}>Beating chores like a boss 💪</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.shareBtn, busy && styles.shareBtnDisabled]}
          onPress={handleShare}
          disabled={busy}
          activeOpacity={0.85}
          testID="capture-share-button"
        >
          <Ionicons name="share-social" size={22} color="#fff" />
          <Text style={styles.shareBtnText}>{busy ? "Capturing…" : "Capture & Share"}</Text>
        </TouchableOpacity>

        {status && (
          <Text style={styles.status} testID="share-status">
            {status}
          </Text>
        )}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const Stat: React.FC<{ label: string; value: string; accent: string }> = ({ label, value, accent }) => (
  <View style={[styles.statBox, { borderColor: accent }]}>
    <Text style={[styles.statValue, { color: accent }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: { ...typography.h3 },

  scroll: { padding: spacing.lg },
  intro: { ...typography.body, textAlign: "center", marginBottom: spacing.lg },

  // Hero card (capture target)
  cardOuter: {
    borderRadius: 28,
    padding: 6,
    backgroundColor: colors.purple,
    marginBottom: spacing.lg,
    alignSelf: "center",
    width: "100%",
    maxWidth: 360,
  },
  cardInner: {
    borderRadius: 24,
    backgroundColor: "#FFFDF5",
    padding: spacing.lg,
    alignItems: "center",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginBottom: spacing.md,
  },
  brand: { fontSize: 12, fontWeight: "900", letterSpacing: 1.5, color: colors.purpleDark },

  avatarWrap: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: colors.purple,
    marginBottom: spacing.md,
  },
  avatarEmoji: { fontSize: 92 },

  heroName: { ...typography.h1, fontSize: 30, textAlign: "center" },
  heroClass: { ...typography.body, color: colors.purpleDark, marginTop: 2, marginBottom: spacing.md },

  statRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md, width: "100%" },
  statBox: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 2,
    paddingVertical: spacing.sm,
    alignItems: "center",
  },
  statValue: { fontSize: 22, fontWeight: "900" },
  statLabel: { fontSize: 11, fontWeight: "800", color: colors.textSecondary, letterSpacing: 1 },

  xpBlock: { width: "100%", marginBottom: spacing.sm },
  xpRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  xpLabel: { fontSize: 13, fontWeight: "800", color: colors.purpleDark },
  xpQuests: { fontSize: 13, fontWeight: "700", color: colors.textSecondary },
  xpTrack: { height: 12, backgroundColor: colors.trackBg, borderRadius: 6, overflow: "hidden" },
  xpFill: { height: "100%", backgroundColor: colors.success, borderRadius: 6 },

  footer: {
    marginTop: spacing.sm,
    fontSize: 13,
    fontWeight: "800",
    color: colors.textSecondary,
    textAlign: "center",
  },

  // Buttons & status
  shareBtn: {
    backgroundColor: colors.success,
    borderRadius: radii.pill,
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: colors.successDark,
    borderBottomWidth: 6,
  },
  shareBtnDisabled: { backgroundColor: colors.border, borderColor: colors.textSecondary },
  shareBtnText: { color: "#fff", fontSize: 18, fontWeight: "900" },
  status: {
    ...typography.body,
    textAlign: "center",
    marginTop: spacing.md,
    color: colors.purpleDark,
    fontWeight: "800",
  },
});
