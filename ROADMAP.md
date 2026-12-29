# ClientPulse Roadmap

ClientPulse is a completed frontend MVP demonstrating a customer-success account portfolio. The original roadmap explored a much larger platform; this closeout records what was actually built and separates deferred ideas from delivered functionality.

## Project Status

**Frontend MVP complete · Server-side integration foundation implemented · Manual frontend QA pending · HubSpot production handoff not configured**

The deployed product remains a frontend-only demonstration. The HubSpot server components are tested building blocks, not a deployed integration.

## Phase 1 — Functional Frontend MVP

**Status: Complete**

- [x] Create GitHub repository
- [x] Set up React + TypeScript + Vite
- [x] Configure ESLint and production build
- [x] Create customer data model and sample records
- [x] Display customer information and health statuses
- [x] Add interactive health updates
- [x] Add demonstration health scores and portfolio metrics
- [x] Add reusable metric and customer components
- [x] Add responsive dashboard sections
- [x] Add sample activity feed and risk summary
- [x] Add customer search and health filtering
- [x] Add empty-state handling and filter reset
- [x] Persist customer changes in browser local storage
- [x] Configure and publish GitHub Pages deployment
- [x] Add GitHub Actions CI for lint, production build, automated tests, and dependency audit
- [x] Document MVP scope, limitations, and maintenance status

## Phase 2 — HubSpot Server Foundation

**Status: Implementation and mocked composition-flow verification complete; production deployment not configured**

- [x] Add server-side HubSpot OAuth URL and token exchange helpers.
- [x] Add single-use OAuth callback state handling and per-user ownership checks.
- [x] Add encrypted token-vault helpers; keep encryption keys outside the database.
- [x] Add framework-neutral connect, callback, and disconnect handlers.
- [x] Add PostgreSQL-compatible state and encrypted-token storage adapters.
- [x] Add a PostgreSQL schema and adapter tests.
- [x] Add per-user server-side token decryption and access-token refresh.
- [x] Persist refreshed access/refresh token pairs only as encrypted envelopes.
- [x] Add authenticated GET handlers for contacts, companies, deals, and connection status.
- [x] Validate page size/cursors and disable response caching on CRM endpoints.
- [x] Return sanitized provider errors without leaking credentials or upstream details.
- [x] Add a composition factory and documented route map.
- [x] Add a composed OAuth-to-read-to-disconnect integration test using isolated fake database and provider adapters; real HubSpot account verification remains a deployment handoff task.
- [x] Add bounded outbound HubSpot CRM and OAuth request timeouts.
- [x] Add indexed cleanup for expired OAuth state rows and expose a maintenance function.
- [x] Add automated tests for storage, OAuth, refresh, route behavior, timeout handling, and maintenance.
- [x] Keep the frontend demo isolated from the un-deployed backend foundation.

## Production Handoff — Not Yet Configured

- [ ] Select and configure a real application authentication/session provider.
- [ ] Select and provision a private PostgreSQL database; apply `server/storage/schema.sql` through a migration process.
- [ ] Select HTTPS Node.js hosting and configure backend secrets outside source control.
- [ ] Register the exact HTTPS OAuth callback URL in a HubSpot developer app and configure required read scopes.
- [ ] Mount all seven handlers from the integration route map in the host HTTP framework.
- [ ] Configure host-level inbound request limits, shared rate limiting, logging, and monitoring.
- [ ] Schedule `integration.maintenance.cleanupExpiredOAuthStates()`.
- [x] Add PostgreSQL transaction-scoped advisory locking for per-user refresh-token rotation across backend instances; validate against the production database before deployment.
- [ ] Run end-to-end OAuth and CRM read tests against a HubSpot developer account.
- [ ] Perform a security review and verify account isolation before connecting real customer data.

Use [the backend deployment checklist](server/DEPLOYMENT.md) for the handoff sequence. No hosting provider, database provider, paid resource, HubSpot app, or credential has been selected or provisioned. Keep the GitHub Pages demo isolated until the production prerequisites are deliberately configured.

## Deferred Ideas — Not Part of the Completed MVP

### Customer-success workflows
- [ ] Customer detail views
- [ ] Follow-up task creation and completion
- [ ] Due dates and task prioritization
- [ ] Customer notes and activity history
- [ ] Onboarding milestones and account ownership

### Health and risk intelligence
- [ ] Evidence-based health-score factors
- [ ] Inactivity detection and risk indicators
- [ ] Escalation conditions and renewal-risk tracking
- [ ] Customer segmentation and risk trends

### Automation and analytics
- [ ] Automated follow-up and onboarding workflows
- [ ] Risk alerts and notifications
- [ ] Retention and renewal reporting
- [ ] Advanced analytics and executive reporting

