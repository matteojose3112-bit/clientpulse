const HUBSPOT_OAUTH_AUTHORIZE_URL = "https://app.hubspot.com/oauth/authorize";
const HUBSPOT_OAUTH_TOKEN_URL = "https://api.hubapi.com/oauth/v3/token";

function requireNonEmptyString(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${name} is required.`);
  }
  return value.trim();
}

export function buildHubSpotAuthorizationUrl({
  clientId,
  redirectUri,
  scopes,
  state,
  optionalScopes = [],
} = {}) {
  const url = new URL(HUBSPOT_OAUTH_AUTHORIZE_URL);
  url.searchParams.set("client_id", requireNonEmptyString(clientId, "clientId"));
  url.searchParams.set("redirect_uri", requireNonEmptyString(redirectUri, "redirectUri"));
  url.searchParams.set("scope", requireNonEmptyString(scopes, "scopes"));
  url.searchParams.set("state", requireNonEmptyString(state, "state"));
  if (optionalScopes.length > 0) {
    url.searchParams.set("optional_scope", optionalScopes.join(" "));
  }
  return url.toString();
}

async function postTokenForm(form, fetchImpl) {
  const response = await fetchImpl(HUBSPOT_OAUTH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form).toString(),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(
      typeof payload?.message === "string"
        ? payload.message
        : `HubSpot OAuth request failed (${response.status}).`,
    );
    error.status = response.status;
    throw error;
  }
  if (
    typeof payload?.access_token !== "string" ||
    typeof payload?.refresh_token !== "string" ||
    !Number.isSafeInteger(payload?.expires_in) ||
    payload.expires_in <= 0
  ) {
    throw new Error("HubSpot returned an incomplete token response.");
  }
  return {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresIn: payload.expires_in,
    tokenType: payload.token_type ?? "bearer",
    scope: payload.scope ?? null,
  };
}

export function exchangeHubSpotAuthorizationCode({
  code,
  clientId,
  clientSecret,
  redirectUri,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl is required.");
  return postTokenForm({
    grant_type: "authorization_code",
    code: requireNonEmptyString(code, "code"),
    client_id: requireNonEmptyString(clientId, "clientId"),
    client_secret: requireNonEmptyString(clientSecret, "clientSecret"),
    redirect_uri: requireNonEmptyString(redirectUri, "redirectUri"),
  }, fetchImpl);
}

export function refreshHubSpotAccessToken({
  refreshToken,
  clientId,
  clientSecret,
  fetchImpl = globalThis.fetch,
} = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl is required.");
  return postTokenForm({
    grant_type: "refresh_token",
    refresh_token: requireNonEmptyString(refreshToken, "refreshToken"),
    client_id: requireNonEmptyString(clientId, "clientId"),
    client_secret: requireNonEmptyString(clientSecret, "clientSecret"),
  }, fetchImpl);
}
