-- MACHA runtime database baseline.
-- Apply only to the selected private Supabase project after project approval.
-- The application accesses this schema with a server-side service-role secret.
-- Never expose that secret to browser code.

create schema if not exists macha_private;
revoke all on schema macha_private from public, anon, authenticated;
grant usage on schema macha_private to service_role;

create table if not exists macha_private.agents (
  agent_id text primary key,
  display_name text not null,
  provider text not null,
  enabled boolean not null default true,
  scopes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists macha_private.devices (
  device_id uuid primary key,
  display_name text not null,
  platform text not null,
  public_key text,
  status text not null check (status in ('pending', 'active', 'offline', 'revoked')),
  capabilities jsonb not null default '{}'::jsonb,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists macha_private.execution_receipts (
  receipt_id uuid primary key,
  request_id uuid not null,
  operation_id uuid not null,
  agent_id text not null references macha_private.agents(agent_id),
  device_id uuid references macha_private.devices(device_id),
  action text not null,
  decision text not null check (decision in ('allow', 'deny', 'error')),
  effect jsonb not null default '{}'::jsonb,
  previous_hash text,
  record_hash text not null unique,
  signature text,
  created_at timestamptz not null default now(),
  unique (operation_id)
);

create index if not exists execution_receipts_created_at_idx
  on macha_private.execution_receipts (created_at desc);
create index if not exists execution_receipts_agent_id_idx
  on macha_private.execution_receipts (agent_id, created_at desc);

create table if not exists macha_private.document_versions (
  document_id uuid not null,
  version integer not null check (version > 0),
  repository text not null,
  path text not null,
  commit_sha text not null,
  content_sha256 text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (document_id, version),
  unique (repository, path, commit_sha)
);

alter table macha_private.agents enable row level security;
alter table macha_private.devices enable row level security;
alter table macha_private.execution_receipts enable row level security;
alter table macha_private.document_versions enable row level security;

grant select, insert, update, delete on all tables in schema macha_private to service_role;