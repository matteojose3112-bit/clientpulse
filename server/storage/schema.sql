-- ClientPulse HubSpot OAuth persistence.
-- Apply through your chosen PostgreSQL migration process.
-- Never store plaintext access or refresh tokens in these tables.

CREATE TABLE IF NOT EXISTS clientpulse_hubspot_oauth_states (
  state_digest TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at_ms BIGINT NOT NULL CHECK (expires_at_ms > 0)
);

CREATE INDEX IF NOT EXISTS clientpulse_hubspot_oauth_states_expiry_idx
  ON clientpulse_hubspot_oauth_states (expires_at_ms);

CREATE TABLE IF NOT EXISTS clientpulse_hubspot_tokens (
  user_id TEXT PRIMARY KEY,
  encrypted_tokens TEXT NOT NULL,
  expires_at_ms BIGINT NOT NULL CHECK (expires_at_ms > 0),
  scopes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
