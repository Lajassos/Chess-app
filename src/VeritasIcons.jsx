import React from 'react';

// Layered, illustrated Chess.com-inspired SVG emblems in strict VERITAS Navy & White palette.
export function VeritasEmblem({ name = 'player', className = 'w-9 h-9' }) {
  const wrap = (children, bg = '#1E2B44') => (
    <svg viewBox="0 0 48 48" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <rect width="48" height="48" rx="10" fill={bg} />
      <rect x="1" y="1" width="46" height="46" rx="9" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1.5" />
      <path d="M4 12C4 7.58 7.58 4 12 4H36C40.42 4 44 7.58 44 12V16C32 13 16 13 4 16V12Z" fill="#FFFFFF" fillOpacity="0.06" />
      {children}
    </svg>
  );

  switch (name) {
    case 'player':
      return wrap(
        <>
          <circle cx="24" cy="24" r="16" fill="#111928" fillOpacity="0.55" />
          <path d="M16 36H32V33C32 31.5 30.5 30.5 29 30.5H19C17.5 30.5 16 31.5 16 33V36Z" fill="#DCE4F2" />
          <path d="M18.5 30.5C18.5 25.5 20 22.5 22.5 20.5L18.5 19.5L17 16.5L21 13.5L23.5 10.5L26 12.5C30 13.5 32 17.5 31.5 22.5C31 26.5 29.5 28.8 29.5 30.5H18.5Z" fill="#FFFFFF" />
          <circle cx="22.5" cy="16.5" r="1.3" fill="#111928" />
          <path d="M26 15.5C28.2 17 29.2 19.5 29 22.5" stroke="#111928" strokeWidth="1.6" strokeLinecap="round" />
        </>,
        '#243452'
      );

    case 'playOnline':
      return wrap(
        <>
          <circle cx="24" cy="24" r="15" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.5" />
          <ellipse cx="24" cy="24" rx="7.5" ry="15" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1.5" />
          <path d="M10 24H38" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1.5" />
          <circle cx="19" cy="19" r="4" fill="#FFFFFF" />
          <path d="M13 33C13 28.8 15.7 26.5 19 26.5C22.3 26.5 25 28.8 25 33H13Z" fill="#FFFFFF" />
          <circle cx="30" cy="21" r="3.4" fill="#DCE4F2" />
          <path d="M25 33C25 29.5 27.2 27.5 30 27.5C32.8 27.5 35 29.5 35 33H25Z" fill="#DCE4F2" />
        </>
      );

    case 'playBot':
      return wrap(
        <>
          <rect x="22.5" y="7" width="3" height="5" rx="1.5" fill="#DCE4F2" />
          <circle cx="24" cy="7" r="2.2" fill="#FFFFFF" />
          <rect x="12" y="13" width="24" height="20" rx="6" fill="#FFFFFF" />
          <rect x="15" y="17.5" width="18" height="9" rx="3.5" fill="#111928" />
          <circle cx="20" cy="22" r="2.1" fill="#FFFFFF" />
          <circle cx="28" cy="22" r="2.1" fill="#FFFFFF" />
          <path d="M19 29.5H29" stroke="#111928" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 35H32V38.5H16V35Z" fill="#DCE4F2" />
        </>
      );

    case 'playCoach':
      return wrap(
        <>
          <path d="M24 10L39 17L24 24L9 17L24 10Z" fill="#FFFFFF" />
          <path d="M15 20.5V28C15 31 19 33.5 24 33.5C29 33.5 33 31 33 28V20.5L24 24.8L15 20.5Z" fill="#DCE4F2" />
          <path d="M36 18.5V29" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36" cy="30.5" r="2" fill="#FFFFFF" />
        </>
      );

    case 'puzzles':
      return wrap(
        <>
          <path
            d="M14 14H20.5C20.5 11.8 22.1 10 24 10C25.9 10 27.5 11.8 27.5 14H34V20.5C36.2 20.5 38 22.1 38 24C38 25.9 36.2 27.5 34 27.5V34H27.5C27.5 31.8 25.9 30 24 30C22.1 30 20.5 31.8 20.5 34H14V27.5C11.8 27.5 10 25.9 10 24C10 22.1 11.8 20.5 14 20.5V14Z"
            fill="#FFFFFF"
          />
          <path d="M25.5 17L20.5 24.5H24.5L22.5 31L27.5 23.5H23.5L25.5 17Z" fill="#111928" />
        </>
      );

    case 'puzzleRush':
      return wrap(
        <>
          <path d="M25.5 9L14 26H23L20.5 39L34 21.5H24.5L25.5 9Z" fill="#FFFFFF" />
          <path d="M25.5 14L19 23.5H24.5L23 32L29.5 23.5H24.5L25.5 14Z" fill="#DCE4F2" />
        </>
      );

    case 'soloChess':
      return wrap(
        <>
          <rect x="11" y="11" width="13" height="13" rx="2" fill="#FFFFFF" fillOpacity="0.14" />
          <rect x="24" y="24" width="13" height="13" rx="2" fill="#FFFFFF" fillOpacity="0.14" />
          <path d="M18 35H30V32.5H18V35Z" fill="#DCE4F2" />
          <path d="M20 32.5C20 27.5 21.5 24 24 22L20 21L18.5 18L22.5 14.5L25 12L27.5 14C30.5 15.5 31.5 19.5 31 24.5C30.5 28 29.5 30.5 29.5 32.5H20Z" fill="#FFFFFF" />
        </>
      );

    case 'coords':
      return wrap(
        <>
          <circle cx="24" cy="24" r="13" stroke="#FFFFFF" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="7" stroke="#DCE4F2" strokeWidth="2" />
          <circle cx="24" cy="24" r="2.8" fill="#FFFFFF" />
          <path d="M24 7V13M24 35V41M7 24H13M35 24H41" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );

    case 'endgame':
      return wrap(
        <>
          <path d="M24 9V14M21.5 11.5H26.5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 17C16 14.8 18.2 13.5 20.5 14.5L24 16L27.5 14.5C29.8 13.5 32 14.8 32 17C32 19.5 30 22 29 25H19C18 22 16 19.5 16 17Z" fill="#FFFFFF" />
          <rect x="17" y="26.5" width="14" height="3" rx="1.5" fill="#DCE4F2" />
          <path d="M14 35H34V32C34 30.8 32.8 30 31.5 30H16.5C15.2 30 14 30.8 14 32V35Z" fill="#FFFFFF" />
        </>
      );

    case 'analyze':
      return wrap(
        <>
          <rect x="10" y="10" width="18" height="18" rx="3" fill="#111928" fillOpacity="0.6" stroke="#FFFFFF" strokeOpacity="0.25" />
          <rect x="11" y="11" width="8" height="8" fill="#FFFFFF" fillOpacity="0.2" />
          <rect x="19" y="19" width="8" height="8" fill="#FFFFFF" fillOpacity="0.2" />
          <circle cx="25" cy="24" r="9.5" fill="#172135" stroke="#FFFFFF" strokeWidth="2.8" />
          <path d="M32 31L38.5 37.5" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M21 25L23.8 22L26 24L29 20.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'review':
      return wrap(
        <>
          <circle cx="24" cy="24" r="14" fill="#FFFFFF" />
          <path d="M18 24.5L22 28.5L30.5 19.5" stroke="#111928" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case 'editor':
      return wrap(
        <>
          <rect x="11" y="11" width="12" height="12" fill="#FFFFFF" fillOpacity="0.16" />
          <rect x="23" y="23" width="12" height="12" fill="#FFFFFF" fillOpacity="0.16" />
          <path d="M15 33L17 25L30.5 11.5C31.7 10.3 33.6 10.3 34.8 11.5L36.5 13.2C37.7 14.4 37.7 16.3 36.5 17.5L23 31L15 33Z" fill="#FFFFFF" />
          <path d="M28.5 13.5L34.5 19.5" stroke="#111928" strokeWidth="2" />
        </>
      );

    case 'openings':
      return wrap(
        <>
          <path d="M10 14C10 12.5 11.2 11.5 12.7 11.5H23V35.5H12.5C11.1 35.5 10 34.4 10 33V14Z" fill="#FFFFFF" />
          <path d="M38 14C38 12.5 36.8 11.5 35.3 11.5H25V35.5H35.5C36.9 35.5 38 34.4 38 33V14Z" fill="#DCE4F2" />
          <path d="M14 17H20M14 21.5H20M28 17H34M28 21.5H34" stroke="#111928" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );

    case 'tournament':
      return wrap(
        <>
          <path d="M16 11H32V20C32 24.4 28.4 28 24 28C19.6 28 16 24.4 16 20V11Z" fill="#FFFFFF" />
          <path d="M16 14H11.5C11.5 18.5 13.2 21.5 16 22" stroke="#DCE4F2" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 14H36.5C36.5 18.5 34.8 21.5 32 22" stroke="#DCE4F2" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="22" y="28" width="4" height="5.5" fill="#DCE4F2" />
          <rect x="17" y="33.5" width="14" height="3.5" rx="1.5" fill="#FFFFFF" />
        </>
      );

    case 'stats':
      return wrap(
        <>
          <rect x="11" y="25" width="6" height="12" rx="1.5" fill="#DCE4F2" />
          <rect x="21" y="18" width="6" height="19" rx="1.5" fill="#FFFFFF" />
          <rect x="31" y="12" width="6" height="25" rx="1.5" fill="#FFFFFF" />
          <path d="M12 20L22 13L34 9" stroke="#DCE4F2" strokeWidth="2" strokeLinecap="round" />
        </>
      );

    case 'dailyPuzzle':
      return wrap(
        <>
          <rect x="11" y="12" width="26" height="25" rx="4" fill="#FFFFFF" />
          <rect x="11" y="12" width="26" height="7" rx="2" fill="#243452" />
          <path d="M24 22L26.1 26.2L30.8 26.9L27.4 30.2L28.2 34.8L24 32.6L19.8 34.8L20.6 30.2L17.2 26.9L21.9 26.2L24 22Z" fill="#111928" />
        </>
      );

    case 'streak':
      return wrap(
        <>
          <path d="M24.5 9C24.5 9 34 15.5 34 25C34 31.2 29.5 36.5 24 36.5C18.5 36.5 14 31.2 14 25C14 20.5 16.5 16.5 19 14C19 17.5 21.2 19 21.2 19C21.2 19 20.5 13 24.5 9Z" fill="#FFFFFF" />
          <path d="M24 23C24 23 28 26 28 29.5C28 32 26.2 34 24 34C21.8 34 20 32 20 29.5C20 27 21.8 24.5 24 23Z" fill="#111928" />
        </>
      );

    default:
      return wrap(<circle cx="24" cy="24" r="10" fill="#FFFFFF" />);
  }
}
