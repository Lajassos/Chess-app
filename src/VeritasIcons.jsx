import React from 'react';

// Hand-crafted, cel-shaded cartoon game tiles: HTML 3D bevel badges + thick-ink SVG art.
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
      {/* Cartoon top-left shine pill */}
      <span
        className="pointer-events-none absolute top-[3px] left-[4px] w-[42%] h-[22%] rounded-full bg-white/25 -rotate-6"
      />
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
          {/* Chunky cartoon knight */}
          <path
            d="M11 33H29V29.5C29 28 27.8 27 26.2 27H13.8C12.2 27 11 28 11 29.5V33Z"
            fill="#F6C445"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 27C13.5 22 15.2 18.8 18 17L13.5 16L12 12.5L16.5 9.2L19.5 6L22.8 8.2C27 9.4 29 13.8 28.4 19C27.9 23 26.5 25.2 26.5 27H13.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Cel shadow on back of mane */}
          <path d="M23.5 11.5C26 13.5 26.5 17.5 25.5 24" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18.2" cy="12.5" r="1.4" fill={INK} />
          <circle cx="15.2" cy="11.2" r="0.9" fill="#FFFFFF" />
        </>
      );

    case 'playOnline':
      return tile(
        '#5E9E35',
        <>
          {/* Two chunky cartoon pawns side by side */}
          <circle cx="26.5" cy="14" r="4.5" fill="#7DD3FC" stroke={INK} strokeWidth="2.1" />
          <path
            d="M19.5 32C19.5 26 22.4 22.5 26.5 22.5C30.6 22.5 33.5 26 33.5 32H19.5Z"
            fill="#38BDF8"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="12.5" r="5" fill="#FFFDF5" stroke={INK} strokeWidth="2.2" />
          <path
            d="M7.5 32C7.5 25.2 10.6 21 15 21C19.4 21 22.5 25.2 22.5 32H7.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="13.5" cy="10.8" r="1.2" fill="#FFFFFF" />
        </>
      );

    case 'playBot':
      return tile(
        '#2A7DE1',
        <>
          {/* Chunky cartoon robot */}
          <line x1="20" y1="6.5" x2="20" y2="11" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="20" cy="5.5" r="2.6" fill="#FF5A4E" stroke={INK} strokeWidth="2" />
          <rect x="8" y="10.5" width="24" height="19" rx="5.5" fill="#F1F5F9" stroke={INK} strokeWidth="2.2" />
          <rect x="11.5" y="15" width="17" height="8" rx="3" fill="#1E293B" stroke={INK} strokeWidth="1.8" />
          <circle cx="16.2" cy="19" r="2.2" fill="#4ADE80" />
          <circle cx="23.8" cy="19" r="2.2" fill="#4ADE80" />
          <path d="M15.5 26H24.5" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <rect x="13" y="30" width="14" height="4.5" rx="1.5" fill="#94A3B8" stroke={INK} strokeWidth="2" />
        </>
      );

    case 'playCoach':
      return tile(
        '#6B4CE6',
        <>
          {/* Chunky mortarboard */}
          <path
            d="M11 19V27C11 30 15 32.5 20 32.5C25 32.5 29 30 29 27V19H11Z"
            fill="#4338CA"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M20 8L35 15L20 22L5 15L20 8Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M32 16.5V27" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="28.5" r="2.4" fill="#FBBF24" stroke={INK} strokeWidth="1.8" />
        </>
      );

    case 'puzzles':
      return tile(
        '#E87A1E',
        <>
          {/* Chunky yellow puzzle piece */}
          <path
            d="M10 11H16.2C16.2 8.5 18 6.8 20 6.8C22 6.8 23.8 8.5 23.8 11H30V17.2C32.5 17.2 34.2 19 34.2 21C34.2 23 32.5 24.8 30 24.8V31H23.8C23.8 28.6 22 27 20 27C18 27 16.2 28.6 16.2 31H10V24.8C7.6 24.8 6 23 6 21C6 19 7.6 17.2 10 17.2V11Z"
            fill="#FFE055"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M13 14.5H17" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </>
      );

    case 'puzzleRush':
      return tile(
        '#D93B2B',
        <>
          {/* Chunky cartoon lightning bolt */}
          <path
            d="M22.5 5.5L10 21.5H19L16.5 34.5L30.5 17.5H21L22.5 5.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path d="M20.5 10.5L15 18.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'soloChess':
      return tile(
        '#1D9B74',
        <>
          <rect x="7.5" y="7.5" width="12.5" height="12.5" rx="2" fill="#FFFDF5" fillOpacity="0.28" />
          <rect x="20" y="20" width="12.5" height="12.5" rx="2" fill="#FFFDF5" fillOpacity="0.28" />
          <path
            d="M14 32.5H26V29.5H14V32.5Z"
            fill="#F6C445"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 29.5C15.5 24 17 20.5 19.5 18.5L15.5 17.5L14 14.5L18 11.2L20.8 8.5L23.5 10.8C26.8 12.2 27.8 16.5 27.2 21.5C26.8 25 25.8 27.5 25.8 29.5H15.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="19.5" cy="14" r="1.2" fill={INK} />
        </>
      );

    case 'coords':
      return tile(
        '#D93B48',
        <>
          <circle cx="20" cy="20" r="12.5" fill="#FFFDF5" stroke={INK} strokeWidth="2.2" />
          <circle cx="20" cy="20" r="8" fill="#EF4444" stroke={INK} strokeWidth="2" />
          <circle cx="20" cy="20" r="3.5" fill="#FFE047" stroke={INK} strokeWidth="1.8" />
        </>
      );

    case 'endgame':
      return tile(
        '#C78016',
        <>
          {/* Chunky king crown */}
          <path
            d="M8 27L6 13L13.5 18.5L20 10L26.5 18.5L34 13L32 27H8Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="8.5" y="27" width="23" height="5" rx="1.8" fill="#F59E0B" stroke={INK} strokeWidth="2.1" />
          <circle cx="20" cy="20.5" r="2.2" fill="#EF4444" stroke={INK} strokeWidth="1.5" />
        </>
      );

    case 'analyze':
      return tile(
        '#2274C4',
        <>
          <rect x="7.5" y="7.5" width="15" height="15" rx="2.5" fill="#FFFDF5" stroke={INK} strokeWidth="2" />
          <rect x="8.5" y="8.5" width="6.5" height="6.5" fill="#94A3B8" />
          <rect x="15" y="15" width="6.5" height="6.5" fill="#94A3B8" />
          <circle cx="21" cy="20" r="8.5" fill="#BAE6FD" stroke={INK} strokeWidth="2.4" />
          <path d="M27.5 26.5L33.5 32.5" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
          <path d="M27.5 26.5L33.5 32.5" stroke={INK} strokeWidth="2" strokeLinecap="round" />
          <path d="M17.5 21.2L19.8 18.5L21.8 20.2L24.5 17" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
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
          <rect x="8" y="8" width="11" height="11" rx="1.5" fill="#FFFDF5" fillOpacity="0.28" />
          <rect x="19" y="19" width="11" height="11" rx="1.5" fill="#FFFDF5" fillOpacity="0.28" />
          <path
            d="M11 29L13 21.5L26 8.5C27.2 7.3 29.1 7.3 30.3 8.5L31.5 9.7C32.7 10.9 32.7 12.8 31.5 14L18.5 27L11 29Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M24.5 10L30 15.5" stroke={INK} strokeWidth="2" />
        </>
      );

    case 'openings':
      return tile(
        '#1D88A8',
        <>
          <path
            d="M7 11C7 9.8 8 9 9.2 9H19.5V30.5H9C7.8 30.5 7 29.7 7 28.5V11Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M33 11C33 9.8 32 9 30.8 9H20.5V30.5H31C32.2 30.5 33 29.7 33 28.5V11Z"
            fill="#E2E8F0"
            stroke={INK}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M11 14.5H16M11 19H16M24 14.5H29M24 19H29" stroke="#64748B" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M25 9H28.5V16.5L26.75 15L25 16.5V9Z" fill="#EF4444" stroke={INK} strokeWidth="1.5" />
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
            strokeWidth="2.2"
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
          <rect x="7.5" y="21" width="6.5" height="11" rx="1.5" fill="#38BDF8" stroke={INK} strokeWidth="2" />
          <rect x="16.8" y="14.5" width="6.5" height="17.5" rx="1.5" fill="#4ADE80" stroke={INK} strokeWidth="2" />
          <rect x="26" y="8.5" width="6.5" height="23.5" rx="1.5" fill="#FFE047" stroke={INK} strokeWidth="2" />
        </>
      );

    case 'dailyPuzzle':
      return tile(
        '#C43C58',
        <>
          <rect x="8" y="9.5" width="24" height="22.5" rx="4" fill="#FFFDF5" stroke={INK} strokeWidth="2.2" />
          <path d="M8 13.5C8 11.3 9.8 9.5 12 9.5H28C30.2 9.5 32 11.3 32 13.5V16H8V13.5Z" fill="#EF4444" stroke={INK} strokeWidth="2.1" />
          <path
            d="M20 18.2L21.9 22L26 22.6L23 25.5L23.7 29.6L20 27.6L16.3 29.6L17 25.5L14 22.6L18.1 22L20 18.2Z"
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
