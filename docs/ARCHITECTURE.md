# NCTB Kids Architecture Design

## Architecture Summary

NCTB Kids uses a static single page application and a managed Supabase backend. React runs the user interface in the browser. Zustand and React Context coordinate client state. A domain API facade separates screens from transport details. In the default deployment, domain services use Supabase JS for authentication, PostgREST queries, PostgreSQL functions, and Realtime subscriptions.

There is no custom application server in this repository. The REST shaped `/api/v1` catalogue is an optional boundary for a future or separately deployed backend.

## Architecture Characteristics

| Characteristic | Implemented approach |
| --- | --- |
| Application style | Browser single page application |
| UI runtime | React 19 and TypeScript |
| Build and delivery | Vite static bundle served by a CDN or static host |
| Client state | Zustand stores and React Context |
| Local persistence | Browser localStorage through an async adapter |
| Backend | Supabase Auth, PostgREST, PostgreSQL, RPC, RLS, and Realtime |
| Authentication | Anonymous student identity and email password parent and staff identities |
| Data access | Direct Supabase by default, optional external REST transport |
| Offline behavior | Local student and progress persistence with best effort cloud synchronization |

## Architecture Decisions

### Static Browser Application

The project builds into `dist/web` and can run on Vercel, Netlify, Cloudflare Pages, or another static host. This keeps deployment simple and places application execution in the browser. Supabase is the only required backend runtime in the default configuration.

**Consequence:** Every sensitive authorization decision must be enforced in Supabase. Hiding a screen or checking a role in JavaScript is not sufficient.

### Domain API Facade

Files under `src/api` expose methods such as `studentApi.createStudent`, `curriculumApi.getCurriculumChapter`, and `adminApi.saveActivity`. Screens and stores call these methods rather than importing transport clients directly.

Each method supplies:

- A logical `/api/v1` route
- Request method, body, and query information
- A direct Supabase fallback
- A TypeScript response type

**Consequence:** A custom REST backend can implement the same contract later, but the present REST path needs additional authentication and server work before it is production ready.

### Separate Supabase Clients by Role

Student, parent, and administrator operations use separate Supabase client instances. Parent and admin clients have explicit localStorage keys, while the student client uses the default project session storage.

**Consequence:** Signing out of one role does not overwrite the other role sessions on a shared browser. All clients still use the same public project URL and anon key.

### Anonymous Student Identity

A student receives a Supabase anonymous user when cloud services are configured. A `student_access` row connects that auth user to a student profile with `child_device` access.

**Consequence:** PostgreSQL policies and functions must distinguish an anonymous authenticated user from a permanent parent or staff user. Checking only that `auth.uid()` is non-null is insufficient for parent-only operations.

### Local First Progress

The browser saves the student profile, gamification snapshot, and in-progress lesson sessions before or independently of cloud confirmation. Cloud recovery reconstructs progress from `chapter_progress`, and boot logic merges local and cloud values.

**Consequence:** A network failure does not erase the child's latest local progress. The current merge policy favors unions and maximum values, so it does not provide general conflict resolution or deletion synchronization.

### Explicit Curriculum Source

The curriculum hooks use Supabase when `EXPO_PUBLIC_USE_REMOTE_CURRICULUM=true`, which is the release default. If Supabase is missing or a query fails, the hooks expose an error and an empty remote result. Bundled curriculum is used only when the flag is explicitly `false`.

**Consequence:** Local identity and progress storage are not a complete offline learning mode by themselves. An offline build must select local curriculum mode and package the required assets deliberately.

### RPC for Sensitive Workflows

Multirow or security-sensitive operations use PostgreSQL functions. Examples include profile creation, recovery, linking, quiz answer submission, chapter completion, and student reports.

**Consequence:** These functions are part of the application backend contract. Their DDL, grants, authorization checks, and transaction behavior must be version controlled and tested. Several definitions are currently absent from the repository.

## Logical Architecture

