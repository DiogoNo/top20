import { useCallback, useEffect, useState } from 'react';
import Board, { SIZE, emptySlots, toSlots, toList, resolve, cleanList } from './Board.jsx';
import { PLAYERS, SEASON, UPDATED_AT, EVENTS } from './data.js';
import { VRS_DATE } from './vrs.js';
import { RULES, BONUS_TOP1, MAX_SCORE, totalScore } from './scoring.js';
import { supabase, ONLINE } from './supabase.js';
import { CLAUDE_PICK, CLAUDE_LIST, CLAUDE_PICK_DATE } from './claudePick.js';
import './App.css';

const LOCAL_KEY = 'top20-2026';
const DEFAULT_LOCK = '2026-12-22T23:59:00-03:00';
const CHAMPIONS = Object.entries(EVENTS).map(([key, e]) => ({ key, ...e })).reverse();

function Countdown({ lockAt, official }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const ms = new Date(lockAt).getTime() - now;
  if (official) return <div className="countdown done"><b>Oficial publicado</b><span>veja seus pontos</span></div>;
  if (ms <= 0) return <div className="countdown done"><b>Palpites fechados</b><span>aguardando a HLTV</span></div>;
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60;
  return (
    <div className="countdown" title={`Fecha em ${new Date(lockAt).toLocaleString('pt-BR')}`}>
      <b>{d > 0 ? `${d}d ${h}h` : `${h}h ${String(m).padStart(2, '0')}min`}</b>
      <span>pra fechar os palpites</span>
    </div>
  );
}

function readLocal() {
  try {
    // só aceita link de compartilhamento (#l=...); qualquer outro hash é ignorado
    if (window.location.hash.startsWith('#l=')) {
      return cleanList(decodeURIComponent(window.location.hash.slice(3)).split(',').slice(0, SIZE));
    }
  } catch { /* ignora */ }
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null');
    if (Array.isArray(saved) && saved.length === SIZE) return saved;
  } catch { /* ignora */ }
  return null;
}

