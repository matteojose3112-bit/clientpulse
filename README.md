# ClientPulse

A customer-success portfolio dashboard built through hands-on software development and AI-assisted learning.

ClientPulse demonstrates how a customer-success team could review account health, identify accounts that may need attention, and prioritize follow-up conversations.

## Current Status

**Functional frontend MVP complete · Maintenance mode**

ClientPulse is a deployed, frontend-only MVP. It demonstrates an account portfolio, editable health status, health-score calculations, search and filtering, risk summaries, a sample activity feed, and browser-local persistence.

**Live application:** https://matteojose3112-bit.github.io/clientpulse/

The deployed MVP is intentionally limited to a single browser experience with sample data. It is not a production CRM or a multi-user customer-success system. The repository now also contains an isolated, server-side HubSpot OAuth and read-only CRM foundation with encrypted token storage, authenticated route handlers, and bounded outbound request timeouts; it is not deployed or connected to the live frontend.

## Current Features

- Sample customer portfolio with reusable account cards
- Customer and company details
- Editable Healthy, At Risk, and Critical statuses
- Health scores and score visualization
- Status-based health-score updates
- Portfolio health calculation and account counts
- Customer search by name or company
- Health-status filtering and clear-filter empty state
- Risk summary ordered by health score
- Static sample activity feed
- Browser local-storage persistence for customer changes
- Responsive dashboard interface
- Reusable React components and TypeScript data modeling
- GitHub Pages deployment
- GitHub Actions CI for dependency auditing, linting, production builds, and automated tests

## Scope and Limitations

- Customer and activity records are illustrative sample data, not live customer records.
- Customer changes are stored in the current browser's local storage. They do not sync across devices or users and are not backed by a server.
- The activity feed is static sample content; it is not generated from customer actions.
- Health scores are demonstration values associated with status changes, not a validated predictive model.
- The deployed frontend has no authentication, database, live API, connected CRM integration, task-management workflow, notification service, or automated risk detection. Server-side HubSpot integration building blocks are documented separately and are not active in the deployed app.
- Do not enter real customer, confidential, or sensitive information.

These limitations are deliberate boundaries of the completed frontend MVP, not claims of unfinished production functionality.

## Tech Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- GitHub Actions
- GitHub Pages

## Project Goal

ClientPulse was built as a practical learning project to explore frontend development, component architecture, TypeScript data modeling, application state, business logic, and deployment.

The project follows:

**Learn → Build → Test → Understand → Improve**

## Project Documentation

- [Roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)

## Author

**Matteo Jose**

Building practical software through hands-on learning, experimentation, and AI-assisted development.

## Documentation review — 2026-11-03

Documentation review — 2026-11-03: ClientPulse remains a deployed, frontend-only MVP in maintenance mode. Its customer records and activity feed are illustrative; edits persist only in the current browser. No backend, authentication, multi-user sync, CRM integration, or automated risk prediction is claimed. Deferred ideas remain optional.


## Documentation maintenance — 2026-11-27

ClientPulse remains a completed, frontend-only MVP in maintenance mode. Customer records and the activity feed are illustrative; customer edits persist only in the current browser. No backend, authentication, multi-user synchronization, CRM integration, task workflow, or automated risk prediction is included. Further work is limited to concrete defects, dependency/CI maintenance, documentation accuracy, and verified accessibility improvements.


## Maintenance review — 2026-12-20

The latest recorded CI and dependency-update workflows completed successfully on 2026-12-13. ClientPulse remains a frontend-only customer-success dashboard with illustrative records and browser-local persistence; backend services, authentication, and multi-user synchronization are not part of the current release.


## CI security maintenance — 2026-12-20

The quality workflow now runs with read-only repository permissions. CI validates dependencies, lint, build, and tests without rewriting the lockfile or pushing commits to pull-request branches. Dependency updates remain separate, reviewable changes.


## Maintenance review — 2026-12-21

- Reviewed the React dashboard, customer data model, browser-local persistence validation, risk summary, package scripts, and CI workflow.
- At that review, the `main` CI run on `91e1072` failed at `npm audit --audit-level=high` before lint, build, and tests executed. The audit reports a critical `cross-spawn` issue, a high-severity `minimatch` issue, and a moderate `semver` issue in the dependency tree.
- The audit gate was not weakened or bypassed. Dependency remediation remains a separate review task; open Dependabot PRs were not merged and the lockfile was not changed.
- Source review found customer storage validation and duplicate-ID checks in place. The product remains a single-browser demo using illustrative data, not a live CRM.
- Manual keyboard, screen-reader, rendered-contrast, and cross-device QA remain outstanding. No application behavior or production data was changed.


## HubSpot integration groundwork — 2026-12-23

The repository includes a separate server-side HubSpot integration foundation: OAuth handlers, encrypted token handling, PostgreSQL-compatible storage adapters, a schema, and automated tests. These components are not deployed and do not change the GitHub Pages demo. A production integration still requires a real application authentication provider, a configured PostgreSQL database, HTTPS backend hosting, HubSpot app credentials and redirect registration, and production deployment/configuration. See [server documentation](server/README.md). No live credentials or paid infrastructure are included in the repository.


## HubSpot request hardening — 2026-12-23

- Added abortable timeouts to outbound HubSpot CRM requests, OAuth authorization-code exchange, and access-token refresh.
- The default timeout is 15 seconds; trusted server configuration can set a value from 1 to 60 seconds.
- Added automated coverage for timeout signals and invalid timeout configuration.
- Updated server setup documentation. This does not deploy the backend or connect the GitHub Pages frontend.


## OAuth state maintenance — 2026-12-23

- Added a PostgreSQL cleanup operation for expired, single-use HubSpot OAuth state records.
- Exposed it as `integration.maintenance.cleanupExpiredOAuthStates()` for a backend scheduler.
- The cleanup uses the existing expiry index and does not affect token records or active, unexpired state.
