import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CATEGORIES, categoryById } from "@/src/categories";
import { AvatarKind, KidProfile, Quest, Reward, avatarEmoji, useGame } from "@/src/store/GameContext";
import { colors, radii, spacing, typography } from "@/src/theme";

type Tab = "approvals" | "quests" | "rewards" | "kids" | "claims";

export default function ParentDashboard() {
  const router = useRouter();
  const {
    state,
    addQuest,
    updateQuest,
    deleteQuest,
    addReward,
    updateReward,
    deleteReward,
    resetQuests,
    markClaimShown,
    addKid,
    removeKid,
    setActiveKid,
    approveQuest,
    rejectQuest,
  } = useGame();
  const [tab, setTab] = useState<Tab>("approvals");
  const [questEdit, setQuestEdit] = useState<Partial<Quest> | null>(null);
  const [rewardEdit, setRewardEdit] = useState<Partial<Reward> | null>(null);
  const [kidEditor, setKidEditor] = useState<boolean>(false);

  // Flatten claims across kids
  const allClaims = state.kids.flatMap((k) => k.claimed.map((c) => ({ ...c, kidName: k.name, kidId: k.id })));
  const pendingClaims = allClaims.filter((c) => !c.shown);

  // Flatten pending quests across all kids
  const pendingQuestsByKid = state.kids
    .map((k) => ({
      kid: k,
      items: Object.entries(k.questPending)
        .map(([qid, submittedAt]) => {
          const q = state.quests.find((x) => x.id === qid);
          if (!q) return null;
          return { quest: q, submittedAt };
        })
        .filter((x): x is { quest: Quest; submittedAt: string } => !!x)
        .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)),
    }))
    .filter((row) => row.items.length > 0);
  const totalPending = pendingQuestsByKid.reduce((acc, r) => acc + r.items.length, 0);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => router.replace("/(tabs)/profile")}
          testID="parent-exit-button"
          style={styles.exitBtn}
        >
          <Ionicons name="close" size={22} color={colors.textPrimary} />
          <Text style={styles.exitText}>Exit</Text>
        </TouchableOpacity>
        <Text style={styles.topTitle}>Parent Mode</Text>
        <View style={{ width: 80 }} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsBar}>
        <TabButton
          label={`Approvals${totalPending ? ` (${totalPending})` : ""}`}
          active={tab === "approvals"}
          onPress={() => setTab("approvals")}
          testID="parent-tab-approvals"
        />
        <TabButton label="Quests" active={tab === "quests"} onPress={() => setTab("quests")} testID="parent-tab-quests" />
        <TabButton label="Rewards" active={tab === "rewards"} onPress={() => setTab("rewards")} testID="parent-tab-rewards" />
        <TabButton
          label={`Kids${state.kids.length ? ` (${state.kids.length})` : ""}`}
          active={tab === "kids"}
          onPress={() => setTab("kids")}
          testID="parent-tab-kids"
        />
        <TabButton
          label={`Claims${pendingClaims.length ? ` (${pendingClaims.length})` : ""}`}
          active={tab === "claims"}
          onPress={() => setTab("claims")}
          testID="parent-tab-claims"
        />
      </ScrollView>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {tab === "approvals" && (
          <View>
            <Text style={styles.helperText}>
              Confirm that your child really did the quest, then tap Approve to award XP & coins.
            </Text>
            {totalPending === 0 ? (
              <View style={{ alignItems: "center", padding: spacing.lg }}>
                <Text style={{ fontSize: 48, marginBottom: spacing.sm }}>🌟</Text>
                <Text style={styles.emptyText}>No pending quests. Everyone&apos;s caught up!</Text>
              </View>
            ) : (
              pendingQuestsByKid.map((row) => (
                <View key={row.kid.id} style={styles.approvalKidBlock}>
                  <View style={styles.approvalKidHead}>
                    <View style={styles.kidAvatar}>
                      <Text style={styles.kidAvatarEmoji}>{avatarEmoji(row.kid.avatar)}</Text>
                    </View>
                    <Text style={styles.rowTitle}>{row.kid.name}</Text>
                    <View style={styles.countPill}>
                      <Text style={styles.countPillText}>{row.items.length}</Text>
                    </View>
                  </View>
                  {row.items.map((it) => {
                    const cat = categoryById(it.quest.categoryId);
                    return (
                      <View
                        key={it.quest.id}
                        style={[styles.rowCard, { borderLeftColor: cat.color, borderLeftWidth: 6 }]}
                        testID={`approval-row-${row.kid.id}-${it.quest.id}`}
                      >
                        <View style={[styles.catBadge, { backgroundColor: cat.soft }]}>
                          <Text style={styles.catBadgeIcon}>{cat.icon}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rowTitle} numberOfLines={2}>{it.quest.title}</Text>
                          <Text style={styles.rowMeta}>
                            +{it.quest.xp} XP · +{it.quest.coins} coins
                          </Text>
                        </View>
                        <TouchableOpacity
                          style={styles.rejectBtn}
                          onPress={() => rejectQuest(row.kid.id, it.quest.id)}
                          testID={`reject-${row.kid.id}-${it.quest.id}`}
                        >
                          <Ionicons name="close" size={20} color={colors.dangerDark} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.approveBtn}
                          onPress={() => approveQuest(row.kid.id, it.quest.id)}
                          testID={`approve-${row.kid.id}-${it.quest.id}`}
                        >
                          <Ionicons name="checkmark" size={18} color="#fff" />
                          <Text style={styles.approveBtnText}>Approve</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              ))
            )}
          </View>
        )}

        {tab === "quests" && (
          <View>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => setQuestEdit({ title: "", xp: 20, coins: 10, categoryId: "chores" })}
                testID="add-quest-button"
              >
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={styles.addBtnText}>Add Quest</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.resetBtn} onPress={resetQuests} testID="reset-quests-button">
                <Ionicons name="refresh" size={18} color={colors.purpleDark} />
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>
            </View>

            {state.quests.length === 0 ? (
              <Text style={styles.emptyText}>No quests yet — add the first one!</Text>
            ) : (
              state.quests.map((q) => {
                const cat = categoryById(q.categoryId);
                return (
                  <View key={q.id} style={styles.rowCard} testID={`parent-quest-row-${q.id}`}>
                    <View style={[styles.catBadge, { backgroundColor: cat.soft }]}>
                      <Text style={styles.catBadgeIcon}>{cat.icon}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle} numberOfLines={2}>{q.title}</Text>
                      <Text style={styles.rowMeta}>
                        {cat.label} · +{q.xp} XP · +{q.coins} coins
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.iconBtn}
                      onPress={() => setQuestEdit(q)}
                      testID={`edit-quest-${q.id}`}
                    >
                      <Ionicons name="pencil" size={18} color={colors.purpleDark} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.iconBtn, styles.iconBtnDanger]}
                      onPress={() => deleteQuest(q.id)}
                      testID={`delete-quest-${q.id}`}
                    >
                      <Ionicons name="trash" size={18} color={colors.dangerDark} />
                    </TouchableOpacity>
                  </View>
                );
              })
            )}
          </View>
        )}

        {tab === "rewards" && (
          <View>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => setRewardEdit({ title: "", cost: 30 })}
                testID="add-reward-button"
              >
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={styles.addBtnText}>Add Reward</Text>
              </TouchableOpacity>
            </View>

            {state.rewards.length === 0 ? (
              <Text style={styles.emptyText}>No rewards yet — add the first treat!</Text>
            ) : (
              state.rewards.map((r) => (
                <View key={r.id} style={styles.rowCard} testID={`parent-reward-row-${r.id}`}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle} numberOfLines={2}>{r.title}</Text>
                    <Text style={styles.rowMeta}>{r.cost} coins</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.iconBtn}
                    onPress={() => setRewardEdit(r)}
                    testID={`edit-reward-${r.id}`}
                  >
                    <Ionicons name="pencil" size={18} color={colors.purpleDark} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.iconBtn, styles.iconBtnDanger]}
                    onPress={() => deleteReward(r.id)}
                    testID={`delete-reward-${r.id}`}
                  >
                    <Ionicons name="trash" size={18} color={colors.dangerDark} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {tab === "kids" && (
          <View>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => setKidEditor(true)}
                testID="add-kid-button"
              >
                <Ionicons name="add" size={20} color="#fff" />
                <Text style={styles.addBtnText}>Add Kid</Text>
              </TouchableOpacity>
            </View>

            {state.kids.map((k) => (
              <KidRow
                key={k.id}
                kid={k}
                isActive={k.id === state.activeKidId}
                onMakeActive={() => setActiveKid(k.id)}
                onDelete={() => removeKid(k.id)}
                canDelete={state.kids.length > 1}
              />
            ))}
          </View>
        )}

        {tab === "claims" && (
          <View>
            <Text style={styles.helperText}>
              Mark a reward as &quot;Given&quot; after you deliver it in real life.
            </Text>
            {allClaims.length === 0 ? (
              <Text style={styles.emptyText}>No reward purchases yet.</Text>
            ) : (
              allClaims.map((c) => (
                <View
                  key={c.id}
                  style={[styles.rowCard, c.shown && styles.rowCardDone]}
                  testID={`parent-claim-row-${c.id}`}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{c.title}</Text>
                    <Text style={styles.rowMeta}>
                      {c.kidName} · {c.cost} coins · {new Date(c.claimedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  {c.shown ? (
                    <View style={styles.givenPill}>
                      <Ionicons name="checkmark" size={16} color={colors.successDark} />
                      <Text style={styles.givenText}>Given</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.giveBtn}
                      onPress={() => markClaimShown(c.id)}
                      testID={`mark-given-${c.id}`}
                    >
                      <Text style={styles.giveBtnText}>Mark Given</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
            )}
          </View>
        )}

        <View style={{ height: spacing.xxl }} />
      </ScrollView>

      <QuestEditor
        draft={questEdit}
        onClose={() => setQuestEdit(null)}
        onSave={(draft) => {
          if (draft.id) {
            updateQuest(draft.id, {
              title: draft.title,
              xp: draft.xp,
              coins: draft.coins,
              categoryId: draft.categoryId,
            });
          } else {
            addQuest({
              title: draft.title || "Untitled quest",
              xp: draft.xp || 10,
              coins: draft.coins || 5,
              categoryId: draft.categoryId || "other",
            });
          }
          setQuestEdit(null);
        }}
      />

      <RewardEditor
        draft={rewardEdit}
        onClose={() => setRewardEdit(null)}
        onSave={(draft) => {
          if (draft.id) {
            updateReward(draft.id, { title: draft.title, cost: draft.cost });
          } else {
            addReward({ title: draft.title || "Untitled reward", cost: draft.cost || 10 });
          }
          setRewardEdit(null);
        }}
      />

      <KidEditor
        visible={kidEditor}
        onClose={() => setKidEditor(false)}
        onSave={(name, avatar) => {
          addKid(name, avatar);
          setKidEditor(false);
        }}
      />
    </SafeAreaView>
  );
}

const TabButton: React.FC<{ label: string; active: boolean; onPress: () => void; testID: string }> = ({
  label,
  active,
  onPress,
  testID,
}) => (
  <TouchableOpacity
    onPress={onPress}
    style={[styles.tabBtn, active && styles.tabBtnActive]}
    activeOpacity={0.8}
    testID={testID}
  >
    <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive]}>{label}</Text>
  </TouchableOpacity>
);

const KidRow: React.FC<{
  kid: KidProfile;
  isActive: boolean;
  canDelete: boolean;
  onMakeActive: () => void;
  onDelete: () => void;
}> = ({ kid, isActive, canDelete, onMakeActive, onDelete }) => (
  <View style={styles.rowCard} testID={`parent-kid-row-${kid.id}`}>
    <View style={styles.kidAvatar}>
      <Text style={styles.kidAvatarEmoji}>{avatarEmoji(kid.avatar)}</Text>
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.rowTitle}>{kid.name}</Text>
      <Text style={styles.rowMeta}>
        Lvl {kid.xp > 0 ? Math.floor(kid.xp / 100) + 1 : 1} · {kid.coins} coins · 🔥{kid.streakCount}
      </Text>
    </View>
    {isActive ? (
      <View style={styles.activePill}>
        <Text style={styles.activePillText}>Active</Text>
      </View>
    ) : (
      <TouchableOpacity style={styles.smallBtn} onPress={onMakeActive} testID={`make-active-${kid.id}`}>
        <Text style={styles.smallBtnText}>Switch</Text>
      </TouchableOpacity>
    )}
    {canDelete && (
      <TouchableOpacity
        style={[styles.iconBtn, styles.iconBtnDanger]}
        onPress={onDelete}
        testID={`delete-kid-${kid.id}`}
      >
        <Ionicons name="trash" size={18} color={colors.dangerDark} />
      </TouchableOpacity>
    )}
  </View>
);