const fmtDate = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function App() {
  const [tab, setTab] = useState('meu');
  const [slots, setSlots] = useState(() => toSlots(readLocal()));
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState(null); // { lock_at, official, official_published_at }
  const [savedList, setSavedList] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const flash = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2400); }, []);
  const list = toList(slots);
  const listKey = JSON.stringify(list);
  const filled = list.filter(Boolean).length;
  const locked = settings ? new Date() >= new Date(settings.lock_at) || !!settings.official : false;
  const official = settings?.official || null;
  const dirty = ONLINE && !!session && listKey !== JSON.stringify(savedList);

  // rascunho sempre salvo no navegador
  useEffect(() => { try { localStorage.setItem(LOCAL_KEY, listKey); } catch { /* ignora */ } }, [listKey]);

  // ---------- Supabase ----------
  useEffect(() => {
    if (!ONLINE) return undefined;
    supabase.from('settings').select('lock_at, official, official_published_at').eq('id', 1).single()
      .then(({ data }) => data && setSettings(data));
    // tira qualquer resto do login (code/token) do endereço depois que a sessão é lida
    const scrubUrl = () => {
      const { hash, search } = window.location;
      if (/access_token|refresh_token|provider_token|error_description/.test(hash) || /[?&](code|error)=/.test(search)) {
        try { history.replaceState(null, '', window.location.pathname); } catch { /* ignora */ }
      }
    };
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); scrubUrl(); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); scrubUrl(); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const uid = session?.user?.id;
  useEffect(() => {
    if (!ONLINE || !uid) { setProfile(null); setIsAdmin(false); return; }
    supabase.rpc('me').then(({ data }) => setProfile(data?.[0] || { name: session?.user?.email?.split('@')[0] }));
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(!!data));
    supabase.from('picks').select('list').eq('user_id', uid).maybeSingle().then(({ data }) => {
      if (data?.list) { setSavedList(data.list); setSlots(toSlots(data.list)); }
      else setSavedList(Array(SIZE).fill(''));
    });
  }, [uid]);

  const savePicks = async () => {
    setSaving(true);
    const { error } = await supabase.from('picks').upsert({ user_id: uid, list: cleanList(list), updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) flash(locked ? 'Os palpites já estão travados' : `Erro ao salvar: ${error.message}`);
    else { setSavedList(list); flash('Palpite salvo!'); }
  };

  const copyText = async () => {
    const txt = [`Meu Top 20 de ${SEASON}`, ...list.map((pid, i) => `${i + 1}. ${resolve(pid)?.nick ?? '—'}`)].join('\n');
    try { await navigator.clipboard.writeText(txt); flash('Lista copiada!'); } catch { flash('Não consegui copiar'); }
  };
  const shareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#l=${encodeURIComponent(cleanList(list).join(','))}`;
    try {
      if (navigator.share && /Mobi|Android|iPhone/i.test(navigator.userAgent)) { await navigator.share({ title: `Meu Top 20 de ${SEASON}`, url }); return; }
    } catch (e) { if (e?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); flash('Link copiado!'); } catch { flash('Não consegui copiar o link'); }
  };
  const clearAll = () => {
    if (filled && !confirmClear) { setConfirmClear(true); setTimeout(() => setConfirmClear(false), 3000); return; }
    setConfirmClear(false); setSlots(emptySlots());
    try { history.replaceState(null, '', window.location.pathname); } catch { /* ignora */ }
  };

  const myScore = official ? totalScore(list, official) : null;
  const tabs = [['meu', 'Meu palpite'], ['ranking', 'Ranking'], ['claude', 'Palpite do Claude'], ['regras', 'Pontuação'], ...(isAdmin ? [['admin', 'Admin']] : [])];

  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <button className="brand" onClick={() => setTab('meu')} aria-label="Início">
            <span className="brand-mark" aria-hidden="true">20</span>
            <span className="brand-name">Top 20 <small>de {SEASON}</small></span>
          </button>
          <nav className="tabs" aria-label="Seções">
            {tabs.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{l}</button>)}
          </nav>
        </div>
      </header>
      <div className="subbar">
        <div className="subbar-in">
          <Countdown lockAt={settings?.lock_at || DEFAULT_LOCK} official={!!official} />
          <ul className="ticker" aria-label={`Campeões de ${SEASON}`}>
            {CHAMPIONS.map((e) => (
              <li key={e.key} className={e.major ? 'major' : ''}>
                <span className="tk-ev">{e.name.replace(/ 20\d\d$/, '')}</span>
                <span className="tk-win">{e.winner}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

    <div className="page">
      <section className="intro">
        <h1>Seu Top 20 de {SEASON}</h1>
        <p>Chute os 20 melhores jogadores de CS2 do ano antes da HLTV revelar a lista dela. Quando o ranking oficial sair, cada acerto vira ponto.</p>
      </section>

      {tab === 'meu' && (
        <>
          {ONLINE && <AuthBar session={session} profile={profile} flash={flash} />}
          {myScore !== null && <div className="scorecard"><b>{myScore}</b><span>de {MAX_SCORE} pontos possíveis</span></div>}
          <section className="panel">
            <div className="panel-head">
              <span>Seu ranking</span>
              <span className="panel-meta">{filled}/{SIZE} escolhidos</span>
            </div>
            <div className="progress"><div style={{ width: `${(filled / SIZE) * 100}%` }} /></div>
            <Board slots={slots} setSlots={setSlots} locked={ONLINE && locked} official={official} />
          </section>
          <div className="actions">
            {ONLINE && session && !locked && (
              <button className="btn primary" onClick={savePicks} disabled={saving || !dirty}>
                {saving ? 'Salvando…' : dirty ? 'Salvar palpite' : 'Palpite salvo ✓'}
              </button>
            )}
            <button className={`btn ${ONLINE && session ? '' : 'primary'}`} onClick={shareLink} disabled={!filled}>Compartilhar link</button>
            <button className="btn" onClick={copyText} disabled={!filled}>Copiar lista</button>
            {!(ONLINE && locked) && <button className="btn ghost" onClick={clearAll}>{confirmClear ? 'Confirmar limpeza?' : 'Limpar'}</button>}
          </div>
          {!ONLINE && <p className="muted center small">Modo local (prévia): a lista fica só neste navegador. Com o Supabase ligado, entram o login, o ranking e o admin.</p>}
        </>
      )}

      {tab === 'ranking' && <Leaderboard settings={settings} locked={locked} me={uid} />}
      {tab === 'claude' && (
        <ClaudePick
          canUse={!(ONLINE && locked)}
          onUse={() => { setSlots(toSlots(CLAUDE_LIST)); setTab('meu'); flash('Palpite do Claude copiado. Agora é só ajustar e salvar.'); }}
          hasOwn={filled > 0}
        />
      )}
      {tab === 'regras' && <Rules />}
      {tab === 'admin' && isAdmin && <Admin settings={settings} setSettings={setSettings} flash={flash} />}

      <footer className="foot">
        {PLAYERS.length} jogadores dos 100 melhores times do ranking da Valve (VRS de {VRS_DATE}). Títulos dos principais torneios de {SEASON}, atualizados em {UPDATED_AT} e atribuídos pelo elenco atual de cada time. Projeto de fã, sem vínculo com a HLTV ou a Valve.
      </footer>
      {toast && <div className="toast">{toast}</div>}
    </div>
    </>
  );
}

function AuthBar({ session, profile, flash }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const redirectTo = window.location.origin + window.location.pathname;

  if (!session) {
    return (
      <div className="card auth">
        <p>Entre com a mesma conta do <b>Ilha do Bolão</b> pra salvar seu palpite e disputar o ranking. Pode montar a lista antes, ela não se perde.</p>
        <button className="btn google" onClick={async () => {
          const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
          if (error) flash(error.message);
        }}>
          Entrar com Google
        </button>
        <details className="alt">
          <summary>Entrar com e-mail</summary>
          {sent ? (
            <p>Mandamos um link de acesso pra <b>{email}</b>. Abre o e-mail e clica nele.</p>
          ) : (
            <form className="row" onSubmit={async (e) => {
              e.preventDefault();
              const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
              if (error) flash(error.message); else setSent(true);
            }}>
              <input type="email" required placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn">Enviar link</button>
            </form>
          )}
        </details>
      </div>
    );
  }
  return (
    <div className="userbar">
      <span className="me-chip">
        {profile?.avatar_url && <img src={profile.avatar_url} alt="" referrerPolicy="no-referrer" />}
        Jogando como <b>{profile?.name || '…'}</b>
      </span>
      <button className="link" onClick={() => supabase.auth.signOut()}>Sair</button>
    </div>
  );
}

function Leaderboard({ settings, locked, me }) {
  const [rows, setRows] = useState(null);
  const [count, setCount] = useState(null);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    if (!ONLINE) return;
    supabase.rpc('participants').then(({ data }) => setCount(data ?? 0));
    if (locked) supabase.rpc('leaderboard').then(({ data }) => setRows(data || []));
  }, [locked]);

  if (!ONLINE) return <div className="card center">O ranking dos participantes aparece quando o app estiver ligado ao Supabase.</div>;
  if (!settings) return <div className="card center">Carregando…</div>;
  if (!locked) {
    return (
      <div className="card center">
        <div className="big">{count ?? '…'}</div>
        <p>pessoas já palpitaram.</p>
        <p className="muted">Os palpites de todo mundo aparecem aqui quando fechar o prazo ({fmtDate(settings.lock_at)}), pra ninguém copiar ninguém.</p>
      </div>
    );
  }
  if (!rows) return <div className="card center">Carregando…</div>;
  return (
    <div>
      {!settings.official && <p className="muted center">Palpites travados. Os pontos aparecem quando o Top 20 oficial for lançado.</p>}
      <ol className="board">
        {rows.map((r, i) => (
          <li key={r.user_id} className={r.user_id === me ? 'me' : ''}>
            <button onClick={() => setOpen(open === r.user_id ? null : r.user_id)}>
              <span className="pos">{i + 1}º</span>
              {r.avatar_url ? <img className="lb-av" src={r.avatar_url} alt="" referrerPolicy="no-referrer" /> : <span className="lb-av" />}
              <span className="nm">{r.name}{r.user_id === me && ' (você)'}</span>
              {settings.official && <span className="ex">{r.exact} cravada{r.exact === 1 ? '' : 's'}</span>}
              <span className="sc">{settings.official ? `${r.score} pts` : 'ver'}</span>
            </button>
            {open === r.user_id && (
              <div className="peek"><Board slots={toSlots(r.list)} setSlots={() => {}} locked official={settings.official} /></div>
            )}
          </li>
        ))}
        {!rows.length && <li className="muted center">Ninguém palpitou ainda.</li>}
      </ol>
    </div>
  );
}

