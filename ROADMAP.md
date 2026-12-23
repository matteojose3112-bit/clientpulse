# ClientPulse Roadmap

ClientPulse is a completed frontend MVP demonstrating a customer-success account portfolio. The original roadmap explored a much larger platform; this closeout records what was actually built and separates deferred ideas from delivered functionality.

## Project Status

**MVP complete · Maintenance mode**

The current project scope is the deployed frontend demonstration. No backend, multi-user, CRM, or automation functionality is implied.

---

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
- [x] Add GitHub Actions CI for lint and production build
- [x] Document MVP scope, limitations, and maintenance status

## Deferred Ideas — Not Part of the Completed MVP

The following items appeared in the original long-term vision but were not implemented. They are not required to consider the current frontend MVP complete.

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

### Backend and integrations
- [ ] Persistent server-side database
- [ ] REST API and authentication
- [ ] Multi-user accounts and authorization
- [ ] CRM and product-usage integrations
- [ ] Webhooks and data synchronization

### Automation and analytics
- [ ] Automated follow-up and onboarding workflows
- [ ] Risk alerts and notifications
- [ ] Retention and renewal reporting
- [ ] Advanced analytics and executive reporting

These ideas should only be revisited if there is a clear practical reason and a deliberate decision to expand the project beyond its MVP.

---

## Maintenance Scope

ClientPulse should remain stable and accurately represented as a frontend demonstration.

Maintenance may include:
- Fixing reproducible defects
- Keeping dependencies and CI healthy
- Correcting documentation or deployment issues
- Addressing clear accessibility or responsive-layout defects

Manual browser checks across mobile, tablet, and desktop; keyboard-only interaction; and rendered contrast review should be performed before making stronger accessibility or cross-device claims. They are not recorded as completed by this documentation update.

## Guiding Principle

> **A clearly scoped, working MVP is better than an unfinished promise of a larger platform.**

The current milestone is complete. Further development is optional, not an outstanding requirement.

---

Review date: 2026-11-03

## Current direction — 2026-11-03

**MVP complete · Maintenance mode.** No additional platform features are required for the current milestone. Prioritize defect fixes, dependency/CI maintenance, documentation accuracy, and manual browser/accessibility checks. Only reopen deferred backend or workflow ideas if a concrete use case justifies expanding beyond the frontend demonstration.


## Maintenance review — 2026-11-27

The frontend MVP milestone remains complete. Deferred customer workflows, predictive risk intelligence, backend/API, CRM integrations, automation, and analytics are optional expansion ideas—not unfinished requirements for the current MVP. Manual cross-device, keyboard-only and rendered-contrast checks remain unverified and should not be marked complete without testing.


## Maintenance follow-up — 2026-12-20

- [x] Preserve reduced-motion behavior and keep collapsed mobile navigation out of keyboard focus.
- [x] Confirm the latest recorded CI/dependency automation completed successfully (2026-12-13).
- [ ] Keep backend persistence, authentication, and shared multi-user data as future scope rather than implying they exist today.
- [ ] Revisit manual cross-device and assistive-technology QA when a browser test pass is scheduled.


## CI security maintenance — 2026-12-20

- [x] Restrict the quality workflow to read-only repository contents permission.
- [x] Remove CI-side dependency mutation and automatic pushes; keep dependency changes explicit and reviewable.
- [ ] Confirm the updated workflow completes successfully on the default branch.


## Maintenance review — 2026-12-21

- Reviewed the React dashboard, customer data model, browser-local persistence validation, risk summary, package scripts, and CI workflow.
- At that review, the `main` CI run on `91e1072` failed at `npm audit --audit-level=high` before lint, build, and tests executed. The audit reports a critical `cross-spawn` issue, a high-severity `minimatch` issue, and a moderate `semver` issue in the dependency tree.
- The audit gate was not weakened or bypassed. Dependency remediation remains a separate review task; open Dependabot PRs were not merged and the lockfile was not changed.
- Source review found customer storage validation and duplicate-ID checks in place. The product remains a single-browser demo using illustrative data, not a live CRM.
- Manual keyboard, screen-reader, rendered-contrast, and cross-device QA remain outstanding. No application behavior or production data was changed.