```mermaid
flowchart TB
    subgraph Users
        Student[Student]
        Parent[Parent]
        Staff[Admin or Content Creator]
    end

    subgraph Browser[Browser Runtime]
        UI[Screens and Components]
        Nav[Navigation and Route Gates]
        State[Auth Context and Zustand Stores]
        API[Domain API Facade]
        Services[Feature Services]
        Web[Browser Platform Adapters]
        Local[(localStorage)]

        UI --> Nav
        UI --> State
        State --> API
        UI --> API
        API --> Services
        State --> Local
        Web --> Local
    end

    subgraph Backend[Supabase Backend]
        Auth[Supabase Auth]
        REST[PostgREST]
        RPC[PostgreSQL RPC Functions]
        Realtime[Realtime Channels]
        DB[(PostgreSQL with RLS)]

        Auth --> DB
        REST --> DB
        RPC --> DB
        DB --> Realtime
    end

    OptionalAPI[Optional External REST API]
    StaticHost[Static Host or CDN]

    Student --> UI
    Parent --> UI
    Staff --> UI
    StaticHost --> Browser
    API -. API base URL configured .-> OptionalAPI
    Services --> Auth
    Services --> REST
    Services --> RPC
    Services <--> Realtime
```

## Layer Responsibilities

| Layer | Location | Responsibility | Must not be trusted for |
| --- | --- | --- | --- |
| Presentation | `src/features/*/screens`, `src/components` | Render state, collect input, show success and failure | Authorization |
| Navigation | `src/navigation`, `src/web/navigation.tsx` | Route stack, browser history, entry and recovery gates | Protecting backend data |
| State orchestration | `src/contexts`, feature stores and hooks | Session state, workflow coordination, cached data, cloud merge | Database constraints |
| Domain API | `src/api` | Stable operations, route names, request and response types, transport selection | Implementing server behavior by itself |
| Feature service | `src/features/*/services` | Translate domain operations into Supabase calls and map data | Replacing RLS or RPC authorization |
| Platform adapter | `src/web` | localStorage, browser navigation, speech, video, and DOM compatibility | Business rules |
| Supabase Auth | Managed service | Credential validation, anonymous identity, JWT issue and refresh | Application row authorization without RLS |
| PostgREST and RPC | Managed service and PostgreSQL | Data access, transactions, database functions | Client presentation logic |
| PostgreSQL | Supabase project | Durable data, constraints, RLS policies, triggers, indexes | Browser-only cached state |

## Frontend Entry and Navigation

The browser loads `index.html`, which starts `src/main.tsx` and renders `App`. `App` installs language and parent auth providers. Before the main navigator appears, it restores three local stores in parallel:

- Student profile
- Gamification progress
- Lesson sessions

The root navigator then selects one of four gates:

1. Password recovery
2. Student setup and recovery
3. Recovery code acknowledgement
4. Main application

The main application navigator contains student learning, leaderboard, progress, donation, settings, parent, and administrative screens.

## Transport Architecture

```mermaid
flowchart LR
    Caller[Screen Store Context or Hook]
    Domain[Domain API Method]
    Selector{API base URL configured}
    Fetch[apiRequest with fetch]
    Fallback[Supabase Service Fallback]
    RESTServer[External REST Server]
    Supabase[Supabase]

    Caller --> Domain --> Selector
    Selector -->|Yes| Fetch --> RESTServer
    Selector -->|No| Fallback --> Supabase
```

### REST Response Handling

`apiRequest` builds the URL, serializes the body as JSON, parses JSON or text based on `Content-Type`, and throws `ApiError` when `response.ok` is false. The error includes the HTTP status and response data.

### Supabase Response Handling

Supabase service methods receive `{ data, error }`. They throw a normal `Error` containing the Supabase message when `error` exists. Otherwise they map snake case database fields into the response used by the UI when necessary.

### Hybrid Behavior

Transport selection does not cover every operation. Auth state listeners, Realtime subscriptions, `ensureSession`, `findChildDeviceStudent`, and some helper checks always call Supabase. Progress upload and download helpers call REST directly and have no Supabase fallback. Therefore REST mode remains a hybrid architecture.

## Authentication and Session Architecture

```mermaid
flowchart TB
    subgraph BrowserStorage[Browser localStorage]
        StudentSession[Student Supabase session]
        ParentSession[shishu-shikha-parent-auth-v1]
        AdminSession[nctb-kids-admin-auth-v1]
    end

    StudentClient[Student Supabase Client]
    ParentClient[Parent Supabase Client]
    AdminClient[Admin Supabase Client]
    Auth[Supabase Auth]
    Profiles[(profiles)]
    Access[(student_access)]

    StudentClient <--> StudentSession
    ParentClient <--> ParentSession
    AdminClient <--> AdminSession
    StudentClient -->|Anonymous sign in| Auth
    ParentClient -->|Email and password| Auth
    AdminClient -->|Email and password| Auth
    StudentClient -->|Child device lookup| Access
    ParentClient -->|Parent role lookup| Profiles
    AdminClient -->|Admin or content creator lookup| Profiles
```

