# Gymmaxxing

<p align="center">
  <img src="docs/screenshots/hero.png" alt="Gymmaxxing screens" />
</p>

<p align="center">
  A workout tracker for lifters, built with Expo and Supabase.<br />
  Plan your routines, log every set at the gym, and see how your lifts, muscles and body change over time.<br />
  An AI coach reviews each workout, gives tips between sets and tells you what to change.
</p>

<p align="center">
  <a href="https://github.com/GabrielVigioli/gymmaxxing-app/actions/workflows/ci.yml"><img src="https://github.com/GabrielVigioli/gymmaxxing-app/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=white" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/license-MIT-22c55e" alt="MIT license" />
</p>

## Tour

Click a section to open it.

<details open>
<summary><b>🏋️ Train</b></summary>
<br />

Build routines from an exercise catalog and let the app pick today's workout by muscle recovery. Log set by set with progression hints from your last session, warm-up sets, notes, exercise swaps and a rest timer that keeps running in the background. Every exercise has a muscle map and form tips. Home shows the lifts that stopped improving.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png" width="200" alt="Home" /><br /><sub>Home</sub></td>
    <td align="center"><img src="docs/screenshots/workout.png" width="200" alt="Workout in progress" /><br /><sub>Workout in progress</sub></td>
    <td align="center"><img src="docs/screenshots/guide.png" width="200" alt="Exercise guide" /><br /><sub>Exercise guide</sub></td>
    <td align="center"><img src="docs/screenshots/workouts.png" width="200" alt="Routines" /><br /><sub>Routines</sub></td>
  </tr>
</table>
</details>

<details open>
<summary><b>🧠 AI coach</b></summary>
<br />

The coach uses Claude and reads your own training data. After a workout it says what to do next time on each lift. During a set it gives one short tip, and it changes the tip when you rate the set or mark reps as assisted, cheated or partial. For a whole period it gives a score, the 3 changes that matter most and new weights you can apply to your routines with one tap. You can ask follow-up questions, and every answer has a button to report it.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/coach-live.png" width="200" alt="Tip during a set" /><br /><sub>Tip during a set</sub></td>
    <td align="center"><img src="docs/screenshots/flags.png" width="200" alt="Rate the set and mark reps" /><br /><sub>Rate the set and mark reps</sub></td>
    <td align="center"><img src="docs/screenshots/coach-session.png" width="200" alt="Review after a workout" /><br /><sub>Review after a workout</sub></td>
    <td align="center"><img src="docs/screenshots/coach.png" width="200" alt="Review of a period" /><br /><sub>Review of a period</sub></td>
  </tr>
</table>
</details>

<details>
<summary><b>📈 Track progress</b></summary>
<br />

A training calendar, weekly volume, weekly sets per muscle, body weight and body measurements.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/progress.png" width="200" alt="Calendar and volume" /><br /><sub>Calendar and volume</sub></td>
    <td align="center"><img src="docs/screenshots/muscles.png" width="200" alt="Sets per muscle" /><br /><sub>Sets per muscle</sub></td>
    <td align="center"><img src="docs/screenshots/body.png" width="200" alt="Body weight" /><br /><sub>Body weight</sub></td>
  </tr>
</table>
</details>

<details>
<summary><b>🏆 Records and recovery</b></summary>
<br />

Heaviest weight, estimated 1RM and volume for each lift, with a shareable card. A body map estimates how recovered each muscle is from your recent sets.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/records.png" width="200" alt="Personal records" /><br /><sub>Personal records</sub></td>
    <td align="center"><img src="docs/screenshots/recovery.png" width="200" alt="Muscle recovery" /><br /><sub>Muscle recovery</sub></td>
    <td align="center"><img src="docs/screenshots/profile.png" width="200" alt="Profile" /><br /><sub>Profile</sub></td>
  </tr>
</table>
</details>

<details>
<summary><b>📤 Share cards</b></summary>
<br />

Share a finished workout or a new personal record as an image card for stories. Pick a color or put your own photo behind it.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/share-workout.png" width="200" alt="Workout card" /><br /><sub>Workout card</sub></td>
    <td align="center"><img src="docs/screenshots/share-workout-blue.png" width="200" alt="Workout card, blue" /><br /><sub>Workout card, blue</sub></td>
    <td align="center"><img src="docs/screenshots/share-pr.png" width="200" alt="PR card, orange" /><br /><sub>PR card, orange</sub></td>
  </tr>
</table>
</details>

<details>
<summary><b>📸 Progress photos</b></summary>
<br />

Private progress photos with a pose guide, so photos stay comparable over time. You can send them to the coach, or share a PDF report of your training to your own Claude account.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/poses.png" width="200" alt="Pose guide" /><br /><sub>Pose guide</sub></td>
  </tr>
</table>
</details>

### Also included

| | |
| --- | --- |
| 👥 **Friends** | Follow friends, see their workouts and compete in challenges |
| 🏃 **Cardio** | Runs, walks and rides with GPS |
| 📄 **Exports** | CSV and PDF exports of your data |
| 🔔 **Reminders** | Workout reminders and an Android home screen widget |
| 🏷️ **Honest reps** | Mark the last reps of a set as assisted, cheated or partial, so progression only counts clean reps |
| ⏱️ **Rest timer** | Vibrates when rest starts, and the notification has +30 s and Skip buttons |
| 📶 **Offline-safe** | Finished workouts are kept and resent until they are saved |
| 🌎 **Languages** | English and Brazilian Portuguese, metric and imperial units |

