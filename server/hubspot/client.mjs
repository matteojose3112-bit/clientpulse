const HUBSPOT_API_BASE = "https://api.hubapi.com";
const OBJECTS = new Set(["contacts", "companies", "deals"]);

function validateRequestTimeout(requestTimeoutMs) {
  if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs < 1_000 || requestTimeoutMs > 60_000) {
    throw new RangeError("Request timeout must be between 1 second and 60 seconds.");
  }
}

const DEFAULT_PROPERTIES = {
  contacts: ["firstname", "lastname", "email", "phone", "jobtitle", "lifecyclestage"],
  companies: ["name", "domain", "industry", "phone", "city", "country"],
  deals: ["dealname", "amount", "dealstage", "pipeline", "closedate"],
};

export class HubSpotApiError extends Error {
  constructor(message, { status, details } = {}) {
    super(message);
    this.name = "HubSpotApiError";
    this.status = status;
    this.details = details;
  }
}

/**
 * Creates a read-only HubSpot CRM client.
 *
 * The access token must be supplied by trusted server-side code. Never pass a
 * token from browser input or expose it in an API response.
 */
export function createHubSpotClient({
  accessToken,
  fetchImpl = globalThis.fetch,
  apiBaseUrl = HUBSPOT_API_BASE,
  requestTimeoutMs = 15_000,
} = {}) {
  if (typeof accessToken !== "string" || accessToken.trim() === "") {
    throw new TypeError("A server-side HubSpot access token is required.");
  }
  if (typeof fetchImpl !== "function") {
    throw new TypeError("A Fetch-compatible implementation is required.");
  }
  validateRequestTimeout(requestTimeoutMs);

  async function request(path) {
    const response = await fetchImpl(`${apiBaseUrl}${path}`, {
      method: "GET",
      signal: AbortSignal.timeout(requestTimeoutMs),
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const message =
        typeof body?.message === "string"
          ? body.message
          : `HubSpot API request failed (${response.status}).`;
      throw new HubSpotApiError(message, {
        status: response.status,
        details: body?.category ?? null,
      });
    }

    return response.json();
  }

  async function listObject(objectType, { limit = 100, after } = {}) {
    if (!OBJECTS.has(objectType)) {
      throw new TypeError("Unsupported HubSpot CRM object type.");
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new RangeError("Page limit must be an integer from 1 to 100.");
    }

    const params = new URLSearchParams({
      limit: String(limit),
      properties: DEFAULT_PROPERTIES[objectType].join(","),
      archived: "false",
    });
    if (after !== undefined && after !== null && String(after) !== "") {
      params.set("after", String(after));
    }

    const payload = await request(
      `/crm/v3/objects/${objectType}?${params.toString()}`,
    );

    return {
      results: Array.isArray(payload.results) ? payload.results : [],
      paging: payload.paging ?? null,
    };
  }

  return Object.freeze({
    listContacts: (options) => listObject("contacts", options),
    listCompanies: (options) => listObject("companies", options),
    listDeals: (options) => listObject("deals", options),
  });
}
