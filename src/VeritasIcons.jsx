import React from 'react';

// Accurate, cel-shaded cartoon game tiles: HTML 3D bevel badges + thick-ink SVG art.
const INK = '#151B2B';

export function VeritasEmblem({ name = 'player', className = 'w-9 h-9' }) {
  const tile = (bg, children) => (
    <div
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center rounded-[11px] overflow-hidden shrink-0 select-none ${className}`}
      style={{
        backgroundColor: bg,
        border: '1.5px solid rgba(22, 29, 46, 0.85)',
        boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.32), inset 0 1.5px 0 rgba(255,255,255,0.28), 0 2px 4px rgba(0,0,0,0.25)',
      }}
    >
      <span className="pointer-events-none absolute top-[3px] left-[4px] w-[42%] h-[22%] rounded-full bg-white/25 -rotate-6" />
      <svg viewBox="0 0 40 40" fill="none" className="w-[82%] h-[82%] relative z-10">
        {children}
      </svg>
    </div>
  );

  switch (name) {
    case 'player':
      return tile(
        '#2B59C3',
        <>
          {/* Classic Staunton Knight */}
          <path
            d="M11 33.5H29V30C29 28.5 27.8 27.5 26.2 27.5H13.8C12.2 27.5 11 28.5 11 30V33.5Z"
            fill="#F6C445"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 27.5C13.5 22.8 15.5 19.8 18.8 18L14.2 17.5L11.5 14.5L15.8 10.5L17.5 6.5L21 9C25.8 9.8 28.5 14.2 28 20C27.6 23.5 26.5 25.6 26.5 27.5H13.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M23 12C25.2 14.2 25.8 18 24.8 24" stroke="#CBD5E1" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="17.2" cy="13" r="1.35" fill={INK} />
        </>
      );

    case 'playOnline':
      return tile(
        '#5E9E35',
        <>
          {/* Globe backdrop + two opposing chess pawns */}
          <circle cx="20" cy="19" r="12" fill="#2B8AE2" stroke={INK} strokeWidth="2" />
          <ellipse cx="20" cy="19" rx="5.5" ry="12" stroke="#BAE6FD" strokeWidth="1.4" />
          <path d="M8.5 19H31.5" stroke="#BAE6FD" strokeWidth="1.4" />
          <circle cx="27" cy="21" r="3.4" fill="#334155" stroke={INK} strokeWidth="1.8" />
          <path d="M22 33.5C22 28.8 24.1 26 27 26C29.9 26 32 28.8 32 33.5H22Z" fill="#334155" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="13.5" cy="19.5" r="3.8" fill="#FFFDF5" stroke={INK} strokeWidth="2" />
          <path d="M8 33.5C8 28.2 10.3 25 13.5 25C16.7 25 19 28.2 19 33.5H8Z" fill="#FFFDF5" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        </>
      );

    case 'playBot':
      return tile(
        '#2A7DE1',
        <>
          <line x1="20" y1="6.5" x2="20" y2="11" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="20" cy="5.8" r="2.5" fill="#FF5A4E" stroke={INK} strokeWidth="1.9" />
          <rect x="8" y="11" width="24" height="18.5" rx="5" fill="#F8FAFC" stroke={INK} strokeWidth="2.1" />
          <rect x="11.5" y="15" width="17" height="8" rx="3" fill="#1E293B" stroke={INK} strokeWidth="1.8" />
          <circle cx="16.2" cy="19" r="2.1" fill="#4ADE80" />
          <circle cx="23.8" cy="19" r="2.1" fill="#4ADE80" />
          <path d="M16 26H24" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <rect x="13" y="29.5" width="14" height="4.5" rx="1.5" fill="#94A3B8" stroke={INK} strokeWidth="2" />
        </>
      );

    case 'playCoach':
      return tile(
        '#6B4CE6',
        <>
          <path
            d="M11 19V27C11 29.8 15 32.2 20 32.2C25 32.2 29 29.8 29 27V19H11Z"
            fill="#4338CA"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M20 8.5L35 15L20 21.5L5 15L20 8.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M32 16.5V27" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="28.5" r="2.3" fill="#FBBF24" stroke={INK} strokeWidth="1.8" />
        </>
      );

    case 'puzzles':
      return tile(
        '#E87A1E',
        <>
          {/* Jigsaw puzzle piece with chess bolt */}
          <path
            d="M10.5 11H16.5C16.5 8.8 18.1 7 20 7C21.9 7 23.5 8.8 23.5 11H29.5V17C31.7 17 33.5 18.6 33.5 20.5C33.5 22.4 31.7 24 29.5 24V30H23.5C23.5 27.8 21.9 26 20 26C18.1 26 16.5 27.8 16.5 30H10.5V24C8.3 24 6.5 22.4 6.5 20.5C6.5 18.6 8.3 17 10.5 17V11Z"
            fill="#FFE055"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M21 15L17.5 21H20.5L19 26L22.5 20H19.5L21 15Z" fill={INK} />
        </>
      );

    case 'puzzleRush':
      return tile(
        '#D93B2B',
        <>
          {/* Stopwatch + lightning bolt for timed Puzzle Rush */}
          <rect x="17" y="5.5" width="6" height="3" rx="1" fill="#F8FAFC" stroke={INK} strokeWidth="1.8" />
          <circle cx="20" cy="21.5" r="12" fill="#FFFDF5" stroke={INK} strokeWidth="2.2" />
          <circle cx="20" cy="21.5" r="9" fill="#FEE2E2" />
          <path
            d="M21.8 12.5L15 21.8H19.5L17.8 30.5L25.5 20.2H20.8L21.8 12.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      );

    case 'soloChess':
      return tile(
        '#1D9B74',
        <>
          {/* 2x2 board + lone highlighted knight */}
          <rect x="7" y="7" width="26" height="26" rx="3" fill="#0F766E" stroke={INK} strokeWidth="2" />
          <rect x="8" y="8" width="12" height="12" fill="#CCFBF1" fillOpacity="0.3" />
          <rect x="20" y="20" width="12" height="12" fill="#CCFBF1" fillOpacity="0.3" />
          <path d="M14 31.5H26V28.5H14V31.5Z" fill="#F6C445" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
          <path
            d="M15.5 28.5C15.5 23.8 17 20.5 19.5 18.8L15.5 17.8L14 15L17.8 11.8L20.2 9L23 11.2C26.2 12.5 27.2 16.5 26.8 21.2C26.4 24.5 25.5 26.8 25.5 28.5H15.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="14.5" r="1.2" fill={INK} />
        </>
      );

    case 'coords':
      return tile(
        '#D93B48',
        <>
          {/* 2x2 chessboard + precision crosshair */}
          <rect x="7.5" y="7.5" width="25" height="25" rx="3" fill="#FFFDF5" stroke={INK} strokeWidth="2.1" />
          <rect x="20" y="8.5" width="11.5" height="11.5" fill="#94A3B8" />
          <rect x="8.5" y="20" width="11.5" height="11.5" fill="#94A3B8" />
          <circle cx="20" cy="20" r="8.5" stroke="#EF4444" strokeWidth="2.4" fill="none" />
          <circle cx="20" cy="20" r="3" fill="#EF4444" stroke={INK} strokeWidth="1.5" />
          <path d="M20 7V13M20 27V33M7 20H13M27 20H33" stroke={INK} strokeWidth="2" strokeLinecap="round" />
        </>
      );

    case 'endgame':
      return tile(
        '#C78016',
        <>
          {/* True Staunton Chess King with cross finial */}
          <path d="M20 5.5V10.5M17.5 8H22.5" stroke="#FFE047" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M12.5 15.5C12.5 13 15.2 11.5 17.8 12.8L20 14L22.2 12.8C24.8 11.5 27.5 13 27.5 15.5C27.5 18.5 25.5 21.5 24.5 24.5H15.5C14.5 21.5 12.5 18.5 12.5 15.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <rect x="14" y="24.5" width="12" height="3.2" rx="1.4" fill="#F6C445" stroke={INK} strokeWidth="1.9" />
          <path
            d="M11 33.5H29V30.2C29 28.8 27.8 27.8 26.2 27.8H13.8C12.2 27.8 11 28.8 11 30.2V33.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </>
      );

    case 'analyze':
      return tile(
        '#2274C4',
        <>
          <rect x="7" y="7" width="16" height="16" rx="2.5" fill="#FFFDF5" stroke={INK} strokeWidth="2" />
          <rect x="8" y="8" width="7" height="7" fill="#94A3B8" />
          <rect x="15" y="15" width="7" height="7" fill="#94A3B8" />
          <path d="M27 26L33.5 32.5" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />
          <path d="M27 26L33.5 32.5" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="21" cy="20" r="8.5" fill="#E0F2FE" stroke={INK} strokeWidth="2.3" />
          <path d="M17 21.5L19.5 18.5L21.5 20.5L24.8 16.8" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'review':
      return tile(
        '#4C9E2E',
        <>
          <circle cx="20" cy="20" r="12.5" fill="#FFFDF5" stroke={INK} strokeWidth="2.2" />
          <path d="M14 20.5L18.2 24.8L26.8 15.8" stroke="#16A34A" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'editor':
      return tile(
        '#C47D1A',
        <>
          <rect x="7.5" y="7.5" width="23" height="23" rx="2.5" fill="#FFFDF5" fillOpacity="0.22" stroke={INK} strokeWidth="1.8" />
          <rect x="8.5" y="8.5" width="10.5" height="10.5" fill="#FFFDF5" fillOpacity="0.28" />
          <rect x="19" y="19" width="10.5" height="10.5" fill="#FFFDF5" fillOpacity="0.28" />
          <path
            d="M11 29.5L13 22L26 9C27.2 7.8 29.1 7.8 30.3 9L31.5 10.2C32.7 11.4 32.7 13.3 31.5 14.5L18.5 27.5L11 29.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M26 9C27.2 7.8 29.1 7.8 30.3 9L31.5 10.2C32.7 11.4 32.7 13.3 31.5 14.5L29.2 16.8L23.7 11.3L26 9Z" fill="#FB7185" stroke={INK} strokeWidth="2" />
          <path d="M11 29.5L13 22L18.5 27.5L11 29.5Z" fill="#FDE68A" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
        </>
      );

    case 'openings':
      return tile(
        '#1D88A8',
        <>
          <path
            d="M6.5 11C6.5 9.8 7.5 9 8.8 9H19.5V30.5H8.8C7.5 30.5 6.5 29.7 6.5 28.5V11Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M33.5 11C33.5 9.8 32.5 9 31.2 9H20.5V30.5H31.2C32.5 30.5 33.5 29.7 33.5 28.5V11Z"
            fill="#E2E8F0"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M10.5 14.5H16M10.5 19H16M24 14.5H29.5M24 19H29.5" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M25 9H28.8V16.8L26.9 15.2L25 16.8V9Z" fill="#EF4444" stroke={INK} strokeWidth="1.5" />
        </>
      );

    case 'tournament':
      return tile(
        '#B87414',
        <>
          <path d="M12.5 11.5H8C8 16 9.8 18.8 12.5 19.2" stroke="#FFE047" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M27.5 11.5H32C32 16 30.2 18.8 27.5 19.2" stroke="#FFE047" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M12.5 8.5H27.5V17.2C27.5 21.4 24.1 24.8 20 24.8C15.9 24.8 12.5 21.4 12.5 17.2V8.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M20 12.2L21 14.3L23.3 14.6L21.6 16.2L22 18.5L20 17.4L18 18.5L18.4 16.2L16.7 14.6L19 14.3L20 12.2Z"
            fill="#F59E0B"
            stroke={INK}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect x="18" y="24.8" width="4" height="4.5" fill="#F59E0B" stroke={INK} strokeWidth="1.8" />
          <rect x="13.5" y="29" width="13" height="3.8" rx="1.5" fill="#F59E0B" stroke={INK} strokeWidth="2" />
        </>
      );

    case 'stats':
      return tile(
        '#365B9E',
        <>
          <rect x="7.5" y="22" width="6.2" height="10.5" rx="1.5" fill="#38BDF8" stroke={INK} strokeWidth="2" />
          <rect x="16.9" y="16" width="6.2" height="16.5" rx="1.5" fill="#4ADE80" stroke={INK} strokeWidth="2" />
          <rect x="26.3" y="10.5" width="6.2" height="22" rx="1.5" fill="#FFE047" stroke={INK} strokeWidth="2" />
          <path d="M8.5 16.5L18 11L28.5 6.5" stroke="#FFFDF5" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="29" cy="6.5" r="2.1" fill="#FFE047" stroke={INK} strokeWidth="1.4" />
        </>
      );

    case 'dailyPuzzle':
      return tile(
        '#C43C58',
        <>
          <rect x="8" y="10.5" width="24" height="22" rx="4" fill="#FFFDF5" stroke={INK} strokeWidth="2.1" />
          <path d="M8 14.5C8 12.3 9.8 10.5 12 10.5H28C30.2 10.5 32 12.3 32 14.5V17H8V14.5Z" fill="#EF4444" stroke={INK} strokeWidth="2" />
          <line x1="14.5" y1="7.5" x2="14.5" y2="12" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="25.5" y1="7.5" x2="25.5" y2="12" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M20 19.2L21.9 22.8L25.8 23.4L23 26.1L23.7 30L20 28.1L16.3 30L17 26.1L14.2 23.4L18.1 22.8L20 19.2Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </>
      );

    case 'streak':
      return tile(
        '#C73A2B',
        <>
          <path
            d="M20.5 6C20.5 6 29.5 12.2 29.5 21.5C29.5 27.6 25.2 32.5 20 32.5C14.8 32.5 10.5 27.6 10.5 21.5C10.5 17 12.8 13 15.2 10.8C15.2 14.2 17.5 15.5 17.5 15.5C17.5 15.5 16.8 9.8 20.5 6Z"
            fill="#FF8A2B"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M20 19.5C20 19.5 23.8 22.5 23.8 26C23.8 28.4 22.1 30.2 20 30.2C17.9 30.2 16.2 28.4 16.2 26C16.2 23.4 17.9 21 20 19.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </>
      );

    default:
      return tile('#2B59C3', <circle cx="20" cy="20" r="8" fill="#FFE047" stroke={INK} strokeWidth="2.2" />);
  }
}
