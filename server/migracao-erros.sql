-- Cole no Supabase: SQL Editor > New query > Run (uma vez). Registro de telas que quebraram.
create table if not exists erro_tela (
  id bigint generated always as identity primary key, msg text not null, pilha text not null default '', onde text not null default '',
  jogo text not null default '', sala text not null default '', criado_em bigint not null);
create index if not exists erro_tela_quando on erro_tela (criado_em desc);
alter table erro_tela enable row level security;
grant all on erro_tela to service_role;
-- Ver os últimos: select to_timestamp(criado_em/1000) as quando, jogo, sala, msg from erro_tela order by criado_em desc limit 50;
