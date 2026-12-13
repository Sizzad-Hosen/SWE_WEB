# NCTB Kids System Design

## Document Purpose

This document defines the implemented system design for NCTB Kids. It explains what the system does, how browser requests reach Supabase, what each major operation returns, how local and cloud state interact, and which parts of the intended design are not yet implemented in this repository.

- **Design status:** Implemented system with documented gaps
- **Last reviewed:** 13 December 2026
- **Primary deployment:** Static Vite application with direct Supabase access
- **Backend model:** Supabase Backend as a Service

## System Summary

NCTB Kids is a browser based learning platform for Bangladeshi primary students in classes 1 through 3. Students browse published curriculum, complete interactive activities and quizzes, earn progress, and recover a child profile. Parents authenticate with email and password, link children, view learning reports, and create donation records. Administrators and content creators manage chapters, activities, and quizzes.

The browser normally communicates directly with Supabase. The `src/api` layer exposes REST shaped application methods, but `callEndpoint` uses the corresponding Supabase service whenever `EXPO_PUBLIC_API_BASE_URL` is empty. The checked in project contains no Express, Nest, Next API, Supabase Edge Function, or other custom HTTP server.

## Design Goals

- Let a child begin without creating an email and password account.
- Keep student, parent, and administrator sessions isolated on the same browser.
- Publish only approved curriculum to student views.
- Preserve student progress locally when the network or cloud save fails.
- Use database functions for sensitive multirow workflows.
- Let parent link requests and progress changes update without a full page refresh.
- Keep the frontend independent of a future custom REST service through a domain API facade.

## Design Boundaries

The system does not currently provide the following capabilities:

- A custom REST backend implementation for the `/api/v1` route catalogue
- Payment provider authorization, capture, or webhook processing
- A complete reproducible Supabase baseline schema in checked in migrations
- Server side rendering
- A dedicated telemetry, tracing, or application monitoring service

## System Actors

| Actor | Authentication | Main capabilities |
| --- | --- | --- |
| Student | Supabase anonymous session or local only profile | Select class and subject, read lessons, answer quizzes, save progress, recover a profile, approve or reject a parent link |
| Parent | Supabase email and password session | Register, sign in, reset password, request child links, view child reports, recover linked children, create donation records |
| Administrator | Supabase email and password plus `profiles.role = admin` | Manage curriculum and publish or archive content |
| Content creator | Supabase email and password plus `profiles.role = content_creator` | Manage curriculum subject to database authorization policies |
| Static host | No application identity | Serves the Vite bundle and rewrites application routes to `index.html` |
| Supabase | Managed service | Authenticates users, exposes PostgREST, executes PostgreSQL functions, enforces RLS, and sends realtime events |

## System Context

```mermaid
flowchart LR
    Student[Student]
    Parent[Parent]
    Staff[Admin or Content Creator]
    Browser[NCTB Kids Browser Application]
    StaticHost[Static Web Host]
    Supabase[Supabase Project]
    Email[Supabase Auth Email Service]

    Student --> Browser
    Parent --> Browser
    Staff --> Browser
    StaticHost -->|HTML JavaScript CSS and assets| Browser
    Browser -->|Auth PostgREST RPC and Realtime| Supabase
    Supabase -->|Password recovery email| Email
    Email -->|Recovery redirect| Browser
```

## Major Functional Areas

| Area | Primary entry points | Cloud data |
| --- | --- | --- |
| Student identity | `studentStore`, `studentApi`, `studentService` | `auth.users`, `students`, `student_access` |
| Parent identity | `AuthContext`, `authApi`, `authService` | `auth.users`, `profiles` |
| Curriculum | `curriculumApi`, `curriculumService` | `chapters`, `lesson_activities`, `quiz_questions`, `quiz_options` |
| Learning progress | `gamificationStore`, `lessonSessionStore`, `progressApi` | `activity_attempts`, `chapter_progress`, `students` |
| Parent linking | `parentApi`, `parentService`, `studentService` | `parent_link_requests`, `student_access`, `students` |
| Parent reporting | `parentService` | `student_access`, `students`, `get_student_report` RPC |
| Donations | `donationApi`, `donationService` | `donations` |
| Leaderboard | `leaderboardApi`, `leaderboardService` | Optional `leaderboard_profiles`, `students`, `chapter_progress` |
| Content administration | `adminApi`, `adminService` | Curriculum tables and `profiles` |