### Student Session

`ensureSession` returns the current student client user or calls `signInAnonymously`. Student creation then calls `create_student_profile`. The application associates the resulting student profile with the anonymous user through database behavior expected from that RPC.

Recovery screens also intend to use an anonymous student session. The checked in recovery SQL accepts an authenticated user ID but does not verify that the target identity is anonymous, so database policy and function tests must enforce the intended separation.

### Parent Session

Parent login calls `signInWithPassword` and then reads `profiles`. Only a `parent` or `admin` profile is accepted by the parent dashboard. Registration sends the display name and parent account type as auth metadata; a database trigger creates a permanent user's profile.

### Admin Session

Admin login uses a separate client and reads `profiles`. The frontend accepts `admin` and `content_creator`. Backend RLS must independently enforce the operations allowed for each role.

### Password Recovery

Supabase sends a recovery link to the configured redirect origin. `AuthContext` detects recovery tokens in the URL. The auth service calls `setSession`, and the reset screen updates the password with `updateUser`.

## Curriculum Read Sequence

```mermaid
sequenceDiagram
    actor Student
    participant Screen as Chapter Screen
    participant API as curriculumApi
    participant Service as curriculumService
    participant DB as Supabase PostgREST and PostgreSQL

    Student->>Screen: Select class and subject
    Screen->>API: getPublishedChapters classLevel subjectId
    API->>API: callEndpoint chooses transport
    API->>Service: Supabase fallback
    Service->>DB: Select published chapters
    DB-->>Service: Chapter rows allowed by RLS
    Service->>DB: Select published activities for chapter IDs
    DB-->>Service: Activity chapter IDs
    Service-->>API: Chapters with at least one activity
    API-->>Screen: ChapterListItem array
    Screen-->>Student: Render chapter path
```

A complete chapter request loads the chapter first. Activities and questions then load in parallel, followed by options for the returned question IDs. The service assembles a nested chapter object in the browser.

## Student Creation Sequence

```mermaid
sequenceDiagram
    actor Student
    participant Store as studentStore
    participant API as studentApi
    participant Auth as Supabase Auth
    participant RPC as create_student_profile
    participant Local as localStorage

    Student->>Store: Select class and continue
    Store->>API: ensureSession
    API->>Auth: getSession
    alt Existing anonymous session
        Auth-->>API: Current user
    else No session
        API->>Auth: signInAnonymously
        Auth-->>API: Anonymous user and session
    end
    Store->>API: findChildDeviceStudent userId
    alt Existing child access
        API-->>Store: Existing StudentRow
    else No child access
        Store->>API: createStudent classLevel
        API->>RPC: display name class level avatar key
        RPC-->>API: StudentRow with recovery code
        API-->>Store: StudentRow
    end
    Store->>Local: Save mapped student profile
    Store-->>Student: Show recovery backup gate
```

## Chapter Completion Sequence

```mermaid
sequenceDiagram
    actor Student
    participant Player as Lesson Player
    participant Local as Zustand and localStorage
    participant Progress as progressService
    participant DB as Supabase Database

    Student->>Player: Finish final activity
    Player->>Player: Calculate score stars and points
    Player->>Local: Save chapter completion
    alt Cloud student
        Player->>Progress: completeChapter studentId chapterId
        Progress->>DB: Load questions options and saved attempts
        loop Missing attempts
            Progress->>DB: submit_quiz_answer RPC
        end
        Progress->>DB: complete_chapter RPC
        DB-->>Progress: Completion result
        Progress-->>Player: Success
    else Local student
        Player-->>Student: Continue with local progress
    end
    alt Cloud error
        Player-->>Student: Warn that local progress was kept
    end
```

The database functions must validate that the active child user may act for the supplied student. The function definitions are not checked in, so this requirement must be verified in the deployed database.

## Parent Link Sequence

```mermaid
sequenceDiagram
    actor Parent
    actor Student
    participant ParentApp as Parent Dashboard
    participant ChildApp as Student Application
    participant DB as Supabase PostgreSQL
    participant RT as Supabase Realtime

    Parent->>ParentApp: Enter student code and child name
    ParentApp->>DB: request_parent_link_with_name RPC
    DB-->>ParentApp: Request UUID or existing student UUID
    DB-->>RT: parent_link_requests change
    RT-->>ChildApp: Filtered student notification
    ChildApp->>DB: Read pending request
    DB-->>ChildApp: Request details
    Student->>ChildApp: Approve or reject
    ChildApp->>DB: respond_parent_link RPC
    DB-->>RT: Request status change
    RT-->>ParentApp: Filtered parent notification
    ParentApp->>DB: Reload children requests and reports
    DB-->>ParentApp: Updated dashboard data
```