function ClaudePick({ canUse, onUse, hasOwn }) {
  const [confirm, setConfirm] = useState(false);
  const use = () => { if (hasOwn && !confirm) { setConfirm(true); return; } onUse(); };
  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <span>Palpite do Claude</span>
          <span className="panel-meta">montado em {CLAUDE_PICK_DATE}</span>
        </div>
        <p className="claude-intro">
          Montei esta lista com os dados do site, pesando primeiro os títulos (Major acima de tudo), depois MVPs e EVPs, e por último rating e consistência no ano todo. É um chute, não um vazamento: a HLTV só revela a lista dela em janeiro.
        </p>
        <Board slots={toSlots(CLAUDE_LIST)} setSlots={() => {}} locked />
      </section>
      <section className="panel">
        <div className="panel-head"><span>Por que cada posição</span></div>
        <ol className="claude-why">
          {CLAUDE_PICK.map(([id, why]) => {
            const p = resolve(id);
            return <li key={id}><b>{p?.nick || id}</b> <span className="muted">{p?.team}</span><p>{why}</p></li>;
          })}
        </ol>
      </section>
      {canUse && (
        <div className="actions">
          <button className="btn primary" onClick={use}>{confirm ? 'Substituir minha lista?' : 'Usar como base do meu palpite'}</button>
        </div>
      )}
    </>
  );
}

