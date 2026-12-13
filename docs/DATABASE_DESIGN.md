# NCTB Kids Database Design

## Document Purpose

This document describes the database model required by the current NCTB Kids application. It includes the entities and relationships observed in TypeScript queries, checked in SQL functions, policies, triggers, grants, and indexes.

- **Model status:** Application observed model
- **Last reviewed:** 13 December 2026
- **Database platform:** Supabase PostgreSQL

## Schema Completeness

The repository does not contain a complete baseline schema. The `supabase/migrations` directory contains patch migrations, but it has no `CREATE TABLE`, `CREATE TYPE`, or `CREATE VIEW` statements. Several functions called by the application are also absent.

As a result:

- Entity names and selected columns are confirmed by application code or patch SQL.
- Some ID types, nullability rules, defaults, foreign keys, delete behavior, and constraints are inferred.
- The ERD is a design view of the data the application expects, not an authoritative export of the deployed Supabase project.
- A schema dump or complete baseline migration is required before this database can be reproduced from an empty project.

## Entity Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
        text email
        boolean is_anonymous
        json raw_user_meta_data
    }

    PROFILES {
        uuid id PK
        enum role
        text display_name
    }

    STUDENTS {
        uuid id PK
        text student_code
        text display_name
        int class_level
        text avatar_key
        int total_points
        text recovery_code UK
        timestamp created_at
        timestamp updated_at
    }

    STUDENT_ACCESS {
        uuid student_id FK
        uuid user_id FK
        enum access_type
        timestamp created_at
    }

    PARENT_LINK_REQUESTS {
        uuid id PK
        uuid student_id FK
        uuid parent_user_id FK
        text requested_display_name
        enum status
        timestamp expires_at
        timestamp created_at
        timestamp responded_at
    }

    CHAPTERS {
        string id PK
        int class_level
        text subject_id
        int chapter_number
        text title_bn
        text title_en
        text summary_bn
        text summary_en
        text cover_url
        enum status
    }

    LESSON_ACTIVITIES {
        string id PK
        string chapter_id FK
        int order_index
        enum activity_type
        text title_bn
        text title_en
        text instruction_bn
        text instruction_en
        jsonb payload
        enum status
    }

    QUIZ_QUESTIONS {
        string id PK
        string chapter_id FK
        string activity_id FK
        int order_index
        text question_bn
        text question_en
        text explanation_bn
        text explanation_en
        text image_url
        enum status
    }

    QUIZ_OPTIONS {
        string id PK
        string question_id FK
        int option_order
        text label_bn
        text label_en
        text image_url
        boolean is_correct
    }

    CHAPTER_PROGRESS {
        uuid student_id FK
        string chapter_id FK
        boolean completed
        int stars
        number best_score
        timestamp completed_at
        timestamp updated_at
    }

    ACTIVITY_ATTEMPTS {
        uuid student_id FK
        string question_id FK
        boolean is_correct
    }

    DONATIONS {
        uuid id PK
        uuid parent_user_id FK
        number amount_bdt
        text payment_method
        text status
        timestamp created_at
    }

    LEADERBOARD_PROFILES {
        string user_id
        text display_name
        int class_level
        int total_stars
        int weekly_stars
        int chapters_completed
        int badge_count
        timestamp last_updated
    }

    AUTH_USERS ||--o| PROFILES : "may have"
    AUTH_USERS ||--o{ STUDENT_ACCESS : "receives access"
    STUDENTS ||--o{ STUDENT_ACCESS : "grants access"
    AUTH_USERS ||--o{ PARENT_LINK_REQUESTS : "parent creates"
    STUDENTS ||--o{ PARENT_LINK_REQUESTS : "receives"
    STUDENTS ||--o{ CHAPTER_PROGRESS : "records"
    CHAPTERS ||--o{ CHAPTER_PROGRESS : "measures"
    CHAPTERS ||--o{ LESSON_ACTIVITIES : "contains"
    CHAPTERS ||--o{ QUIZ_QUESTIONS : "contains"
    LESSON_ACTIVITIES o|--o{ QUIZ_QUESTIONS : "optionally groups"
    QUIZ_QUESTIONS ||--o{ QUIZ_OPTIONS : "offers"
    STUDENTS ||--o{ ACTIVITY_ATTEMPTS : "makes"
    QUIZ_QUESTIONS ||--o{ ACTIVITY_ATTEMPTS : "receives"
    AUTH_USERS ||--o{ DONATIONS : "parent records"
```

`AUTH_USERS` represents Supabase managed `auth.users`. `LEADERBOARD_PROFILES` is optional and may be a table or view. It has no confirmed foreign key in this repository. `staff_assignments` appears in the security audit but has no observable columns or application queries, so it is not expanded in the ERD.

## Domain Model

### Identity and Access

#### auth users

Supabase Auth owns this table. The application observes these fields:

| Column | Observed type | Purpose | Confidence |
| --- | --- | --- | --- |
| `id` | UUID | Stable identity used by profiles, access, requests, and donations | Confirmed |
| `email` | Text nullable for anonymous users | Parent and staff sign in | Confirmed |
| `is_anonymous` | Boolean | Distinguishes anonymous students from permanent accounts | Confirmed |
| `raw_user_meta_data` | JSON | Carries display name and account type during parent registration | Confirmed |

Permanent users receive a profile through `handle_new_auth_user`. Anonymous child users intentionally do not receive a profile.

#### profiles

| Column | Observed type | Nullability | Purpose | Confidence |
| --- | --- | --- | --- | --- |
| `id` | UUID | Required | Expected one to one key to `auth.users.id` | Inferred relationship, confirmed use |
| `role` | `app_role` | Required | `parent`, `content_creator`, or `admin` | Confirmed |
| `display_name` | Text | Nullable | Parent or staff display name | Confirmed |

The parent service accepts `parent` and `admin`. The admin service accepts `admin` and `content_creator`. These frontend checks do not replace database authorization.

#### students

| Column | Observed type | Nullability | Purpose | Confidence |
| --- | --- | --- | --- | --- |
| `id` | UUID | Required | Student profile identifier | Confirmed through UUID RPC parameters |
| `student_code` | Text | Required | Shareable student identifier used for parent linking | Confirmed |
| `display_name` | Text | Required by application | Child nickname | Confirmed |
| `class_level` | Integer | Required | Current class, expected 1 through 3 | Confirmed; database check unknown |
| `avatar_key` | Text | Required by application | Avatar selection such as `tiger-1` | Confirmed |
| `total_points` | Integer | Required by application | Accumulated cloud points | Confirmed |
| `recovery_code` | Text | Required after migration | Child recovery credential | Confirmed |
| `created_at` | Timestamp | Unknown | Ordering and audit | Confirmed use |
| `updated_at` | Timestamp | Unknown | Profile and progress refresh timestamp | Confirmed use |

The recovery migration makes `recovery_code` non-null and creates a unique index on `upper(trim(recovery_code))`. The current design stores and compares the recovery code directly. A hashed recovery secret would reduce exposure if database read access is compromised.

#### student access

| Column | Observed type | Purpose | Confidence |
| --- | --- | --- | --- |
| `student_id` | UUID | References the controlled student | Confirmed |
| `user_id` | UUID | References `auth.users.id` | Confirmed |
| `access_type` | `student_access_type` | `child_device` or `parent` | Confirmed |
| `created_at` | Timestamp | Orders child device lookups | Confirmed use |

This is the central identity to student join table. The application passes anonymous student users into recovery flows, and parent linking is expected to add `parent` access without removing child device access. The checked in SQL accepts authenticated user IDs but does not verify that recovery targets are anonymous.

`recover_linked_child` removes other student access held by the new child user and removes older child device users for the selected student. `restore_student_by_recovery_code` removes other child device users for the selected student, but it does not remove child access that the current user may hold for another student. No checked in database constraint proves a single child profile per device identity.

#### parent link requests

| Column | Observed type | Nullability | Purpose | Confidence |
| --- | --- | --- | --- | --- |
| `id` | UUID | Required | Link request identifier | Confirmed |
| `student_id` | UUID | Required | Requested child | Confirmed |
| `parent_user_id` | UUID | Required | Requesting parent identity | Confirmed |
| `requested_display_name` | Text | Nullable | Name applied when an approved request changes status | Confirmed |
| `status` | `link_request_status` | Required | `pending`, `approved`, `rejected`, `cancelled`, or `expired` | Confirmed |
| `expires_at` | Timestamp | Required by application | Request expiration | Confirmed |
| `created_at` | Timestamp | Required by application | Display and ordering | Confirmed |
| `responded_at` | Timestamp | Nullable | Final response time | Confirmed |

A partial unique index allows only one `pending` row for a student and parent pair. The named request function refreshes an existing active request and extends it by seven days.

### Curriculum

#### chapters

| Column | Observed type | Nullability | Purpose |
| --- | --- | --- | --- |
| `id` | String identifier | Required | Chapter key used by local and remote curriculum |
| `class_level` | Integer | Required | Class 1 through 3 |
| `subject_id` | Text | Required | Subject slug such as Bangla, English, or Math |
| `chapter_number` | Integer | Required | Order within a class and subject |
| `title_bn` | Text | Required | Bangla title |
| `title_en` | Text | Nullable | English title |
| `summary_bn` | Text | Nullable | Bangla summary |
| `summary_en` | Text | Nullable | English summary |
| `cover_url` | Text | Nullable | Cover image location |
| `status` | Publication status | Required | `draft`, `published`, or `archived` |

The exact SQL type of content IDs is not available. They are represented as strings in the TypeScript model and may be text or UUID values in the deployed database.

#### lesson activities

| Column | Observed type | Nullability | Purpose |
| --- | --- | --- | --- |
| `id` | String identifier | Required | Activity key |
| `chapter_id` | String identifier | Required | Parent chapter |
| `order_index` | Integer | Required | Playback order |
| `activity_type` | Activity enum | Required | Selects the activity component and payload schema |
| `title_bn`, `title_en` | Text | Nullable | Bilingual title |
| `instruction_bn`, `instruction_en` | Text | Nullable | Bilingual instruction |
| `payload` | JSON or JSONB | Required | Type specific activity content |
| `status` | Publication status | Required | `draft`, `published`, or `archived` |

Supported activity types are:

```text
story_snippet  image_lesson  audio_lesson  video_lesson
flashcard      matching      multiple_choice  tap
snippet        letter        word_build    picture_choice
drag_game      puzzle
```

The TypeScript payload model includes a `schema_version` and type specific fields. PostgreSQL validation for payload shape is not visible in the repository.

#### quiz questions

| Column | Observed type | Nullability | Purpose |
| --- | --- | --- | --- |
| `id` | String identifier | Required | Question key |
| `chapter_id` | String identifier | Required | Parent chapter |
| `activity_id` | String identifier | Nullable | Optional lesson activity association |
| `order_index` | Integer | Required | Question order |
| `question_bn`, `question_en` | Text | Bangla required, English nullable | Bilingual prompt |
| `explanation_bn`, `explanation_en` | Text | Nullable | Bilingual feedback |
| `image_url` | Text | Nullable | Prompt image |
| `status` | Publication status | Required | `draft`, `published`, or `archived` |

#### quiz options

| Column | Observed type | Nullability | Purpose |
| --- | --- | --- | --- |
| `id` | String identifier | Required | Option key |
| `question_id` | String identifier | Required | Parent question |
| `option_order` | Integer | Required | Display order |
| `label_bn`, `label_en` | Text | Nullable in read model | Option text |
| `image_url` | Text | Nullable | Option image |
| `is_correct` | Boolean | Required | Correctness flag |

The student curriculum query selects `is_correct`. This supports browser-side grading but exposes correct answers to anyone inspecting the response.

### Progress

#### chapter progress

| Column | Observed type | Nullability | Purpose |
| --- | --- | --- | --- |
| `student_id` | UUID | Required | Student owner |
| `chapter_id` | String identifier | Required | Completed chapter |
| `completed` | Boolean | Required | Completion state |
| `stars` | Integer | Required by application | Earned stars |
| `best_score` | Number | Required by application | Best quiz score |
| `completed_at` | Timestamp | Nullable | First or latest completion time |
| `updated_at` | Timestamp | Required by application | Fallback completion and sync time |

The application expects a student and chapter pair to describe one progress aggregate, but a unique constraint is not visible in this repository.

#### activity attempts

| Column | Observed type | Purpose | Confidence |
| --- | --- | --- | --- |
| `student_id` | UUID | Student who answered | Confirmed |
| `question_id` | String identifier | Answered question | Confirmed |
| `is_correct` | Boolean | Stored result used to avoid duplicate correct submissions | Confirmed |

The `submit_quiz_answer` function likely stores option and attempt details, but its definition is absent. Additional columns must be taken from the deployed schema rather than inferred.

### Parent and Support Data

#### donations

| Column | Observed type | Purpose | Confidence |
| --- | --- | --- | --- |
| `id` | UUID or string | Donation record identifier | Confirmed use, exact type unknown |
| `parent_user_id` | UUID | Parent auth identity | Confirmed |
| `amount_bdt` | Number | Stated amount in Bangladeshi taka | Confirmed |
| `payment_method` | Text | `bKash`, `Nagad`, or `Rocket` | Confirmed |
| `status` | Text | New records use `pending` | Confirmed |
| `created_at` | Timestamp | History order | Confirmed |

These rows are donation intents or records. No provider transaction ID, signature, payment callback, settlement, or reconciliation model is implemented in this repository.

#### leaderboard profiles

This optional relation exposes:

```text
user_id, display_name, class_level, total_stars, weekly_stars,
chapters_completed, badge_count, last_updated
```

The code treats it as a queryable relation but falls back when the query errors. It may be a table or view. Its definition and refresh behavior are external.

#### staff assignments

`staff_assignments` appears only in the release security audit. No columns or application calls are checked in. It may support content creator authorization in the deployed project, but that relationship cannot be documented accurately until the schema is exported.

## Database Function Catalogue

### Functions Defined in This Repository

| Function | Purpose | Authorization behavior | Status |
| --- | --- | --- | --- |
| `handle_new_auth_user()` | Creates a `profiles` row for a new permanent auth user | Trigger function skips anonymous users; `SECURITY DEFINER` with empty search path | Current |
| `request_parent_link(text)` | Creates a parent link request from a student code | Rejects anonymous users, requires parent or admin profile, prevents duplicate active requests | Defined but not called by current frontend |
| `restore_student_by_recovery_code(text, text)` | Moves a student profile to the current application session | Requires `auth.uid`, validates both codes, replaces other child device access for the selected student; does not verify an anonymous caller | Current |
| `recover_linked_child(uuid, uuid)` | Moves child device access to a supplied auth user | Requires caller to hold parent access for the student and prevents using the parent ID as the child ID; does not verify an anonymous target | Current |
| `request_parent_link_with_name(text, text)` | Updates the name when already linked; otherwise creates or refreshes a link request with a requested child name | Requires `auth.uid`, validates name and student code, but does not verify permanent account or parent role | Current with security concern |
| `apply_approved_parent_child_name()` | Copies the requested name to the student after approval | Trigger runs after request status update | Current |

### Functions Referenced but Missing

| Function | Application expectation | Required authorization check |
| --- | --- | --- |
| `create_student_profile` | Create a student and child device access; return `StudentRow` | Caller is the new or existing anonymous child user; prevent ownership of unrelated profiles |
| `respond_parent_link` | Approve or reject a pending request | Caller controls the target student through `child_device`; request is pending and unexpired |
| `submit_quiz_answer` | Record a selected option and return or store correctness | Caller controls the student; option belongs to the question; question is available |
| `complete_chapter` | Aggregate chapter completion, stars, score, and points | Caller controls the student; chapter is valid; operation is idempotent |
| `get_student_report` | Return student, subject, progress, point, and star totals | Caller holds parent or authorized staff access to the student |

These function definitions, grants, and tests should be added to migrations. Without them, the repository cannot prove authorization or transactional behavior for core workflows.

## Trigger Catalogue

| Trigger | Event | Effect |
| --- | --- | --- |
| `on_auth_user_created` | After insert on `auth.users` | Calls `handle_new_auth_user`; creates profiles only for permanent users |
| `apply_approved_parent_child_name_trigger` | After update of `parent_link_requests.status` | Applies a non-empty requested name when status changes to `approved` |

## Index Catalogue

### Confirmed Indexes

| Index | Definition | Purpose |
| --- | --- | --- |
| `parent_link_one_pending_pair_idx` | Unique on `(student_id, parent_user_id)` where status is pending | Prevent duplicate pending requests for one parent and child |
| `student_access_user_type_idx` | `(user_id, access_type, student_id)` | Find a user's child or parent access efficiently |
| `parent_link_parent_status_idx` | `(parent_user_id, status, created_at desc)` | Parent dashboard request lookup |
| `parent_link_student_status_idx` | `(student_id, status, created_at desc)` | Student pending request lookup |
| `students_recovery_code_unique_idx` | Unique expression on `upper(trim(recovery_code))` | Case insensitive recovery code uniqueness |

### Recommended Indexes to Verify or Add

| Relation | Candidate index | Query supported |
| --- | --- | --- |
| `chapters` | `(class_level, subject_id, status, chapter_number)` | Published chapter path |
| `lesson_activities` | `(chapter_id, status, order_index)` | Chapter activity loading |
| `quiz_questions` | `(chapter_id, status, order_index)` | Chapter quiz loading |
| `quiz_options` | `(question_id, option_order)` | Option loading and ordering |
| `chapter_progress` | Unique `(student_id, chapter_id)` | Progress read and idempotent aggregate |
| `activity_attempts` | `(student_id, question_id)` | Existing attempt lookup |
| `donations` | `(parent_user_id, created_at desc)` | Parent donation history |

The deployed database may already contain these indexes. Verify with `pg_indexes` before adding duplicates.

## Row Level Security

### Policies Defined in This Repository

| Table | Operation | Roles | Rule |
| --- | --- | --- | --- |
| `chapters` | Select | `anon`, `authenticated` | Only `status = published` |
| `lesson_activities` | Select | `anon`, `authenticated` | Activity and parent chapter are published |
| `quiz_questions` | Select | `anon`, `authenticated` | Question and parent chapter are published |
| `quiz_options` | Select | `anon`, `authenticated` | Parent question and chapter are published |

### Policies Expected but Not Checked In

The release audit expects RLS and policies for these tables, but their policy DDL is absent:

```text
profiles
students
student_access
parent_link_requests
chapter_progress
activity_attempts
staff_assignments
donations
```

The absence of policy definitions in this repository does not prove that RLS is disabled in production. It means a reviewer cannot reproduce or verify the deployed authorization model from source control.

## Access Matrix

The matrix describes required behavior. Rows marked policy dependent require verification against the deployed RLS rules.

| Actor | Read | Write | RPC |
| --- | --- | --- | --- |
| Public or unauthenticated | Published curriculum | None | None expected |
| Anonymous student | Authorized student profile, access, progress, attempts, own pending link requests, published curriculum | Own profile and progress only through policies or functions | Create student, recover student, respond to link, submit answer, complete chapter |
| Parent | Own profile, own link requests and donations, linked students and reports, published curriculum | Own requests and donations; child changes only through approved functions | Request link, recover linked child, get linked student report |
| Content creator | Content allowed by staff assignment | Authorized curriculum content | Content specific functions if deployed |
| Admin | Administrative content and authorized operational data | Curriculum management according to policy | Administrative functions if deployed |

## Realtime Data

| Table | Subscriber filter | Consumer behavior |
| --- | --- | --- |
| `parent_link_requests` | `student_id = current student` | Reload the student's pending request |
| `parent_link_requests` | `parent_user_id = current parent` | Reload parent requests and children |
| `chapter_progress` | `student_id = current student` | Reload leaderboard data |

Realtime filters reduce event volume. RLS and Realtime authorization must still prevent a client from subscribing to another user's rows.

## Data Invariants

### Confirmed

- Recovery codes are non-null and unique after case and surrounding whitespace normalization.
- A parent and student pair has at most one row whose status is `pending`.
- Public curriculum reads return only published content connected to published chapters.
- A named child display name must contain 1 through 40 normalized characters.
- Parent linked recovery retains parent access while moving child device access.

### Required but Not Proven by Checked In DDL

- `profiles.id` references `auth.users.id` and is unique.
- `students.student_code` is unique after case and whitespace normalization.
- `student_access` rows reference valid users and students.
- One child device identity controls at most one student, and one student has the intended number of child device owners.
- Recovery targets are anonymous auth users rather than permanent parent or staff accounts.
- A chapter number is unique within a class and subject.
- Activity and question order values are unique within their parent.
- A question has at least two options and exactly one correct option.
- A student and chapter have one progress aggregate.
- Points, stars, scores, donation amounts, and class levels stay within valid ranges.
- Every administrative write is limited to an authorized staff identity.
- Every parent report and child recovery is limited to a linked parent.

## Security Findings

### Named Parent Link Authorization

`request_parent_link_with_name` is granted to the PostgreSQL `authenticated` role and checks only that `auth.uid()` is present. Supabase anonymous users also use the authenticated role. Unlike the older `request_parent_link`, the named version does not check `auth.users.is_anonymous` or require a `parent` or `admin` profile.

Recommended fix:

1. Reject callers whose auth user is anonymous.
2. Require a `profiles` row with the parent or admin role.
3. Retain the fixed empty search path and explicit execute grants.
4. Add integration tests using an anonymous JWT, parent JWT, content creator JWT, and admin JWT.

### Expired Parent Link Collision

`request_parent_link_with_name` searches only for a pending request whose `expires_at` is in the future. If an expired row remains `pending`, the function proceeds to insert a new row. The partial unique index still covers the expired row because it filters only on status, so the insert can fail.

Recommended fix:

1. Mark expired pending rows as `expired` before selecting or inserting.
2. Keep the unique pending pair index as the race condition guard.
3. Test the boundary immediately before and after `expires_at` and concurrent requests for the same pair.

### Recovery Target Identity

The recovery functions rely on the application to supply anonymous child identities. `restore_student_by_recovery_code` checks only the current `auth.uid()`. `recover_linked_child` prevents the parent ID from also being the new child ID, but it does not inspect `auth.users.is_anonymous` for the target.

Recommended fix:

1. Require an anonymous target user for `child_device` access, unless the product intentionally supports another identity type.
2. Apply the same rule through a function check, trigger, or constrained access-creation API.
3. Test permanent parent, staff, anonymous, and missing target users.

### Quiz Answer Exposure

Public curriculum policy allows quiz option reads, and the browser selects `is_correct`. Move correctness evaluation into an authorized function if answer secrecy or assessment integrity matters.

### Missing Administrative Policies

The admin client checks `profiles.role`, but a client check cannot prevent direct PostgREST writes. Verify or add RLS write policies for chapters, activities, questions, and options. Policies should distinguish `admin` from `content_creator` where their permissions differ.

### Missing Function Definitions

Authorization cannot be audited for the five external functions. A `SECURITY DEFINER` function without correct caller checks can bypass RLS. Export these functions, set a fixed search path, revoke public execute, grant only intended roles, and test cross-user access.

### Recovery Credential Storage

Recovery codes are queried by direct equality and appear to be stored as retrievable text. Consider storing a keyed hash or one-way digest if support workflows do not require reading the original code. Preserve a separate display-once recovery value for the child.

## Transaction and Consistency Design

Operations that change multiple relations should execute in one PostgreSQL transaction inside an RPC:

- Create student plus child access
- Approve parent link plus parent access plus optional child name update
- Submit quiz answer plus attempt aggregate
- Complete chapter plus progress, points, and badges or stars
- Recover child plus removal and insertion of child device access

Checked in PL/pgSQL functions execute transactionally as part of their calling statement. Admin quiz saving is different: the browser updates or inserts the question, deletes all options, then inserts replacements in separate requests. A failure after option deletion can leave a question without options. This workflow should move to a transactional `save_quiz_question` RPC.

The named parent link function should also expire stale pending rows inside the same statement before attempting a new insert. This keeps the row status consistent with time and avoids collisions with the unique pending-pair index.

## Data Retention and Privacy

The repository defines no retention or deletion schedule. The design should specify policies for:

- Anonymous auth users that no longer control a child profile
- Expired and rejected parent link requests
- Activity attempts and detailed learning history
- Donation records
- Account deletion and removal of linked child access
- Audit records for staff content changes

Student names, progress, recovery credentials, and parent child relationships are sensitive child data. Production operations should minimize access, avoid logging row contents, and document deletion procedures.

## Migration and Release Requirements

A reproducible database release should include:

1. Enum definitions for application roles, access types, request status, publication status, and activity types where implemented as enums.
2. Complete table DDL with primary keys, foreign keys, check constraints, uniqueness, defaults, and timestamps.
3. Every index required by application queries.
4. Complete RLS enablement, policies, grants, and Realtime publication configuration.
5. Every trigger and RPC used by the frontend.
6. Seed or migration data required for subjects and existing curriculum.
7. Integration tests for allowed and forbidden operations by each actor.
8. A rollback or forward-fix procedure for each migration.

Before release, run `supabase/release_security_audit.sql` and expand its function list to include:

```text
restore_student_by_recovery_code
recover_linked_child
request_parent_link_with_name
apply_approved_parent_child_name
submit_quiz_answer
```

Also retain its existing checks for `create_student_profile`, `complete_chapter`, `request_parent_link`, `respond_parent_link`, and `get_student_report`.

## Database References

- [`src/features/student/services/studentService.ts`](../src/features/student/services/studentService.ts) defines the student, access, recovery, link, and progress queries.
- [`src/features/auth/services/authService.ts`](../src/features/auth/services/authService.ts) defines parent profile access.
- [`src/features/learning/services/curriculumService.ts`](../src/features/learning/services/curriculumService.ts) defines curriculum reads and returned fields.
- [`src/features/learning/services/progressService.ts`](../src/features/learning/services/progressService.ts) defines attempt and completion calls.
- [`src/features/parent/services/parentService.ts`](../src/features/parent/services/parentService.ts) defines linked child and report queries.
- [`src/features/admin/services/adminService.ts`](../src/features/admin/services/adminService.ts) defines curriculum administration fields and writes.
- [`src/features/donation/services/donationService.ts`](../src/features/donation/services/donationService.ts) defines donation fields and operations.
- [`src/features/leaderboard/services/leaderboardService.ts`](../src/features/leaderboard/services/leaderboardService.ts) defines the optional leaderboard relation.
- [`supabase/migrations`](../supabase/migrations) contains checked in functions, policies, triggers, grants, and indexes.
- [`supabase/release_security_audit.sql`](../supabase/release_security_audit.sql) lists expected security sensitive relations and functions.
