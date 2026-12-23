# Security Policy

## Supported scope

The deployed GitHub Pages frontend is a demonstration that uses illustrative records and browser-local storage. Do not enter real customer information, credentials, or other sensitive data.

The server-side HubSpot integration is a foundation for a future deployment, not a live service. Do not send it production traffic until the deployment and security checklist in [server/DEPLOYMENT.md](server/DEPLOYMENT.md) has been completed and independently reviewed.

## Reporting a vulnerability

Please do not publish exploitable vulnerability details in a public issue. If GitHub private vulnerability reporting is enabled for this repository, use the repository's **Security** tab to report the issue privately. Otherwise, contact the repository maintainer privately through their GitHub profile and include the affected component, impact, and reproducible steps.

Please allow time for investigation and a fix before publicly disclosing the details.

## Secret handling

- Never commit OAuth client secrets, access tokens, refresh tokens, session secrets, encryption keys, database URLs, or production credentials.
- Keep real environment files local; only the placeholder `.env.example` belongs in version control.
- Do not put server secrets in frontend environment variables (including `VITE_*` variables), browser code, logs, or API responses.
- Rotate any credential that may have been exposed.
- Store HubSpot tokens only as encrypted server-side records and keep the encryption key separate from the database.

## Security checks

The CI workflow runs dependency auditing, lint, production build, and automated tests. A passing CI run is useful validation, not a substitute for deployment review, threat modeling, or end-to-end testing against the configured identity provider and HubSpot app.