- [ ] Review and remediate the reported dependency advisories through explicit, compatible dependency updates; keep the high-severity audit gate enabled.
- [ ] Re-run lint, build, and tests after dependency remediation so those checks execute on the updated default branch.


## HubSpot server foundation — 2026-12-23

The frontend MVP remains complete and unchanged. A separate, un-deployed server integration foundation has now been added.

- [x] Add server-side HubSpot OAuth URL and token exchange helpers.
- [x] Add single-use OAuth callback state handling and per-user ownership checks.
- [x] Add encrypted token-vault helpers; keep encryption keys outside the database.
- [x] Add framework-neutral connect, callback, and disconnect handlers.
- [x] Add PostgreSQL-compatible state and encrypted-token storage adapters.
- [x] Add a PostgreSQL schema and adapter tests.
- [x] Document backend configuration and production boundaries.
- [ ] Choose and configure the real application authentication provider.
- [ ] Provision/choose a PostgreSQL database and apply the schema.
- [ ] Choose HTTPS backend hosting and configure secrets.
- [ ] Create/register the HubSpot developer app and callback URL.
- [x] Add server-side access-token refresh, authenticated CRM read endpoints, and safe connection-status metadata.
- [ ] Add distributed refresh coordination before running multiple backend instances.
- [ ] Run end-to-end OAuth tests against a HubSpot developer account before enabling the integration.

No hosting provider, database provider, paid resource, HubSpot app, or credential has been selected or provisioned. Keep the GitHub Pages demo isolated until the production prerequisites are deliberately configured.


## HubSpot read service and dependency remediation — 2026-12-23

- [x] Add per-user server-side token decryption and access-token refresh.
- [x] Persist refreshed access/refresh token pairs only as encrypted envelopes.
- [x] Add authenticated GET handlers for contacts, companies, deals, and connection status.
- [x] Add a composition factory that wires PostgreSQL storage, OAuth handlers, read service, and documented route map.
- [x] Validate page size/cursors and disable response caching on CRM endpoints.
- [x] Return sanitized provider errors without leaking credentials or upstream details.
- [x] Update direct and transitive dependencies using the reviewed Dependabot update set; retain the npm audit gate.
- [x] Verify the updated CI after dependency remediation; lint, build, tests, and the high-severity audit gate passed.
- [ ] Add distributed refresh locking/compare-and-swap before horizontal scaling.


## Integration composition — 2026-12-23

- [x] Add a single factory to compose the HubSpot backend components around a host-provided PostgreSQL-compatible database and real user authenticator.
- [x] Publish a method/path route map for the host HTTP framework.
- [x] Test unauthenticated access and required adapter validation.
- [ ] Mount the route map in the chosen HTTPS backend after its authentication and hosting provider are selected.


## HubSpot provider request hardening — 2026-12-23

- [x] Apply abortable timeouts to outbound CRM API requests.
- [x] Apply the same timeout policy to OAuth code exchange and refresh-token exchange.
- [x] Expose a shared timeout setting in the integration composition factory (15-second default; 1–60-second validated range).
- [x] Add tests for timeout signals and invalid configuration.
- [ ] Configure inbound request limits, shared rate limiting, and operational monitoring in the selected backend host.
- [ ] Add distributed token-refresh coordination before running multiple backend instances.

The provider timeout protects backend workers from indefinitely stalled outbound calls. It is not a substitute for host-level request limits, rate limiting, or monitoring.


## OAuth state storage maintenance — 2026-12-23

- [x] Add an indexed expiry cleanup operation for expired OAuth state rows.
- [x] Expose cleanup through the integration factory for scheduled backend maintenance.
- [x] Test deletion criteria, cleanup counts, and invalid cleanup timestamps.
- [ ] Configure a scheduled invocation in the selected backend host.
