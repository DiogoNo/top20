# Bolão Top 20 de 2026 · CS2

Bolão pra chutar os 20 melhores jogadores de CS2 de 2026. Cada um monta o seu Top 20 (com drag-and-drop), salva, e quando o ranking oficial sai o admin lança a lista e o app calcula os pontos e o ranking dos participantes.

Stack: Vite + React + Supabase (Auth, Postgres e RLS) + Vercel.

## Pontuação

| Acerto | Pontos |
|---|---|
| Cravou a posição | 10 |
| Errou por 1 | 6 |
| Errou por 2 | 4 |
| Errou por 3 | 3 |
| Errou por 4 ou 5 | 2 |
| Está no Top 20 oficial, mas longe | 1 |
| Bônus por cravar o #1 | +5 |

Máximo: 205. Desempate: mais posições cravadas, depois quem salvou primeiro.
As regras estão em `src/scoring.js` e na função `score_top20` do `supabase/schema.sql`. Se mudar uma, mude a outra.

## 1. Supabase (já configurado)

Usa o mesmo projeto do Ilha do Bolão (`copa2026`), então quem já tem conta lá entra com o mesmo Google/e-mail.
Os dados ficam no schema `top20` (tabelas `picks`, `admins`, `settings`); as tabelas da Copa não foram tocadas.
O `.env` já vem com a URL e a chave pública (publishable) do projeto.

Falta só, no painel do Supabase:
1. **Project Settings → Data API → Exposed schemas**: adicione `top20` e salve.
2. **Authentication → URL Configuration → Redirect URLs**: adicione `https://top20.ilhadobolao.com.br/**`.

Prazo padrão dos palpites: 31/12/2026 23:59 (Fortaleza). Muda na aba Admin.

## 2. Rodar local

```bash
npm install
npm run dev
```

## 3. Vercel + domínio top20.ilhadobolao.com.br

1. Suba a pasta pro GitHub.
2. Vercel → **Add New → Project** → o repositório. Preset Vite, build `npm run build`, output `dist`.
3. **Environment Variables** (as mesmas do `.env`):
   - `VITE_SUPABASE_URL` = `https://jkispxomrosoevbyfsze.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `sb_publishable_7Xt3dg2yTp65tEwF6P7reQ_60vQSVUC`
4. Deploy. Depois **Settings → Domains → Add** → `top20.ilhadobolao.com.br`.
   - Se o DNS do ilhadobolao.com.br já está na Vercel (nameservers da Vercel), funciona na hora.
   - Se o DNS está no Registro.br/outro, crie lá: `CNAME top20 → cname.vercel-dns.com`.

## Dados

- `src/vrs.js`: top 100 times do ranking oficial da Valve (VRS de 07/12/2026) com os elencos, 498 jogadores. Fonte: github.com/ValveSoftware/counter-strike_regional_standings. Pra atualizar, troque pelo arquivo mais novo.
- `src/data.js`: torneios de 2026, títulos por time e jogadores com dados detalhados (nome, país, função, MVPs). Títulos são atribuídos pelo elenco atual do time; ajuste `titles`/`finals` direto no jogador quando ele trocou de time no meio do ano.
- Fotos e perfil: `npm run liquipedia` busca na API pública do Liquipedia a foto, o nome real, a data de nascimento, o país e a função de cada jogador da base. Gera `src/liquipedia.json` (texto CC BY-SA, vai pro git) e baixa as fotos em `public/fotos/` (fora do git). As fotos têm direitos dos organizadores (BLAST, ESL, PGL...) e o Liquipedia só tem permissão pra uso próprio, então servem pra estudo local, não pra site publicado. Rodar de novo baixa só o que falta; `npm run liquipedia -- --force` refaz tudo. O que estiver escrito em `data.js` (ex.: `photo`, `name`, `role`) tem prioridade sobre o Liquipedia. Sem foto, o app mostra o boneco na cor do time.
- Stats: `npm run hltv-stats` lê a página de jogadores da HLTV salva no navegador (Ctrl+S, "somente HTML") em `dados/hltv-stats.html` e gera `src/stats.json` (rating 3.0, K-D/24, round swing, eco swing, mapas). Página de 2026: https://www.hltv.org/stats/players?startDate=2026-01-01&endDate=2026-12-31. A pasta `dados/` fica fora do git. A HLTV só lista quem jogou um mínimo de mapas no período, então alguns jogadores ficam sem stats.
- Logos: `npm run liquipedia-logos` (depois do `npm run liquipedia`) baixa do Liquipedia o logo de cada time, em versão pra fundo claro e escuro, em `public/logos/lp/` (fora do git) e gera `src/logos.json`. Prefere a versão só com o símbolo. Logo oficial colocado em `TEAM_LOGOS` (`data.js`) tem prioridade. Time sem logo mostra um escudo genérico na cor do time.
- Homônimos: o `npm run liquipedia` confere se o perfil é da pessoa certa pelo time (ex.: "alex" da KOI é "Alex (Spanish player)", não o "Alex" chinês). Quando não dá pra confirmar, o jogador fica sem perfil e sem foto em vez de mostrar outra pessoa.
