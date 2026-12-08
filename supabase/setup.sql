-- =====================================================================
-- Tejas Tarle portfolio: ONE-STEP SETUP (Dec 2026)
-- Creates the tables (if missing), security policies and indexes, then
-- loads the current content from src/content/fallback.ts and the résumé.
--
-- Supabase -> SQL Editor -> New query -> paste this whole file -> Run.
-- Safe to re-run: it never duplicates rows.
-- =====================================================================

-- ---------------------------------------------------------------- 1. schema

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- projects
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  title       text not null,
  tagline     text not null default '',
  body        text,
  category    text not null default 'web'
              check (category in ('web','android','enterprise','academic')),
  stack       text[] not null default '{}',
  repo_url    text,
  live_url    text,
  cover_url   text,
  language    text,
  featured    boolean not null default false,
  year        int not null default extract(year from now()),
  sort_order  int not null default 99,
  published   boolean not null default true,
  updated_at  timestamptz not null default now()
);

-- ------------------------------------------------------------- experience
create table if not exists public.experience (
  id              uuid primary key default gen_random_uuid(),
  role            text not null,
  company         text not null,
  location        text,
  employment_type text,
  start_date      date not null,
  end_date        date,
  highlights      text[] not null default '{}',
  sort_order      int not null default 99
);

-- --------------------------------------------------------- certifications
create table if not exists public.certifications (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  issuer         text not null,
  year           int,
  credential_url text,
  sort_order     int not null default 99
);

-- ------------------------------------------------------------------ posts
create table if not exists public.posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  title        text not null,
  excerpt      text not null default '',
  body         text not null default '',
  cover_url    text,
  tags         text[] not null default '{}',
  published    boolean not null default false,
  published_at timestamptz not null default now()
);

-- ------------------------------------------------------- contact messages
create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  body       text not null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- Row Level Security
--   Public: read published rows only.
--   Authenticated (you): full control.
-- =====================================================================

alter table public.projects       enable row level security;
alter table public.experience     enable row level security;
alter table public.certifications enable row level security;
alter table public.posts          enable row level security;
alter table public.messages       enable row level security;

-- Projects
drop policy if exists "public reads published projects" on public.projects;
create policy "public reads published projects"
  on public.projects for select
  using (published = true);

drop policy if exists "admin manages projects" on public.projects;
create policy "admin manages projects"
  on public.projects for all
  to authenticated
  using (true) with check (true);

-- Experience (all public)
drop policy if exists "public reads experience" on public.experience;
create policy "public reads experience"
  on public.experience for select using (true);

drop policy if exists "admin manages experience" on public.experience;
create policy "admin manages experience"
  on public.experience for all
  to authenticated using (true) with check (true);

-- Certifications (all public)
drop policy if exists "public reads certifications" on public.certifications;
create policy "public reads certifications"
  on public.certifications for select using (true);

drop policy if exists "admin manages certifications" on public.certifications;
create policy "admin manages certifications"
  on public.certifications for all
  to authenticated using (true) with check (true);

-- Posts
drop policy if exists "public reads published posts" on public.posts;
create policy "public reads published posts"
  on public.posts for select using (published = true);

drop policy if exists "admin manages posts" on public.posts;
create policy "admin manages posts"
  on public.posts for all
  to authenticated using (true) with check (true);

-- Messages: anyone may write, only you may read.
drop policy if exists "anyone sends a message" on public.messages;
create policy "anyone sends a message"
  on public.messages for insert
  to anon, authenticated with check (true);

drop policy if exists "admin reads messages" on public.messages;
create policy "admin reads messages"
  on public.messages for select
  to authenticated using (true);

-- ----------------------------------------------------------- performance
create index if not exists projects_sort_idx on public.projects (sort_order);
create index if not exists projects_pub_idx  on public.projects (published);
create index if not exists posts_pub_idx     on public.posts (published, published_at desc);

-- ---------------------------------------------------------------- 2. content

begin;

