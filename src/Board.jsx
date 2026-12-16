import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext, closestCenter, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PLAYERS, SEASON, STATS_SOURCE, fmtRange } from './data.js';
import { pointsFor, BONUS_TOP1 } from './scoring.js';

export const SIZE = 20;
const byId = Object.fromEntries(PLAYERS.map((p) => [p.id, p]));

// Só aceita id de jogador da base ou "custom:Nome" curto. Qualquer outra coisa
// (ex.: token de login que veio no endereço) é descartada.
export const isValidPid = (pid) =>
  typeof pid === 'string' && (byId[pid] !== undefined || /^custom:[^=&#,/?]{1,30}$/.test(pid));
export const cleanList = (list) => Array.from({ length: SIZE }, (_, i) => (isValidPid(list?.[i]) ? list[i] : ''));

export const emptySlots = () => Array.from({ length: SIZE }, (_, i) => ({ slot: `s${i}`, pid: null }));
export const toSlots = (list) => {
  const clean = cleanList(list);
  return emptySlots().map((s, i) => ({ ...s, pid: clean[i] || null }));
};
export const toList = (slots) => slots.map((s) => s.pid || '');

// pid pode ser um id da base ou "custom:Nome"
export const resolve = (pid) => {
  if (!pid) return null;
  if (pid.startsWith('custom:')) {
    const nick = pid.slice(7);
    return { id: pid, nick, custom: true, team: '—', titles: [], finals: [], mvps: [], majors: 0, color: '#9aa4b2', teamRank: 999 };
  }
  return byId[pid] || null;
};

// Editor dos 20 campos. locked = só leitura; official = lista oficial pra mostrar pontos ganhos
export default function Board({ slots, setSlots, locked = false, official = null }) {
  const [picking, setPicking] = useState(null);
  const [viewing, setViewing] = useState(null);

  const sensors = useSensors(
    // mouse: arrasta depois de mover 6px (clique normal continua funcionando)
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // toque: segura ~0,2s pra arrastar; deslizar direto rola a página
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const used = new Set(slots.map((s) => s.pid).filter(Boolean));

  const onDragEnd = ({ active, over }) => {
    if (locked || !over || active.id === over.id) return;
    setSlots((prev) => {
      const from = prev.findIndex((s) => s.slot === active.id);
      const to = prev.findIndex((s) => s.slot === over.id);
      return arrayMove(prev, from, to);
    });
  };
  const choose = (pid) => {
    setSlots((prev) => prev.map((s, i) => (i === picking ? { ...s, pid } : s)));
    setPicking(null);
  };
  const remove = (i) => setSlots((prev) => prev.map((s, j) => (j === i ? { ...s, pid: null } : s)));

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={slots.map((s) => s.slot)} strategy={verticalListSortingStrategy}>
          <ol className="list">
            {slots.map((s, i) => (
              <Slot
                key={s.slot}
                id={s.slot}
                rank={i + 1}
                player={resolve(s.pid)}
                locked={locked}
                result={official ? pointsFor(i + 1, s.pid, official) : null}
                onPick={() => setPicking(i)}
                onView={(p) => setViewing(p)}
                onRemove={() => remove(i)}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {picking !== null && <Picker rank={picking + 1} used={used} onChoose={choose} onClose={() => setPicking(null)} />}
      {viewing && <PlayerModal player={viewing} onClose={() => setViewing(null)} />}
    </>
  );
}

function Slot({ id, rank, player, locked, result, onPick, onView, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: locked });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const tier = rank <= 1 ? 'gold' : rank <= 3 ? 'top3' : rank <= 10 ? 'top10' : '';
  const worth = 10 + (rank === 1 ? BONUS_TOP1 : 0);

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`slot ${tier} ${isDragging ? 'dragging' : ''} ${player ? 'filled' : ''} ${locked ? 'locked' : ''}`}
      aria-label={locked ? undefined : `Posição ${rank}. Arraste pra reordenar`}
      {...(locked ? {} : attributes)}
      {...(locked ? {} : listeners)}
    >
      <span className="rank" aria-hidden="true">{rank}</span>

      {player ? (
        <>
          <Avatar p={player} size={64} />
          <button className="who" onClick={() => onView(player)} style={{ '--team': player.color }}>
            <span className="nick">{player.nick}</span>
            <span className="team"><Flag cc={player.country} /><TeamTag p={player} /><RoleAge p={player} className="age" /></span>
            {/* terceira linha: só stats (a função fica no selo do avatar) */}
            {player.stats ? (
              <StatsLine s={player.stats} className="line3"><RoleAge p={player} className="role-age-m" /></StatsLine>
            ) : !player.custom && (
              <span className="line3"><span className="no-st">sem stats</span><RoleAge p={player} className="role-age-m" /></span>
            )}
          </button>
          <div className="badges">
            {player.titles.length > 0 && (
              <span className="trophies" title={player.titles.map((t) => t.name).join('\n')}>
                {[...player.titles].sort((a, b) => b.major - a.major).map((t) => <Trophy key={t.key} major={t.major} size={17} />)}
                {player.titles.length > 3 && <small className="more">+{player.titles.length - 3}</small>}
              </span>
            )}
          </div>
          {result ? (
            <span className={`pts got d${result.dist ?? 'x'}`} title={result.dist === null ? 'Fora do Top 20 oficial' : result.dist === 0 ? 'Cravou!' : `Errou por ${result.dist}`}>
              +{result.pts}
            </span>
          ) : (
            <span className="pts" title={`Cravando essa posição você ganha ${worth} pontos`}>vale {worth}</span>
          )}
          {!locked && <button className="icon" onClick={onRemove} onPointerDown={(e) => e.stopPropagation()} aria-label={`Tirar ${player.nick} da posição ${rank}`} title="Tirar da lista">✕</button>}
        </>
      ) : locked ? (
        <span className="empty off">—</span>
      ) : (
        <button className="empty" onClick={onPick}>Escolher jogador <small>vale até {worth} pts</small></button>
      )}
    </li>
  );
}

const fmt = (n, d = 2) => Number(n).toFixed(d).replace('.', ',');
const signed = (n, d) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n), d)}`;

// Cores dos stats. Rating: mesma regra da HLTV (verde a partir de 1,05, vermelho até 0,95).
// Os outros a HLTV não pinta; a faixa neutra foi escolhida pra deixar ~35% dos jogadores no meio, como no rating.
const band = (lim) => (v) => (v >= lim ? 'good' : v <= -lim ? 'bad' : '');
const STAT_DEFS = [
  { key: 'rating', label: 'rating', title: 'Rating 3.0 da HLTV', show: (v) => fmt(v), tone: (v) => (v >= 1.05 ? 'good' : v <= 0.95 ? 'bad' : '') },
  { key: 'netKills', label: 'K-D/24', cls: 'kd', title: 'Abates menos mortes a cada 24 rounds', show: (v) => signed(v, 1), tone: band(0.75) },
  { key: 'roundSwing', label: 'swing', long: 'round swing', cls: 'wide', title: 'Quanto o jogador muda a chance do time ganhar o round, em média', show: (v) => `${signed(v * 100, 1)}%`, tone: band(0.004) },
  { key: 'ecoSwing', label: 'eco swing', modalOnly: true, title: 'Duelos ganhos acima do esperado pelo equipamento', show: (v) => `${signed(v * 100, 1)}%`, tone: band(0.0075) },
  { key: 'maps', label: 'mapas', cls: 'wide', title: 'Mapas jogados no período', show: (v) => v, tone: () => '' },
];

// " · AWP · 26 anos" (no celular vira " · AWP · 26" e desce pra linha dos stats, via CSS)
function RoleAge({ p, className }) {
  if (!p.role && !p.age) return null;
  return (
    <span className={className} title={[p.role && ROLE_LABEL[p.role], p.age && `${p.age} anos`].filter(Boolean).join(', ')}>
      {p.role && <> · {p.role}</>}
      {p.age && <> · {p.age}<span className="anos"> anos</span></>}
    </span>
  );
}

function StatsLine({ s, keys, className = '', children }) {
  const defs = STAT_DEFS.filter((d) => (keys ? keys.includes(d.key) : !d.modalOnly) && s[d.key] != null);
  return (
    <span className={`stat-line ${className}`}>
      {defs.map((d) => (
        <span key={d.key} className={`st ${keys ? '' : d.cls || ''} ${d.tone(s[d.key])}`} title={d.title}><b>{d.show(s[d.key])}</b><span className="lbl"> {d.label}</span></span>
      ))}
      {children}
    </span>
  );
}

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function Picker({ rank, used, onChoose, onClose }) {
  const [q, setQ] = useState('');
  const inputRef = useRef(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const results = useMemo(() => {
    const n = norm(q.trim());
    return PLAYERS
      .filter((p) => !used.has(p.id))
      .filter((p) => !n || norm(p.nick).includes(n) || norm(p.name || '').includes(n) || norm(p.team).includes(n))
      .sort((a, b) => b.majors - a.majors || b.titles.length - a.titles.length || a.teamRank - b.teamRank || a.nick.localeCompare(b.nick));
  }, [q, used]);

  const exact = PLAYERS.some((p) => norm(p.nick) === norm(q.trim()));

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>Quem é o seu #{rank}?</h2>
          <button className="icon" onClick={onClose} aria-label="Fechar">✕</button>
        </div>
        <input
          ref={inputRef}
          className="search"
          placeholder="Digite o nick, nome ou time…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) onChoose(results[0].id); }}
        />
        <ul className="results">
          {results.map((p) => (
            <li key={p.id}>
              <button onClick={() => onChoose(p.id)} style={{ '--team': p.color }}>
                <span className="r-av"><Avatar p={p} size={48} lazy /></span>
                <span className="r-nick">{p.nick}</span>
                <span className="r-meta"><Flag cc={p.country} /><TeamTag p={p} />{p.teamRank < 999 ? ` #${p.teamRank} VRS` : ''}{p.role ? `, ${p.role}` : ''}{p.age ? `, ${p.age} anos` : ''}</span>
                <span className="r-st">
                  {p.stats ? <StatsLine s={p.stats} keys={['rating', 'netKills', 'roundSwing', 'maps']} /> : <span className="no-st">sem stats na HLTV</span>}
                </span>
                <span className="r-tro">
                  {p.titles.length ? p.titles.map((t) => <Trophy key={t.key} major={t.major} size={16} />) : 'sem títulos'}
                </span>
              </button>
            </li>
          ))}
          {q.trim() && !exact && !used.has(`custom:${q.trim()}`) && (
            <li>
              <button className="custom" onClick={() => onChoose(`custom:${q.trim()}`)}>
                + Adicionar “{q.trim()}” (fora da base)
              </button>
            </li>
          )}
          {!results.length && !q.trim() && <li className="none">Todos os jogadores da base já estão na sua lista.</li>}
        </ul>
      </div>
    </div>
  );
}

