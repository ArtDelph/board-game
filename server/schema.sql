-- Cole no Supabase: SQL Editor > New query > Run (uma vez).
create table if not exists usuario (
  id serial primary key, nome text not null, nome_lc text not null unique,
  senha_hash text not null, avatar text, criado_em bigint not null);
create table if not exists sessao (
  token text primary key, usuario_id integer not null references usuario(id), criado_em bigint not null);
create table if not exists amizade (
  a_id integer not null, b_id integer not null, status text not null, criado_em bigint not null,
  primary key (a_id, b_id));
create table if not exists partida (
  id serial primary key, jogo text not null, match_id text not null unique, fim bigint not null, vencedor_assento integer);
create table if not exists partida_jogador (
  partida_id integer not null, usuario_id integer not null, assento integer not null, resultado text not null);
create index if not exists pj_usuario on partida_jogador (usuario_id);
create table if not exists assento_usuario (
  match_id text not null, assento integer not null, usuario_id integer not null, primary key (match_id, assento));
create table if not exists partida_estado (
  match_id text primary key, jogo text not null, state jsonb, initial jsonb, metadata jsonb, log jsonb, atualizado bigint not null);

-- Seguranca: so a chave secreta (servidor) acessa; a chave publica nao le nada.
alter table usuario enable row level security;
alter table sessao enable row level security;
alter table amizade enable row level security;
alter table partida enable row level security;
alter table partida_jogador enable row level security;
alter table assento_usuario enable row level security;
alter table partida_estado enable row level security;

-- Permissoes: a chave secreta (role service_role) precisa de acesso as tabelas e sequences.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
