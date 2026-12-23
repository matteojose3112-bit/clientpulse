## [Unreleased] — HubSpot provider request hardening — 2026-12-23

### Added
- Abortable timeouts for HubSpot CRM API requests, OAuth authorization-code exchange, and refresh-token exchange.
- PostgreSQL cleanup for expired OAuth state rows, exposed as a scheduled maintenance task through the integration factory.
- A shared integration setting for outbound provider request timeouts, defaulting to 15 seconds and validating a 1–60-second range; documented the optional `HUBSPOT_REQUEST_TIMEOUT_MS` backend environment variable.
- Automated tests for timeout signals and invalid timeout configuration.

### Security and reliability
- Prevent outbound HubSpot calls from waiting indefinitely when the provider stalls.
- Kept inbound rate limiting, operational monitoring, and distributed refresh coordination as deployment requirements.

---

# Changelog

All notable changes to ClientPulse are documented here.

## [Unreleased] — CI security hardening — 2026-12-20

### Security
- Reduced the GitHub Actions CI workflow permission from repository-content write to read-only.
- Removed automatic `npm audit fix` execution and CI-driven lockfile commits/pushes. Dependency changes now remain explicit, reviewable updates.
- Kept dependency auditing, linting, production builds, and tests as validation-only CI steps.


---

## [0.6.0] — MVP Closeout & Maintenance Mode

### Added
- GitHub Actions CI for linting and production builds on pushes and pull requests to `main`
- Clear documentation of the frontend MVP's scope and limitations

### Improved
- Clarified that customer and activity records are illustrative sample data
- Documented browser-local persistence and its single-browser limitations
- Separated delivered MVP functionality from deferred backend, multi-user, CRM, workflow, automation, and analytics ideas
- Closed the current roadmap at the deployed frontend MVP milestone

### Release Status
- The frontend MVP remains deployed on GitHub Pages
- ClientPulse is now in maintenance mode
- Deferred roadmap ideas are optional future scope, not incomplete MVP requirements
- Manual browser, keyboard, and rendered-contrast checks remain unverified

---

## [0.5.0] — Interaction & Brand Polish

### Fixed

* Corrected the GitHub Pages favicon path so the Aster-inspired icon loads from the project site
* Aligned magnetic pointer movement and cursor-follow behavior with Aster
* Limited magnetic movement to explicitly tagged call-to-action elements instead of every form control
* Preserved native touch and coarse-pointer behavior

### Improved

* Refined dashboard copy around account health, risk, follow-up, and retention
* Added page theme and social-sharing metadata
* Improved page title and navigation wording

---

ClientPulse is actively developing, so this changelog records the progression from the initial concept toward a functional customer-success operations platform.

---

## [0.4.0] — Deployment & MVP Release

### Added

* Added GitHub Pages production deployment
* Added `gh-pages` deployment workflow
* Added Vite base-path configuration for the GitHub Pages project site
* Added production deployment scripts to `package.json`
* Published the current ClientPulse MVP at the project's GitHub Pages URL

### Improved

* Updated project documentation to reflect the deployed MVP
* Confirmed production TypeScript and Vite build succeeds
* Kept the application frontend-only while establishing a clean foundation for the next development phase

### Release Status

* ClientPulse MVP is live and usable as a frontend demonstration
* GitHub repository and deployed application are now aligned
* Next development focus: customer-success workflow functionality

---

## [0.3.0] — Functional MVP Polish

### Added

* Added customer search by name and company
* Added health-status filtering
* Added empty-state handling with filter reset
* Added persistent customer state using browser local storage
* Added RiskSummary component
* Added recent ActivityFeed component
* Added live portfolio health calculation
* Added live customer health counts
* Added automatic health-score recalculation when health status changes

### Improved

* Connected customer cards, filters, risk intelligence, activity, and overview metrics to the same application state
* Improved the customer section from a static display into an interactive operational workspace
* Preserved the intentionally frontend-only architecture for the MVP
* Maintained the Aster-inspired visual foundation without copying Aster's interaction effects

---

## [0.2.0] — Dashboard & Health Intelligence

### Added

* Added Aster-inspired visual foundation while keeping ClientPulse focused on its own product identity
* Added responsive dashboard structure
* Added reusable MetricCard component
* Added reusable CustomerCard component
* Added Recent Activity feed
* Added customer numeric health scores
* Added health-score progress visualization
* Added automatic score updates when customer health status changes
* Added live Portfolio Health metric based on customer health scores
* Added live customer counts for Total, Healthy, At Risk, and Critical accounts

### Improved

* Replaced static customer cards with reusable data-driven customer components
* Connected overview metrics to live application state
* Connected customer health controls to the customer data model
* Kept the MVP frontend-only and intentionally avoided unnecessary backend complexity

---

