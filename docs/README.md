# NCTB Kids Design Documentation

This directory describes the system that is implemented in this repository. The application is a React and TypeScript single page application with a Supabase backend. Supabase supplies authentication, PostgreSQL access, database functions, row level security, and realtime subscriptions. The repository does not contain a deployed Node or Express server.

## Document Set

- [System Design](./SYSTEM_DESIGN.md) defines the product scope, actors, request and response contracts, core workflows, quality attributes, failure behavior, deployment model, and known limitations.
- [Architecture Design](./ARCHITECTURE.md) explains the runtime layers, component boundaries, authentication clients, data flows, sequence diagrams, trust boundaries, and deployment topology.
- [Database Design](./DATABASE_DESIGN.md) contains the application observed data model, Mermaid ERD, entity catalogue, database functions, indexes, row level security coverage, and schema gaps.

## Evidence Labels

The documents use the following terms when the repository does not contain the complete Supabase schema.

- **Confirmed** means the behavior or field is present in application code or a checked in SQL migration.
- **Inferred** means the relationship follows from queries, RPC parameters, or returned data, but its base DDL is not checked in.
- **External** means the object is expected to exist in the connected Supabase project but its definition is not in this repository.
- **Optional** means the code has a fallback path or extension point that is not required by the default deployment.

## Source of Truth

Implementation code and SQL migrations take precedence if these documents become outdated. The most important source locations are:

- `src/api` for the frontend API contract and transport selection
- `src/features/*/services` for direct Supabase reads, writes, RPCs, and realtime subscriptions
- `src/config` for environment and Supabase client configuration
- `src/features/*/store` for local state, persistence, and cloud merge behavior
- `supabase/migrations` for checked in database functions, policies, grants, triggers, and indexes
- `supabase/release_security_audit.sql` for release time database security checks

## Maintenance Rule

Update these documents when a route, table, RPC, RLS policy, session model, deployment boundary, or persistence key changes. When a complete baseline database migration is added, replace inferred field types and relationships in the database document with the exact DDL.