These ideas should only be revisited if there is a clear practical reason and a deliberate decision to expand the project beyond its MVP.

## Maintenance Scope

- [x] Improve low-contrast secondary text across the activity feed, risk monitor, metric cards, and navbar; mark decorative activity indicators as hidden from assistive technology (2026-12-28).

- [x] Add consistent high-visibility `:focus-visible` outlines for links, buttons, and form controls; expose customer health scores as labeled, value-aware progress bars; improve customer-card secondary-label contrast (2026-12-28).
- [x] Fail closed when the application authentication adapter is unavailable; add safe 503 responses and regression tests for OAuth and CRM read routes (2026-12-28).
- [x] Map rejected/expired HubSpot refresh credentials to a safe reauthorization response without exposing provider details (2026-12-28).
- [x] Verify the complete configured OAuth scope set is granted before persisting a connection (2026-12-28).
- [x] Serialize per-user refresh-token rotation, OAuth reconnect writes, and disconnect deletes across backend instances with PostgreSQL transaction-scoped advisory locks; production database validation remains pending (2026-12-28).
- [x] Keep the HubSpot API bearer-token destination pinned to the official API origin (2026-12-27).

- [x] Pin HubSpot CRM bearer-token requests to the official HubSpot API origin and add a regression test against alternate-origin overrides (2026-12-27).
- [x] Require every configured HubSpot OAuth scope to be present in the token response before saving a connection; add regression coverage for partial and missing grants (2026-12-28).
- [x] Serialize token refresh, OAuth reconnect writes, and disconnect deletes with PostgreSQL transaction-scoped per-user advisory locks; add multi-instance and lifecycle regression tests (2026-12-28).

ClientPulse should remain stable and accurately represented as a frontend demonstration. Maintenance may include fixing reproducible defects, keeping dependencies and CI healthy, correcting documentation or deployment issues, and addressing clear accessibility or responsive-layout defects.

Manual browser checks across mobile, tablet, and desktop; keyboard-only interaction; and rendered contrast review remain an open validation gate. Use the [frontend manual QA checklist](docs/MANUAL_QA.md) and record results before making stronger accessibility or cross-device claims. Automated CI does not complete this gate.

## Guiding Principle

> **A clearly scoped, working MVP is better than an unfinished promise of a larger platform.**

The frontend milestone is complete. The server foundation is implemented and tested, but production activation is a separate handoff requiring deliberate infrastructure and security decisions.

Review date: 2026-12-28

## Frontend manual QA gate — 2026-12-28

- [ ] Complete the documented browser, interaction, persistence, keyboard, assistive-technology, contrast, and responsive checks in [docs/MANUAL_QA.md](docs/MANUAL_QA.md).
- [ ] Record browser/version, viewport sizes, results, and reproducible failures.
- [ ] Keep this gate open until a human completes and records the checks; CI success alone is not manual QA evidence.

## Historical maintenance record

- **2026-12-27:** Security review identified that the CRM client accepted a caller-supplied API base URL while attaching a bearer token. Requests are now pinned to the official HubSpot API origin, with regression coverage. GitHub Actions passed lint, production build, all 61 automated tests, and the high-severity dependency audit on commit `7963f56`.

- **2026-11-03:** Confirmed the deployed frontend MVP and moved the project into maintenance mode.
- **2026-11-27:** Reaffirmed that deferred backend, multi-user, CRM, workflow, and automation concepts were not MVP requirements.
- **2026-12-20:** Reviewed dependency automation and confirmed the need to keep dependency changes explicit and CI permissions read-only.
- **2026-12-21:** A CI run failed at the high-severity dependency audit before lint, build, and tests. The audit gate was retained; reviewed dependency updates subsequently remediated the reported advisories.
- **2026-12-23:** Added and tested the separate HubSpot server foundation, request timeouts, PostgreSQL OAuth-state maintenance, and documentation for production handoff. Latest recorded main-branch CI passed lint, build, automated tests, and dependency audit.


## Maintenance review — 2026-12-29

- [x] Verify current `main` commit `1366899e38d073a72accc8e52a9992e468f60afe` passed CI and dependency security run [#240](https://github.com/matteojose3112-bit/clientpulse/actions/runs/52424731385).
- [x] Prepare and link `docs/MANUAL_QA.md` for the browser-local frontend.
- [ ] Complete the documented browser, keyboard-only, rendered-contrast, and responsive QA pass.
- [ ] Complete real HubSpot developer-account, production PostgreSQL/session, and deployment validation before any live CRM integration claim.

The passing CI run validates repository checks only. The public frontend remains browser-local, and the HubSpot backend foundation remains undeployed.