## [0.1.0] — Initial MVP Foundation

### Added

* Created ClientPulse GitHub repository
* Initialized React + TypeScript application with Vite
* Configured ESLint
* Created initial ClientPulse application interface
* Added customer TypeScript data model
* Added sample customer records
* Added customer information display
* Added customer health statuses:
  * Healthy
  * At Risk
  * Critical
* Added interactive health-status updates
* Added automatically calculated customer metrics
* Added initial responsive card-based interface

### Development

ClientPulse was started as a hands-on learning project using AI as a development and learning partner.

The initial objective was to build a minimum functional application first, understand how each part works, and progressively introduce more advanced functionality.

### Next

The next development stage will focus on deeper customer-success workflow and risk intelligence, followed by integrations and automation.

## [0.7.0] — Documentation synchronization — 2026-11-03

### Updated
- Refreshed the README and roadmap to reaffirm the deployed frontend-only MVP boundary.
- Reconfirmed that customer/activity data is illustrative and persistence is browser-local.
- Kept backend, multi-user, CRM, and automation concepts explicitly deferred rather than implying they are implemented.


## Documentation maintenance — 2026-11-27

- Reaffirmed the deployed frontend-only MVP and maintenance-mode scope in the README and roadmap.
- Clarified that customer/activity data is illustrative and browser-local edits do not synchronize across users or devices.
- Older forward-looking “Next” sections are historical release notes; the current roadmap closeout supersedes them. Deferred backend, CRM, workflow and automation ideas are not current MVP commitments.
- No application code or deployment configuration changed.


## 2026-12-20 — Portfolio maintenance review

- Reconfirmed the current product boundary: frontend-only dashboard, illustrative customer records, editable health status, filtering/search, and browser-local persistence.
- Recorded the latest available CI and dependency-update workflows as successful (2026-12-13); no new runtime behavior is claimed in this documentation-only review.


## Maintenance review — 2026-12-21

- Reviewed the React dashboard, customer data model, browser-local persistence validation, risk summary, package scripts, and CI workflow.
- The current `main` CI run on `91e1072` fails at `npm audit --audit-level=high` before lint, build, and tests execute. The audit reports a critical `cross-spawn` issue, a high-severity `minimatch` issue, and a moderate `semver` issue in the dependency tree.
- The audit gate was not weakened or bypassed. Dependency remediation remains a separate review task; open Dependabot PRs were not merged and the lockfile was not changed.
- Source review found customer storage validation and duplicate-ID checks in place. The product remains a single-browser demo using illustrative data, not a live CRM.
- Manual keyboard, screen-reader, rendered-contrast, and cross-device QA remain outstanding. No application behavior or production data was changed.


## 2026-12-23 — HubSpot server foundation

### Added
- Added framework-neutral HubSpot OAuth connect, callback, and disconnect handlers.
- Added AES-256-GCM token encryption and PostgreSQL-compatible durable state/token storage adapters.
- Added a PostgreSQL schema and storage adapter tests.
- Included all server tests in the project test command.

### Improved
- Clarified the distinction between the deployed frontend-only demo and the un-deployed server integration groundwork.
- Fixed the development in-memory OAuth state adapter to implement the same digest/expiry contract as the durable store.

### Not included
- No real user authentication provider, live database, backend hosting, HubSpot developer app, or credentials have been configured.
- The GitHub Pages frontend remains unchanged and does not connect to HubSpot.


## 2026-12-23 — HubSpot CRM read service and dependency updates

### Added
- Added a per-user HubSpot read service that decrypts stored credentials server-side and refreshes expired access tokens.
- Added authenticated, read-only endpoints for contacts, companies, deals, and connection status.
- Added pagination validation, no-store response headers, and sanitized error responses.
- Added tests for token refresh/persistence, user isolation, authenticated routes, pagination, and safe connection metadata.

### Improved
- Fixed the in-memory OAuth state adapter's random-state generation and aligned its expiry handling with the durable-store contract.
- Reject incomplete or non-positive HubSpot token lifetimes.
- Updated the reviewed dependency set and lockfile to remediate the audited cross-spawn, minimatch, and semver versions without weakening the audit gate.

### Still pending
- No live authentication provider, database, backend deployment, HubSpot app, or credentials have been configured.
- Multi-instance token-refresh coordination and end-to-end tests with a HubSpot developer account remain pending.


## 2026-12-23 — HubSpot integration composition

### Added
- Added a composition factory that wires PostgreSQL-compatible state/token storage, OAuth handlers, token refresh/read service, and authenticated CRM routes.
- Added a documented route map for connect, callback, disconnect, status, contacts, companies, and deals.
- Added tests for composition, required adapters, and rejection of unauthenticated access.

### Still pending
- The host application must provide its real authentication adapter, database pool, HTTPS server, and environment secrets.
