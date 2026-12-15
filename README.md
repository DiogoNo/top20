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
- Fotos: o app mostra avatar com as iniciais na cor do time. Se tiver fotos que você possa usar, coloque em `public/fotos/` e preencha `photo: '/fotos/nick.jpg'` no jogador em `data.js`.
