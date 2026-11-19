# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

- `npm start` — Expo dev server (`npm run android` / `ios` / `web` to target a platform). Uses `expo-dev-client`, so native features may need a dev build (`eas.json` has `development`, `preview`, `production` profiles).
- `npm run lint` — `expo lint`.
- Type check: `npx tsc --noEmit` (strict mode, `@/*` → `src/*`).
- `npm test` — Jest (`jest-expo` preset); tests sit next to the code as `*.test.ts(x)`, shared mocks in `src/test`.
- Database tests: `supabase/tests/database.sql` (RLS between users, `save_workout_session` retries and rollback). CI runs it on a fresh local Supabase.
- CI (`.github/workflows/ci.yml`) runs lint, tsc, Jest, applies every migration to a fresh database, checks RLS on every public table and runs the database tests.

Requires `.env` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

## Stack

Expo SDK 57 / React Native 0.86 / React 19, expo-router (file-based, in `src/app`), NativeWind v4 + Tailwind 3 (`className`, global styles in `src/global.css`), Supabase (auth + Postgres). Dark theme only (`DarkTheme` in root layout).

## Architecture

- **Routing** (`src/app`): `index.tsx` checks the Supabase session and redirects via `getPostLoginRoute()` (`lib/profile.ts`) to Login, Onboarding, PlanSetup or `(tabs)` (Home/Workout/Progress/Profile). Stack screens (`ExecuteWorkout`, `SessionDetail`, `PersonalRecords`, ...) are registered in `_layout.tsx`; `ExecuteWorkout`, `PlanSetup`, `Onboarding` disable swipe-back.
- **Data layer** (`src/lib`): thin modules per domain wrapping the typed Supabase client (`lib/supabase.ts`, types generated in `types/database.types.ts`). Rows are mapped to app types (`types/*`) in the lib module (e.g. `toWorkout` in `workouts.ts`). Pure computation lives in `src/utils` (progression, PRs, strength levels, recovery, weekly stats, unit conversion).
- **Schema** is managed by SQL files in `supabase/migrations`. Finishing a workout goes through the `save_workout_session` RPC (`lib/saveWorkoutSession.ts`): sessions, exercises and sets are saved in one transaction, and it is idempotent on `session.id` (a client-generated UUID), so retries do not duplicate. Keep client UUIDs stable across retries.
- **In-progress workout** is persisted to AsyncStorage (`lib/activeWorkout.ts`) so it survives app kills; rest timer state is stored as `restEndsAt` timestamp, with a local notification (`lib/restNotification.ts`).
- **Providers** (root layout): `I18nProvider` → `PreferencesProvider` (`lib/preferences.tsx`, e.g. units).
- **i18n** (`src/i18n`): two languages, `en` (default) and `pt-BR`. Strings are split by namespace in `i18n/ns/*.ts`, each exporting `{ en, "pt-BR" }`, merged in `en.ts` / `pt-BR.ts`; `Dictionary` type derives from `en`, so add every key to both languages. Components use `useI18n().t`; non-component code uses `tr()`. DB stores exercise/muscle names in English — translate at display time with `exerciseLabel()` / `muscleLabel()`, use `foldText()` for accent-insensitive search. Exercise catalog and guides: `src/data` (`exercises.ts`, `exerciseGuides.ts`, `exerciseGuidesPt.ts`, `exerciseNamesPt.ts`).
- **Components** are grouped by screen (`components/workout`, `execute`, `progress`, `profile`, `auth`).

## Conventions

- Code comments are written in Portuguese; keep new comments consistent with surrounding code.
- `src/utils/capacitacao.js` is an untracked scratch file, not part of the app.
