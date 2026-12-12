import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { VeritasEmblem } from './VeritasIcons';
import { CountryFlag, detectPlayerCountrySync } from './countryFlags';

const BOTS_LIST = [
  { id: 'leo', name: 'Leo', elo: 400, flag: 'US', avatar: '/bots/leo.svg?v=5' },
  { id: 'maya', name: 'Maya', elo: 800, flag: 'CA', avatar: '/bots/maya.svg?v=5' },
  { id: 'david', name: 'David', elo: 1200, flag: 'GB', avatar: '/bots/david.svg?v=5' },
  { id: 'elena', name: 'Elena', elo: 1600, flag: 'DE', avatar: '/bots/elena.svg?v=5' },
  { id: 'viktor', name: 'Viktor', elo: 2000, flag: 'PL', avatar: '/bots/viktor.svg?v=5' },
  { id: 'magnus', name: 'Magnus', elo: 2550, flag: 'NO', avatar: '/bots/magnus.svg?v=5' },
];

const QUICK_TIME_PRESETS = [
  { id: 'blitz3', label: '3 min', tag: 'Blitz' },
  { id: 'blitz5', label: '5 min', tag: 'Blitz' },
  { id: 'rapid10', label: '10 min', tag: 'Rapid' },
  { id: 'rapid15', label: '15 | 10', tag: 'Rapid' },
];

