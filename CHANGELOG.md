## 2026-12-29 — Repository verification and manual QA preparation

- Verified current `main` commit `1366899e38d073a72accc8e52a9992e468f60afe` passed CI and dependency-security run [#240](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52424731385).
- Added/linked the frontend manual QA checklist and recorded that human browser/accessibility verification remains outstanding.
- Reaffirmed that the HubSpot OAuth/API foundation is not deployed or connected to the public browser-local demo.
- No live HubSpot account, production database, secrets, or customer records were accessed or changed.

## [Unreleased] — Frontend manual QA preparation — 2026-12-28

### Documentation
- Added `docs/MANUAL_QA.md` covering the browser-local MVP's core interactions, local persistence, keyboard and assistive-technology checks, visual accessibility, responsive layouts, and browser runtime.
- Linked the checklist from the README and made manual verification an explicit roadmap gate.

### Verification
- The checklist is a test plan, not evidence that manual QA has passed. No live HubSpot integration, production database, or hosted backend was accessed.

# Changelog

## [Unreleased] — Dashboard accessibility polish — 2026-12-28

### Improved
- Increased contrast for secondary labels in the activity feed, risk monitor, metric cards, and navbar.
- Marked the activity feed's decorative status dot as hidden from assistive technology.
- Retained the existing keyboard focus styles and customer health-score progress semantics.

### Verification
- GitHub Actions CI run [#233](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52384433194) passed on main after these accessibility changes.
- Manual browser, keyboard-only, and rendered-contrast QA remains outstanding.


## [Unreleased] — Frontend accessibility polish — 2026-12-28

### Improved
- Exposed each customer health score bar as a labeled progress bar with minimum, maximum, current value, and a readable value description.
- Improved contrast for secondary customer-card labels without changing the dashboard's visual direction.
- Added consistent high-visibility keyboard focus outlines for links, buttons, form controls, and other focusable elements.

### Verification
- Accessibility implementation and documentation commits are on `main`; GitHub Actions runs [#219](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52383716505) and [#220](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52383766045) passed.
- Manual browser, keyboard-only, and rendered-contrast checks remain outstanding.

## [Unreleased] — HubSpot lifecycle and concurrency hardening — 2026-12-28

### Security and reliability
- Fail closed with sanitized responses when the application authentication adapter throws; avoid performing OAuth or CRM operations when authentication is unavailable.
- Require all configured OAuth scopes to be present in HubSpot's token response before persisting a connection.
- Classify rejected refresh credentials as requiring reauthorization and return a safe reconnect response without exposing provider details.
- Coordinate refresh-token rotation across backend instances with PostgreSQL transaction-scoped per-user advisory locks.
- Serialize reconnect writes and disconnect deletes with the same per-user lock so an in-flight refresh cannot overwrite a reconnect or recreate a disconnected token.
- Add regression coverage for authentication failures, scope validation, refresh rejection, concurrent service instances, lock rollback/release, reconnect, and disconnect.

### Verification
- GitHub Actions run [#210](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52382066975) passed lint, production build, automated tests, and the high-severity dependency audit on commit `b3154768a571758b40b614f52802027e0728b42f`.
- Automated tests use isolated adapters; production PostgreSQL concurrency and live HubSpot account behavior remain deployment-time verification tasks.

## [Unreleased] — HubSpot API origin hardening — 2026-12-27

### Security
- Pinned CRM bearer-token requests to the official `https://api.hubapi.com` origin instead of allowing callers to override the API base URL.
- Added regression coverage proving a caller-supplied alternate origin cannot receive the HubSpot authorization header.
- Verified GitHub Actions on `7963f56`: lint, production build, all 61 automated tests, and the high-severity dependency audit passed.


All notable changes to ClientPulse are documented here. Historical entries describe the project at the time; the current scope and deployment status are summarized in [README.md](README.md) and [ROADMAP.md](ROADMAP.md).

## [Unreleased] — HubSpot integration flow verification — 2026-12-25

### Added
- Added a composed integration test covering OAuth connect, callback state consumption, encrypted token persistence, authenticated read-only contacts retrieval, callback replay rejection, and disconnect.
- Used isolated fake PostgreSQL and HubSpot provider adapters; no real account, credentials, customer records, database, or hosted service were accessed.

### Documentation
- Clarified that the test verifies internal composition and does not constitute a live HubSpot end-to-end deployment.

---

## [Unreleased] — Server foundation hardening — 2026-12-23

### Added
- Abortable timeouts for HubSpot CRM API requests, OAuth authorization-code exchange, and refresh-token exchange.
- PostgreSQL cleanup for expired OAuth state rows, exposed as a scheduled maintenance task through the integration factory.
- A shared integration setting for outbound provider request timeouts, defaulting to 15 seconds and validating a 1–60-second range; documented the optional `HUBSPOT_REQUEST_TIMEOUT_MS` backend environment variable.
- Automated tests for timeout signals, invalid timeout configuration, and expired OAuth-state cleanup.

### Security and reliability
- Prevent outbound HubSpot calls from waiting indefinitely when the provider stalls.
- Kept inbound rate limiting, operational monitoring, and distributed refresh coordination as deployment requirements.
- Kept the GitHub Actions quality workflow read-only and removed CI-side dependency mutation.

### Documentation
- Added a production deployment handoff checklist for authentication, PostgreSQL, HTTPS hosting, HubSpot app registration, route mounting, maintenance scheduling, and operational controls.
- Clarified that the frontend MVP and server-side JavaScript foundation are separate deliverables.

---

## [0.7.0] — Documentation synchronization — 2026-11-03

### Updated
- Refreshed the README and roadmap to reaffirm the deployed frontend-only MVP boundary.
- Reconfirmed that customer/activity data is illustrative and persistence is browser-local.
- Kept backend, multi-user, CRM, and automation concepts explicitly deferred rather than implying they are implemented.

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
- ClientPulse is in maintenance mode
- Deferred roadmap ideas are optional future scope, not incomplete MVP requirements
- Manual browser, keyboard, and rendered-contrast checks remain unverified

## [0.5.0] — Interaction & Brand Polish

### Fixed
- Corrected the GitHub Pages favicon path so the Aster-inspired icon loads from the project site
- Aligned magnetic pointer movement and cursor-follow behavior with Aster
- Limited magnetic movement to explicitly tagged call-to-action elements instead of every form control
- Preserved native touch and coarse-pointer behavior

### Improved
- Refined dashboard copy around account health, risk, follow-up, and retention
- Added page theme and social-sharing metadata
- Improved page title and navigation wording

## [0.4.0] — Deployment & MVP Release

### Added
- Added GitHub Pages production deployment
- Added `gh-pages` deployment workflow
- Added Vite base-path configuration for the GitHub Pages project site
- Added production deployment scripts to `package.json`
- Published the current ClientPulse MVP at the project's GitHub Pages URL

### Improved
- Updated project documentation to reflect the deployed MVP
- Confirmed production TypeScript and Vite build succeeds
- Kept the application frontend-only while establishing a clean foundation for the next development phase

### Release Status
- ClientPulse MVP is live and usable as a frontend demonstration
- GitHub repository and deployed application are aligned

## [0.3.0] — Functional MVP Polish

### Added
- Added customer search by name and company
- Added health-status filtering
- Added empty-state handling with filter reset
- Added persistent customer state using browser local storage
- Added RiskSummary component
- Added recent ActivityFeed component
- Added live portfolio health calculation
- Added live customer health counts
- Added automatic health-score recalculation when customer health status changes

### Improved
- Connected customer cards, filters, risk intelligence, activity, and overview metrics to the same application state
- Improved the customer section from a static display into an interactive operational workspace
- Preserved the intentionally frontend-only architecture for the MVP

## [0.2.0] — Dashboard & Health Intelligence

### Added
- Added Aster-inspired visual foundation while keeping ClientPulse focused on its own product identity
- Added responsive dashboard structure
- Added reusable MetricCard component
- Added reusable CustomerCard component
- Added Recent Activity feed
- Added customer numeric health scores
- Added health-score progress visualization
- Added automatic score updates when customer health status changes
- Added live Portfolio Health metric based on customer health scores
- Added live customer counts for Total, Healthy, At Risk, and Critical accounts

### Improved
- Replaced static customer cards with reusable data-driven customer components
- Connected overview metrics to live application state
- Connected customer health controls to the customer data model
- Kept the MVP frontend-only and intentionally avoided unnecessary backend complexity

## [0.1.0] — Initial MVP Foundation

### Added
- Created ClientPulse GitHub repository
- Initialized React + TypeScript application with Vite
- Configured ESLint
- Created initial ClientPulse application interface
- Added customer TypeScript data model
- Added sample customer records
- Added customer information display
- Added customer health statuses: Healthy, At Risk, and Critical
- Added interactive health-status updates
- Added automatically calculated customer metrics
- Added initial responsive card-based interface

### Development
ClientPulse began as a hands-on learning project using AI as a development and learning partner. The objective was to build a minimum functional application first, understand each part, and progressively introduce more advanced functionality.

## Historical maintenance notes

### 2026-11-27 — Documentation maintenance
- Reaffirmed the deployed frontend-only MVP and maintenance-mode scope.
- Clarified that customer/activity data is illustrative and browser-local edits do not synchronize across users or devices.
- Deferred backend, CRM, workflow, and automation ideas remained future possibilities, not current MVP commitments.

### 2026-12-20 — Portfolio maintenance review
- Reconfirmed the frontend-only dashboard, illustrative customer records, editable health status, filtering/search, and browser-local persistence.
- Recorded the then-latest available CI and dependency-update workflows as successful; no new runtime behavior was claimed in that documentation-only review.

### 2026-12-21 — Dependency audit review
- At that review, the `main` CI run on `91e1072` failed at `npm audit --audit-level=high` before lint, build, and tests executed.
- The audit gate was not weakened. Reviewed dependency updates subsequently remediated the reported `cross-spawn`, `minimatch`, and `semver` advisories, and the full quality workflow later passed.

### 2026-12-23 — HubSpot server foundation
- Added framework-neutral HubSpot OAuth connect, callback, and disconnect handlers.
- Added AES-256-GCM token encryption and PostgreSQL-compatible durable state/token storage adapters.
- Added a PostgreSQL schema and storage adapter tests.
- Added a per-user HubSpot read service with access-token refresh and encrypted persistence of rotated token pairs.
- Added authenticated, read-only endpoints for contacts, companies, deals, and connection status.
- Added pagination validation, no-store response headers, and sanitized error responses.
- Added an integration composition factory and documented route map.
- Added outbound request timeouts and scheduled expired OAuth-state cleanup support.
- The GitHub Pages frontend remains unchanged and does not connect to HubSpot. No real authentication provider, database, backend deployment, HubSpot app, or credentials have been configured.
