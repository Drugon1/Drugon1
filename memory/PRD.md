# Quest Quest — Gamified Chores RPG for Kids

## Overview
A mobile-first Expo React Native app that turns household chores into RPG quests. Kids pick an avatar (Knight / Wizard / Fairy), complete chores to earn XP & coins, level up with confetti, maintain daily streaks, and spend coins on real-world rewards parents define. Includes a shareable "Hero Card" PNG export for bragging rights.

## Tech Stack
- **Framework**: Expo Router (SDK 54) + React Native
- **Storage**: AsyncStorage via `@/src/utils/storage` (no backend)
- **State**: React Context (`GameProvider`)
- **Animations**: react-native-reanimated v4 (confetti, level-up, quest tap, XP bar, streak glow)
- **Navigation**: Expo Router with bottom tabs (Quests / Shop / Profile)
- **Capture & Share**: react-native-view-shot (native) + html2canvas (web), expo-sharing on native, Web Share API / `<a download>` fallback on web

## Key Features
### Kid Mode (default)
- **Onboarding**: pick avatar emoji + hero name on first launch
- **Dashboard**: avatar, name, LVL badge, animated XP bar (formula: `lvl × 100` XP per level), coin pill, **streak badge 🔥**
- **Quest Log**: chunky quest cards with title + XP/coin chips, tap to complete with scale animation + checkmark pop
- **Level Up Modal**: bouncy modal with 24-piece confetti rain on level up
- **Daily Streak**: first quest completion of the day bumps streak by 1 if yesterday counted, else resets to 1; tier visuals glow at 3 / 7 / 14 / 30 days
- **Reward Shop**: 2-column grid, Buy buttons (locked when not enough coins), "Show Mom/Dad" claimed section
- **Profile**: hero card, stats tiles, streak badge, entry to Parent Mode & Share Hero Card
- **Share Hero Card**: branded PNG with avatar, name, class, stats (level/coins/streak), XP bar, footer — opens native share sheet on iOS/Android or downloads PNG on web (Web Share API used when files supported)

### Parent Mode (PIN 1234)
- 4-digit PIN pad (re-tries supported)
- **Quests tab**: add/edit/delete quests with XP + coin rewards, manual reset all
- **Rewards tab**: add/edit/delete rewards with coin cost
- **Claims tab**: see purchased rewards, mark as "Given"

## Data Model (AsyncStorage key `rpg_chores_state_v1`)
```
{ onboarded, avatar, kidName, xp, coins, parentPin, lastResetDate,
  streakCount, lastStreakDate,
  quests[{id,title,xp,coins,completedAt}],
  rewards[{id,title,cost}],
  claimed[{id,rewardId,title,cost,claimedAt,shown}] }
```
Daily quest reset triggered on hydrate when `lastResetDate !== today`. Streak increments on first quest-completion per day.

## Default Seeds
5 sample quests (10–30 XP, 5–20 coins) and 4 sample rewards (30–100 coins).