function PlayerModal({ player: p, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet player" onClick={(e) => e.stopPropagation()} style={{ '--team': p.color }}>
        <div className="sheet-head">
          <Avatar p={p} size={104} />
          <div style={{ flex: 1 }}>
            <div className="p-team">
              {!p.custom && <TeamLogo p={p} size={24} dark />}
              <span><b>{p.team}</b>{p.teamRank < 999 ? `, #${p.teamRank} no ranking da Valve (VRS)` : ''}{p.role ? `, ${p.role}` : ''}</span>
            </div>
            <h2 className="p-nick">{p.nick}</h2>
            {!p.custom && <div className="p-flag"><Flag cc={p.country} size={28} />{p.name && <span className="p-name">{p.name}</span>}</div>}
            {(p.age || p.proSince) && (
              <div className="p-bio">{[p.age && `${p.age} anos`, p.proSince && `profissional desde ${p.proSince}`].filter(Boolean).join(' · ')}</div>
            )}

          </div>
          <button className="icon" onClick={onClose} aria-label="Fechar">✕</button>
        </div>

        {p.custom ? (
          <p className="muted">Esse jogador não está na base, então não temos o histórico dele.</p>
        ) : (
          <>
            <div className="stats">
              <div><b>{p.titles.length}</b><span>títulos em {SEASON}</span></div>
              <div><b>{p.majors}</b><span>Major{p.majors === 1 ? '' : 's'}</span></div>
              <div><b>{p.mvps.length}</b><span>MVP{p.mvps.length === 1 ? '' : 's'}</span></div>
            </div>
            {p.stats && (
              <>
                <div className="stats">
                  {STAT_DEFS.map((d) => p.stats[d.key] != null && (
                    <div key={d.key} className={d.tone(p.stats[d.key])} title={d.title}><b>{d.show(p.stats[d.key])}</b><span>{d.long || d.label}</span></div>
                  ))}
                </div>
                {(STATS_SOURCE.fonte || STATS_SOURCE.periodo) && (
                  <p className="stats-src">
                    {[STATS_SOURCE.fonte, STATS_SOURCE.periodo].filter(Boolean).join(', ')}
                    {p.stats.hltv && <> · <a href={p.stats.hltv} target="_blank" rel="noreferrer">ver na HLTV</a></>}
                  </p>
                )}
              </>
            )}
            {!p.stats && (
              <p className="muted no-stats">Sem stats de {SEASON} na HLTV: a página de stats só lista quem jogou um número mínimo de mapas no período.</p>
            )}
            {p.highlight && <p className="highlight">{p.highlight}</p>}

            <h3>Troféus em {SEASON}</h3>
            {p.titles.length ? (
              <ul className="timeline">
                {p.titles.map((t) => (
                  <li key={t.key} className={t.major ? 'is-major' : ''}>
                    <span className="t-ico"><Trophy major={t.major} size={30} /></span>
                    <span className="t-date">{fmtRange(t.start, t.end)}</span>
                    <span className="t-name">{t.name}{t.major && <em>MAJOR</em>}</span>
                    {t.runnerUp && <span className="t-vs">final vs {t.runnerUp}</span>}
                  </li>
                ))}
              </ul>
            ) : <p className="muted">Não levantou nenhum troféu grande em {SEASON}.</p>}

            {p.history?.length > 0 && (
              <>
                <h3>Campeonatos em {SEASON}</h3>
                <ul className="history">
                  {p.history.map((h) => (
                    <li key={h.key} className={`pl-${placeTier(h.place)}`}>
                      <span className="h-place">{placeLabel(h.place)}</span>
                      <span className="h-name">{h.name}{h.major && <em>MAJOR</em>}</span>
                      <span className="h-date">{fmtRange(h.start, h.end)}</span>
                    </li>
                  ))}
                </ul>
                <p className="muted small h-note">Colocação do {p.team} em cada campeonato. Mostra os campeonatos em que a colocação do time foi confirmada.</p>
              </>
            )}

            {p.mvps.length > 0 && (
              <>
                <h3>MVP</h3>
                <ul className="chips">{p.mvps.map((m) => <li key={m.key}><Medal /> {m.name}</li>)}</ul>
              </>
            )}

            {(p.finals.length > 0 || p.note) && (
              <>
                <h3>Finais perdidas</h3>
                <ul className="chips silver">
                  {p.finals.map((f) => <li key={f.key}>{f.name} <small>(perdeu p/ {f.winner})</small></li>)}
                  {p.note && <li>{p.note}</li>}
                </ul>
              </>
            )}
          </>
        )}
        {p.liquipedia && (
          <p className="p-source">
            {p.photoCredit && <>Foto: {p.photoCredit}. </>}
            Perfil: <a href={p.liquipedia} target="_blank" rel="noreferrer">Liquipedia</a> (CC BY-SA)
          </p>
        )}
      </div>
    </div>
  );
}