The current `request_parent_link_with_name` migration checks for a signed in user but does not repeat the older function's permanent-account and parent-role checks. Because anonymous users also use the authenticated database role, this function requires a security review.

When the parent already has access, the function updates the student's display name immediately and returns the student ID. The Realtime request and child approval steps apply only when a pending request is created or refreshed.

The function also ignores expired rows without first changing their `pending` status. Because the partial unique index covers every pending parent and student pair regardless of expiration time, an expired row can cause a new insert to fail with a uniqueness conflict.

## Admin Publication Sequence

```mermaid
sequenceDiagram
    actor Admin
    participant UI as Admin Screen
    participant API as adminApi
    participant Service as adminService
    participant Auth as Supabase Auth
    participant DB as Supabase PostgREST and PostgreSQL

    Admin->>UI: Sign in
    UI->>API: login email password
    API->>Service: Supabase fallback
    Service->>Auth: signInWithPassword
    Auth-->>Service: User and session
    Service->>DB: Select profiles row
    DB-->>Service: Admin or content creator role
    Service-->>UI: AdminUser
    Admin->>UI: Save and publish content
    UI->>API: save chapter activity or question
    API->>Service: Supabase fallback
    Service->>DB: Insert update or delete
    DB-->>Service: Success or RLS error
    Service-->>UI: Completion or error
```

Admin forms are not an authorization boundary. Database policies must prevent a parent, anonymous student, or unauthorized content creator from performing the same PostgREST requests directly.

## Realtime Architecture

The system creates filtered `postgres_changes` channels for three use cases:

| Subscriber | Table | Filter | Result |
| --- | --- | --- | --- |
| Student browser | `parent_link_requests` | `student_id = current student` | Refresh the pending parent link modal |
| Parent browser | `parent_link_requests` | `parent_user_id = current parent` | Refresh requests and linked children |
| Student leaderboard | `chapter_progress` | `student_id = current student` | Reload leaderboard entries |

The database, Realtime publication, RLS, and channel authorization must prevent data leakage. The client filter improves efficiency but must not be the only access control.

## Local Persistence Architecture

The `src/web/async-storage.ts` adapter exposes an asynchronous interface over synchronous browser localStorage. Zustand stores explicitly serialize JSON snapshots.

```mermaid
flowchart LR
    AppBoot[Application Boot]
    StudentStore[Student Store]
    ProgressStore[Gamification Store]
    SessionStore[Lesson Session Store]
    Local[(localStorage)]
    Cloud[Supabase]

    AppBoot --> StudentStore
    AppBoot --> ProgressStore
    AppBoot --> SessionStore
    StudentStore <--> Local
    ProgressStore <--> Local
    SessionStore <--> Local
    StudentStore <--> Cloud
    ProgressStore <--> Cloud
```

There is no encrypted browser storage. Recovery codes, student profile data, progress, and auth sessions may be present in localStorage. The application should use content security policy, dependency review, and XSS prevention because injected JavaScript could read these values.

The release default still loads chapters and lessons from Supabase. Local persistence preserves identity and progress, but bundled lesson content is selected only when `EXPO_PUBLIC_USE_REMOTE_CURRICULUM=false`.

## Deployment Architecture

```mermaid
flowchart LR
    Developer[Build Pipeline]
    Bundle[dist web Static Bundle]
    Host[Static Host or CDN]
    Browser[User Browser]
    SupabaseHTTPS[Supabase Auth PostgREST and RPC]
    SupabaseWS[Supabase Realtime WebSocket]
    Database[(PostgreSQL)]

    Developer -->|npm run build| Bundle
    Bundle --> Host
    Host -->|HTTPS assets and SPA fallback| Browser
    Browser -->|HTTPS| SupabaseHTTPS
    Browser <-->|WSS| SupabaseWS
    SupabaseHTTPS --> Database
    Database --> SupabaseWS
```

The static host must rewrite application routes to `index.html`. Supabase Auth must allow the production and preview redirect origins. No backend server from this repository is deployed alongside the static bundle.

## Dependency Rules

The intended dependency direction is:

