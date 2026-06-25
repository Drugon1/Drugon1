import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { storage } from "@/src/utils/storage";

export type AvatarKind = "knight" | "wizard" | "fairy";

export interface Quest {
  id: string;
  title: string;
  xp: number;
  coins: number;
  categoryId: string;
}

export interface Reward {
  id: string;
  title: string;
  cost: number;
}

export interface ClaimedReward {
  id: string;
  rewardId: string;
  title: string;
  cost: number;
  claimedAt: string;
  shown: boolean;
}

export interface KidProfile {
  id: string;
  name: string;
  avatar: AvatarKind;
  xp: number;
  coins: number;
  streakCount: number;
  lastStreakDate: string | null;
  // Per-kid quest completion: questId -> last completedAt ISO. Cleared on daily reset.
  questProgress: Record<string, string>;
  claimed: ClaimedReward[];
}

export interface GameState {
  onboarded: boolean;
  kids: KidProfile[];
  activeKidId: string | null;
  parentPin: string;
  lastResetDate: string; // YYYY-MM-DD
  quests: Quest[];
  rewards: Reward[];
}

const STORAGE_KEY = "rpg_chores_state_v1";

const today = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const yesterday = (): string => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const newId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

const newKid = (name: string, avatar: AvatarKind): KidProfile => ({
  id: newId(),
  name: name.trim() || "Hero",
  avatar,
  xp: 0,
  coins: 0,
  streakCount: 0,
  lastStreakDate: null,
  questPending: {},
  questProgress: {},
  claimed: [],
});

const defaultState = (): GameState => ({
  onboarded: false,
  kids: [],
  activeKidId: null,
  parentPin: "1234",
  lastResetDate: today(),
  quests: [
    { id: newId(), title: "Make your bed", xp: 20, coins: 10, categoryId: "bedroom" },
    { id: newId(), title: "Brush your teeth", xp: 15, coins: 5, categoryId: "hygiene" },
    { id: newId(), title: "Put away your toys", xp: 25, coins: 15, categoryId: "bedroom" },
    { id: newId(), title: "Read for 15 minutes", xp: 30, coins: 20, categoryId: "learning" },
    { id: newId(), title: "Help set the table", xp: 20, coins: 10, categoryId: "kitchen" },
  ],
  rewards: [
    { id: newId(), title: "30 mins of screen time", cost: 50 },
    { id: newId(), title: "Stay up 15 mins later", cost: 30 },
    { id: newId(), title: "Choose Sunday's dinner", cost: 100 },
    { id: newId(), title: "Pick a movie night film", cost: 80 },
  ],
});

// XP to advance from level L → L+1 = L * 100
export const xpForLevel = (level: number): number => level * 100;

export const computeLevel = (totalXp: number): { level: number; xpInLevel: number; xpToNext: number } => {
  let level = 1;
  let remaining = totalXp;
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  return { level, xpInLevel: remaining, xpToNext: xpForLevel(level) };
};

