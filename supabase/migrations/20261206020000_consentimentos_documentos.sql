-- Amplia os documentos aceitos e registra o pacote de documentos por perfil no cadastro
alter table public.consentimentos drop constraint if exists consentimentos_documento_check;
alter table public.consentimentos add constraint consentimentos_documento_check check (documento in ('termos','termos-personal','privacidade','seguranca','cancelamento','pagamentos','comunidade','permissoes'));
-- handle_new_user: ver versão aplicada no projeto (insere termos/privacidade/cancelamento/comunidade e, para personal, termos-personal/pagamentos)
