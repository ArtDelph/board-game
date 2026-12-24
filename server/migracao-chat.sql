-- Cole no Supabase: SQL Editor > New query > Run (uma vez). Conversas entre amigos.
create table if not exists mensagem (
  id bigint generated always as identity primary key, de integer not null references usuario(id), para integer not null references usuario(id),
  txt text not null, lida boolean not null default false, criado_em bigint not null);
create index if not exists mensagem_par on mensagem (least(de, para), greatest(de, para), id desc);
create index if not exists mensagem_nova on mensagem (para) where not lida;
alter table mensagem enable row level security;
grant all on mensagem to service_role;