// ---------------- Editors ----------------

type QuestDraft = Partial<Quest>;
type RewardDraft = Partial<Reward>;

const QuestEditor: React.FC<{
  draft: QuestDraft | null;
  onClose: () => void;
  onSave: (draft: QuestDraft) => void;
}> = ({ draft, onClose, onSave }) => {
  const [title, setTitle] = useState("");
  const [xp, setXp] = useState("");
  const [coins, setCoins] = useState("");
  const [categoryId, setCategoryId] = useState<string>("chores");

  const visible = draft != null;
  useEffect(() => {
    if (draft) {
      setTitle(draft.title ?? "");
      setXp(String(draft.xp ?? 20));
      setCoins(String(draft.coins ?? 10));
      setCategoryId(draft.categoryId ?? "chores");
    }
  }, [draft]);

  const reset = () => {
    setTitle("");
    setXp("");
    setCoins("");
    setCategoryId("chores");
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalBackdrop}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }}>
          <View style={styles.modalSheet} testID="quest-editor-sheet">
            <Text style={styles.modalTitle}>{draft?.id ? "Edit Quest" : "New Quest"}</Text>

            <Text style={styles.label}>Title</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Take out the recycling"
              placeholderTextColor={colors.textSecondary}
              testID="quest-title-input"
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.catGrid}>
              {CATEGORIES.map((c) => {
                const active = c.id === categoryId;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCategoryId(c.id)}
                    activeOpacity={0.8}
                    style={[
                      styles.catTile,
                      { borderColor: c.color, backgroundColor: active ? c.color : c.soft },
                    ]}
                    testID={`quest-cat-${c.id}`}
                  >
                    <Text style={styles.catTileIcon}>{c.icon}</Text>
                    <Text style={[styles.catTileLabel, { color: active ? "#fff" : c.color }]}>{c.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>XP reward</Text>
                <TextInput
                  style={styles.input}
                  value={xp}
                  onChangeText={setXp}
                  keyboardType="number-pad"
                  testID="quest-xp-input"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Coin reward</Text>
                <TextInput
                  style={styles.input}
                  value={coins}
                  onChangeText={setCoins}
                  keyboardType="number-pad"
                  testID="quest-coins-input"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnGhost]}
                onPress={() => {
                  reset();
                  onClose();
                }}
                testID="quest-editor-cancel"
              >
                <Text style={styles.modalBtnGhostText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={() => {
                  onSave({
                    ...(draft || {}),
                    title: title.trim(),
                    xp: Math.max(0, parseInt(xp, 10) || 0),
                    coins: Math.max(0, parseInt(coins, 10) || 0),
                    categoryId,
                  });
                  reset();
                }}
                testID="quest-editor-save"
              >
                <Text style={styles.modalBtnPrimaryText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const RewardEditor: React.FC<{
  draft: RewardDraft | null;
  onClose: () => void;
  onSave: (draft: RewardDraft) => void;
}> = ({ draft, onClose, onSave }) => {
  const [title, setTitle] = useState("");
  const [cost, setCost] = useState("");

  const visible = draft != null;
  useEffect(() => {
    if (draft) {
      setTitle(draft.title ?? "");
      setCost(String(draft.cost ?? 30));
    }
  }, [draft]);

  const reset = () => {
    setTitle("");
    setCost("");
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalBackdrop}>
        <View style={styles.modalSheet} testID="reward-editor-sheet">
          <Text style={styles.modalTitle}>{draft?.id ? "Edit Reward" : "New Reward"}</Text>

          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Ice cream night"
            placeholderTextColor={colors.textSecondary}
            testID="reward-title-input"
          />

          <Text style={styles.label}>Cost (coins)</Text>
          <TextInput
            style={styles.input}
            value={cost}
            onChangeText={setCost}
            keyboardType="number-pad"
            testID="reward-cost-input"
          />

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalBtn, styles.modalBtnGhost]}
              onPress={() => {
                reset();
                onClose();
              }}
              testID="reward-editor-cancel"
            >
              <Text style={styles.modalBtnGhostText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalBtn, styles.modalBtnPrimary]}
              onPress={() => {
                onSave({
                  ...(draft || {}),
                  title: title.trim(),
                  cost: Math.max(1, parseInt(cost, 10) || 1),
                });
                reset();
              }}
              testID="reward-editor-save"
            >
              <Text style={styles.modalBtnPrimaryText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const AVATARS: { kind: AvatarKind; emoji: string; label: string }[] = [
  { kind: "knight", emoji: "⚔️", label: "Knight" },
  { kind: "wizard", emoji: "🧙", label: "Wizard" },
  { kind: "fairy", emoji: "🧚", label: "Fairy" },
];

const KidEditor: React.FC<{
  visible: boolean;
  onClose: () => void;
  onSave: (name: string, avatar: AvatarKind) => void;
}> = ({ visible, onClose, onSave }) => {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<AvatarKind>("knight");

  useEffect(() => {
    if (visible) {
      setName("");
      setAvatar("knight");
    }
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalBackdrop}>
        <View style={styles.modalSheet} testID="kid-editor-sheet">
          <Text style={styles.modalTitle}>Add Kid</Text>

          <Text style={styles.label}>Hero name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Mia"
            placeholderTextColor={colors.textSecondary}
            maxLength={20}
            testID="kid-name-input"
          />

          <Text style={styles.label}>Avatar</Text>
          <View style={styles.avatarPickRow}>
            {AVATARS.map((a) => {
              const active = a.kind === avatar;
              return (
                <TouchableOpacity
                  key={a.kind}
                  onPress={() => setAvatar(a.kind)}
                  activeOpacity={0.8}
                  style={[styles.avatarTile, active && styles.avatarTileActive]}
                  testID={`kid-avatar-${a.kind}`}
                >
                  <Text style={styles.avatarTileEmoji}>{a.emoji}</Text>
                  <Text style={[styles.avatarTileLabel, active && { color: "#fff" }]}>{a.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.modalBtn, styles.modalBtnGhost]}
              onPress={onClose}
              testID="kid-editor-cancel"
            >
              <Text style={styles.modalBtnGhostText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalBtn, styles.modalBtnPrimary]}
              onPress={() => onSave(name.trim() || "Hero", avatar)}
              testID="kid-editor-save"
            >
              <Text style={styles.modalBtnPrimaryText}>Add</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  exitBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: spacing.sm, paddingVertical: 6, width: 80 },
  exitText: { ...typography.h3, fontSize: 16, color: colors.textPrimary },
  topTitle: { ...typography.h3 },
  tabsBar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    gap: spacing.sm,
  },
  tabBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    flexShrink: 0,
    height: 40,
  },
  tabBtnActive: { backgroundColor: colors.purple, borderColor: colors.purpleDark },
  tabBtnText: { fontWeight: "800", color: colors.textPrimary, fontSize: 13 },
  tabBtnTextActive: { color: "#fff" },

  scroll: { padding: spacing.md },
  actionsRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.primaryDark,
    borderBottomWidth: 4,
  },
  addBtnText: { color: "#fff", fontWeight: "900", fontSize: 14 },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.purpleSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.purple,
  },
  resetBtnText: { color: colors.purpleDark, fontWeight: "800", fontSize: 14 },

  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowCardDone: { backgroundColor: colors.greenSoft, borderColor: colors.success },
  rowTitle: { ...typography.h3, fontSize: 16 },
  rowMeta: { ...typography.body, fontSize: 13, marginTop: 2 },

  catBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  catBadgeIcon: { fontSize: 20 },

  kidAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.purple,
  },
  kidAvatarEmoji: { fontSize: 26 },
  activePill: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  activePillText: { color: "#fff", fontWeight: "800", fontSize: 12 },
  smallBtn: {
    backgroundColor: colors.purpleSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.purple,
  },
  smallBtnText: { color: colors.purpleDark, fontWeight: "800", fontSize: 12 },

  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.purpleSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnDanger: { backgroundColor: "#FEE2E2" },

  giveBtn: {
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.successDark,
  },
  giveBtnText: { color: "#fff", fontWeight: "800", fontSize: 13 },
  givenPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.greenSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  givenText: { color: colors.successDark, fontWeight: "800", fontSize: 13 },

  helperText: { ...typography.body, fontSize: 14, marginBottom: spacing.md },
  emptyText: { ...typography.body, textAlign: "center", padding: spacing.lg },

  // Modal
  modalBackdrop: { flex: 1, backgroundColor: "rgba(30,41,59,0.5)", justifyContent: "flex-end" },

  // Approvals tab
  approvalKidBlock: { marginBottom: spacing.lg },
  approvalKidHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  countPill: {
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  countPillText: { color: "#fff", fontWeight: "900", fontSize: 12 },
  approveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.successDark,
    borderBottomWidth: 4,
  },
  approveBtnText: { color: "#fff", fontWeight: "900", fontSize: 13 },
  rejectBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FEE2E2",
    borderWidth: 2,
    borderColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  modalTitle: { ...typography.h2, marginBottom: spacing.md },
  label: { ...typography.caption, color: colors.textPrimary, marginTop: spacing.sm, marginBottom: 4 },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  row2: { flexDirection: "row", gap: spacing.md },
  modalActions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg },
  modalBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  modalBtnGhost: { backgroundColor: colors.surface, borderColor: colors.border },
  modalBtnGhostText: { fontWeight: "800", color: colors.textPrimary, fontSize: 16 },
  modalBtnPrimary: { backgroundColor: colors.success, borderColor: colors.successDark, borderBottomWidth: 5 },
  modalBtnPrimaryText: { color: "#fff", fontWeight: "900", fontSize: 16 },

  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: 4,
  },
  catTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  catTileIcon: { fontSize: 16 },
  catTileLabel: { fontWeight: "800", fontSize: 13 },

  avatarPickRow: { flexDirection: "row", gap: spacing.sm, marginTop: 4 },
  avatarTile: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    backgroundColor: colors.surface,
  },
  avatarTileActive: { backgroundColor: colors.purple, borderColor: colors.purpleDark },
  avatarTileEmoji: { fontSize: 36, marginBottom: 4 },
  avatarTileLabel: { fontWeight: "800", color: colors.textPrimary, fontSize: 13 },
});
