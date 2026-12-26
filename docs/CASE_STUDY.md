# ClientPulse — customer success portfolio case study

## Business scenario

A small customer-success or account-management team needs a consistent way to review its customer portfolio, spot accounts that may need attention, and decide where follow-up should begin. When account status and notes are spread across spreadsheets or disconnected tools, it can be difficult to form a quick portfolio-level picture.

This case study uses illustrative records. It does not describe a commissioned client engagement or claim measured business results.

## Solution

ClientPulse is a customer-success dashboard prototype that presents an account portfolio with health indicators and practical review controls. It is designed to demonstrate how a lightweight workspace can make account status easier to scan and follow up.

The public application is a browser-local frontend MVP. A separate server-side foundation explores how authenticated, read-only HubSpot data access could be added later.

## Business capabilities demonstrated

- **Portfolio visibility:** review customer accounts and their current health status in one view.
- **Risk triage:** distinguish Healthy, At Risk, and Critical accounts and surface lower-scoring accounts for review.
- **Account lookup:** search by customer or company and filter by health status.
- **Status maintenance:** edit an account's demonstration status and see the associated health score update.
- **Activity context:** view a sample activity feed alongside portfolio information.
- **CRM integration groundwork:** inspect separately tested HubSpot OAuth and read-only CRM integration modules.

## Example operator workflow

1. Open the account portfolio and review the overall health summary.
2. Filter or search for accounts requiring attention.
3. Open an account card and update its demonstration health status when appropriate.
4. Use the risk summary to prioritize a human follow-up review.
5. In a future configured deployment, connect authenticated HubSpot read endpoints to a real backend and map CRM records into the workspace.

## Implementation and verification

**Frontend:** React, TypeScript, Vite, and Tailwind CSS. The deployed GitHub Pages demo uses illustrative sample records and browser local-storage persistence.

**Integration foundation:** JavaScript ES modules, Node.js, PostgreSQL-compatible storage adapters, HubSpot OAuth handlers, encrypted token storage, authenticated read routes, and automated tests with isolated fake adapters.

The repository tests cover the integration flow's internal wiring, including authorization, read operations, and disconnect behavior. This is not evidence of a live HubSpot account connection.

## Scope and limitations

- The public frontend is not connected to HubSpot or a live backend.
- Customer records and activity entries in the demo are illustrative; browser edits remain local to that browser.
- Health scores are demonstration values, not a validated predictive model.
- The activity feed is sample content, not a live event stream.
- The server-side HubSpot foundation is not deployed. A production implementation still requires application authentication, a configured PostgreSQL database, HTTPS hosting, HubSpot app credentials and redirect registration, and deployment configuration.
- The project is a portfolio MVP, not a production-ready multi-user CRM.

## Business relevance

ClientPulse demonstrates practical thinking across customer-success operations, CRM workflows, dashboard design, data presentation, and integration planning. It can serve as a starting point for discussing account-health visibility, customer follow-up processes, and read-only CRM integrations with a prospective client.

No customer retention improvement, revenue increase, time saving, or other quantified business outcome is claimed.
