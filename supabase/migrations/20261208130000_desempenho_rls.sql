-- Desempenho e acesso: auth.uid() avaliado uma vez por consulta nas regras antigas,
-- índices nas chaves estrangeiras que ainda não tinham, e denúncia só pela função denunciar().

alter policy consent_read on public.consentimentos to authenticated
  using (user_id = (select auth.uid()));

alter policy den_read on public.denuncias to authenticated
  using (autor_id = (select auth.uid()));
alter policy den_insert on public.denuncias to authenticated
  with check (autor_id = (select auth.uid()) and public.eh_participante(agendamento_id));
-- A denúncia passa por public.denunciar(), que valida o motivo, o alvo e pode bloquear junto.
revoke insert on public.denuncias from authenticated;

alter policy pt_owner_update on public.personal_trainers to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
alter policy pt_read on public.personal_trainers to authenticated
  using (cref_validado or profile_id = (select auth.uid()));

alter policy profiles_self_read on public.profiles to authenticated
  using (id = (select auth.uid()));
alter policy profiles_self_update on public.profiles to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

alter policy sos_insert on public.sos_eventos to authenticated
  with check (acionado_por = (select auth.uid()) and public.eh_participante(agendamento_id));
alter policy sos_read on public.sos_eventos to authenticated
  using (acionado_por = (select auth.uid()));

create index if not exists avaliacoes_aluno_idx on public.avaliacoes (aluno_id);
create index if not exists avaliacoes_personal_idx on public.avaliacoes (personal_id);
create index if not exists compartilhamentos_agendamento_idx on public.compartilhamentos (agendamento_id);
create index if not exists denuncias_agendamento_idx on public.denuncias (agendamento_id);
create index if not exists denuncias_autor_idx on public.denuncias (autor_id);
create index if not exists mensagens_autor_idx on public.mensagens (autor_id);
create index if not exists sos_eventos_acionado_por_idx on public.sos_eventos (acionado_por);
create index if not exists sos_eventos_agendamento_idx on public.sos_eventos (agendamento_id);
