-- Volta o banco da demonstração ao seed (#63). Rode no SQL Editor do projeto rotta-demo no Supabase
-- e depois reinicie o serviço rotta-api na Render: na subida, a API aplica as migrations e o seed.
--
-- Apaga o esquema inteiro porque a auditoria só aceita inserção (um gatilho recusa DELETE e
-- TRUNCATE em eventos_auditoria). Os arquivos do bucket "evidencias" ficam, sem referência no banco.
-- NUNCA rode isto num banco com dados reais: este script é só para o ambiente da banca.
drop schema if exists public cascade;
create schema public;
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all on schema public to postgres, service_role;
