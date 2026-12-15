O schema que está em produção é o `top20` no projeto Supabase `copa2026` (o mesmo do Ilha do Bolão).
Ele foi aplicado como a migration `top20_bolao_2026` (veja em Database → Migrations no painel).
As tabelas da Copa (public.*) não foram alteradas; o Top 20 só LÊ public.profiles (nome e foto).

`schema-standalone-antigo.sql` é a versão pra um projeto Supabase separado, caso um dia queira desmembrar.
