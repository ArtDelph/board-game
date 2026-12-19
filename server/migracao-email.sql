-- Rode uma vez no Supabase: SQL Editor > New query > Run.
alter table usuario add column if not exists email text;
alter table usuario add column if not exists google_sub text;
create unique index if not exists usuario_email_lc on usuario (lower(email));
create unique index if not exists usuario_google on usuario (google_sub);
alter table sessao add column if not exists expira bigint;
create table if not exists reset_senha (
  token_hash text primary key, usuario_id integer not null, expira bigint not null);
alter table reset_senha enable row level security;
grant all on all tables in schema public to service_role;
