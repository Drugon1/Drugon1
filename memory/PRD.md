# Quest Quest — Gamified Chores RPG for Kids

## Overview
A mobile-first Expo React Native app that turns household chores into RPG quests for **a whole family** of kids. Each kid picks an avatar (Knight / Wizard / Fairy), completes chores categorized by area (Hygiene / Bedroom / Kitchen / Learning / Pets / Outdoor / Chores / Other), earns XP & coins, levels up with confetti, maintains a daily streak, and spends coins on real-world rewards parents define. Includes a shareable "Hero Card" PNG export.

## Tech Stack
- **Framework**: Expo Router (SDK 54) + React Native
- **Storage**: AsyncStorage via `@/src/utils/storage` (no backend)
- **State**: React Context (`GameProvider`) with auto-migrate from legacy single-profile shape
- **Animations**: react-native-reanimated v4 (confetti, level-up, quest tap, XP bar, streak glow)
- **Navigation**: Expo Router bottom tabs (Quests / Shop / Profile) + Stack for onboarding/parent/share
- **Capture & Share**: react-native-view-shot (native) + html2canvas (web), expo-sharing on native, Web Share API / `<a download>` fallback on web

## Key Features
### Kid Mode (default)
- **Onboarding**: pick avatar emoji + hero name on first launch (creates the first kid)
- **Dashboard**: avatar, name, LVL badge, animated XP bar (formula: `lvl × 100`), coin pill, streak badge 🔥
- **Multi-kid switcher**: when there are 2+ kids, a chip row at the top of Quests and Profile lets you toggle the active kid — switching swaps the entire dashboard (XP/coins/streak/level/quest progress)
- **Quest Log**: each quest card shows a colored left border + category pill (icon + label), and XP/coin chips; tap to complete with scale animation + checkmark pop
- **Category filter row**: horizontal-scroll chips above the quest list (`All` + only the categories in use); tapping filters the list
- **Level Up Modal**: bouncy modal with 24-piece confetti rain on level up
- **Daily Streak**: increments on first quest completion of the day per-kid; resets if a day is skipped; tier glows at 3 / 7 / 14 / 30 days
- **Reward Shop**: 2-column grid; coin balance + Buy/Locked buttons reflect the active kid; "Show Mom/Dad" claimed section per kid
- **Share Hero Card**: branded PNG of the active kid (avatar/name/class/level/coins/streak/XP); native share sheet on iOS/Android, PNG download / Web Share on web

### Parent Mode (PIN 1234)
- 4-digit PIN pad (retry-safe)
- **Quests tab**: add/edit/delete quests with title + 8-category picker + XP + coins; manual reset all
- **Rewards tab**: add/edit/delete rewards with coin cost
- **Kids tab**: list all kids with their stats; Add Kid (name + avatar picker); Switch active kid; Delete (only when 2+ exist)
- **Claims tab**: aggregated view of all kids' purchased rewards (`kid name · cost · date`); Mark Given updates the right kid

## Data Model (AsyncStorage key `rpg_chores_state_v1`)
```ts
{
  onboarded: boolean,
  activeKidId: string | null,
  kids: [{
    id, name, avatar,           // identity
    xp, coins,                  // currency
    streakCount, lastStreakDate,
    questProgress: { [questId]: ISODate },  // per-kid completion (cleared on daily reset)
    claimed: [{...}]
  }],
  parentPin: "1234",
  lastResetDate: "YYYY-MM-DD",
  quests: [{ id, title, xp, coins, categoryId }],   // shared pool
  rewards: [{ id, title, cost }]
}
```
**Legacy migration** runs automatically on hydrate — old single-profile data (top-level `avatar/kidName/xp/coins/streakCount/lastStreakDate/claimed` + `quest.completedAt`) is converted into `kids[0]` with `questProgress` populated from the legacy `completedAt` fields.

## Categories
8 predefined: `hygiene 🦷 · bedroom 🛏 · kitchen 🍽 · learning 📚 · pets 🐕 · outdoor 🌳 · chores 🧹 · other ⭐`. Each has an accent color used for the left border on quest cards and the filter/category chips.

## Default Seeds
5 sample quests across bedroom/hygiene/kitchen/learning categories, 4 sample rewards (30–100 coins).
