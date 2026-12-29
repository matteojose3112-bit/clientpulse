# ClientPulse

A customer-success portfolio dashboard built through hands-on software development and AI-assisted learning.

ClientPulse demonstrates how a customer-success team could review account health, identify accounts that may need attention, and prioritize follow-up conversations.

## Project overview

**Problem:** Customer-success teams need a quick way to understand account health, spot customers that may need attention, and organize follow-up priorities.

**Solution:** ClientPulse provides a customer-success portfolio dashboard with account health indicators, search and filtering, editable status, risk summaries, and a sample activity feed. A separate JavaScript server foundation explores authenticated, read-only HubSpot connectivity.

**Who benefits:** Customer-success managers, account managers, CRM administrators, and small teams that need a simple account-health overview or a starting point for CRM-connected workflows.

**Key features:** Account portfolio; Healthy/At Risk/Critical status; health-score display; portfolio summaries; search and filters; risk ordering; responsive interface; browser-local demo persistence; separately tested HubSpot OAuth and read-only API foundation.

**Technologies:** React, TypeScript, Vite, Tailwind CSS, Node.js, JavaScript ES modules, PostgreSQL-compatible adapters, GitHub Actions, and GitHub Pages.

## Live demo

[Open ClientPulse](https://matteojose3112-bit.github.io/clientpulse/)

The public demo uses illustrative data and browser-local persistence.

## Screenshots

These captures show the ClientPulse customer-success dashboard and its key interface views. Open the [screenshots folder](./docs/screenshots/) to view the image files individually.

![ClientPulse screenshot 1](docs/screenshots/clientpulse%201.png)

![ClientPulse screenshot 2](docs/screenshots/clientpulse%202.png)

![ClientPulse screenshot 3](docs/screenshots/clientpulse%203.png)

![ClientPulse screenshot 4](docs/screenshots/clientpulse%204.png)

## Current Status

**Functional frontend MVP complete · Maintenance mode**

ClientPulse is a deployed, frontend-only MVP. It demonstrates an account portfolio, editable health status, health-score calculations, search and filtering, risk summaries, a sample activity feed, and browser-local persistence.

**Live application:** https://matteojose3112-bit.github.io/clientpulse/

The deployed MVP is intentionally limited to a single-browser experience with sample data. It is not a production CRM or a multi-user customer-success system. The repository also contains a separate, server-side HubSpot OAuth and read-only CRM foundation written in JavaScript ES modules. It includes encrypted token storage, authenticated route handlers, PostgreSQL adapters, bounded outbound request timeouts, and a composed OAuth-to-read-to-disconnect test using isolated fake database and provider adapters; it is not deployed or connected to the live frontend.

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

## Run locally

Requirements: Node.js and npm.

From the repository root:

```bash
npm ci
npm run dev
```

Vite prints the local development URL when the server starts. To run the repository checks:

```bash
npm run lint
npm test
npm run build
```

The test command also runs the server-side HubSpot foundation tests. The server foundation is a set of integration modules and route handlers, not a separately hosted application; it requires a host application's real authentication, database, HTTPS hosting, and HubSpot app configuration before it can serve live CRM data. The public GitHub Pages frontend remains independent of that foundation.

## Tech Stack

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS

**Server-side integration foundation**
- Node.js
- JavaScript ES modules
- PostgreSQL-compatible query interface
- Node.js built-in test runner

**Delivery**
- GitHub Actions
- GitHub Pages

## Project Goal

ClientPulse was built as a practical learning project to explore frontend development, component architecture, TypeScript data modeling, application state, business logic, server-side JavaScript, API integration, security boundaries, and deployment.

The project follows:

**Learn → Build → Test → Understand → Improve**

## Project Documentation

- [Business case study](docs/CASE_STUDY.md)
- [Frontend manual QA checklist](docs/MANUAL_QA.md) — human verification plan; not a record of completed QA.
- [Roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)
- [HubSpot server documentation](server/README.md)
- [Backend deployment checklist](server/DEPLOYMENT.md)
- [Security policy](SECURITY.md)

## Author

**Matteo Jose**

Building practical software through hands-on learning, experimentation, and AI-assisted development.

## Current verification — 2026-12-29

- Current `main` commit `1366899e38d073a72accc8e52a9992e468f60afe` passed CI and dependency-security run [#240](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52424731385).
- The browser-local frontend remains a deployed illustrative demo. The separate HubSpot OAuth/API foundation is tested with isolated adapters but is not deployed or connected to the public frontend.
- The [manual frontend QA checklist](docs/MANUAL_QA.md) is prepared; browser, keyboard-only, rendered-contrast, and responsive manual verification remains open.
- No live HubSpot account, production database, secrets, or customer records were accessed or changed.

## Historical maintenance notes

- **2026-12-28:** Improved frontend accessibility with labeled health-score progress bars, stronger contrast across customer cards, activity, risk summaries, metric cards, and navbar metadata, visible keyboard focus outlines, and hidden decorative activity indicators. Latest main-branch CI run [#233](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52384433194) passed; manual browser, keyboard-only, and rendered-contrast QA remains outstanding.

- **2026-12-28:** Hardened the HubSpot integration lifecycle: authentication-adapter failures now fail closed, rejected refresh credentials return a safe reconnect response, required OAuth scopes are verified before token persistence, and PostgreSQL transaction-scoped per-user advisory locks serialize refresh, reconnect, and disconnect operations across backend instances. Regression tests cover these paths. The latest CI run on commit `b315476` passed lint, production build, tests, and the high-severity dependency audit. Production PostgreSQL concurrency and live HubSpot behavior remain unverified.

- **2026-12-27:** Pinned server-side HubSpot CRM bearer-token requests to the official API origin after a security review; added regression coverage against alternate-origin overrides. GitHub Actions passed lint, production build, all 61 automated tests, and the high-severity dependency audit on commit `7963f56`.

- **2026-11-03 / 2026-11-27:** Confirmed the deployed frontend MVP and moved the project into maintenance mode. Sample data remains illustrative and edits persist only in the current browser.
- **2026-12-20:** Confirmed the need for read-only CI permissions and explicit, reviewable dependency updates.
- **2026-12-21:** At that review, the `main` CI run on `91e1072` failed at the high-severity dependency audit before lint, build, and tests. The audit gate was retained; reviewed dependency updates subsequently remediated the reported advisories and the updated CI passed.
- Manual keyboard, screen-reader, rendered-contrast, and cross-device QA remain outstanding. No accessibility or cross-device verification is claimed here.

## HubSpot integration groundwork — 2026-12-23

The repository includes a separate server-side HubSpot integration foundation: OAuth handlers, encrypted token handling, PostgreSQL-compatible storage adapters, a schema, and automated tests. The composed OAuth-to-read-to-disconnect flow is covered with isolated fake adapters; this verifies internal wiring, not connectivity to a real HubSpot developer account. These components are not deployed and do not change the GitHub Pages demo. A production integration still requires a real application authentication provider, a configured PostgreSQL database, HTTPS backend hosting, HubSpot app credentials and redirect registration, and production deployment/configuration. See [server documentation](server/README.md). No live credentials or paid infrastructure are included in the repository.

## HubSpot OAuth and token-lifecycle hardening — 2026-12-28

- OAuth callbacks now fail closed unless HubSpot confirms every configured required scope; partial or missing scope grants are not persisted as a successful connection.
- Added regression tests for missing and partial scope grants.
- PostgreSQL token operations now serialize refresh rotation, OAuth reconnect writes, and disconnect deletes with per-user transaction-scoped advisory locks. Automated tests cover independent service instances and token lifecycle races.
- Latest main-branch CI: [run 210](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52382066975) passed on commit `b3154768a571758b40b614f52802027e0728b42f`. The subsequent scope-enforcement changes are awaiting their own CI run.
- These changes strengthen the server foundation but do not represent a live HubSpot connection or production PostgreSQL validation.

## HubSpot request hardening — 2026-12-23

- Added abortable timeouts to outbound HubSpot CRM requests, OAuth authorization-code exchange, and access-token refresh.
- The default timeout is 15 seconds; trusted server configuration can set a value from 1 to 60 seconds.
- Added automated coverage for timeout signals and invalid timeout configuration.
- Updated server setup documentation. This does not deploy the backend or connect the GitHub Pages frontend.

## OAuth state maintenance — 2026-12-23

- Added a PostgreSQL cleanup operation for expired, single-use HubSpot OAuth state records.
- Exposed it as `integration.maintenance.cleanupExpiredOAuthStates()` for a backend scheduler.
- The cleanup uses the existing expiry index and does not affect token records or active, unexpired state.
