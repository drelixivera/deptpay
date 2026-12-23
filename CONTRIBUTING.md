# Contributing to DeptPay

Thank you for contributing to DeptPay! Please follow these guidelines to keep the codebase clean, secure, and maintainable.

## Branch Naming Conventions
Create feature branches off `main` using the following prefixes:
- `feat/*` — New features or enhancements (e.g., `feat/qr-scanner-improvements`)
- `fix/*` — Bug fixes (e.g., `fix/image-compression-crash`)
- `chore/*` — Maintenance, tooling, and workspace setup (e.g., `chore/workspace-setup`)

## Pull Requests
- Open all Pull Requests against the `main` branch.
- Ensure all tests (`npm test`) and linters (`npm run lint`) pass successfully before submitting.
- Request review from maintainers.

## Database & Schema Guidelines
- **Never edit the production schema directly in the Supabase Dashboard.**
- All database schema changes, tables, policies, and functions must be written as migration files stored in `supabase/migrations/`.
- Test schema changes locally or against a dedicated staging Supabase project before deploying.