## Request Processing Model

### Transport Selection

All domain APIs call `callEndpoint(route, fallback, options)`.

```text
Domain API method
    |
    +-- EXPO_PUBLIC_API_BASE_URL has a value
    |      |
    |      +-- fetch JSON from API_BASE_URL + /api/v1 route
    |
    +-- EXPO_PUBLIC_API_BASE_URL is empty
           |
           +-- execute the supplied Supabase service fallback
```

The default documented deployment leaves `EXPO_PUBLIC_API_BASE_URL` empty. In that mode, the `/api/v1` value is a logical contract name and is not the network destination. Supabase JS instead calls the project's `/auth/v1`, `/rest/v1`, `/rest/v1/rpc`, and Realtime endpoints.

### Direct Supabase Request

A table query follows this lifecycle:

1. A screen, hook, context, or Zustand store calls a domain API method.
2. The domain API invokes its Supabase service fallback.
3. Supabase JS adds the public anon key and, when a client session exists, its JWT.
4. PostgREST applies filters and forwards the operation to PostgreSQL.
5. PostgreSQL evaluates row level security for the active `anon` or `authenticated` role and the JWT identity when one exists.
6. Supabase JS receives `{ data, error }`.
7. The service throws `Error(error.message)` on failure or maps `data` into the application response type.
8. The caller stores the response or shows an error to the user.

### Optional REST Request

When `EXPO_PUBLIC_API_BASE_URL` is configured, `apiRequest` sends JSON with `fetch`:

```http
Content-Type: application/json
Authorization: Bearer <token>  // only when options.auth is true and a token exists
```

