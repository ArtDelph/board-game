-- Cole no Supabase: SQL Editor > New query > Run (uma vez). Fotos da turma (Dixit) e blefes (conquistas).
create table if not exists foto_turma (
  id text primary key, usuario_id integer not null references usuario(id), img text not null, criado_em bigint not null);
create index if not exists foto_usuario on foto_turma (usuario_id);
create table if not exists blefe (
  match_id text not null, usuario_id integer not null, n integer not null, primary key (match_id, usuario_id));
alter table foto_turma enable row level security;
alter table blefe enable row level security;
grant all on foto_turma, blefe to service_role;