// Migrate legacy single-profile state to multi-kid shape.
// Old shape had top-level: avatar, kidName, xp, coins, streakCount, lastStreakDate, claimed
// and quest.completedAt for per-quest done state.
const migrate = (raw: any): GameState => {
  if (Array.isArray(raw.kids)) {
    // Already new shape; just normalize defaults.
    return {
      onboarded: !!raw.onboarded,
      kids: raw.kids.map((k: any) => ({
        id: k.id ?? newId(),
        name: k.name ?? "Hero",
        avatar: k.avatar ?? "knight",
        xp: k.xp ?? 0,
        coins: k.coins ?? 0,
        streakCount: k.streakCount ?? 0,
        lastStreakDate: k.lastStreakDate ?? null,
        questPending: k.questPending ?? {},
        questProgress: k.questProgress ?? {},
        claimed: Array.isArray(k.claimed) ? k.claimed : [],
      })),
      activeKidId: raw.activeKidId ?? (raw.kids[0]?.id ?? null),
      parentPin: raw.parentPin ?? "1234",
      lastResetDate: raw.lastResetDate ?? today(),
      quests: (raw.quests ?? []).map((q: any) => ({
        id: q.id,
        title: q.title,
        xp: q.xp,
        coins: q.coins,
        categoryId: q.categoryId ?? "other",
      })),
      rewards: raw.rewards ?? [],
    };
  }

  // Legacy migration
  const questProgress: Record<string, string> = {};
  const legacyQuests: Quest[] = (raw.quests ?? []).map((q: any) => {
    if (q.completedAt) questProgress[q.id] = q.completedAt;
    return {
      id: q.id,
      title: q.title,
      xp: q.xp,
      coins: q.coins,
      categoryId: q.categoryId ?? "other",
    };
  });
  const firstKid: KidProfile | null = raw.avatar
    ? {
        id: newId(),
        name: raw.kidName ?? "Hero",
        avatar: raw.avatar,
        xp: raw.xp ?? 0,
        coins: raw.coins ?? 0,
        streakCount: raw.streakCount ?? 0,
        lastStreakDate: raw.lastStreakDate ?? null,
        questPending: {},
        questProgress,
        claimed: Array.isArray(raw.claimed) ? raw.claimed : [],
      }
    : null;
  return {
    onboarded: !!raw.onboarded && !!firstKid,
    kids: firstKid ? [firstKid] : [],
    activeKidId: firstKid?.id ?? null,
    parentPin: raw.parentPin ?? "1234",
    lastResetDate: raw.lastResetDate ?? today(),
    quests: legacyQuests.length ? legacyQuests : defaultState().quests,
    rewards: Array.isArray(raw.rewards) && raw.rewards.length ? raw.rewards : defaultState().rewards,
  };
};

