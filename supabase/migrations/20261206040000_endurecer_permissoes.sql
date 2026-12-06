-- Endurecimento de permissões (princípio do menor privilégio).
-- As políticas de RLS já bloqueiam escritas indevidas; aqui removemos também os
-- GRANTs que não são necessários, para que um erro futuro de política não abra brecha.

-- 1) Visitante sem login (anon) não lê nem escreve nada: todo o app exige sessão.
revoke all on all tables in schema public from anon;

-- 2) Ninguém do lado do app usa TRUNCATE, TRIGGER ou REFERENCES.
revoke truncate, trigger, references on all tables in schema public from authenticated;

-- 3) Views são somente leitura.
revoke insert, update, delete on public.agendamentos_detalhe, public.avaliacoes_detalhe, public.public_personal_trainers from authenticated;

-- 4) Tabelas alteradas só por RPC (security definer) ou pelo servidor de pagamento.
revoke insert, update, delete on public.agendamentos, public.pagamentos, public.compartilhamentos, public.consentimentos from authenticated;

-- 5) Perfis e cadastro profissional: criados pelo gatilho de cadastro, excluídos pela RPC de exclusão.
revoke insert, delete on public.profiles, public.personal_trainers from authenticated;

-- 6) Registros imutáveis: só inserção (com política) e leitura.
revoke update, delete on public.avaliacoes, public.mensagens, public.sos_eventos, public.denuncias from authenticated;

-- 7) Novas tabelas não herdam permissões amplas por padrão.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke truncate, trigger, references on tables from authenticated;
