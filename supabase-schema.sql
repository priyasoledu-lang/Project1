-- ============================================================
-- Certificate Portal - Supabase Database Schema
-- Run this in your Supabase SQL Editor:
-- https://supabase.com → Your Project → SQL Editor → New Query
-- ============================================================

-- Table: batches
-- Stores each certificate event/batch created by admin
create table if not exists batches (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,         -- URL-friendly ID for student link
  event_name  text not null,
  org_name    text not null default '',
  issue_date  text not null default '',
  sub_text    text not null default 'for successfully completing',
  template    text not null default 'elegant',
  accent      text not null default '#B8860B',
  access_code text default '',              -- optional access code for students
  verify_mode text not null default 'name', -- 'name' | 'code' | 'both'
  created_at  timestamptz default now()
);

-- Table: recipients
-- Stores all recipient names linked to a batch
create table if not exists recipients (
  id         uuid primary key default gen_random_uuid(),
  batch_id   uuid references batches(id) on delete cascade,
  name       text not null,
  created_at timestamptz default now()
);

-- Table: downloads
-- Tracks certificate downloads per recipient (optional analytics)
create table if not exists downloads (
  id           uuid primary key default gen_random_uuid(),
  batch_id     uuid references batches(id) on delete cascade,
  recipient_id uuid references recipients(id) on delete cascade,
  downloaded_at timestamptz default now()
);

-- Enable Row Level Security
alter table batches    enable row level security;
alter table recipients enable row level security;
alter table downloads  enable row level security;

-- RLS Policies: allow public read (student portal needs it)
create policy "Public read batches"    on batches    for select using (true);
create policy "Public read recipients" on recipients for select using (true);
create policy "Public insert downloads" on downloads for insert with check (true);

-- Allow insert/update for batches and recipients (admin uses anon key)
create policy "Anon insert batches"    on batches    for insert with check (true);
create policy "Anon update batches"    on batches    for update using (true);
create policy "Anon delete batches"    on batches    for delete using (true);
create policy "Anon insert recipients" on recipients for insert with check (true);
create policy "Anon delete recipients" on recipients for delete using (true);

-- Index for fast slug lookup
create index if not exists idx_batches_slug on batches(slug);
create index if not exists idx_recipients_batch on recipients(batch_id);