Successful JSON is returned as the requested TypeScript type. A non-2xx response becomes `ApiError` with `message`, `status`, and the parsed response body. This path is an extension point, not a complete backend in the current repository. See [Known Design Gaps](#known-design-gaps).

### Curriculum Source Selection

`EXPO_PUBLIC_USE_REMOTE_CURRICULUM` controls the lesson source independently of student identity and progress storage.

- The release default is `true`. Chapter and lesson hooks require a configured Supabase project and show an error when the URL or anon key is missing. They do not silently fall back to bundled content.
- Setting it to `false` explicitly enables the curriculum stored in `src/features/learning/data/curriculum.ts`.

Therefore, local student identity and progress persistence do not by themselves guarantee offline lesson availability. A build intended for offline lessons must explicitly select local curriculum mode and include the necessary assets.

## Application Request and Response Catalogue

The paths below are logical frontend contracts. The final column names the operation used in direct Supabase mode.

### Parent Authentication

| Method and path | Request | Application response | Direct Supabase behavior |
| --- | --- | --- | --- |
| `POST /api/v1/auth/parent/login` | `{ email, password }` | `{ id, name, email }` | `signInWithPassword`, then select the matching `profiles` row and validate its role |
| `POST /api/v1/auth/parent/register` | `{ name, email, password }` | `{ user, requiresEmailConfirmation }` | `signUp` with `display_name` and `account_type` metadata |
| `POST /api/v1/auth/parent/logout` | None | No body required | `signOut` on the parent client |
| `GET /api/v1/auth/parent/me` | None | `ParentUser` or `null` | Read the persisted session, then load `profiles` |
| `POST /api/v1/auth/parent/forgot-password` | `{ email }` | No body required | Send a Supabase recovery email |
| `POST /api/v1/auth/parent/recovery-session` | `{ url }` | `ParentUser` | Extract recovery tokens and call `setSession` |
| `POST /api/v1/auth/parent/reset-password` | `{ password }` | `ParentUser` | `updateUser` for the active recovery session |

### Student Identity

| Method and path | Request | Application response | Direct Supabase behavior |
| --- | --- | --- | --- |
| `POST /api/v1/students` | `{ classLevel, nickname }` | `StudentRow` | Ensure anonymous auth, then call `create_student_profile` |
| `POST /api/v1/students/restore` | `{ studentCode, recoveryCode }` | `StudentRow` | Call `restore_student_by_recovery_code`, then read `students` |
| `GET /api/v1/students/me` | `studentId` query value | `StudentRow` or `null` | Select the student by ID |
| `GET /api/v1/students/me/recovery-progress` | `studentId` and `classLevel` query values | Computed progress snapshot | Read `chapter_progress` and published `chapters`, then derive totals, badges, and unlocks |
| `GET /api/v1/students/me/parent-link` | `studentId` query value | Boolean | Check for a parent row in `student_access` |
| `GET /api/v1/students/me/parent-link/pending` | `studentId` query value | Pending request or `null` | Read the newest unexpired `parent_link_requests` row |
| `POST /api/v1/students/me/parent-link/respond` | `{ requestId, accept }` | RPC result | Call `respond_parent_link` |
| `PATCH /api/v1/students/me/profile` | `{ studentId, display_name?, avatar_key?, class_level? }` | Updated `StudentRow` or `null` | Update the authorized `students` row |
| `POST /api/v1/students/me/sign-out` | None | No body required | Sign out the anonymous student session |

### Curriculum

| Method and path | Request | Application response | Direct Supabase behavior |
| --- | --- | --- | --- |
| `GET /api/v1/classes/:classId/subjects/:subjectSlug/chapters` | Path values | `ChapterListItem[]` | Read published chapters and retain chapters with at least one published activity |
| `GET /api/v1/classes/:classId/subjects/:subjectSlug/lessons/:lessonId` | Path values and optional `includeDrafts` | Complete chapter or `null` | Read a chapter, activities, questions, and options |
| `GET /api/v1/lessons/:chapterId` | Chapter ID and optional `includeDrafts` | Complete chapter or `null` | Same chapter loader when class and subject cannot be inferred |

### Progress and Leaderboard

| Method and path | Request | Application response | Direct Supabase behavior |
| --- | --- | --- | --- |
| `POST /api/v1/progress/chapters/complete` | `{ studentId, chapterId }` | `complete_chapter` RPC result | Synchronize quiz attempts, then call `complete_chapter` |
| `POST /api/v1/progress/sync` | Full local progress snapshot | `{ success, message? }` | REST only helper; no direct Supabase fallback in this method |
| `GET /api/v1/progress/me` | None | `{ success, progress }` | REST only helper; normal cloud restore uses student service queries instead |
| `GET /api/v1/leaderboard?limit=30` | Limit query value | `{ entries, mode }` | Prefer `leaderboard_profiles`; otherwise combine current student, linked children, and benchmark rows |

### Parent Portal and Donations

| Method and path | Request | Application response | Direct Supabase behavior |
| --- | --- | --- | --- |
| `POST /api/v1/parent/link-requests` | `{ studentCode, childName }` | UUID returned by the RPC | Call `request_parent_link_with_name`; it returns a request ID for a pending link or the student ID when the parent is already linked |
| `GET /api/v1/parent/link-requests` | None | `ParentLinkRequest[]` | Read the parent's latest ten link requests |
| `GET /api/v1/parent/children` | None | `ParentChild[]` | Read linked student IDs and students, then call `get_student_report` once per child |
| `POST /api/v1/parent/children/recover` | `{ studentId, newChildUserId }` | Student UUID | Call `recover_linked_child` |
| `GET /api/v1/donations/me` | None | `DonationRecord[]` | Read the parent's latest twenty donation rows |
| `POST /api/v1/donations` | `{ amountBdt, paymentMethod }` | `DonationRecord` | Insert a `pending` donation row and return it |

### Administration

| Method and path | Request | Application response | Direct Supabase behavior |
| --- | --- | --- | --- |
| `POST /api/v1/admin/login` | `{ email, password }` | `AdminUser` | Sign in, load `profiles`, and require `admin` or `content_creator` |
| `GET /api/v1/admin/me` | None | `AdminUser` or `null` | Read the persisted admin session and profile |
| `POST /api/v1/admin/logout` | None | No body required | Sign out the admin client |
| `GET /api/v1/admin/chapters` | None | `AdminChapter[]` | Read chapters and activity counts |
| `POST /api/v1/admin/chapters` | New chapter input | No body required | Insert `chapters` |
| `PUT /api/v1/admin/chapters/:id` | Existing chapter input | No body required | Update `chapters` |
| `PATCH /api/v1/admin/chapters/:id/status` | `{ status }` | No body required | Update chapter publication status |
| `GET or POST /api/v1/admin/chapters/:id/activities` | Chapter ID or activity input | Activities or no body | Read or insert `lesson_activities` |
| `PUT or DELETE /api/v1/admin/activities/:id` | Activity input or none | No body required | Update or delete the activity |
| `PATCH /api/v1/admin/activities/:id/status` | `{ status }` | No body required | Update activity publication status |
| `GET or POST /api/v1/admin/chapters/:id/quizzes` | Chapter ID or question input | Questions or no body | Read questions or insert question and options |
| `PUT or DELETE /api/v1/admin/quizzes/:id` | Question input or none | No body required | Replace question data and options or delete both |
| `PATCH /api/v1/admin/quizzes/:id/status` | `{ status }` | No body required | Update question publication status |

## Core Workflows

### Student Setup

1. The application restores cached student, gamification, and lesson session state.
2. If no student exists and Supabase is configured, the store obtains or creates an anonymous auth session.
3. The store checks whether the anonymous user already controls a student through `student_access`.
4. If no student exists, `create_student_profile` creates one and returns its recovery information.
5. The browser caches the mapped student under `nctb_student_v2`.
6. The application requires the user to acknowledge the recovery code before opening the main learning interface.

When Supabase is not configured, the store creates a `local-*` student with a generated local code. Local students cannot use cloud recovery, parent linking, or cloud progress. They can access bundled lessons only when `EXPO_PUBLIC_USE_REMOTE_CURRICULUM=false`; the release default requires Supabase curriculum.

### Lesson Completion

1. The lesson player calculates a score, stars, and points.
2. Zustand records the completion locally and saves it in localStorage.
3. For a cloud student, the progress service loads published questions, quiz options, and existing attempts.
4. It submits missing attempts through `submit_quiz_answer`.
5. It calls `complete_chapter` for the student and chapter.
6. It refreshes the student and cloud progress.

If the cloud operation fails, the screen warns the user but retains local progress.

### Parent Link

1. A signed in parent submits a student code and requested child name.
2. `request_parent_link_with_name` validates the request. When the parent is already linked, it updates the child's display name and returns the student ID. Otherwise it creates or refreshes a pending row and returns the request ID.
3. For a pending link, a Realtime subscription notifies the student's browser about changes for that student.
4. The student reads the newest unexpired pending request.
5. The student calls `respond_parent_link` with an approval decision.
6. The database is expected to create parent access when approved. A checked in trigger applies the requested child display name after approval.
7. A parent side Realtime subscription refreshes the dashboard.

### Parent Child Recovery

1. The new device creates or resumes an anonymous student session.
2. The signed in parent selects an already linked child.
3. `recover_linked_child` verifies the parent access row.
4. The function moves child device access to the user created by the student client without removing parent access. The application creates that user anonymously, although the checked in SQL does not verify the target identity type.
5. The browser downloads the student and reconstructed cloud progress.

## Local State and Cloud State

| State | Browser key | Cloud source | Merge behavior |
| --- | --- | --- | --- |
| Student profile | `nctb_student_v2` | `students` and `student_access` | Cached data renders first; cloud data refreshes it when available |
| Gamification | `nctb_kids_local_progress_v1` | `chapter_progress` and student points | Completion maps and badges are unioned; larger star values are retained |
| Lesson session | `nctb_kids_lesson_sessions_v1` | No equivalent full session record | Local step and attempt counts support resume and later attempt synchronization |
| Student auth | Supabase default project storage key | Supabase Auth | Anonymous session persists when configured |
| Parent auth | `shishu-shikha-parent-auth-v1` | Supabase Auth | Independent of student and admin sessions |
| Admin auth | `nctb-kids-admin-auth-v1` | Supabase Auth | Independent of student and parent sessions |

## Security Design

### Trust Boundaries

- The browser and all of its localStorage values are untrusted.
- The public Supabase anon key identifies the project but does not grant administrative authority.
- Supabase Auth validates credentials and issues JWTs.
- PostgreSQL RLS and authorized database functions must enforce every data access decision.
- Frontend role checks improve navigation and error handling but are not security controls by themselves.

### Implemented Controls

- Student, parent, and admin auth sessions use different storage keys.
- Published curriculum tables have RLS enabled and checked in policies limit public reads to published content.
- Several sensitive functions use `SECURITY DEFINER` with an empty search path.
- Recovery functions check `auth.uid()` and expected access rows. The older `request_parent_link` also rejects anonymous users and validates the parent role; the newer named request function needs the same checks.
- Execute privileges for checked in recovery and parent link functions are revoked from public users and granted to authenticated users.
- The frontend uses the public anon key and does not contain a Supabase service role key.

### Controls That Must Be Verified in Supabase

- RLS for `profiles`, `students`, `student_access`, `parent_link_requests`, `chapter_progress`, `activity_attempts`, `donations`, and administrative writes
- Authorization inside RPCs whose definitions are not checked in
- Realtime publication and policies for link and progress tables
- Staff role assignment and privilege escalation prevention

## Availability and Failure Behavior

| Failure | Current behavior |
| --- | --- |
| Supabase is not configured | Cached identity and progress can persist, but the default remote curriculum mode shows a configuration error; bundled lessons require `EXPO_PUBLIC_USE_REMOTE_CURRICULUM=false` |
| Initial cloud refresh fails with a cached student | The application keeps the cached profile and logs a warning |
| Chapter cloud save fails | Local progress remains; the user receives a warning |
| Parent or admin session is absent | Protected service methods return no data or throw a login required error |
| A PostgREST or RPC call fails | The service throws the Supabase message; the caller handles it with UI state or an alert |
| Optional REST response is non-2xx | `ApiError` includes HTTP status and parsed response data |
| `leaderboard_profiles` is unavailable | The leaderboard combines current student, linked children, and fixed benchmark rows |

## Performance and Scale

### Existing Measures

- Independent curriculum queries run in parallel where possible.
- Chapter lists and activities use indexed filter candidates such as class, subject, status, and chapter ID.
- Leaderboard and history queries use explicit limits.
- Realtime subscriptions are filtered by student or parent ID.
- Static assets and application code can be cached by the web host or CDN.

### Scale Risks

- `getChildren` calls `get_student_report` once per child, which creates an N plus 1 RPC pattern.
- Admin chapter listing loads every chapter and every activity status to calculate counts in the browser.
- Curriculum chapter loading uses separate chapter, activity, question, and option requests.
- The optional leaderboard fallback includes hardcoded benchmark peers and is not a complete global ranking system.
- No checked in rate limits, abuse controls, or application level request budgets exist.

### Recommended Scale Improvements

- Return parent children and reports from one authorized set returning RPC.
- Expose chapter activity counts through a view or aggregate query.
- Add pagination to admin lists and large leaderboard datasets.
- Add an authorized chapter bundle RPC or view if request latency becomes significant.
- Track database query latency and RPC error rates before optimizing further.

## Deployment Design

The production build is a static bundle in `dist/web`. Vercel or another static host serves the files and rewrites unknown paths to `index.html`. The browser then communicates with the existing Supabase project.

Required public build variables are:

```text
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
EXPO_PUBLIC_USE_REMOTE_CURRICULUM=true
EXPO_PUBLIC_PRIVACY_POLICY_URL
EXPO_PUBLIC_ACCOUNT_DELETION_URL
EXPO_PUBLIC_PASSWORD_RESET_REDIRECT_URL
EXPO_PUBLIC_API_BASE_URL=
```

The production origin and preview origins must be registered as allowed Supabase Auth redirect URLs.

## Observability and Operations

The application currently uses console warnings and errors. It has no structured event schema, correlation ID, central log collection, alerting, or performance tracing.

Recommended operational signals are:

- Authentication success and failure counts by role without logging credentials or tokens
- PostgREST and RPC error rates by operation
- Chapter completion cloud save latency and failure rate
- Parent link request and approval counts
- Password recovery failures
- Realtime subscription state and reconnect count
- Donation record creation count by status without exposing payment identifiers

The checked in `supabase/release_security_audit.sql` should be part of the release checklist. Its output should be reviewed rather than treated as a pass or fail test by itself.

## Verification Strategy

| Test level | Required coverage |
| --- | --- |
| Type checking | TypeScript compiler passes with no emitted files |
| Unit tests | Data mapping, score and badge derivation, URL parsing, API error parsing, and local cloud merge rules |
| Integration tests | Supabase Auth, RLS for each role, every RPC, parent linking, recovery, donation inserts, and admin CRUD |
| Realtime tests | Student and parent subscriptions receive only authorized rows and recover after reconnect |
| End to end tests | Student setup, lesson completion, recovery, parent link approval, parent reporting, and admin publication |
| Release database checks | Migration application, RLS audit, grants, function search paths, and recovery rollback plan |

No automated test framework is configured in the current `package.json`; `npm run typecheck` and the production build are the available code verification commands.

## Known Design Gaps

1. **The base database schema is missing.** Checked in SQL alters existing tables and defines a subset of functions, policies, triggers, and indexes. It does not create all tables, enums, foreign keys, or core RPCs from an empty Supabase project.
2. **Several RPC definitions are external.** `create_student_profile`, `respond_parent_link`, `get_student_report`, `submit_quiz_answer`, and `complete_chapter` are called by the application but are not defined in this repository.
3. **The named parent link function has a privilege gap.** `request_parent_link_with_name` is executable by `authenticated` and checks only that `auth.uid()` exists. Supabase anonymous users are also authenticated identities, so the function should reject anonymous callers and require a parent or admin profile as the older function does.
4. **The optional REST backend is incomplete.** No server handlers exist. Parent or admin login does not store a token in `tokenStorage`, several protected domain calls do not set `auth: true`, and Realtime still connects directly to Supabase.
5. **Quiz answers are delivered to the browser.** Student curriculum queries include `quiz_options.is_correct`, so a user can inspect the response and identify correct answers.
6. **Donation records are not payment transactions.** The code inserts a `pending` database record but has no payment provider API, verification callback, or reconciliation process.
7. **Administrative authorization cannot be proven from this repository.** Client role checks exist, but the complete RLS policies and staff assignment DDL are missing.
8. **The security audit list is incomplete.** The audit script does not include every newer recovery, quiz, and named parent link function referenced by current code and migrations.
9. **Expired named link requests can block a new request.** The named function ignores expired pending rows but does not mark them expired before inserting. The partial unique index still treats that row as pending, so the insert can fail until the stale status is changed.

## Recommended Implementation Order

1. Export or author a complete idempotent baseline schema with enums, tables, keys, constraints, RLS policies, grants, triggers, and every RPC.
2. Add Supabase integration tests that run with student, parent, content creator, and admin identities.
3. Decide whether direct Supabase is the permanent architecture. If it is, remove or narrow the incomplete REST switch. If a custom API is required, implement its server, token exchange, authorization, and contract tests.
4. Move quiz answer verification to an authorized RPC that does not expose `is_correct` before submission.
5. Integrate a real payment provider or rename donations as pledges until payment verification exists.
6. Add structured error reporting and operational metrics.

## Implementation References

- [`src/api/client.ts`](../src/api/client.ts) contains transport selection and HTTP response handling.
- [`src/api/endpoints.ts`](../src/api/endpoints.ts) contains the logical API route catalogue.
- [`src/features/student/services/studentService.ts`](../src/features/student/services/studentService.ts) implements student auth, recovery, access, and profile queries.
- [`src/features/auth/services/authService.ts`](../src/features/auth/services/authService.ts) implements parent authentication and recovery.
- [`src/features/learning/services/curriculumService.ts`](../src/features/learning/services/curriculumService.ts) implements published curriculum reads.
- [`src/features/learning/services/progressService.ts`](../src/features/learning/services/progressService.ts) implements quiz and chapter completion synchronization.
- [`src/features/parent/services/parentService.ts`](../src/features/parent/services/parentService.ts) implements parent linking, reports, and child recovery.
- [`src/features/admin/services/adminService.ts`](../src/features/admin/services/adminService.ts) implements content administration.
- [`supabase/migrations`](../supabase/migrations) contains the checked in database changes.
