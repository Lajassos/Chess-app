import React from 'react';

// Chunky, cel-shaded cartoon game tiles inspired by Chess.com's tactile 3D icon style.
const INK = '#161D2E';
const BOARD_LIGHT = '#EEEED2';
const BOARD_GREEN = '#779556';

export function VeritasEmblem({ name = 'player', className = 'w-9 h-9' }) {
  const tile = (topBg, bottomBg, lipBg, children) => (
    <div
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center rounded-[11px] overflow-hidden shrink-0 select-none ${className}`}
      style={{
        background: `linear-gradient(180deg, ${topBg} 0%, ${bottomBg} 100%)`,
        border: `2px solid ${INK}`,
        boxShadow: `inset 0 -3.5px 0 ${lipBg}, inset 0 2px 0 rgba(255,255,255,0.36), 0 2px 4px rgba(0,0,0,0.28)`,
      }}
    >
      <span className="pointer-events-none absolute top-[3px] left-[4px] w-[46%] h-[22%] rounded-full bg-white/30 -rotate-6" />
      <svg viewBox="0 0 44 44" fill="none" className="w-[88%] h-[88%] relative z-10">
        {children}
      </svg>
    </div>
  );

  switch (name) {
    case 'player':
      return tile(
        '#4482FF',
        '#2556C7',
        'rgba(14, 34, 92, 0.55)',
        <>
          {/* Chunky 3D Staunton Knight */}
          <path
            d="M11 37.5H33V33.2C33 31.4 31.5 30 29.6 30H14.4C12.5 30 11 31.4 11 33.2V37.5Z"
            fill="#FFC82C"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M24 30H29.6C31.5 30 33 31.4 33 33.2V37.5H24V30Z" fill="#E59800" />
          <path
            d="M11 37.5H33V33.2C33 31.4 31.5 30 29.6 30H14.4C12.5 30 11 31.4 11 33.2V37.5Z"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 30C13.5 24.5 16 21 20 19L14.5 18.2L11 14.5L16.2 9.5L18 5.2L22.5 8.2C28.2 9.2 31.5 14.2 30.8 21.2C30.3 25.2 29 27.8 29 30H13.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M23.5 9.2C27.5 11.2 29.5 15.8 28.8 21.5C28.4 25 27.3 27.6 27.3 29H23.2C24.4 25.5 25.5 18 23.5 9.2Z"
            fill="#E2D9C5"
          />
          <circle cx="18.2" cy="12.8" r="2.2" fill={INK} />
          <circle cx="17.6" cy="12.1" r="0.8" fill="#FFFFFF" />
          <path d="M14.5 13.5L17.5 10.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        </>
      );

    case 'playOnline':
      return tile(
        '#91C854',
        '#5D9948',
        'rgba(39, 74, 24, 0.55)',
        <>
          {/* Blue globe + opposing chunky cartoon pawns */}
          <circle cx="22" cy="19.5" r="13.5" fill="#38A1F3" stroke={INK} strokeWidth="2.4" />
          <path d="M22 6C29.5 6 35.5 12 35.5 19.5C35.5 27 29.5 33 22 33" fill="#1E74C9" opacity="0.45" />
          <ellipse cx="22" cy="19.5" rx="6.2" ry="13.5" stroke="#BAE6FD" strokeWidth="1.7" />
          <path d="M9 19.5H35" stroke="#BAE6FD" strokeWidth="1.7" />
          <circle cx="22" cy="19.5" r="13.5" stroke={INK} strokeWidth="2.4" />
          {/* Dark Pawn */}
          <circle cx="30" cy="22.5" r="4" fill="#475569" stroke={INK} strokeWidth="2.2" />
          <path d="M24 37.5C24 31.8 26.5 28.2 30 28.2C33.5 28.2 36 31.8 36 37.5H24Z" fill="#475569" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          {/* White Pawn */}
          <circle cx="14.5" cy="21" r="4.4" fill="#FFFDF5" stroke={INK} strokeWidth="2.3" />
          <circle cx="13.2" cy="19.6" r="1.2" fill="#FFFFFF" />
          <path d="M8 37.5C8 31 10.8 27 14.5 27C18.2 27 21 31 21 37.5H8Z" fill="#FFFDF5" stroke={INK} strokeWidth="2.3" strokeLinejoin="round" />
        </>
      );

    case 'playBot':
      return tile(
        '#47A7FF',
        '#1E6ED9',
        'rgba(12, 46, 112, 0.55)',
        <>
          {/* Chunky Chess.com style Bot */}
          <line x1="22" y1="6.5" x2="22" y2="11.5" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="22" cy="5.8" r="3" fill="#FF5A4E" stroke={INK} strokeWidth="2.2" />
          <circle cx="21" cy="4.8" r="0.9" fill="#FFD4D1" />
          <rect x="6" y="19" width="4" height="7" rx="1.8" fill="#94A3B8" stroke={INK} strokeWidth="2" />
          <rect x="34" y="19" width="4" height="7" rx="1.8" fill="#94A3B8" stroke={INK} strokeWidth="2" />
          <rect x="8.5" y="11.5" width="27" height="21" rx="6.5" fill="#F8FAFC" stroke={INK} strokeWidth="2.5" />
          <path d="M8.5 26.5H35.5V26.5C35.5 30.1 32.6 32.5 29 32.5H15C11.4 32.5 8.5 30.1 8.5 26.5Z" fill="#CBD5E1" />
          <rect x="8.5" y="11.5" width="27" height="21" rx="6.5" stroke={INK} strokeWidth="2.5" />
          <rect x="12.5" y="15.5" width="19" height="9.5" rx="3.5" fill="#1E293B" stroke={INK} strokeWidth="2" />
          <circle cx="17.5" cy="20.2" r="2.6" fill="#4ADE80" />
          <circle cx="26.5" cy="20.2" r="2.6" fill="#4ADE80" />
          <circle cx="16.7" cy="19.3" r="0.9" fill="#FFFFFF" />
          <circle cx="25.7" cy="19.3" r="0.9" fill="#FFFFFF" />
          <path d="M17.5 28.2H26.5" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
          <rect x="14.5" y="32.5" width="15" height="5" rx="2" fill="#94A3B8" stroke={INK} strokeWidth="2.2" />
        </>
      );

    case 'playCoach':
      return tile(
        '#8567FF',
        '#5537C9',
        'rgba(34, 17, 102, 0.55)',
        <>
          {/* Mortarboard + gold tassel & sparkle */}
          <path
            d="M12 21V29.5C12 32.8 16.5 35.5 22 35.5C27.5 35.5 32 32.8 32 29.5V21H12Z"
            fill="#4338CA"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M22 9L38.5 16.5L22 24L5.5 16.5L22 9Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="16.5" r="2.2" fill="#FFC82C" stroke={INK} strokeWidth="1.6" />
          <path d="M35 18.5V30" stroke="#FFC82C" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="35" cy="31.5" r="2.8" fill="#FFC82C" stroke={INK} strokeWidth="2" />
        </>
      );

    case 'puzzles':
      return tile(
        '#FF8A2B',
        '#D45A0D',
        'rgba(104, 34, 0, 0.55)',
        <>
          {/* Chunky 3D Puzzle Piece with bold bolt */}
          <path
            d="M11 12.5H18C18 9.8 19.8 7.5 22 7.5C24.2 7.5 26 9.8 26 12.5H33V19.5C35.7 19.5 38 21.3 38 23.5C38 25.7 35.7 27.5 33 27.5V34.5H26C26 31.8 24.2 29.5 22 29.5C19.8 29.5 18 31.8 18 34.5H11V27.5C8.3 27.5 6 25.7 6 23.5C6 21.3 8.3 19.5 11 19.5V12.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M23.2 16.5L19 23.5H22.5L20.8 29.5L25 22.5H21.5L23.2 16.5Z" fill={INK} />
          <path d="M13 15.5H17" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
        </>
      );

    case 'puzzleRush':
      return tile(
        '#F44336',
        '#B71C1C',
        'rgba(92, 12, 12, 0.58)',
        <>
          {/* Chunky Stopwatch + Bold 3D Lightning Bolt */}
          <rect x="18.5" y="5.5" width="7" height="3.8" rx="1.4" fill="#E2E8F0" stroke={INK} strokeWidth="2.1" />
          <line x1="31.5" y1="10.5" x2="34.5" y2="8" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="22" cy="23.5" r="13.5" fill="#FFFDF5" stroke={INK} strokeWidth="2.6" />
          <circle cx="22" cy="23.5" r="10" fill="#FEE2E2" />
          <path
            d="M24 13L16 24H21.2L19.2 34L28.5 22H23L24 13Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        </>
      );

    case 'soloChess':
      return tile(
        '#29B573',
        '#147D4E',
        'rgba(8, 56, 34, 0.55)',
        <>
          {/* 2x2 Chess.com Green & Cream Board + Knight */}
          <rect x="6.5" y="6.5" width="31" height="31" rx="4" fill={BOARD_GREEN} stroke={INK} strokeWidth="2.4" />
          <rect x="8" y="8" width="14" height="14" fill={BOARD_LIGHT} />
          <rect x="22" y="22" width="14" height="14" fill={BOARD_LIGHT} />
          <rect x="6.5" y="6.5" width="31" height="31" rx="4" stroke={INK} strokeWidth="2.4" />
          <path d="M14 34.5H30V31H14V34.5Z" fill="#FFC82C" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path
            d="M16 31C16 25.5 18 22 21 20L16 18.8L14 15.5L18.5 11.5L21 8.5L24.5 11C28.5 12.5 29.8 17.5 29.2 23C28.7 26.8 27.5 29.2 27.5 31H16Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="20.5" cy="14.5" r="1.7" fill={INK} />
        </>
      );

    case 'coords':
      return tile(
        '#F43F5E',
        '#BE123C',
        'rgba(88, 10, 32, 0.55)',
        <>
          {/* 2x2 Chess.com Board + Precision Bullseye */}
          <rect x="7" y="7" width="30" height="30" rx="4" fill={BOARD_LIGHT} stroke={INK} strokeWidth="2.4" />
          <rect x="22" y="8.5" width="13.5" height="13.5" fill={BOARD_GREEN} />
          <rect x="8.5" y="22" width="13.5" height="13.5" fill={BOARD_GREEN} />
          <rect x="7" y="7" width="30" height="30" rx="4" stroke={INK} strokeWidth="2.4" />
          <circle cx="22" cy="22" r="9.5" fill="#FFFDF5" fillOpacity="0.88" stroke="#EF4444" strokeWidth="3" />
          <circle cx="22" cy="22" r="4" fill="#EF4444" stroke={INK} strokeWidth="2" />
          <path d="M22 6V13.5M22 30.5V38M6 22H13.5M30.5 22H38" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </>
      );

    case 'endgame':
      return tile(
        '#F59E0B',
        '#B45309',
        'rgba(88, 36, 0, 0.55)',
        <>
          {/* Chunky 3D Staunton King */}
          <path d="M22 5.2V11.2M19 8.2H25" stroke="#FFE047" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M13 17C13 13.8 16.2 12 19.5 13.5L22 15L24.5 13.5C27.8 12 31 13.8 31 17C31 20.8 28.5 24.5 27.2 27.5H16.8C15.5 24.5 13 20.8 13 17Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M22 15L24.5 13.5C27.8 12 31 13.8 31 17C31 20.8 28.5 24.5 27.2 27.5H23C24.5 24 26 20 22 15Z" fill="#E2D9C5" />
          <rect x="15" y="27.5" width="14" height="3.6" rx="1.6" fill="#FFC82C" stroke={INK} strokeWidth="2.2" />
          <path
            d="M11.5 37.5H32.5V33.6C32.5 32 31.2 31 29.4 31H14.6C12.8 31 11.5 32 11.5 33.6V37.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </>
      );

    case 'analyze':
      return tile(
        '#2B8AE2',
        '#1D4ED8',
        'rgba(12, 34, 102, 0.55)',
        <>
          {/* 2x2 Chess.com Board + Magnifier + Rising Eval */}
          <rect x="6.5" y="6.5" width="19" height="19" rx="3" fill={BOARD_LIGHT} stroke={INK} strokeWidth="2.2" />
          <rect x="7.5" y="7.5" width="8.5" height="8.5" fill={BOARD_GREEN} />
          <rect x="16" y="16" width="8.5" height="8.5" fill={BOARD_GREEN} />
          <rect x="6.5" y="6.5" width="19" height="19" rx="3" stroke={INK} strokeWidth="2.2" />
          <path d="M29.5 28.5L37 36" stroke={INK} strokeWidth="5.8" strokeLinecap="round" />
          <path d="M29.5 28.5L37 36" stroke="#FFC82C" strokeWidth="3" strokeLinecap="round" />
          <circle cx="23" cy="22" r="9.5" fill="#E0F2FE" stroke={INK} strokeWidth="2.5" />
          <path d="M18.2 23.8L21.2 20.2L23.5 22.5L27.5 18" stroke="#16A34A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'review':
      return tile(
        '#81B64C',
        '#4E8236',
        'rgba(32, 62, 18, 0.55)',
        <>
          {/* Chess.com Game Review Star/Check Badge */}
          <circle cx="22" cy="22" r="14" fill="#FFFDF5" stroke={INK} strokeWidth="2.5" />
          <circle cx="22" cy="22" r="10.5" fill="#DCFCE7" />
          <path d="M15.5 22.5L20 27.2L29.5 17.2" stroke="#16A34A" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'editor':
      return tile(
        '#E59819',
        '#A16207',
        'rgba(78, 42, 0, 0.55)',
        <>
          {/* 2x2 Chess.com Board + Chunky Cartoon Pencil */}
          <rect x="6.5" y="8" width="24" height="24" rx="3.5" fill={BOARD_LIGHT} stroke={INK} strokeWidth="2.2" />
          <rect x="7.5" y="9" width="11" height="11" fill={BOARD_GREEN} />
          <rect x="18.5" y="20" width="11" height="11" fill={BOARD_GREEN} />
          <rect x="6.5" y="8" width="24" height="24" rx="3.5" stroke={INK} strokeWidth="2.2" />
          <path
            d="M12 32.5L14.5 24L29 9.5C30.4 8.1 32.6 8.1 34 9.5L35.5 11C36.9 12.4 36.9 14.6 35.5 16L21 30.5L12 32.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M29 9.5C30.4 8.1 32.6 8.1 34 9.5L35.5 11C36.9 12.4 36.9 14.6 35.5 16L32.8 18.7L26.3 12.2L29 9.5Z" fill="#FB7185" stroke={INK} strokeWidth="2.2" />
          <path d="M12 32.5L14.5 24L21 30.5L12 32.5Z" fill="#FDE68A" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
        </>
      );

    case 'openings':
      return tile(
        '#22B8CF',
        '#0F766E',
        'rgba(8, 54, 50, 0.55)',
        <>
          {/* Chunky 3D Open Book + Red Bookmark */}
          <path
            d="M6.5 11.5C6.5 10 7.8 9 9.5 9H21.5V34H9.5C7.8 34 6.5 33 6.5 31.5V11.5Z"
            fill="#FFFDF5"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M37.5 11.5C37.5 10 36.2 9 34.5 9H22.5V34H34.5C36.2 34 37.5 33 37.5 31.5V11.5Z"
            fill="#E2E8F0"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M11 15.5H17.5M11 20.5H17.5M26.5 15.5H33M26.5 20.5H33" stroke="#64748B" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M27.5 9H32.2V19L29.8 17L27.5 19V9Z" fill="#EF4444" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
        </>
      );

    case 'tournament':
      return tile(
        '#E59819',
        '#9A5B06',
        'rgba(74, 38, 0, 0.58)',
        <>
          {/* Chunky 3D Golden Trophy */}
          <path d="M13.5 12H8C8 17.5 10.2 21 13.5 21.5" stroke="#FFE047" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M30.5 12H36C36 17.5 33.8 21 30.5 21.5" stroke="#FFE047" strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M13.5 8.5H30.5V18.8C30.5 23.8 26.7 27.8 22 27.8C17.3 27.8 13.5 23.8 13.5 18.8V8.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M22 13L23.2 15.6L26 16L24 18L24.5 20.8L22 19.4L19.5 20.8L20 18L18 16L20.8 15.6L22 13Z"
            fill="#F59E0B"
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="19.5" y="27.8" width="5" height="4.8" fill="#F59E0B" stroke={INK} strokeWidth="2" />
          <rect x="14.5" y="32.5" width="15" height="4.5" rx="1.8" fill="#F59E0B" stroke={INK} strokeWidth="2.3" />
        </>
      );

    case 'stats':
      return tile(
        '#3B82F6',
        '#1E40AF',
        'rgba(12, 28, 86, 0.55)',
        <>
          {/* 3 Chunky 3D Bars + Rising Arrow */}
          <rect x="7.5" y="24" width="7.2" height="12.5" rx="2" fill="#38BDF8" stroke={INK} strokeWidth="2.3" />
          <rect x="18.4" y="17.5" width="7.2" height="19" rx="2" fill="#81B64C" stroke={INK} strokeWidth="2.3" />
          <rect x="29.3" y="11" width="7.2" height="25.5" rx="2" fill="#FFE047" stroke={INK} strokeWidth="2.3" />
          <path d="M9 17.5L20 11.5L32.5 6.5" stroke="#FFFDF5" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="33" cy="6.5" r="2.5" fill="#FFE047" stroke={INK} strokeWidth="1.7" />
        </>
      );

    case 'dailyPuzzle':
      return tile(
        '#E11D48',
        '#9F1239',
        'rgba(74, 6, 26, 0.58)',
        <>
          {/* Ring-bound Calendar + Big Gold Star */}
          <rect x="8" y="11" width="28" height="25.5" rx="4.5" fill="#FFFDF5" stroke={INK} strokeWidth="2.5" />
          <path d="M8 15.5C8 13 10 11 12.5 11H31.5C34 11 36 13 36 15.5V18.5H8V15.5Z" fill="#EF4444" stroke={INK} strokeWidth="2.3" />
          <line x1="15.5" y1="7" x2="15.5" y2="13" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="28.5" y1="7" x2="28.5" y2="13" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M22 20.5L24.2 24.8L29 25.5L25.5 28.8L26.3 33.5L22 31.2L17.7 33.5L18.5 28.8L15 25.5L19.8 24.8L22 20.5Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </>
      );

    case 'streak':
      return tile(
        '#F04438',
        '#B42318',
        'rgba(82, 12, 8, 0.58)',
        <>
          {/* Chunky 3D Cartoon Flame */}
          <path
            d="M22.5 5.5C22.5 5.5 33 12.8 33 23.5C33 30.8 28 36.5 22 36.5C16 36.5 11 30.8 11 23.5C11 18.2 13.6 13.5 16.5 11C16.5 15 19 16.5 19 16.5C19 16.5 18.2 10 22.5 5.5Z"
            fill="#FF7A1A"
            stroke={INK}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M22 21C22 21 26.5 24.5 26.5 28.8C26.5 31.6 24.5 33.8 22 33.8C19.5 33.8 17.5 31.6 17.5 28.8C17.5 25.6 19.5 22.8 22 21Z"
            fill="#FFE047"
            stroke={INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      );

    case 'customize':
      return tile(
        '#5C7CFA',
        '#364FC7',
        'rgba(20, 32, 102, 0.58)',
        <>
          {/* Chunky 3D Cartoon Artist Palette */}
          <path
            d="M21 8.5C12.5 8.5 6.5 14.2 6.5 21.8C6.5 29.2 12.2 35.5 20.5 35.5C24.2 35.5 26.5 33.5 26.5 31.2C26.5 29.5 25.2 28.2 25.2 26.8C25.2 25.2 26.6 24.2 28.5 24.2H32.2C35.2 24.2 37.5 22 37.5 19C37.5 13 30 8.5 21 8.5Z"
            fill="#FDE68A"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Paint Blobs */}
          <circle cx="14" cy="17.5" r="3" fill="#EF4444" stroke={INK} strokeWidth="1.7" />
          <circle cx="21" cy="13.8" r="3" fill="#38BDF8" stroke={INK} strokeWidth="1.7" />
          <circle cx="28.5" cy="16.5" r="3" fill="#81B64C" stroke={INK} strokeWidth="1.7" />
          <circle cx="13.5" cy="25.5" r="3" fill="#A855F7" stroke={INK} strokeWidth="1.7" />
          {/* Thumb Hole */}
          <circle cx="20.5" cy="30" r="2.6" fill="#364FC7" stroke={INK} strokeWidth="1.8" />
        </>
      );

    default:
      return tile('#4482FF', '#2556C7', 'rgba(14, 34, 92, 0.55)', <circle cx="22" cy="22" r="9" fill="#FFE047" stroke={INK} strokeWidth="2.5" />);
  }
}