// Avatar ilustrado e genérico (não retrata ninguém): boneco com headset na cor do time
// + selo da função. Se houver p.photo (foto com direito de uso), ela entra no lugar.
const ROLE_LABEL = { AWP: 'AWP', IGL: 'Capitão (IGL)', Rifler: 'Rifler' };
function Avatar({ p, size, lazy = false }) {
  const [broken, setBroken] = useState(false);
  // o tamanho vai numa variável CSS pra poder ser reduzido no celular
  const style = { '--team': p.color, '--size': `${size}px` };
  const title = p.role ? ROLE_LABEL[p.role] : undefined;
  if (p.photo && !broken) {
    return (
      <span className="avatar photo" style={style} title={title}>
        <img src={p.photo} alt={p.nick} loading={lazy ? 'lazy' : undefined} onError={() => setBroken(true)} />
        {p.role && <RoleBadge role={p.role} />}
      </span>
    );
  }
  const uid = `av-${p.id}-${size}`.replace(/[^a-z0-9-]/gi, '');
  return (
    <span className="avatar ill" style={style} title={title}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity=".35" />
            <stop offset="1" stopColor="#000000" stopOpacity=".18" />
          </linearGradient>
          <clipPath id={`${uid}-c`}><circle cx="32" cy="32" r="32" /></clipPath>
        </defs>
        <g clipPath={`url(#${uid}-c)`}>
          {/* fundo neutro */}
          <rect width="64" height="64" fill="#e6ebf0" />
          <circle cx="32" cy="18" r="30" fill="#f4f7fa" />
          {/* camisa na cor do time */}
          <path d="M6 66c1-12 9-19 18-21h16c9 2 17 9 18 21z" fill="var(--team)" />
          <path d="M6 66c1-12 9-19 18-21h16c9 2 17 9 18 21z" fill={`url(#${uid}-bg)`} />
          <path d="M25 45l7 6 7-6" fill="none" stroke="#1f2a35" strokeWidth="2.2" strokeLinejoin="round" />
          {/* pescoço */}
          <path d="M27 38h10v8q-5 3-10 0z" fill="#3c4855" />
          {/* cabeça */}
          <ellipse cx="32" cy="27" rx="10.5" ry="12" fill="#4a5664" />
          <ellipse cx="29" cy="23" rx="5" ry="6" fill="#ffffff" opacity=".08" />
          {/* cabelo */}
          <path d="M21.5 25c0-8 4.5-12.5 10.5-12.5S42.5 17 42.5 25c-2-4-5.5-6.5-10.5-6.5S23.5 21 21.5 25z" fill="#222b34" />
          {/* headset na cor do time */}
          <path d="M19.5 27a12.5 13.5 0 0 1 25 0" fill="none" stroke="#1f2a35" strokeWidth="5" strokeLinecap="round" />
          <path d="M19.5 27a12.5 13.5 0 0 1 25 0" fill="none" stroke="var(--team)" strokeWidth="3" strokeLinecap="round" />
          <rect x="15.5" y="23.5" width="8" height="11" rx="3.5" fill="var(--team)" stroke="#1f2a35" strokeWidth="1.6" />
          <rect x="40.5" y="23.5" width="8" height="11" rx="3.5" fill="var(--team)" stroke="#1f2a35" strokeWidth="1.6" />
          <rect x="18" y="26" width="3" height="6" rx="1.5" fill="#1f2a35" opacity=".35" />
          <rect x="43" y="26" width="3" height="6" rx="1.5" fill="#1f2a35" opacity=".35" />
          {/* microfone */}
          <path d="M19.5 33q1 7.5 9 7.5" fill="none" stroke="#1f2a35" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M19.5 33q1 7.5 9 7.5" fill="none" stroke="var(--team)" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="29.5" cy="40.5" r="2.2" fill="#1f2a35" />
        </g>
      </svg>
      {p.role && <RoleBadge role={p.role} />}
    </span>
  );
}

