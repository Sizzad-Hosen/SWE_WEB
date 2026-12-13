# NCTB Kids Web

**NCTB Kids** is a React 19 + TypeScript + Vite web learning platform built for Bangladeshi primary school students (**Class 1 – Class 3**) following the National Curriculum and Textbook Board (NCTB) subjects (**Bangla**, **English**, and **Math**). It provides an interactive, gamified student learning experience alongside role-separated **Parent** and **Admin** portals powered by **Supabase**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Supabase & Backend Architecture](#supabase--backend-architecture)
- [Role Workflows & Logout](#role-workflows--logout)
- [Deployment](#deployment)

---

## Features

### Student Experience
- **Responsive Web App Shell**: Desktop top navigation bar with live XP, level, and streak indicators alongside a mobile-friendly bottom tab bar (`Subjects`, `Progress`, `Leaderboard`, `Donation`, `Settings`).
- **Class & Subject Browsing**: Switch across Class 1, Class 2, and Class 3 subjects with live published chapter counts from Supabase.
- **Interactive Lesson Player (`14` Activity Types)**:
  - **Stories & Audio**: Animated story snippets, character intros (`Mimi`), and Bangla/English text-to-speech playback (`AudioStoryActivity`).
  - **Visual & Video Lessons**: Textbook/image lessons (`ImageLessonActivity`) and HTML5 / YouTube embed video lessons (`VideoActivity`).
  - **Literacy & Matching**: Interactive letter recognition, flashcards, word building, tap cards, emoji/image pair matching, and picture choice.
  - **Drag Games & Interactive Puzzles (`8` Modes)**: Supports `equation`, `counting`, `ordering`, `missing_letter`, `missing_number`, `number_sequence`, `word_order`, and `numeric_answer`.
  - **Quizzes & Rewards**: Graded chapter quizzes with hints, instant feedback, XP rewards, streak tracking, achievement badges, and next-chapter progression.
- **Leaderboard & Progress**: Chapter completion history, earned badges, manual/automatic cloud progress sync (`chapter_progress`), and live class/family leaderboard rankings.
- **Profile Recovery & Switch**: Recovery-code backup, student profile editing, and clean student sign-out / profile switching.

### Parent Portal (Adult-Gated)
- Protected behind an adult verification gate (`AdultGateScreen`).
- Parent registration, sign-in, password reset/recovery, and dedicated logout.
- Link children to a parent account, view student learning reports (`get_student_report`), and recover linked child profiles.
- Community support / donations recorded directly to `public.donations` with parent donation history.

### Admin Content Studio
- Dedicated admin authentication (`AdminLoginScreen` / `AdminDashboardScreen`).
- Manage subjects, chapters, lesson activities (`AdminContentEditorScreen` including `puzzle` templates), and quiz questions/options (`AdminQuizEditorScreen`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **UI Framework** | React 19 (`19.1.0`) + TypeScript (`~5.9.2`) |
| **Build Tool & Dev Server** | Vite 7 (`^7.1.0`, `outDir: dist/web`, dev port `3000`) |
| **State Management** | Zustand 5 (`^5.0.14`) |
| **Backend & Auth** | Supabase (`@supabase/supabase-js` `^2.110.0`) — Auth, PostgreSQL, RPCs, RLS, Realtime |
| **Web Adapter Layer** | Custom browser shims in [`src/web/`](src/web/) (DOM layout primitives, `AlertHost` modals, history stack navigation, Web Speech API TTS, HTML5 + YouTube video, `localStorage` persistence) |

---

## Project Structure

```text
SWE_WEB/
├── App.tsx                       # Root application wrapper, providers, and AlertHost
├── index.html                    # Web entry HTML with Hind Siliguri & Plus Jakarta Sans fonts
├── vite.config.ts                # Vite configuration (host 0.0.0.0, port 3000, outDir dist/web)
├── package.json                  # Dependencies and npm scripts
├── .env.example                  # Environment variable template
├── supabase/
│   ├── migrations/               # Database migrations & RLS policies
│   └── release_security_audit.sql
└── src/
    ├── components/               # Shared UI components (WebAppShell, BottomNav, buttons, etc.)
    ├── config/                   # Env parsing & isolated Supabase clients (student, parent, admin)
    ├── contexts/                 # AuthContext (parent auth & password recovery URL handling)
    ├── navigation/               # RootNavigator (onboarding/recovery gate) & AppNavigator (main stack)
    ├── web/                      # Browser platform adapters (dom, navigation, video, speech, storage)
    └── features/
        ├── admin/                # Admin login, dashboard, lesson activity & quiz editors
        ├── auth/                 # Parent authentication screens & authService
        ├── donation/             # Adult-gated donation form, DB submission & history
        ├── gamification/         # XP, levels, streaks, and badge logic/store
        ├── leaderboard/          # Live & benchmark class/family leaderboard
        ├── learning/             # Subject selector, chapter path, lesson player & 14 activity widgets
        ├── parent/               # Adult gate, parent dashboard, child linking & reports
        ├── progress/             # Student analytics, badges gallery & chapter completion history
        ├── settings/             # Student profile editor, recovery code, cloud sync & role logouts
        └── student/              # Student setup, recovery flows, store & studentService
```

---

## Getting Started

### Prerequisites

- **Node.js** `18+` (Node 20+ recommended)
- **npm** `9+`
- Access to a **Supabase** project configured with the schemas in [`supabase/migrations/`](supabase/migrations/)

### Installation & Local Development

1. **Clone the repository and install dependencies:**

   ```bash
   git clone https://github.com/Sizzad-Hosen/SWE_WEB.git
   cd SWE_WEB
   npm install
   ```

2. **Configure environment variables:**

   Copy `.env.example` to `.env` and fill in your Supabase project values:

   ```bash
   cp .env.example .env
   ```

3. **Start the development server:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000` in your browser.

---

## Environment Variables

Vite loads both `VITE_*` and `EXPO_PUBLIC_*` prefixes (configured in `vite.config.ts`). See [`.env.example`](.env.example):

| Variable | Description | Default / Example |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase project URL | `https://YOUR_PROJECT.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase anonymous/publishable key *(never put `service_role` in frontend env)* | `YOUR_PUBLIC_ANON_KEY` |
| `EXPO_PUBLIC_USE_REMOTE_CURRICULUM` | Fetch published curriculum from Supabase (`true` recommended) | `true` |
| `EXPO_PUBLIC_PRIVACY_POLICY_URL` | Public privacy policy URL | `https://YOUR_PUBLIC_SITE/privacy` |
| `EXPO_PUBLIC_ACCOUNT_DELETION_URL` | Public account deletion instructions URL | `https://YOUR_PUBLIC_SITE/delete-account` |
| `EXPO_PUBLIC_PASSWORD_RESET_REDIRECT_URL` | Website origin registered in Supabase Auth redirect URLs for password reset callbacks | `http://localhost:3000` (local) / production origin |
| `EXPO_PUBLIC_API_BASE_URL` | Optional API base URL (leave blank if using direct Supabase client) | `""` |

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Vite development server on port `3000` |
| `npm run web` | Alias for `npm run dev` |
| `npm run typecheck` | Runs TypeScript compiler check (`tsc --noEmit`) |
| `npm run build` | Type-checks and builds production static bundle into `dist/web` |
| `npm run build:web` | Alias for `npm run build` |
| `npm run preview` | Previews the production build from `dist/web` locally |

---

## Supabase & Backend Architecture

The web app connects directly to the shared Supabase backend defined in [`supabase/migrations/`](supabase/migrations/):

- **Curriculum Tables**: `subjects`, `chapters`, `lesson_activities`, `quiz_questions`, and `quiz_options` (only `status = 'published'` content with at least one published activity is exposed to student views).
- **Student & Progress Tables**: `students` and `chapter_progress` track student code, display name, class level, points, chapter completion, scores, and recovery code (`restore_student_by_recovery_code`, `recover_linked_child`, `request_parent_link_with_name`).
- **Parent & Donations**: Parent accounts manage linked children (`get_student_report`) and record donations in `public.donations`.
- **Isolated Multi-Role Clients**: [`src/config/`](src/config/) configures separate browser `localStorage` session keys for Student, Parent, and Admin Supabase clients so signing into or out of one role never overwrites another role's session.

---

## Role Workflows & Logout

- **Student**: Signs in anonymously via student setup (`StudentSetupScreen`) or restores progress via recovery code / parent link. Can edit profile, sync progress, or log out / switch profiles from the desktop header or `Settings`.
- **Parent**: Accesses Parent Dashboard via Adult Gate (`Settings` -> Parent Dashboard or Donate -> Parent Login), links child accounts, reviews reports/donations, and signs out cleanly from the dashboard header or `Settings`.
- **Admin**: Accesses Content Studio via `AdminLogin`, edits chapters/activities/quizzes, and signs out from `AdminDashboard` or `Settings`.

---

## Deployment

Generate a static production bundle:

```bash
npm run build
```

Deploy the generated **`dist/web`** directory to any static host (Vercel, Netlify, Cloudflare Pages, Nginx, etc.) with SPA fallback routing configured to serve `index.html`, and add your deployed origin to **Supabase Authentication -> URL Configuration -> Redirect URLs**.