```text
Screens and components
    -> contexts stores and hooks
    -> src/api domain modules
    -> feature services
    -> Supabase clients
```

Exceptions exist where feature services call stores for current student or gamification data, and where some helpers bypass the domain API. New work should prefer the direction above to keep UI code independent of Supabase details.

Recommended rules are:

- Screens do not call `.from`, `.rpc`, or Supabase Auth directly.
- Domain API return types describe application data, not raw SDK response wrappers.
- Services do not navigate or render alerts.
- RLS and RPC checks authorize data; the frontend only guides users.
- Cross-feature workflows live in a store, context, or dedicated coordinator rather than a visual component.
- New database functions and policies arrive in migrations in the same change as their application calls.

## Security Architecture

### Browser Trust Boundary

The user controls JavaScript execution, requests, localStorage, and route state. An attacker can call Supabase endpoints without using the application UI. Request bodies such as `studentId`, `status`, and `role` must be treated as untrusted.

### Supabase Trust Boundary

The backend trusts a validated Supabase JWT only for identity. RLS, grants, constraints, and function checks decide what that identity may do. `SECURITY DEFINER` functions must set a safe search path and verify authorization before reading or modifying rows.

### Public Curriculum

Checked in RLS policies allow anon and authenticated identities to select only published chapters, published activities whose chapter is published, published questions whose chapter is published, and options related to published questions and chapters.

### Staff Access

The admin service performs a frontend profile role check. This is useful for navigation but cannot secure the tables. Complete staff write policies are not included in the repository and must be verified in the connected project.

### Quiz Integrity

The curriculum service selects `quiz_options.is_correct` for browser grading and attempt reconstruction. Any user can inspect that response. If answer secrecy matters, an RPC should accept the selected option and return correctness without exposing all answer flags.

## Operational Architecture

Current operational support consists of browser console messages and a read-only SQL security audit. The system does not include centralized logs, traces, metrics, alerting, or automated database policy tests.

Recommended additions are:

- Frontend error reporting with release and route context
- RPC and PostgREST latency and error dashboards
- Auth failure and recovery monitoring without credentials or tokens
- Realtime connection health events
- Database migration and RLS integration tests in continuous integration
- An updated release audit that covers every exposed RPC

## Architecture Limitations

- The base schema and several RPC definitions are external to this repository.
- The optional REST path has no server implementation and incomplete token handling.
- REST mode is hybrid because several auth and Realtime operations always use Supabase.
- Progress REST sync helpers have no direct Supabase fallback and are not part of the normal recovery path.
- Local persistence is best effort and does not implement a durable outbox or background retry queue.
- Parent reporting performs one report RPC per linked child.
- Recovery functions do not prove that the new child device user is anonymous.
- An expired pending named link request can conflict with the unique pending-request index.
- The optional leaderboard relation falls back to a mix of real rows and fixed benchmark peers.
- Donation creation records intent but does not process or verify payment.
- Complete administrative RLS cannot be reviewed from the checked in SQL.

## Architecture References

- [`src/main.tsx`](../src/main.tsx) and [`src/app/App.tsx`](../src/app/App.tsx) define application boot.
- [`src/navigation/RootNavigator.tsx`](../src/navigation/RootNavigator.tsx) defines entry gates.
- [`src/api/client.ts`](../src/api/client.ts) defines transport selection and REST error handling.
- [`src/api/endpoints.ts`](../src/api/endpoints.ts) defines logical routes.
- [`src/config/supabase.ts`](../src/config/supabase.ts), [`parentSupabase.ts`](../src/config/parentSupabase.ts), and [`adminSupabase.ts`](../src/config/adminSupabase.ts) define session separation.
- [`src/features/student/store/studentStore.ts`](../src/features/student/store/studentStore.ts) coordinates local and cloud student state.
- [`src/features/learning/services/curriculumService.ts`](../src/features/learning/services/curriculumService.ts) composes curriculum data.
- [`src/features/learning/hooks/useChapterPath.ts`](../src/features/learning/hooks/useChapterPath.ts) and [`useCurriculumChapter.ts`](../src/features/learning/hooks/useCurriculumChapter.ts) select remote or bundled curriculum.
- [`src/features/learning/services/progressService.ts`](../src/features/learning/services/progressService.ts) synchronizes attempts and completion.
- [`src/features/parent/services/parentService.ts`](../src/features/parent/services/parentService.ts) implements the parent workflows.
- [`supabase/migrations`](../supabase/migrations) contains checked in backend changes.
