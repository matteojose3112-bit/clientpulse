function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Pragma": "no-cache",
    },
  });
}

function parseOptions(url) {
  const rawLimit = url.searchParams.get("limit");
  const limit = rawLimit === null ? 100 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return { error: "The limit must be an integer from 1 to 100." };
  }
  const after = url.searchParams.get("after");
  if (after !== null && (after.length === 0 || after.length > 512)) {
    return { error: "The pagination cursor is invalid." };
  }
  return { options: { limit, ...(after === null ? {} : { after }) } };
}

/**
 * Framework-neutral authenticated read-only CRM endpoints.
 * Mount these behind HTTPS in the backend. The service handles token refresh
 * and never returns OAuth credentials.
 */
export function createHubSpotReadHandlers({ authenticate, readService } = {}) {
  if (typeof authenticate !== "function") throw new TypeError("An application authenticate() adapter is required.");
  for (const method of ["listContacts", "listCompanies", "listDeals", "connectionStatus"]) {
    if (typeof readService?.[method] !== "function") throw new TypeError("A complete HubSpot read service is required.");
  }

  async function getIdentity(request) {
    let identity;
    try {
      identity = await authenticate(request);
    } catch {
      // Authentication infrastructure failures must fail closed without
      // exposing adapter/database details to the caller.
      return { response: json({ error: "Authentication is temporarily unavailable." }, 503) };
    }
    if (!identity || typeof identity.userId !== "string" || identity.userId.trim() === "") {
      return { response: json({ error: "Authentication required." }, 401) };
    }
    return { identity };
  }

  async function handle(request, method) {
    if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
    const auth = await getIdentity(request);
    if (auth.response) return auth.response;
    const parsed = parseOptions(new URL(request.url));
    if (parsed.error) return json({ error: parsed.error }, 400);
    try {
      const page = await readService[method](auth.identity.userId, parsed.options);
      return json({ results: page.results, paging: page.paging ?? null });
    } catch (error) {
      if (error?.code === "HUBSPOT_NOT_CONNECTED") {
        return json({ error: "HubSpot is not connected." }, 404);
      }
      if (
        error?.code === "HUBSPOT_CONNECTION_INVALID" ||
        error?.code === "HUBSPOT_REAUTH_REQUIRED"
      ) {
        return json({ error: "The HubSpot connection needs to be reconnected." }, 409);
      }
      return json({ error: "HubSpot data is temporarily unavailable." }, 502);
    }
  }

  return Object.freeze({
    contacts: (request) => handle(request, "listContacts"),
    companies: (request) => handle(request, "listCompanies"),
    deals: (request) => handle(request, "listDeals"),
    async status(request) {
      if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
      const auth = await getIdentity(request);
      if (auth.response) return auth.response;
      try {
        return json(await readService.connectionStatus(auth.identity.userId));
      } catch {
        return json({ error: "HubSpot connection status is unavailable." }, 502);
      }
    },
  });
}