function Rules() {
  return (
    <div className="card rules">
      <h2>Quanto vale cada acerto</h2>
      <p className="muted">Pra cada jogador da sua lista, comparamos a posição que você deu com a posição dele no Top 20 oficial.</p>
      <ul className="rule-list">
        {RULES.map((r) => (
          <li key={r.label}>
            <span>{r.label}</span>
            <span className="bar"><i style={{ width: `${r.pts * 10}%` }} /></span>
            <b>{r.pts} pt{r.pts > 1 ? 's' : ''}</b>
          </li>
        ))}
        <li><span>Jogador fora do Top 20 oficial</span><span className="bar" /><b>0</b></li>
        <li className="bonus"><span>Bônus: cravar o #1</span><span className="bar"><i style={{ width: '50%' }} /></span><b>+{BONUS_TOP1}</b></li>
      </ul>
      <p>Máximo possível: <b>{MAX_SCORE} pontos</b>. Empate: ganha quem cravou mais posições e, depois, quem salvou o palpite primeiro.</p>
      <h3>Exemplo</h3>
      <p className="muted">Você pôs o ZywOo em #2 e ele terminou em #1: errou por 1, ganha 6 pts. Se tivesse posto em #1, ganharia 10 + 5 de bônus = 15.</p>
    </div>
  );
}

function Admin({ settings, setSettings, flash }) {
  const [slots, setSlots] = useState(() => toSlots(settings?.official));
  const [lockAt, setLockAt] = useState(() => {
    if (!settings) return '';
    const d = new Date(settings.lock_at); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  });
  const update = async (patch, msg) => {
    const { data, error } = await supabase.from('settings').update(patch).eq('id', 1).select('lock_at, official, official_published_at').single();
    if (error) flash(error.message); else { setSettings(data); flash(msg); }
  };
  const list = toList(slots);
  const n = list.filter(Boolean).length;

  return (
    <div>
      <div className="card">
        <h2>Prazo dos palpites</h2>
        <div className="row">
          <input type="datetime-local" value={lockAt} onChange={(e) => setLockAt(e.target.value)} />
          <button className="btn" onClick={() => update({ lock_at: new Date(lockAt).toISOString() }, 'Prazo atualizado')}>Salvar prazo</button>
        </div>
      </div>
      <div className="card">
        <h2>Top 20 oficial</h2>
        <p className="muted">Monte aqui o ranking oficial quando ele sair ({n}/20). Ao publicar, os palpites travam e o ranking calcula os pontos.</p>
      </div>
      <Board slots={slots} setSlots={setSlots} />
      <div className="actions">
        <button className="btn primary" disabled={n < SIZE} onClick={() => update({ official: list, official_published_at: new Date().toISOString() }, 'Top 20 oficial publicado!')}>
          {settings?.official ? 'Atualizar oficial' : 'Publicar oficial'}
        </button>
        {settings?.official && <button className="btn ghost" onClick={() => update({ official: null, official_published_at: null }, 'Oficial removido')}>Despublicar</button>}
      </div>
    </div>
  );
}