function RoleBadge({ role }) {
  return (
    <span className={`role-badge r-${role.toLowerCase()}`} aria-label={ROLE_LABEL[role]}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        {role === 'AWP' && (
          <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="10" cy="10" r="6" />
            <path d="M10 1v5M10 14v5M1 10h5M14 10h5" />
          </g>
        )}
        {role === 'IGL' && (
          <text x="10" y="15" textAnchor="middle" fontSize="15" fontWeight="900" fontFamily="Arial, sans-serif" fill="currentColor">C</text>
        )}
        {role === 'Rifler' && (
          // fuzil genérico estilo AK (coronha, corpo, cano, carregador curvo)
          <g fill="currentColor">
            <path d="M0.5 8.2h4.6l1.2-1h9.2v1.1h3.4v1.1h-3.4v0.9H8.6l-0.9 1.3H6.2l0.5-1.3H5.1l-3.4 2.3H0.5z" />
            <path d="M10.2 10.3h2.1l-0.2 1.6q0.4 2.2 1.6 3.5l-1.6 0.9q-1.5-1.8-1.9-4.4z" />
            <path d="M7.4 10.3h1.4l-0.4 2.4H7z" />
          </g>
        )}
      </svg>
    </span>
  );
}

// Ícones de troféu desenhados à mão (genéricos, sem reproduzir troféus reais)
function Trophy({ major, size = 20 }) {
  const c1 = major ? '#f2c14e' : '#aeb7c3';
  const c2 = major ? '#a8690f' : '#5d6878';
  const id = major ? 'gm' : 'gs';
  return (
    <svg className="trophy" width={size} height={size} viewBox="0 0 32 32" aria-label={major ? 'Major' : 'Título'}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c1} /><stop offset="1" stopColor={c2} />
        </linearGradient>
      </defs>
      <path d="M9 4h14v7a7 7 0 0 1-14 0z" fill={`url(#${id})`} />
      <path d="M9 6H5v3a5 5 0 0 0 5 5M23 6h4v3a5 5 0 0 1-5 5" fill="none" stroke={c2} strokeWidth="2" />
      <rect x="14" y="17" width="4" height="5" fill={c2} />
      <rect x="10" y="22" width="12" height="3" rx="1" fill={`url(#${id})`} />
      <rect x="8" y="25" width="16" height="3" rx="1" fill={c2} />
      {major && <path d="M16 6.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z" fill="#fff8dc" />}
    </svg>
  );
}