function MiniPieceSvg({ type, color }) {
  const fill = color === 'w' ? '#FFFDF5' : '#242933';
  const stroke = color === 'w' ? '#161D2E' : '#0B0F17';
  const detail = color === 'w' ? '#161D2E' : '#A8B3C5';

  switch (type) {
    case 'p':
      return (
        <svg viewBox="0 0 32 32" className="w-[82%] h-[82%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
          <circle cx="16" cy="9.5" r="4.2" fill={fill} stroke={stroke} strokeWidth="2" />
          <path d="M12.5 14.2C13 17.5 11.2 20.5 9.2 24.5H22.8C20.8 20.5 19 17.5 19.5 14.2H12.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <rect x="7.5" y="24.5" width="17" height="3.5" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'r':
      return (
        <svg viewBox="0 0 32 32" className="w-[82%] h-[82%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
          <path d="M8.5 6H12V9H14.5V6H17.5V9H20V6H23.5V11.5L21 13.5V23.5H11V13.5L8.5 11.5V6Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <rect x="7.5" y="23.5" width="17" height="4" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'n':
      return (
        <svg viewBox="0 0 32 32" className="w-[82%] h-[82%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
          <path d="M9.5 24L11.5 16.5L8.5 15.5L9.5 10.5L14 7L16.5 5.5L18.5 8.5C21.5 10.2 23.5 13.8 23.5 19V24H9.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="13.2" cy="11.5" r="1.2" fill={detail} />
          <rect x="7.5" y="24" width="17" height="3.8" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'b':
      return (
        <svg viewBox="0 0 32 32" className="w-[82%] h-[82%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
          <circle cx="16" cy="5.5" r="2" fill={fill} stroke={stroke} strokeWidth="1.8" />
          <path d="M16 7.5C11.5 10.5 10.2 15.5 11.5 20.5H20.5C21.8 15.5 20.5 10.5 16 7.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M14 13L18 17" stroke={detail} strokeWidth="1.8" strokeLinecap="round" />
          <rect x="8" y="24" width="16" height="3.8" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
          <path d="M10.5 20.5H21.5L22.5 24H9.5L10.5 20.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'q':
      return (
        <svg viewBox="0 0 32 32" className="w-[84%] h-[84%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
          <path d="M6.5 10.5L11 19.5H21L25.5 10.5L20 15L16 8.5L12 15L6.5 10.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="6.5" cy="9" r="1.6" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="16" cy="7" r="1.8" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <circle cx="25.5" cy="9" r="1.6" fill={fill} stroke={stroke} strokeWidth="1.5" />
          <rect x="8.5" y="23.5" width="15" height="4" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
          <path d="M10.5 19.5H21.5L22.5 23.5H9.5L10.5 19.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'k':
    default:
      return (
        <svg viewBox="0 0 32 32" className="w-[84%] h-[84%] drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)]">
          <path d="M16 4.5V9.5M13.5 7H18.5" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M9 13.5C9 10.5 12 9.5 16 11.5C20 9.5 23 10.5 23 13.5C23 16.5 21 19 20.5 21.5H11.5C11 19 9 16.5 9 13.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <rect x="8.5" y="23.5" width="15" height="4" rx="1.5" fill={fill} stroke={stroke} strokeWidth="2" />
          <path d="M11 21.5H21L22 23.5H10L11 21.5Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
  }
}

function MiniBoard({ fen, size = 164, highlightSquares = [] }) {
  const rows = useMemo(() => {
    const boardPart = (fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR').split(' ')[0];
    return boardPart.split('/').slice(0, 8).map((rank) => {
      const cells = [];
      for (const ch of rank) {
        if (/[1-8]/.test(ch)) {
          for (let i = 0; i < Number(ch); i++) cells.push(null);
        } else {
          const isW = ch === ch.toUpperCase();
          cells.push({ color: isW ? 'w' : 'b', type: ch.toLowerCase() });
        }
      }
      while (cells.length < 8) cells.push(null);
      return cells.slice(0, 8);
    });
  }, [fen]);

  const hlSet = useMemo(() => new Set(highlightSquares), [highlightSquares]);

  return (
    <div className="p-1.5 rounded-xl bg-[#0D1421] border border-white/[0.1] shadow-xl shrink-0">
      <div
        className="grid grid-cols-8 rounded-md overflow-hidden select-none"
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        {rows.map((rank, rIdx) =>
          rank.map((piece, cIdx) => {
            const isLight = (rIdx + cIdx) % 2 === 0;
            const sq = `${String.fromCharCode(97 + cIdx)}${8 - rIdx}`;
            const isHighlighted = hlSet.has(sq);
            const bg = isHighlighted
              ? isLight
                ? '#F6F669'
                : '#BACA2B'
              : isLight
              ? '#EEEED2'
              : '#779556';
            const coordColor = isLight ? '#779556' : '#EEEED2';

            return (
              <div
                key={sq}
                className="relative flex items-center justify-center leading-none"
                style={{ backgroundColor: bg }}
              >
                {cIdx === 0 && (
                  <span
                    className="absolute top-[1px] left-[2px] font-bold pointer-events-none"
                    style={{ fontSize: Math.max(7, Math.floor(size / 22)), color: coordColor }}
                  >
                    {8 - rIdx}
                  </span>
                )}
                {rIdx === 7 && (
                  <span
                    className="absolute bottom-[1px] right-[2px] font-bold pointer-events-none"
                    style={{ fontSize: Math.max(7, Math.floor(size / 22)), color: coordColor }}
                  >
                    {String.fromCharCode(97 + cIdx)}
                  </span>
                )}
                {piece ? <MiniPieceSvg type={piece.type} color={piece.color} /> : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function readDashboardSnapshot(legacyEl) {
  const settings = safeReadJson('chess_settings_v5', {});
  const ratings = safeReadJson('chess_ratings_v5', {});
  const savedGames = safeReadJson('chess_history_v5', []);
  const dailyState = safeReadJson('chess_daily_puzzle_v1', { streak: 0 });
  const rushBests = safeReadJson('chess_rush_bests_v5', {});
  const coordBest = parseInt(localStorage.getItem('chess_coord_best_v1') || '0', 10) || 0;
  let playerName = 'Player';
  try {
    playerName = localStorage.getItem('chess_online_name_v1') || 'Player';
  } catch {}

  const playerFlag = (settings.playerFlag || detectPlayerCountrySync()).toUpperCase();
  const todayStr = new Date().toISOString().slice(0, 10);
  const dailySolvedToday = dailyState?.lastSolvedDate === todayStr;

  let activeGame = null;
  let botMatch = BOTS_LIST[0];
  let dailyTitle = 'Daily Tactical Challenge';

  if (legacyEl) {
    const text = legacyEl.textContent || '';
    const vsMatch = text.match(/vs\s+([A-Za-z]+)\s*\((\d+)\)/);
    if (vsMatch) {
      const foundBot = BOTS_LIST.find((b) => b.name.toLowerCase() === vsMatch[1].toLowerCase());
      if (foundBot) botMatch = foundBot;
    }

    const resumeLink = legacyEl.querySelector('a[href="/play"]');
    if (resumeLink && (resumeLink.textContent || '').trim() === 'Resume') {
      const activeBox = resumeLink.closest('div.rounded-md');
      const subLine = activeBox?.querySelector('.text-\\[12px\\].text-\\[\\#8F9EB5\\]')?.textContent || '';
      activeGame = {
        summary: subLine.trim() || 'Match in progress',
      };
    }

    const spotlightTitle = legacyEl.querySelector('.md\\:col-span-5 .font-display');
    if (spotlightTitle?.textContent?.trim() && !dailySolvedToday) {
      dailyTitle = spotlightTitle.textContent.trim();
    }
  }

  const rushValues = Object.values(rushBests || {}).filter((v) => typeof v === 'number');
  const bestRush = rushValues.length ? Math.max(...rushValues) : 0;

  return {
    playerName,
    playerFlag,
    ratings: {
      bullet: ratings?.bullet?.rating || 1200,
      blitz: ratings?.blitz?.rating || 1200,
      rapid: ratings?.rapid?.rating || 1200,
      puzzle: ratings?.puzzle?.rating || 1200,
    },
    savedGames: Array.isArray(savedGames) ? savedGames : [],
    streak: dailyState?.streak || 0,
    dailySolvedToday,
    dailyTitle,
    bestRush,
    coordBest,
    botMatch,
    activeGame,
  };
}

function navigateDrawerHref(href) {
  const link = document.querySelector(`aside a[href="${href}"]`);
  if (link) {
    link.click();
    return true;
  }
  return false;
}

export default function ChessHomeDashboard() {
  const [mountHost, setMountHost] = useState(null);
  const [legacyEl, setLegacyEl] = useState(null);
  const [playMode, setPlayMode] = useState('bot');
  const [selectedTcId, setSelectedTcId] = useState('rapid10');
  const [botPickerOpen, setBotPickerOpen] = useState(false);
  const [chosenBot, setChosenBot] = useState(null);
  const [snap, setSnap] = useState(() => readDashboardSnapshot(null));

  useEffect(() => {
    const syncHome = () => {
      const main = document.querySelector('main');
      if (!main) return;

      const legacyHome = Array.from(main.children).find((el) => {
        if (el.hasAttribute('data-veritas-chess-home')) return false;
        const h1 = el.querySelector('h1');
        return h1 && h1.textContent?.trim() === 'Play Chess';
      });

      if (!legacyHome) {
        const existingHost = main.querySelector('[data-veritas-chess-home]');
        if (existingHost) existingHost.remove();
        setMountHost(null);
        setLegacyEl(null);
        return;
      }

      if (!legacyHome.hasAttribute('data-veritas-legacy-home')) {
        legacyHome.setAttribute('data-veritas-legacy-home', 'true');
      }

      let host = main.querySelector('[data-veritas-chess-home]');
      if (!host) {
        host = document.createElement('div');
        host.setAttribute('data-veritas-chess-home', 'true');
        host.className = 'w-full';
        main.insertBefore(host, legacyHome);
      }

      setLegacyEl(legacyHome);
      setMountHost((prev) => (prev === host ? prev : host));
      setSnap(readDashboardSnapshot(legacyHome));
    };

    syncHome();
    const obs = new MutationObserver(syncHome);
    const root = document.getElementById('root');
    if (root) {
      obs.observe(root, { childList: true, subtree: true });
    }
    const onFlagChanged = () => setSnap((prev) => ({ ...prev, ...readDashboardSnapshot(legacyEl) }));
    window.addEventListener('veritas-flag-changed', onFlagChanged);
    return () => {
      obs.disconnect();
      window.removeEventListener('veritas-flag-changed', onFlagChanged);
    };
  }, [legacyEl]);

  const activeBot = chosenBot || snap.botMatch;

  const handleStartGame = () => {
    if (playMode === 'online') {
      navigateDrawerHref('/play/online');
      return;
    }
    if (playMode === 'coach') {
      navigateDrawerHref('/play/coach');
      return;
    }
    if (legacyEl) {
      const presetLabel = QUICK_TIME_PRESETS.find((p) => p.id === selectedTcId)?.label;
      if (presetLabel) {
        const presetBtn = Array.from(legacyEl.querySelectorAll('button')).find(
          (b) => (b.textContent || '').trim() === presetLabel
        );
        presetBtn?.click();
      }
      setTimeout(() => {
        const startBtn = Array.from(legacyEl.querySelectorAll('button')).find((b) =>
          (b.textContent || '').includes('Start Game')
        );
        if (startBtn) startBtn.click();
        else navigateDrawerHref('/play');
      }, 20);
      return;
    }
    navigateDrawerHref('/play');
  };

  const handleResumeGame = () => {
    const resumeLink = legacyEl?.querySelector('a[href="/play"]');
    if (resumeLink) resumeLink.click();
    else navigateDrawerHref('/play');
  };

  const handleSolveDaily = () => {
    const puzzleLink = legacyEl?.querySelector('a[href="/puzzles"]');
    if (puzzleLink) puzzleLink.click();
    else navigateDrawerHref('/puzzles');
  };

  const wCount = snap.savedGames.filter((g) => g.userOutcome === 'win').length;
  const dCount = snap.savedGames.filter((g) => g.userOutcome === 'draw').length;
  const lCount = snap.savedGames.filter((g) => g.userOutcome === 'loss').length;
  const winRate = snap.savedGames.length > 0 ? Math.round((wCount / snap.savedGames.length) * 100) : 0;

  if (!mountHost) return null;

  return createPortal(
    <div className="w-full max-w-[1100px] mx-auto space-y-5 py-1 animate-page-enter">
      {/* Top Player Welcome Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
        <div className="flex items-center gap-3 min-w-0">
          <VeritasEmblem name="player" className="w-11 h-11 shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-[19px] font-bold text-white flex items-center gap-1.5 truncate">
              <span className="truncate">{snap.playerName}</span>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('veritas-open-flag-picker'))}
                title="Change country flag"
                className="inline-flex items-center p-1 rounded-md hover:bg-white/[0.08] transition cursor-pointer"
              >
                <CountryFlag code={snap.playerFlag} className="w-[20px] h-[14px]" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8F9EB5] tabular-nums mt-0.5">
              <span>Bullet <strong className="text-white">{snap.ratings.bullet}</strong></span>
              <span className="opacity-40">•</span>
              <span>Blitz <strong className="text-white">{snap.ratings.blitz}</strong></span>
              <span className="opacity-40">•</span>
              <span>Rapid <strong className="text-white">{snap.ratings.rapid}</strong></span>
              <span className="opacity-40">•</span>
              <span>Puzzles <strong className="text-white">{snap.ratings.puzzle}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-[#172135] border border-white/[0.1] px-3 py-1.5 rounded-xl text-[13px] font-bold text-white tabular-nums shadow-sm">
          <VeritasEmblem name="streak" className="w-6 h-6" />
          <span>{snap.streak} day streak</span>
        </div>
      </div>

      {/* Main 2-Column Chess.com Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Primary Column (~65%) */}
        <div className="lg:col-span-8 space-y-4">
          {snap.activeGame && (
            <div className="bg-[#172135] border border-[#81B64C]/55 rounded-xl px-4 py-3 flex items-center justify-between gap-3 shadow-md">
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-white flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#81B64C] animate-pulse" />
                  <span>Active Game in Progress</span>
                </div>
                <div className="text-[12px] text-[#8F9EB5] truncate mt-0.5">{snap.activeGame.summary}</div>
              </div>
              <button
                type="button"
                onClick={handleResumeGame}
                className="veritas-cta-green px-4 py-2 rounded-lg bg-[#81B64C] hover:bg-[#93C759] text-white font-extrabold text-[13px] border-b-4 border-[#538032] active:translate-y-[2px] active:border-b-2 transition-all duration-100 shrink-0 cursor-pointer"
              >
                Resume
              </button>
            </div>
          )}

          {/* Chess.com-Style Play Hero Card */}
          <div className="bg-[#172135] border border-white/[0.1] rounded-xl p-4 sm:p-5 shadow-lg">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-5 flex justify-center">
                <MiniBoard
                  fen="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR"
                  size={176}
                  highlightSquares={['e2', 'e4']}
                />
              </div>

              <div className="sm:col-span-7 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h1 className="font-display text-[23px] font-extrabold tracking-tight text-white">
                    Play Chess
                  </h1>
                  {playMode === 'bot' && (
                    <button
                      type="button"
                      onClick={() => setBotPickerOpen((o) => !o)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111928]/85 border border-white/[0.12] hover:border-white/35 text-[12px] text-white font-semibold cursor-pointer"
                    >
                      <img src={activeBot.avatar} alt={activeBot.name} className="w-5 h-5 rounded-full object-cover" />
                      <span>{activeBot.name}</span>
                      <CountryFlag code={activeBot.flag} className="w-[14px] h-[10px]" />
                      <span className="text-[#8F9EB5] tabular-nums">({activeBot.elo})</span>
                    </button>
                  )}
                </div>

                {/* Inline 6-Bot Quick Selector */}
                {playMode === 'bot' && botPickerOpen && (
                  <div className="grid grid-cols-3 gap-1.5 bg-[#111928]/85 p-2 rounded-xl border border-white/[0.1] animate-page-enter">
                    {BOTS_LIST.map((b) => {
                      const selected = activeBot.id === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setChosenBot(b);
                            setBotPickerOpen(false);
                          }}
                          className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-left transition cursor-pointer ${
                            selected
                              ? 'bg-[#243452] border-[#81B64C] text-white'
                              : 'bg-[#172135]/70 border-white/[0.06] text-[#8F9EB5] hover:text-white'
                          }`}
                        >
                          <img src={b.avatar} alt={b.name} className="w-6 h-6 rounded-full shrink-0" />
                          <div className="min-w-0 leading-tight">
                            <div className="text-[11px] font-bold text-white truncate">{b.name}</div>
                            <div className="text-[10px] text-[#8F9EB5] tabular-nums">{b.elo}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Mode Selector */}
                <div className="grid grid-cols-3 gap-1.5 bg-[#111928]/70 p-1 rounded-lg border border-white/[0.08]">
                  {[
                    { id: 'online', label: 'Online' },
                    { id: 'bot', label: 'Bots' },
                    { id: 'coach', label: 'Coach' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPlayMode(m.id);
                        setBotPickerOpen(false);
                      }}
                      className={`py-1.5 rounded-md text-[13px] font-bold transition-all cursor-pointer ${
                        playMode === m.id
                          ? 'bg-[#243452] text-white shadow-sm'
                          : 'text-[#8F9EB5] hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Quick Time Presets */}
                <div className="grid grid-cols-4 gap-1.5">
                  {QUICK_TIME_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedTcId(p.id)}
                      className={`py-1.5 px-1 rounded-lg border text-center transition-all cursor-pointer ${
                        selectedTcId === p.id
                          ? 'bg-[#243452] border-[#81B64C]/80 text-white'
                          : 'bg-[#111928]/60 border-white/[0.08] text-[#8F9EB5] hover:text-white'
                      }`}
                    >
                      <div className="text-[13px] font-bold leading-tight">{p.label}</div>
                      <div className="text-[10px] opacity-75">{p.tag}</div>
                    </button>
                  ))}
                </div>

                {/* Signature 3D Green CTA */}
                <button
                  type="button"
                  onClick={handleStartGame}
                  className="veritas-cta-green w-full py-3 rounded-xl bg-[#81B64C] hover:bg-[#93C759] text-white font-extrabold text-[16px] tracking-tight border-b-4 border-[#538032] active:translate-y-[2px] active:border-b-2 transition-all duration-100 flex items-center justify-center gap-2.5 cursor-pointer shadow-lg"
                >
                  <VeritasEmblem
                    name={playMode === 'online' ? 'playOnline' : playMode === 'coach' ? 'playCoach' : 'playBot'}
                    className="w-6 h-6"
                  />
                  <span>
                    {playMode === 'online'
                      ? 'Play Online'
                      : playMode === 'coach'
                      ? 'Play Coach'
                      : `Play vs ${activeBot.name}`}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 4 Quick Mode Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { href: '/play/online', title: 'Play Online', sub: 'Quick match', emblem: 'playOnline' },
              { href: '/play', title: 'Play Bots', sub: '6 personalities', emblem: 'playBot' },
              { href: '/puzzles', title: 'Puzzles', sub: `Rating ${snap.ratings.puzzle}`, emblem: 'puzzles' },
              { href: '/analyze/openings', title: 'Lessons', sub: 'Openings & drills', emblem: 'openings' },
            ].map((tile) => (
              <button
                key={tile.title}
                type="button"
                onClick={() => navigateDrawerHref(tile.href)}
                className="group bg-[#172135] hover:bg-[#1E2B44] border border-white/[0.08] border-b-4 border-b-[#0D1422] rounded-xl p-3.5 text-left flex flex-col gap-2.5 active:translate-y-[2px] active:border-b-2 transition-all duration-100 cursor-pointer"
              >
                <span className="inline-flex transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                  <VeritasEmblem name={tile.emblem} className="w-11 h-11" />
                </span>
                <div>
                  <div className="text-[14px] font-bold text-white leading-tight">{tile.title}</div>
                  <div className="text-[12px] text-[#8F9EB5] mt-0.5">{tile.sub}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Recent Games Table */}
          <div className="bg-[#172135] border border-white/[0.08] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
              <h2 className="font-display text-[15px] font-bold text-white">Completed Games</h2>
              <button
                type="button"
                onClick={() => navigateDrawerHref('/history')}
                className="text-[12px] font-semibold text-[#8F9EB5] hover:text-white cursor-pointer"
              >
                View All
              </button>
            </div>

            {snap.savedGames.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-[13px] text-[#8F9EB5]">
                  No completed games yet. Play your first match to track results and accuracy here.
                </p>
                <button
                  type="button"
                  onClick={handleStartGame}
                  className="veritas-cta-green px-4 py-2 rounded-lg bg-[#81B64C] hover:bg-[#93C759] text-white font-bold text-[13px] border-b-4 border-[#538032] active:translate-y-[2px] active:border-b-2 transition-all duration-100 cursor-pointer"
                >
                  Play Your First Game
                </button>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {snap.savedGames.slice(0, 5).map((g) => (
                  <div key={g.id} className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#1E2B44]/40 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-[13px] font-extrabold shrink-0 ${
                          g.userOutcome === 'win'
                            ? 'bg-[#81B64C] text-white'
                            : g.userOutcome === 'loss'
                            ? 'bg-[#C94A4A] text-white'
                            : 'bg-[#243452] text-white/90'
                        }`}
                      >
                        {g.userOutcome === 'win' ? '+' : g.userOutcome === 'loss' ? '−' : '='}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold text-white truncate">{g.opponent}</div>
                        <div className="text-[12px] text-[#8F9EB5] truncate">
                          {g.timeControl} · {g.opening || 'Standard'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateDrawerHref('/history')}
                      className="px-3 py-1.5 rounded-lg bg-[#243452] hover:bg-[#2D4063] text-white text-[12px] font-bold border-b-2 border-[#111928] shrink-0 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar (~35%) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Daily Puzzle Card */}
          <div className="bg-[#172135] border border-white/[0.1] rounded-xl p-4 space-y-3 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <VeritasEmblem name="dailyPuzzle" className="w-7 h-7" />
                <h2 className="font-display text-[15px] font-bold text-white">Daily Puzzle</h2>
              </div>
              <span className="text-[12px] font-bold px-2 py-0.5 rounded-md bg-[#111928] text-white tabular-nums border border-white/[0.08]">
                {snap.ratings.puzzle}
              </span>
            </div>

            <div className="flex justify-center py-1">
              <MiniBoard
                fen="r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR"
                size={148}
                highlightSquares={['d1', 'h5']}
              />
            </div>

            <div className="text-center">
              <div className="text-[14px] font-bold text-white truncate">{snap.dailyTitle}</div>
              <div className="text-[12px] text-[#8F9EB5] mt-0.5">
                {snap.dailySolvedToday ? 'Solved today · Streak active' : 'White to move · Find the winning tactic'}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSolveDaily}
              className={`w-full py-2.5 rounded-xl font-extrabold text-[14px] active:translate-y-[2px] active:border-b-2 transition-all duration-100 cursor-pointer ${
                snap.dailySolvedToday
                  ? 'bg-[#243452] hover:bg-[#2D4063] text-white border-b-4 border-[#111928]'
                  : 'veritas-cta-green bg-[#81B64C] hover:bg-[#93C759] text-white border-b-4 border-[#538032]'
              }`}
            >
              {snap.dailySolvedToday ? 'View Daily Puzzle' : 'Solve Puzzle'}
            </button>
          </div>

          {/* Puzzles & Training Spotlight */}
          <div className="bg-[#172135] border border-white/[0.08] rounded-xl p-4 space-y-3">
            <h2 className="font-display text-[15px] font-bold text-white">Puzzles & Training</h2>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#111928]/70 border border-white/[0.06] rounded-lg p-2.5 flex items-center gap-2.5">
                <VeritasEmblem name="puzzleRush" className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[#8F9EB5]">Rush Best</div>
                  <div className="text-[16px] font-extrabold text-white tabular-nums">{snap.bestRush}</div>
                </div>
              </div>
              <div className="bg-[#111928]/70 border border-white/[0.06] rounded-lg p-2.5 flex items-center gap-2.5">
                <VeritasEmblem name="coords" className="w-8 h-8 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[#8F9EB5]">Coords Best</div>
                  <div className="text-[16px] font-extrabold text-white tabular-nums">{snap.coordBest}</div>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigateDrawerHref('/puzzles/rush')}
              className="w-full py-2 rounded-lg bg-[#243452] hover:bg-[#2D4063] text-white font-bold text-[13px] border-b-4 border-[#111928] active:translate-y-[2px] active:border-b-2 transition-all duration-100 cursor-pointer"
            >
              Play Puzzle Rush
            </button>
          </div>

          {/* Ratings & Stats Card */}
          <div className="bg-[#172135] border border-white/[0.08] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[15px] font-bold text-white">Ratings & Stats</h2>
              <button
                type="button"
                onClick={() => navigateDrawerHref('/stats')}
                className="text-[12px] font-semibold text-[#8F9EB5] hover:text-white cursor-pointer"
              >
                Full Stats
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Bullet', val: snap.ratings.bullet },
                { label: 'Blitz', val: snap.ratings.blitz },
                { label: 'Rapid', val: snap.ratings.rapid },
                { label: 'Puzzles', val: snap.ratings.puzzle },
              ].map((r) => (
                <div key={r.label} className="bg-[#111928]/60 border border-white/[0.06] rounded-lg px-3 py-2">
                  <div className="text-[11px] text-[#8F9EB5] font-semibold">{r.label}</div>
                  <div className="text-[17px] font-extrabold text-white tabular-nums mt-0.5">{r.val}</div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[12px] text-[#8F9EB5] pt-1 border-t border-white/[0.08] tabular-nums">
              <span>W <strong className="text-white">{wCount}</strong></span>
              <span>D <strong className="text-white">{dCount}</strong></span>
              <span>L <strong className="text-white">{lCount}</strong></span>
              <span>Win <strong className="text-white">{winRate}%</strong></span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    mountHost
  );
}