## How it works

```mermaid
flowchart LR
  subgraph Phone["📱 App (Expo)"]
    UI["Screens<br/>src/app"] --> Lib["Data layer<br/>src/lib"]
    UI --> Utils["Pure logic<br/>src/utils"]
    UI <--> Active[("Workout in progress<br/>AsyncStorage")]
    Lib <--> Queue[("Unsent workouts<br/>retry queue")]
  end

  subgraph Supabase["☁️ Supabase"]
    Auth["Auth<br/>email + Google"]
    RPC["save_workout_session<br/>one transaction,<br/>idempotent on session id"]
    DB[("Postgres<br/>RLS on every table")]
    Storage[("Private bucket<br/>progress photos")]
    Fn["Edge Function<br/>ai-review (AI coach)"]
    Cron["pg_cron job<br/>challenges, friend alerts"]
  end

  Lib --> Auth
  Lib -->|finish workout| RPC --> DB
  Lib -->|queries| DB
  Lib -->|photos| Storage
  Lib -->|AI coach| Fn
  Fn --> Claude["Claude API"]
  Fn --> DB
  Cron --> DB
  Cron -->|pg_net| Push["Expo push service"] --> Phone
```

- **Logging a workout.** Every set is written to AsyncStorage as you go, so the workout survives the app being killed. The rest timer is stored as an end timestamp, with a local notification.
- **Finishing a workout.** The app sends the session, its exercises and its sets to the `save_workout_session` RPC, which saves them in one transaction. The session id is a UUID made on the phone, so a retry never creates a duplicate.
- **Offline.** If the save fails, the workout goes to a retry queue and is sent again when the app is back online.
- **Security.** Row-level security is enabled on every table, and users can only read and change their own rows. Friends' data is read through security-definer functions that check the friendship. Progress photos live in a private storage bucket. The Claude API key only exists inside the Edge Function.
- **Display.** The database stores names in English. Screens translate them at display time, so the same data works in both languages.

## Stack

- [Expo](https://expo.dev) SDK 58, React Native 0.88, React 19 with the React Compiler
- [Expo Router](https://docs.expo.dev/router/introduction/) (file-based routes in `src/app`)
- [NativeWind](https://www.nativewind.dev) (Tailwind CSS for React Native)
- [Supabase](https://supabase.com): auth, Postgres with row-level security, storage and an Edge Function
- Jest tests for the logic in `src/utils` and the data layer in `src/lib`
- GitHub Actions runs lint, type check and tests, and applies every migration to a fresh database, then runs SQL tests for row-level security between users and for safe workout saves (`supabase/tests/database.sql`)

## Getting started

### 1. Install

```bash
git clone https://github.com/GabrielVigioli/gymmaxxing-app.git
cd gymmaxxing-app
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run the SQL files in `supabase/migrations` in filename order (SQL editor, or `npx supabase db push` on a linked project).
3. To use Google sign-in, enable the Google provider in Authentication > Providers and add `gymmaxxing://auth-callback` to the redirect URLs.
4. Copy `.env.example` to `.env` and fill in your project URL and publishable key.

### 3. Run the app

The app uses native modules, so it needs a development build instead of Expo Go:

```bash
npx expo run:android   # or: npx expo run:ios
npm start              # starts Metro for the dev build
```

You can also build in the cloud with [EAS](https://docs.expo.dev/build/introduction/) using the profiles in `eas.json`.

### Optional: AI coach

The AI coach runs in the `ai-review` Edge Function and calls the Claude API:

```bash
npx supabase secrets set ANTHROPIC_API_KEY=your-key
npx supabase functions deploy ai-review
```

The coach is off for every account until you list who may use it (the API cost is yours). Set the user ids, or `*` to allow every account:

```bash
npx supabase secrets set AI_ALLOWED_USERS=user-id-1,user-id-2
# or: npx supabase secrets set 'AI_ALLOWED_USERS=*'
```

Without the key, the rest of the app works, and users can still share the PDF report to their own Claude account.

### Optional: push notifications

Friend and challenge notifications need Firebase Cloud Messaging credentials. See the [Expo push notification guide](https://docs.expo.dev/push-notifications/push-notifications-setup/).

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm test` | Run the Jest tests |
| `npm run lint` | Lint with ESLint |
| `npx tsc --noEmit` | Type check |

## Project structure

```
src/
  app/          screens and routes (Expo Router)
  components/   UI, grouped by screen
  lib/          Supabase data layer, one module per domain
  utils/        pure logic: progression, PRs, recovery, stats, units
  i18n/         English and Portuguese strings
  data/         exercise catalog and guides
supabase/
  migrations/   database schema, RLS policies and RPC functions
  functions/    the ai-review Edge Function
```

## License

[MIT](LICENSE) © Gabriel Vigioli

The license covers the code only. The name "Gymmaxxing", its logo and its icon are not part of it. If you publish a build of your own, give it another name and icon, a different package id and your own Supabase project.