-- Projects: upsert the curated set, unpublish everything else.
insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('ai-marketing-agent', 'AI Marketing Agent', 'LLM agent with tool calling that automates marketing workflows, grounded in company data through RAG.', 'Built at Agix International: an LLM-driven agent with tool calling that automates marketing workflows and works through the organisation''s internal backend services over REST APIs.

The agent''s answers are grounded in company data by RAG pipelines covering document ingestion, chunking, embeddings and vector search.

Internal project; the code is not public.', 'enterprise', array['LLM','Tool calling','RAG','Embeddings','Vector search','Node.js','REST APIs']::text[], null, null, true, 2026, -1, true, '2026-12-01')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('merkmetryx', 'Merkmetryx', 'Market research and analytics platform with three payment gateways behind one internal interface.', 'Architected the full backend: REST APIs, authentication, role-based access control, a survey data ingestion pipeline and automated report generation.

Integrated Razorpay, Stripe and PayPal through their direct APIs, covering order creation, signature and webhook verification, refunds, and reconciliation of pending and failed transactions.

Normalised three provider response formats behind a single payment interface, so the application layer never depends on a specific gateway.', 'enterprise', array['Node.js','Express','MongoDB','ReactJS','Razorpay','Stripe','PayPal']::text[], null, 'TypeScript', true, 2026, 0, true, '2026-09-30')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('ecokart', 'EcoKart', 'E-commerce platform with an idempotent, webhook-driven order state machine.', 'Built the catalogue, cart, order and checkout services, with authentication and integrated payments.

Designed the order state machine (created, paid, fulfilled, refunded) with idempotent, webhook-driven updates, preventing duplicate charges and stale order state.', 'web', array['Node.js','Express','MongoDB','ReactJS','Webhooks']::text[], 'https://github.com/Tejastarle/EcoKart', 'TypeScript', true, 2026, 1, true, '2026-09-30')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('apex-crm', 'Apex CRM', 'Client and sales management backend: lead pipeline, customer records and role-based dashboards.', 'Delivered the CRM backend end to end as a freelance engagement, from schema design and API build to deployment and client handover.

Covers the lead pipeline, customer records, role-based dashboards and activity tracking.', 'enterprise', array['Node.js','Express','MongoDB','REST','RBAC']::text[], 'https://github.com/Tejastarle/Apex-CRM', 'JavaScript', true, 2026, 2, true, '2026-09-30')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('doortodoor-marketing', 'DoorToDoor Marketing', 'Field campaign tracking and lead capture.', null, 'enterprise', array['TypeScript','React']::text[], 'https://github.com/Tejastarle/doortodoor-marketing', 'TypeScript', false, 2026, 3, true, '2026-08-14')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('project-management', 'Project Management', 'Sprint boards, task assignment and delivery tracking.', null, 'enterprise', array['Node.js','JavaScript']::text[], 'https://github.com/Tejastarle/Project_Management-master', 'JavaScript', false, 2025, 4, true, '2025-09-30')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('daddus-biryani', 'Daddus Biryani', 'Restaurant ordering, from menu to checkout.', null, 'web', array['TypeScript','React']::text[], 'https://github.com/Tejastarle/daddus-biryani-complete', 'TypeScript', false, 2026, 5, true, '2026-08-06')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('women-safety-app', 'Women Safety App', 'SOS alerts and live GPS tracking on Firebase. Published in IJARIIE, Vol. 11, 2025.', 'Real-time safety application with SOS alerting, live GPS tracking and emergency contact coordination, synced through Firebase Realtime Database.

Published as research in IJARIIE, Volume 11, 2025.', 'android', array['Java','Android','Firebase','GPS']::text[], 'https://github.com/Tejastarle/WomenSafetyApp', 'Java', false, 2025, 6, true, '2025-01-30')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('smart-city', 'Smart City', 'Civic services and issue reporting interface.', null, 'web', array['JavaScript','HTML','CSS']::text[], 'https://github.com/Tejastarle/smart-city', 'HTML', false, 2026, 7, true, '2026-04-21')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('sparkwomen', 'SparkWomen', 'Emergency response companion app.', null, 'android', array['Java','Firebase']::text[], 'https://github.com/Tejastarle/SparkWomen', 'Java', false, 2025, 8, true, '2025-04-11')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('plantbio-dictionary', 'PlantBio Dictionary', 'Plant identification and reference app.', null, 'android', array['Java','Android']::text[], 'https://github.com/Tejastarle/PlantBioDictionary', 'Java', false, 2025, 9, true, '2025-02-12')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('baoiam-app', 'Baoiam App', 'Learning app built with Kotlin and Jetpack Compose.', null, 'android', array['Kotlin','Jetpack Compose']::text[], 'https://github.com/Tejastarle/BaoiamApp', 'Kotlin', false, 2024, 10, true, '2024-09-04')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('baoiam-official', 'Baoiam Official', 'Cross-platform learning client in Flutter.', null, 'android', array['Dart','Flutter']::text[], 'https://github.com/Tejastarle/Baoiam_Official-main', 'Dart', false, 2024, 11, true, '2024-08-28')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

insert into public.projects (slug, title, tagline, body, category, stack, repo_url, language, featured, year, sort_order, published, updated_at)
values ('infinity', 'Infinity', 'Motion-led marketing website.', null, 'web', array['JavaScript','CSS']::text[], 'https://github.com/Tejastarle/infinity-', 'CSS', false, 2025, 12, true, '2025-12-29')
on conflict (slug) do update set title = excluded.title, tagline = excluded.tagline, body = excluded.body, category = excluded.category, stack = excluded.stack, repo_url = excluded.repo_url, language = excluded.language, featured = excluded.featured, year = excluded.year, sort_order = excluded.sort_order, published = excluded.published, updated_at = excluded.updated_at;

update public.projects set published = false
where slug not in ('ai-marketing-agent', 'merkmetryx', 'ecokart', 'apex-crm', 'doortodoor-marketing', 'project-management', 'daddus-biryani', 'women-safety-app', 'smart-city', 'sparkwomen', 'plantbio-dictionary', 'baoiam-app', 'baoiam-official', 'infinity');

-- Experience: replace with the résumé timeline.
delete from public.experience;
insert into public.experience (role, company, location, employment_type, start_date, end_date, highlights, sort_order)
values ('Backend Engineer', 'Agix International Pvt. Ltd.', 'Remote', 'Full-time', '2025-12-01', null, array['Built an AI marketing agent: an LLM-driven agent with tool calling that automates marketing workflows, wired into internal backend services through REST APIs.','Developed RAG pipelines (document ingestion, chunking, embeddings and vector search) to ground LLM responses in company data.','Backend services for the corporate platform and internal tools in Node.js, Express and MongoDB: REST APIs, authentication, RBAC and deployment pipelines.','Introduced CI/CD and release SOPs that cut manual release effort by ~30%; delivery owner for 15+ client projects at 95% on-time.']::text[], 1);
insert into public.experience (role, company, location, employment_type, start_date, end_date, highlights, sort_order)
values ('Full-Stack Developer & Team Lead', 'Apex Infinity Tech', 'Nashik, India', 'Full-time', '2025-05-01', '2025-12-01', array['Primary developer on 5 live client projects using React, Node.js, Express and MongoDB.','Promoted to Team Lead: ran code reviews and sprint stand-ups; team KPI achievement up 40%.']::text[], 2);
insert into public.experience (role, company, location, employment_type, start_date, end_date, highlights, sort_order)
values ('Android Developer', 'Baoiam Innovations', 'India', 'Internship', '2024-07-01', '2024-10-01', array['Led a production Android app in Java, from screen architecture to backend API contracts.','Razorpay and Stripe integration: server-side order creation, signature verification, callbacks, and failure and retry handling.','OAuth and OTP login with token refresh; Firebase live sync and push notifications; reported UX defects down 25%.']::text[], 3);
insert into public.experience (role, company, location, employment_type, start_date, end_date, highlights, sort_order)
values ('Web Developer', 'Faith Group', 'India', 'Internship', '2023-11-01', '2024-03-01', array['Built and maintained full-stack client applications; deployed and ran 10+ live websites on Linux (hosting, DNS, SSL).']::text[], 4);

-- Certifications: keep only the ones on the résumé.
delete from public.certifications;
insert into public.certifications (name, issuer, year, credential_url, sort_order)
values ('Oracle Certified Foundations Associate', 'Oracle', 2024, null, 1);
insert into public.certifications (name, issuer, year, credential_url, sort_order)
values ('Android Developer Internship', 'AICTE', 2024, null, 2);

commit;
