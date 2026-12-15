# Logos dos times

1. Pegue o logo no kit de imprensa oficial do time (ou com autorização do time).
2. Salve aqui com o nome do time em minúsculas, ex.: `falcons.svg`, `furia.png`.
3. Registre em `src/data.js`, no objeto `TEAM_LOGOS`:
   ```js
   export const TEAM_LOGOS = {
     Falcons: '/logos/falcons.svg',
     FURIA: '/logos/furia.png',
   };
   ```
O nome à esquerda tem que ser igual ao nome do time no app (ex.: `NAVI`, `Vitality`, `The MongolZ`).
Time sem logo continua com o quadradinho da cor dele.
