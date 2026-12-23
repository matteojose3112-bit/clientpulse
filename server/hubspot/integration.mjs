import {
  createHubSpotOAuthHandlers,
} from "./routes.mjs";
import { createHubSpotReadHandlers } from "./read-routes.mjs";
import { createHubSpotReadService } from "./read-service.mjs";
import {
  createPostgresHubSpotStateStore,
  createPostgresHubSpotTokenStore,
} from "../storage/postgres-hubspot-store.mjs";

/**
 * Compose the HubSpot integration using a pg-compatible database and the
 * application's real authentication adapter.
 *
 * This factory deliberately does not create a database pool, session system,
 * HTTP server, or hosting configuration. Those belong to the host application.
 */
export function createHubSpotIntegration({
  database,
  authenticate,
  config,
  fetchImpl = globalThis.fetch,
  now = Date.now,
  refreshSkewMs,
  requestTimeoutMs = 15_000,
} = {}) {
  if (typeof authenticate !== "function") {
    throw new TypeError("A real application authenticate() adapter is required.");
  }

  const stateStore = createPostgresHubSpotStateStore(database);
  const tokenStore = createPostgresHubSpotTokenStore(database);

  const oauth = createHubSpotOAuthHandlers({
    config,
    authenticate,
    stateStore,
    tokenStore,
    fetchImpl,
    now,
    requestTimeoutMs,
  });

  const readService = createHubSpotReadService({
    tokenStore,
    clientId: config?.clientId,
    clientSecret: config?.clientSecret,
    tokenEncryptionKey: config?.tokenEncryptionKey,
    fetchImpl,
    now,
    ...(refreshSkewMs === undefined ? {} : { refreshSkewMs }),
    requestTimeoutMs,
  });

  const reads = createHubSpotReadHandlers({ authenticate, readService });

  return Object.freeze({
    oauth,
    reads,
    maintenance: Object.freeze({
      cleanupExpiredOAuthStates: () => stateStore.deleteExpired(now()),
    }),
    // Mount these handlers in the host framework at the documented paths.
    routes: Object.freeze({
      "GET /api/hubspot/connect": oauth.connect,
      "GET /api/hubspot/callback": oauth.callback,
      "POST /api/hubspot/disconnect": oauth.disconnect,
      "GET /api/hubspot/status": reads.status,
      "GET /api/hubspot/contacts": reads.contacts,
      "GET /api/hubspot/companies": reads.companies,
      "GET /api/hubspot/deals": reads.deals,
    }),
  });
}