function Medal() {
  return (
    <svg width="16" height="16" viewBox="0 0 32 32" style={{ verticalAlign: '-3px' }} aria-hidden="true">
      <path d="M9 2h5l3 9h-5zM23 2h-5l-3 9h5z" fill="#ff8a1f" />
      <circle cx="16" cy="20" r="9" fill="#ffd75e" stroke="#c8901a" strokeWidth="2" />
      <path d="M16 15l1.5 3 3.3.4-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.4z" fill="#fff8dc" />
    </svg>
  );
}

// Bandeira em imagem (emoji de bandeira não aparece no Windows). Fonte: flagcdn.com
function Flag({ cc, size = 20 }) {
  const [broken, setBroken] = useState(false);
  if (!cc || broken) return null;
  const code = cc.toLowerCase();
  return (
    <img
      className="flag"
      src={`https://flagcdn.com/w40/${code}.png`}
      srcSet={`https://flagcdn.com/w80/${code}.png 2x`}
      width={size}
      height={Math.round(size * 0.75)}
      alt={cc}
      title={cc}
      loading="lazy"
      onError={() => setBroken(true)}
    />
  );
}

// Etiqueta do time com a cor dele (sem logo: logos são marcas dos times)
// Logo do time; sem logo, um escudo genérico na cor do time. dark = versão pra fundo escuro.
function TeamLogo({ p, size = 16, dark = false }) {
  const [broken, setBroken] = useState(false);
  const src = dark ? p.logoDark || p.logo : p.logo;
  if (src && !broken) {
    return (
      <img className={`team-logo ${p.logoWide ? 'wide' : ''}`} src={src} alt="" style={{ '--logo': `${size}px` }} onError={() => setBroken(true)} />
    );
  }
  return (
    <svg className={`team-logo generic ${dark ? 'on-dark' : ''}`} viewBox="0 0 20 20" style={{ '--logo': `${size}px`, '--team': p.color }} aria-hidden="true">
      <path d="M10 1.5 3 4v5.2c0 4.3 2.9 7.8 7 9.3 4.1-1.5 7-5 7-9.3V4z" />
      <path d="M10 5.5 6.5 7v2.6c0 2.2 1.4 4 3.5 4.9 2.1-.9 3.5-2.7 3.5-4.9V7z" className="inner" />
    </svg>
  );
}

function TeamTag({ p }) {
  if (!p.team || p.team === '—') return null;
  return (
    <span className="team-tag" style={{ '--team': p.color }}>
      <TeamLogo p={p} />
      {p.team}
    </span>
  );
}

// "1" -> "1º", "3-4" -> "3º–4º"
const placeLabel = (pl) => pl.split('-').map((n) => `${n}º`).join('–');
const placeTier = (pl) => {
  const n = Number(pl.split('-')[0]);
  return n === 1 ? 'gold' : n === 2 ? 'silver' : n <= 4 ? 'bronze' : 'rest';
};
