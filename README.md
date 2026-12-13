# NCTB Kids Web

**NCTB Kids** is a React 19 + TypeScript + Vite web learning platform built for Bangladeshi primary school students (**Class 1 – Class 3**) following the National Curriculum and Textbook Board (NCTB) subjects (**Bangla**, **English**, and **Math**). It provides an interactive, gamified student learning experience alongside role-separated **Parent** and **Admin** portals powered by **Supabase**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Design Documentation](#design-documentation)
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
├── index.html                    # Web entry HTML with Hind Siliguri & Plus Jakarta Sans fonts
├── vite.config.ts                # Vite configuration (host 0.0.0.0, port 3000, outDir dist/web)
├── package.json                  # Dependencies and npm scripts
├── .env.example                  # Environment variable template
├── supabase/
│   ├── migrations/               # Database migrations & RLS policies
│   └── release_security_audit.sql
└── src/
    ├── app/                      # Root App shell, providers, language toggle, and splash restore
    ├── api/                      # Named frontend API endpoints and domain clients
    │   ├── endpoints.ts          # REST-style route catalog (`/api/v1/...`)
    │   ├── client.ts             # HTTP client used when `EXPO_PUBLIC_API_BASE_URL` is set
    │   ├── authApi.ts            # Parent login, register, recovery, logout
    │   ├── studentApi.ts         # Student create, restore, profile, parent-link
    │   ├── curriculumApi.ts      # Published chapters and lesson content
    │   ├── progressApi.ts        # Chapter completion and cloud progress sync
    │   ├── leaderboardApi.ts     # Class ranking
    │   ├── donationApi.ts        # Parent donation history and create
    │   ├── parentApi.ts          # Linked children and link requests
    │   └── adminApi.ts           # Admin login and content studio
    ├── components/               # Shared UI components (WebAppShell, BottomNav, LanguageToggle)
    ├── config/                   # Env parsing & isolated Supabase clients (student, parent, admin)
    ├── contexts/                 # AuthContext (parent auth & password recovery URL handling)
    ├── i18n/                     # Bangla/English language context and copy
    ├── navigation/               # RootNavigator (onboarding/recovery gate) & AppNavigator (main stack)
    ├── theme/                    # Colors, shadows, and responsive layout breakpoints
    ├── web/                      # Browser platform adapters (dom, navigation, video, speech, storage)
    ├── legacy/                   # Unused prototype screens kept for reference
    └── features/
        ├── admin/                # Admin login, dashboard, lesson activity & quiz editors
        ├── auth/                 # Parent authentication screens & Supabase auth adapter
        ├── donation/             # Adult-gated donation form, DB submission & history
        ├── gamification/         # XP, levels, streaks, and badge logic/store
        ├── leaderboard/          # Live & benchmark class/family leaderboard
        ├── learning/             # Subject selector, chapter path, lesson player & 14 activity widgets
        ├── parent/               # Adult gate, parent dashboard, child linking & reports
        ├── progress/             # Student analytics, badges gallery & chapter completion history
        ├── settings/             # Student profile editor, recovery code, cloud sync & role logouts
        └── student/              # Student setup, recovery flows, store & Supabase student adapter
```

---

## Design Documentation

The repository includes implementation-based design documentation:

- [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md) covers system scope, actors, request and response contracts, workflows, security, reliability, deployment, and known gaps.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) covers runtime layers, component boundaries, session architecture, sequence diagrams, trust boundaries, and deployment topology.
- [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) provides the application-observed database model, Mermaid ERD, entities, RPCs, indexes, RLS coverage, and schema gaps.

Start with [`docs/README.md`](docs/README.md) for the document set and evidence labels.

---

## Getting Started

### Prerequisites

- **Node.js** `18+` (Node 20+ recommended)
- **npm** `9+`
- Access to the existing **Supabase** project or an equivalent project with the base schema already installed; [`supabase/migrations/`](supabase/migrations/) contains patch migrations rather than a complete database bootstrap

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

## Frontend API Endpoints

Screens, hooks, and stores call [`src/api`](src/api/) instead of talking to transport details directly. The named routes live in [`src/api/endpoints.ts`](src/api/endpoints.ts).

| Area | Endpoint examples |
| --- | --- |
| Parent auth | `POST /api/v1/auth/parent/login`, `POST /api/v1/auth/parent/register`, `GET /api/v1/auth/parent/me` |
| Student | `POST /api/v1/students`, `POST /api/v1/students/restore`, `PATCH /api/v1/students/me/profile` |
| Curriculum | `GET /api/v1/classes/:classId/subjects/:subjectSlug/chapters`, `GET /api/v1/classes/:classId/subjects/:subjectSlug/lessons/:lessonId`, `GET /api/v1/lessons/:chapterId` |
| Progress | `POST /api/v1/progress/chapters/complete`, `GET /api/v1/progress/me`, `POST /api/v1/progress/sync` |
| Leaderboard | `GET /api/v1/leaderboard` |
| Donations | `GET /api/v1/donations/me`, `POST /api/v1/donations` |
| Parent portal | `GET /api/v1/parent/children`, `POST /api/v1/parent/link-requests` |
| Admin studio | `POST /api/v1/admin/login`, `GET /api/v1/admin/chapters`, `POST /api/v1/admin/chapters/:chapterId/activities` |

If `EXPO_PUBLIC_API_BASE_URL` is set, these routes are requested from that REST backend. If it is empty, the same endpoint names are fulfilled by the existing Supabase adapters, so the current deployment keeps working.

## Supabase & Backend Architecture

The web app connects through the frontend API layer to an existing shared Supabase project. The files in [`supabase/migrations/`](supabase/migrations/) patch that database but do not define every base table, enum, policy, or function from scratch:

- **Curriculum Tables**: `chapters`, `lesson_activities`, `quiz_questions`, and `quiz_options`; chapters carry a `subject_id` (only `status = 'published'` content with at least one published activity is exposed to student views).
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
