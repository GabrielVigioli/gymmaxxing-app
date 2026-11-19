# Gymmaxxing

A workout tracker for lifters, built with Expo and Supabase. Plan your routines, log every set at the gym, and see how your lifts, muscles and body change over time.

<p>
  <img src="docs/screenshots/home.png" width="200" alt="Home" />
  <img src="docs/screenshots/workout.png" width="200" alt="Workout in progress" />
  <img src="docs/screenshots/progress.png" width="200" alt="Progress calendar" />
  <img src="docs/screenshots/recovery.png" width="200" alt="Muscle recovery map" />
</p>
<p>
  <img src="docs/screenshots/workouts.png" width="200" alt="Workout routines" />
  <img src="docs/screenshots/guide.png" width="200" alt="Exercise guide" />
  <img src="docs/screenshots/muscles.png" width="200" alt="Weekly sets per muscle" />
  <img src="docs/screenshots/body.png" width="200" alt="Body weight" />
</p>
<p>
  <img src="docs/screenshots/records.png" width="200" alt="Personal records" />
  <img src="docs/screenshots/poses.png" width="200" alt="Progress photo poses" />
  <img src="docs/screenshots/profile.png" width="200" alt="Profile" />
</p>

## Features

- **Routines**: build workouts from an exercise catalog, reorder them, and get today's workout picked by muscle recovery.
- **Workout logging**: set-by-set logging with progression hints from your last session, warm-up sets, notes, exercise swaps and a rest timer that keeps running in the background.
- **Exercise guides**: muscle maps and setup and execution tips for every exercise.
- **Progress**: training calendar, weekly volume, weekly sets per muscle, body weight and measurements.
- **Personal records**: heaviest weight, estimated 1RM and volume per exercise, with a shareable card.
- **Muscle recovery**: a body map that estimates how recovered each muscle is from your recent sets.
- **Progress photos**: private photos with a pose guide so they are comparable over time.
- **AI review**: a coach-style review of your training by Claude, or a PDF report you can send to your own Claude account.
- **Friends**: follow friends, see their workouts and compete in challenges.
- **Exports**: CSV and PDF exports of your data.
- **Extras**: cardio with GPS, workout reminders, an Android home screen widget, offline-safe saving, metric and imperial units.
- **Languages**: English and Brazilian Portuguese.

## Stack

- [Expo](https://expo.dev) SDK 57, React Native 0.86, React 19 with the React Compiler
- [Expo Router](https://docs.expo.dev/router/introduction/) (file-based routes in `src/app`)
- [NativeWind](https://www.nativewind.dev) (Tailwind CSS for React Native)
- [Supabase](https://supabase.com): auth, Postgres with row-level security, storage and an Edge Function
- Jest for the pure logic in `src/utils`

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

### Optional: AI review

The AI review runs in the `ai-review` Edge Function and calls the Claude API:

```bash
npx supabase secrets set ANTHROPIC_API_KEY=your-key
npx supabase functions deploy ai-review
```

Without it, the rest of the app works, and users can still share the PDF report to their own Claude account.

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