interface GameContextValue {
  state: GameState;
  activeKid: KidProfile | null;
  ready: boolean;
  // onboarding & kids
  completeOnboarding: (avatar: AvatarKind, name: string) => void;
  addKid: (name: string, avatar: AvatarKind) => string; // returns new kid id
  removeKid: (id: string) => void;
  setActiveKid: (id: string) => void;
  // quests
  completeQuest: (questId: string) => null;
  approveQuest: (kidId: string, questId: string) => { leveledUp: boolean; newLevel: number } | null;
  rejectQuest: (kidId: string, questId: string) => void;
  addQuest: (q: Omit<Quest, "id">) => void;
  updateQuest: (id: string, patch: Partial<Omit<Quest, "id">>) => void;
  deleteQuest: (id: string) => void;
  resetQuests: () => void;
  // rewards
  addReward: (r: Omit<Reward, "id">) => void;
  updateReward: (id: string, patch: Partial<Omit<Reward, "id">>) => void;
  deleteReward: (id: string) => void;
  buyReward: (rewardId: string) => boolean;
  markClaimShown: (claimId: string) => void;
  // parent
  setParentPin: (pin: string) => void;
  resetAll: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GameState>(defaultState);
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);

  // Hydrate from storage
  useEffect(() => {
    (async () => {
      const raw = await storage.getItem<string>(STORAGE_KEY, "");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const migrated = migrate(parsed);
          // Daily reset: clear questPending + questProgress for all kids
          if (migrated.lastResetDate !== today()) {
            migrated.kids = migrated.kids.map((k) => ({ ...k, questPending: {}, questProgress: {} }));
            migrated.lastResetDate = today();
          }
          setState(migrated);
        } catch {
          // ignore
        }
      }
      hydrated.current = true;
      setReady(true);
    })();
  }, []);

  // Persist on every change after hydration
  useEffect(() => {
    if (!hydrated.current) return;
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const activeKid: KidProfile | null = useMemo(() => {
    return state.kids.find((k) => k.id === state.activeKidId) ?? state.kids[0] ?? null;
  }, [state.kids, state.activeKidId]);

  const completeOnboarding = useCallback((avatar: AvatarKind, name: string) => {
    setState((s) => {
      const kid = newKid(name, avatar);
      return { ...s, onboarded: true, kids: [kid], activeKidId: kid.id };
    });
  }, []);

  const addKid = useCallback((name: string, avatar: AvatarKind): string => {
    const kid = newKid(name, avatar);
    setState((s) => ({ ...s, kids: [...s.kids, kid], activeKidId: s.activeKidId ?? kid.id }));
    return kid.id;
  }, []);

  const removeKid = useCallback((id: string) => {
    setState((s) => {
      const kids = s.kids.filter((k) => k.id !== id);
      const activeKidId = s.activeKidId === id ? (kids[0]?.id ?? null) : s.activeKidId;
      return { ...s, kids, activeKidId };
    });
  }, []);

  const setActiveKid = useCallback((id: string) => {
    setState((s) => ({ ...s, activeKidId: id }));
  }, []);

  // Kid submits a quest for parent approval (no rewards yet).
  const completeQuest = useCallback((questId: string): null => {
    setState((s) => {
      const kidIdx = s.kids.findIndex((k) => k.id === (s.activeKidId ?? s.kids[0]?.id));
      if (kidIdx < 0) return s;
      const kid = s.kids[kidIdx];
      // Skip if already pending or approved
      if (kid.questPending[questId] || kid.questProgress[questId]) return s;
      const updatedKid: KidProfile = {
        ...kid,
        questPending: { ...kid.questPending, [questId]: new Date().toISOString() },
      };
      const kids = [...s.kids];
      kids[kidIdx] = updatedKid;
      return { ...s, kids };
    });
    // Rewards are deferred to parent approval; no level-up info to return here.
    return null;
  }, []);

  // Parent approves a pending quest: award XP/coins/streak.
  const approveQuest = useCallback(
    (kidId: string, questId: string): { leveledUp: boolean; newLevel: number } | null => {
      let result: { leveledUp: boolean; newLevel: number } | null = null;
      setState((s) => {
        const kidIdx = s.kids.findIndex((k) => k.id === kidId);
        if (kidIdx < 0) return s;
        const kid = s.kids[kidIdx];
        const q = s.quests.find((x) => x.id === questId);
        if (!q || !kid.questPending[questId] || kid.questProgress[questId]) return s;

        const prevLevel = computeLevel(kid.xp).level;
        const newXp = kid.xp + q.xp;
        const newLevel = computeLevel(newXp).level;
        result = { leveledUp: newLevel > prevLevel, newLevel };

        // Streak update
        const t = today();
        let streakCount = kid.streakCount;
        let lastStreakDate = kid.lastStreakDate;
        if (lastStreakDate !== t) {
          streakCount = lastStreakDate === yesterday() ? streakCount + 1 : 1;
          lastStreakDate = t;
        }

        const nextPending = { ...kid.questPending };
        delete nextPending[questId];

        const updatedKid: KidProfile = {
          ...kid,
          xp: newXp,
          coins: kid.coins + q.coins,
          streakCount,
          lastStreakDate,
          questPending: nextPending,
          questProgress: { ...kid.questProgress, [questId]: new Date().toISOString() },
        };
        const kids = [...s.kids];
        kids[kidIdx] = updatedKid;
        return { ...s, kids };
      });
      return result;
    },
    []
  );

  // Parent rejects a pending quest: return to idle (kid can try again).
  const rejectQuest = useCallback((kidId: string, questId: string) => {
    setState((s) => {
      const kidIdx = s.kids.findIndex((k) => k.id === kidId);
      if (kidIdx < 0) return s;
      const kid = s.kids[kidIdx];
      if (!kid.questPending[questId]) return s;
      const nextPending = { ...kid.questPending };
      delete nextPending[questId];
      const updatedKid: KidProfile = { ...kid, questPending: nextPending };
      const kids = [...s.kids];
      kids[kidIdx] = updatedKid;
      return { ...s, kids };
    });
  }, []);

  const addQuest = useCallback((q: Omit<Quest, "id">) => {
    setState((s) => ({ ...s, quests: [...s.quests, { ...q, id: newId() }] }));
  }, []);

  const updateQuest = useCallback((id: string, patch: Partial<Omit<Quest, "id">>) => {
    setState((s) => ({ ...s, quests: s.quests.map((q) => (q.id === id ? { ...q, ...patch } : q)) }));
  }, []);

  const deleteQuest = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      quests: s.quests.filter((q) => q.id !== id),
      // Clear references to this quest in both pending & progress across all kids
      kids: s.kids.map((k) => {
        const hasPending = !!k.questPending[id];
        const hasProgress = !!k.questProgress[id];
        if (!hasPending && !hasProgress) return k;
        const nextPending = { ...k.questPending };
        const nextProgress = { ...k.questProgress };
        delete nextPending[id];
        delete nextProgress[id];
        return { ...k, questPending: nextPending, questProgress: nextProgress };
      }),
    }));
  }, []);

  const resetQuests = useCallback(() => {
    setState((s) => ({
      ...s,
      kids: s.kids.map((k) => ({ ...k, questPending: {}, questProgress: {} })),
      lastResetDate: today(),
    }));
  }, []);

  const addReward = useCallback((r: Omit<Reward, "id">) => {
    setState((s) => ({ ...s, rewards: [...s.rewards, { ...r, id: newId() }] }));
  }, []);

  const updateReward = useCallback((id: string, patch: Partial<Omit<Reward, "id">>) => {
    setState((s) => ({ ...s, rewards: s.rewards.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  }, []);

  const deleteReward = useCallback((id: string) => {
    setState((s) => ({ ...s, rewards: s.rewards.filter((r) => r.id !== id) }));
  }, []);

  const buyReward = useCallback((rewardId: string): boolean => {
    let ok = false;
    setState((s) => {
      const kidIdx = s.kids.findIndex((k) => k.id === (s.activeKidId ?? s.kids[0]?.id));
      if (kidIdx < 0) return s;
      const kid = s.kids[kidIdx];
      const r = s.rewards.find((x) => x.id === rewardId);
      if (!r || kid.coins < r.cost) return s;
      ok = true;
      const claim: ClaimedReward = {
        id: newId(),
        rewardId: r.id,
        title: r.title,
        cost: r.cost,
        claimedAt: new Date().toISOString(),
        shown: false,
      };
      const updatedKid: KidProfile = {
        ...kid,
        coins: kid.coins - r.cost,
        claimed: [claim, ...kid.claimed],
      };
      const kids = [...s.kids];
      kids[kidIdx] = updatedKid;
      return { ...s, kids };
    });
    return ok;
  }, []);

  const markClaimShown = useCallback((claimId: string) => {
    setState((s) => ({
      ...s,
      kids: s.kids.map((k) => ({
        ...k,
        claimed: k.claimed.map((c) => (c.id === claimId ? { ...c, shown: true } : c)),
      })),
    }));
  }, []);

  const setParentPin = useCallback((pin: string) => {
    setState((s) => ({ ...s, parentPin: pin }));
  }, []);

  const resetAll = useCallback(() => {
    setState(defaultState());
  }, []);

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      activeKid,
      ready,
      completeOnboarding,
      addKid,
      removeKid,
      setActiveKid,
      completeQuest,
      approveQuest,
      rejectQuest,
      addQuest,
      updateQuest,
      deleteQuest,
      resetQuests,
      addReward,
      updateReward,
      deleteReward,
      buyReward,
      markClaimShown,
      setParentPin,
      resetAll,
    }),
    [
      state,
      activeKid,
      ready,
      completeOnboarding,
      addKid,
      removeKid,
      setActiveKid,
      completeQuest,
      approveQuest,
      rejectQuest,
      addQuest,
      updateQuest,
      deleteQuest,
      resetQuests,
      addReward,
      updateReward,
      deleteReward,
      buyReward,
      markClaimShown,
      setParentPin,
      resetAll,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export const useGame = (): GameContextValue => {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
};

export const avatarEmoji = (a: AvatarKind | null | undefined): string => {
  if (a === "knight") return "⚔️";
  if (a === "wizard") return "🧙";
  if (a === "fairy") return "🧚";
  return "✨";
};

export const avatarLabel = (a: AvatarKind): string => {
  if (a === "knight") return "Brave Knight";
  if (a === "wizard") return "Wise Wizard";
  return "Sparkle Fairy";
};
