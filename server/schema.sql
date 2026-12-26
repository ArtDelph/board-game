-- Cole no Supabase: SQL Editor > New query > Run (idempotente; inclui todas as migracoes e indices).
create table if not exists usuario (
  id serial primary key, nome text not null, nome_lc text not null unique,
  senha_hash text not null, avatar text, email text, google_sub text, criado_em bigint not null);
alter table usuario add column if not exists email text;
alter table usuario add column if not exists google_sub text;
create unique index if not exists usuario_email_lc on usuario (lower(email));
create unique index if not exists usuario_google on usuario (google_sub);

create table if not exists sessao (
  token text primary key, usuario_id integer not null references usuario(id), criado_em bigint not null, expira bigint);
alter table sessao add column if not exists expira bigint;
create index if not exists sessao_usuario on sessao (usuario_id);

create table if not exists reset_senha (
  token_hash text primary key, usuario_id integer not null references usuario(id), expira bigint not null);

create table if not exists amizade (
  a_id integer not null, b_id integer not null, status text not null, criado_em bigint not null,
  primary key (a_id, b_id));
create index if not exists amizade_b on amizade (b_id);
create unique index if not exists amizade_par on amizade (least(a_id, b_id), greatest(a_id, b_id));

create table if not exists partida (
  id serial primary key, jogo text not null, match_id text not null unique, fim bigint not null, vencedor_assento integer);
create table if not exists partida_jogador (
  partida_id integer not null, usuario_id integer not null, assento integer not null, resultado text not null);
create index if not exists pj_usuario on partida_jogador (usuario_id);
create unique index if not exists pj_partida_assento on partida_jogador (partida_id, assento);

create table if not exists assento_usuario (
  match_id text not null, assento integer not null, usuario_id integer not null, primary key (match_id, assento));
create table if not exists partida_estado (
  match_id text primary key, jogo text not null, state jsonb, initial jsonb, metadata jsonb, log jsonb, atualizado bigint not null);
create index if not exists pe_jogo_atualizado on partida_estado (jogo, atualizado);

create table if not exists mensagem (
  id bigint generated always as identity primary key, de integer not null references usuario(id), para integer not null references usuario(id),
  txt text not null, lida boolean not null default false, criado_em bigint not null);
create index if not exists mensagem_de_para on mensagem (de, para, id desc);
create index if not exists mensagem_nova on mensagem (para) where not lida;

create table if not exists foto_turma (
  id text primary key, usuario_id integer not null references usuario(id), img text not null, criado_em bigint not null);
create index if not exists foto_usuario on foto_turma (usuario_id);
create table if not exists blefe (
  match_id text not null, usuario_id integer not null, n integer not null, primary key (match_id, usuario_id));
create index if not exists blefe_usuario on blefe (usuario_id);

create table if not exists erro_tela (
  id bigint generated always as identity primary key,
  msg text not null, pilha text not null default '', onde text not null default '',
  jogo text not null default '', sala text not null default '', criado_em bigint not null);

-- Seguranca: so a chave secreta (servidor) acessa; a chave publica nao le nada.
alter table usuario enable row level security;
alter table sessao enable row level security;
alter table reset_senha enable row level security;
alter table amizade enable row level security;
alter table partida enable row level security;
alter table partida_jogador enable row level security;
alter table assento_usuario enable row level security;
alter table partida_estado enable row level security;
alter table mensagem enable row level security;
alter table foto_turma enable row level security;
alter table blefe enable row level security;
alter table erro_tela enable row level security;

-- Permissoes: a chave secreta (role service_role) precisa de acesso as tabelas e sequences.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
