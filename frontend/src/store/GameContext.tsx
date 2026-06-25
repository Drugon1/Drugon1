import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import { storage } from "@/src/utils/storage";

export type AvatarKind = "knight" | "wizard" | "fairy";

export interface Quest {
  id: string;
  title: string;
  xp: number;
  coins: number;
  completedAt: string | null; // ISO date string of last completion or null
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
  shown: boolean; // marked done by parent
}

export interface GameState {
  onboarded: boolean;
  avatar: AvatarKind | null;
  kidName: string;
  xp: number;
  coins: number;
  parentPin: string;
  lastResetDate: string; // YYYY-MM-DD
  streakCount: number;
  lastStreakDate: string | null; // YYYY-MM-DD of last day a quest was completed
  quests: Quest[];
  rewards: Reward[];
  claimed: ClaimedReward[];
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

const defaultState = (): GameState => ({
  onboarded: false,
  avatar: null,
  kidName: "Hero",
  xp: 0,
  coins: 0,
  parentPin: "1234",
  lastResetDate: today(),
  streakCount: 0,
  lastStreakDate: null,
  quests: [
    { id: newId(), title: "Make your bed", xp: 20, coins: 10, completedAt: null },
    { id: newId(), title: "Brush your teeth", xp: 15, coins: 5, completedAt: null },
    { id: newId(), title: "Put away your toys", xp: 25, coins: 15, completedAt: null },
    { id: newId(), title: "Read for 15 minutes", xp: 30, coins: 20, completedAt: null },
    { id: newId(), title: "Help set the table", xp: 20, coins: 10, completedAt: null },
  ],
  rewards: [
    { id: newId(), title: "30 mins of screen time", cost: 50 },
    { id: newId(), title: "Stay up 15 mins later", cost: 30 },
    { id: newId(), title: "Choose Sunday's dinner", cost: 100 },
    { id: newId(), title: "Pick a movie night film", cost: 80 },
  ],
  claimed: [],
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

interface GameContextValue {
  state: GameState;
  ready: boolean;
  // onboarding
  completeOnboarding: (avatar: AvatarKind, kidName: string) => void;
  // quests
  completeQuest: (questId: string) => { leveledUp: boolean; newLevel: number } | null;
  addQuest: (q: Omit<Quest, "id" | "completedAt">) => void;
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
  // dev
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
          const parsed = JSON.parse(raw) as GameState;
          // Backward-compat defaults for fields added later
          if (parsed.streakCount == null) parsed.streakCount = 0;
          if (parsed.lastStreakDate === undefined) parsed.lastStreakDate = null;
          // Daily reset check
          if (parsed.lastResetDate !== today()) {
            parsed.quests = parsed.quests.map((q) => ({ ...q, completedAt: null }));
            parsed.lastResetDate = today();
          }
          setState(parsed);
        } catch {
          // ignore corrupted state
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

  const completeOnboarding = useCallback((avatar: AvatarKind, kidName: string) => {
    setState((s) => ({ ...s, onboarded: true, avatar, kidName: kidName.trim() || "Hero" }));
  }, []);

  const completeQuest = useCallback(
    (questId: string): { leveledUp: boolean; newLevel: number } | null => {
      let result: { leveledUp: boolean; newLevel: number } | null = null;
      setState((s) => {
        const q = s.quests.find((x) => x.id === questId);
        if (!q || q.completedAt) return s;
        const prevLevel = computeLevel(s.xp).level;
        const newXp = s.xp + q.xp;
        const newLevel = computeLevel(newXp).level;
        result = { leveledUp: newLevel > prevLevel, newLevel };

        // Streak update: if this is the first quest completed today, bump or reset streak
        const t = today();
        let streakCount = s.streakCount;
        let lastStreakDate = s.lastStreakDate;
        if (lastStreakDate !== t) {
          if (lastStreakDate === yesterday()) {
            streakCount = streakCount + 1;
          } else {
            streakCount = 1;
          }
          lastStreakDate = t;
        }

        return {
          ...s,
          xp: newXp,
          coins: s.coins + q.coins,
          streakCount,
          lastStreakDate,
          quests: s.quests.map((x) => (x.id === questId ? { ...x, completedAt: new Date().toISOString() } : x)),
        };
      });
      return result;
    },
    []
  );

  const addQuest = useCallback((q: Omit<Quest, "id" | "completedAt">) => {
    setState((s) => ({ ...s, quests: [...s.quests, { ...q, id: newId(), completedAt: null }] }));
  }, []);

  const updateQuest = useCallback((id: string, patch: Partial<Omit<Quest, "id">>) => {
    setState((s) => ({ ...s, quests: s.quests.map((q) => (q.id === id ? { ...q, ...patch } : q)) }));
  }, []);

  const deleteQuest = useCallback((id: string) => {
    setState((s) => ({ ...s, quests: s.quests.filter((q) => q.id !== id) }));
  }, []);

  const resetQuests = useCallback(() => {
    setState((s) => ({ ...s, quests: s.quests.map((q) => ({ ...q, completedAt: null })), lastResetDate: today() }));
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
      const r = s.rewards.find((x) => x.id === rewardId);
      if (!r || s.coins < r.cost) return s;
      ok = true;
      const claim: ClaimedReward = {
        id: newId(),
        rewardId: r.id,
        title: r.title,
        cost: r.cost,
        claimedAt: new Date().toISOString(),
        shown: false,
      };
      return { ...s, coins: s.coins - r.cost, claimed: [claim, ...s.claimed] };
    });
    return ok;
  }, []);

  const markClaimShown = useCallback((claimId: string) => {
    setState((s) => ({
      ...s,
      claimed: s.claimed.map((c) => (c.id === claimId ? { ...c, shown: true } : c)),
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
      ready,
      completeOnboarding,
      completeQuest,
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
      ready,
      completeOnboarding,
      completeQuest,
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

export const avatarEmoji = (a: AvatarKind | null): string => {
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
