// Regras de pontuação (as mesmas da função score_top20 no supabase/schema.sql).
// Se mudar aqui, mude lá também.

export const RULES = [
  { label: 'Cravou a posição', dist: 0, pts: 10 },
  { label: 'Errou por 1 posição', dist: 1, pts: 6 },
  { label: 'Errou por 2', dist: 2, pts: 4 },
  { label: 'Errou por 3', dist: 3, pts: 3 },
  { label: 'Errou por 4 ou 5', dist: 5, pts: 2 },
  { label: 'Está no Top 20, mas longe', dist: 99, pts: 1 },
];
export const BONUS_TOP1 = 5; // bônus por cravar o #1
export const MAX_SCORE = 20 * 10 + BONUS_TOP1; // 205

export function pointsFor(rank, pid, official) {
  if (!pid || !official) return null;
  const j = official.indexOf(pid);
  if (j === -1) return { pts: 0, dist: null };
  const d = Math.abs(rank - 1 - j);
  const rule = RULES.find((r) => d <= r.dist);
  return { pts: rule.pts + (d === 0 && rank === 1 ? BONUS_TOP1 : 0), dist: d };
}

export function totalScore(list, official) {
  if (!official) return null;
  return list.reduce((s, pid, i) => s + (pointsFor(i + 1, pid, official)?.pts || 0), 0);
}
