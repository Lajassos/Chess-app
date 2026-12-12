import React, { useId } from 'react';

// Layered, vibrant Chess.com-inspired SVG emblems with multi-stop gradients & specular depth.
export function VeritasEmblem({ name = 'player', className = 'w-9 h-9' }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const wrap = (children, defs = null, bgTop = '#1E2C47', bgBot = '#121B2E') => (
    <svg viewBox="0 0 48 48" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={bgTop} />
          <stop offset="100%" stopColor={bgBot} />
        </linearGradient>
        <linearGradient id={`${uid}-gloss`} x1="24" y1="3" x2="24" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        {defs}
      </defs>
      <rect width="48" height="48" rx="10" fill={`url(#${uid}-bg)`} />
      <rect x="1" y="1" width="46" height="46" rx="9" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="1.5" />
      <path d="M4 12C4 7.58 7.58 4 12 4H36C40.42 4 44 7.58 44 12V17C32 13.5 16 13.5 4 17V12Z" fill={`url(#${uid}-gloss)`} />
      {children}
    </svg>
  );

  switch (name) {
    case 'player':
      return wrap(
        <>
          <circle cx="24" cy="24" r="16" fill="#0B111E" fillOpacity="0.5" />
          <circle cx="24" cy="24" r="15.2" stroke={`url(#${uid}-gold)`} strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M16 36H32V33C32 31.5 30.5 30.5 29 30.5H19C17.5 30.5 16 31.5 16 33V36Z" fill={`url(#${uid}-gold)`} />
          <path d="M18.5 30.5C18.5 25.5 20 22.5 22.5 20.5L18.5 19.5L17 16.5L21 13.5L23.5 10.5L26 12.5C30 13.5 32 17.5 31.5 22.5C31 26.5 29.5 28.8 29.5 30.5H18.5Z" fill={`url(#${uid}-ivory)`} />
          <circle cx="22.5" cy="16.5" r="1.3" fill="#111928" />
          <path d="M26 15.5C28.2 17 29.2 19.5 29 22.5" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
        </>,
        <>
          <linearGradient id={`${uid}-gold`} x1="16" y1="10" x2="32" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id={`${uid}-ivory`} x1="17" y1="10" x2="32" y2="31" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
        </>,
        '#26395C',
        '#141E33'
      );

    case 'playOnline':
      return wrap(
        <>
          <circle cx="24" cy="24" r="15" stroke="#38BDF8" strokeOpacity="0.32" strokeWidth="1.5" />
          <ellipse cx="24" cy="24" rx="7.5" ry="15" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M10 24H38" stroke="#38BDF8" strokeOpacity="0.28" strokeWidth="1.5" />
          <circle cx="19" cy="19" r="4" fill={`url(#${uid}-emerald)`} />
          <path d="M13 33C13 28.8 15.7 26.5 19 26.5C22.3 26.5 25 28.8 25 33H13Z" fill={`url(#${uid}-emerald)`} />
          <circle cx="30" cy="21" r="3.4" fill={`url(#${uid}-sky)`} />
          <path d="M25 33C25 29.5 27.2 27.5 30 27.5C32.8 27.5 35 29.5 35 33H25Z" fill={`url(#${uid}-sky)`} />
        </>,
        <>
          <linearGradient id={`${uid}-emerald`} x1="13" y1="15" x2="25" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#86EFAC" />
            <stop offset="50%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
          <linearGradient id={`${uid}-sky`} x1="25" y1="17" x2="35" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </>
      );

    case 'playBot':
      return wrap(
        <>
          <rect x="22.5" y="7.5" width="3" height="5" rx="1.5" fill="#94A3B8" />
          <circle cx="24" cy="7.2" r="2.4" fill="#FBBF24" />
          <rect x="12" y="13" width="24" height="20" rx="6" fill={`url(#${uid}-bot)`} />
          <rect x="15" y="17.5" width="18" height="9" rx="3.5" fill="#0F172A" />
          <circle cx="20" cy="22" r="2.2" fill="#34D399" />
          <circle cx="28" cy="22" r="2.2" fill="#34D399" />
          <path d="M19 29.5H29" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 35H32V38.5H16V35Z" fill="#64748B" />
        </>,
        <>
          <linearGradient id={`${uid}-bot`} x1="12" y1="13" x2="36" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
        </>
      );

    case 'playCoach':
      return wrap(
        <>
          <path d="M24 10L39 17L24 24L9 17L24 10Z" fill={`url(#${uid}-cap)`} />
          <path d="M15 20.5V28C15 31 19 33.5 24 33.5C29 33.5 33 31 33 28V20.5L24 24.8L15 20.5Z" fill="#4338CA" />
          <path d="M36 18.5V29" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
          <circle cx="36" cy="30.5" r="2.2" fill="#F59E0B" />
        </>,
        <>
          <linearGradient id={`${uid}-cap`} x1="9" y1="10" x2="39" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A5B4FC" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </>
      );

    case 'puzzles':
      return wrap(
        <>
          <path
            d="M14 14H20.5C20.5 11.8 22.1 10 24 10C25.9 10 27.5 11.8 27.5 14H34V20.5C36.2 20.5 38 22.1 38 24C38 25.9 36.2 27.5 34 27.5V34H27.5C27.5 31.8 25.9 30 24 30C22.1 30 20.5 31.8 20.5 34H14V27.5C11.8 27.5 10 25.9 10 24C10 22.1 11.8 20.5 14 20.5V14Z"
            fill={`url(#${uid}-amber)`}
          />
          <path d="M25.5 17L20.5 24.5H24.5L22.5 31L27.5 23.5H23.5L25.5 17Z" fill="#111928" />
        </>,
        <>
          <linearGradient id={`${uid}-amber`} x1="10" y1="10" x2="38" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </>
      );

    case 'puzzleRush':
      return wrap(
        <>
          <path d="M25.5 9L14 26H23L20.5 39L34 21.5H24.5L25.5 9Z" fill={`url(#${uid}-rush)`} />
          <path d="M25 13.5L18.5 23.5H24.2L22.8 32L29.8 23H24.2L25 13.5Z" fill="#FEF08A" fillOpacity="0.65" />
        </>,
        <>
          <linearGradient id={`${uid}-rush`} x1="14" y1="9" x2="34" y2="39" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="50%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
        </>
      );

    case 'soloChess':
      return wrap(
        <>
          <rect x="11" y="11" width="13" height="13" rx="2" fill="#34D399" fillOpacity="0.18" />
          <rect x="24" y="24" width="13" height="13" rx="2" fill="#34D399" fillOpacity="0.18" />
          <path d="M18 35H30V32.5H18V35Z" fill="#059669" />
          <path d="M20 32.5C20 27.5 21.5 24 24 22L20 21L18.5 18L22.5 14.5L25 12L27.5 14C30.5 15.5 31.5 19.5 31 24.5C30.5 28 29.5 30.5 29.5 32.5H20Z" fill={`url(#${uid}-solo)`} />
        </>,
        <>
          <linearGradient id={`${uid}-solo`} x1="18" y1="12" x2="31" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </>
      );

    case 'coords':
      return wrap(
        <>
          <circle cx="24" cy="24" r="13" stroke={`url(#${uid}-target)`} strokeWidth="2.6" />
          <circle cx="24" cy="24" r="7" stroke="#FCA5A5" strokeWidth="2" />
          <circle cx="24" cy="24" r="3" fill="#EF4444" />
          <path d="M24 7V13M24 35V41M7 24H13M35 24H41" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
        </>,
        <>
          <linearGradient id={`${uid}-target`} x1="11" y1="11" x2="37" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FCA5A5" />
            <stop offset="100%" stopColor="#EF4444" />
          </linearGradient>
        </>
      );

    case 'endgame':
      return wrap(
        <>
          <path d="M24 9V14M21.5 11.5H26.5" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 17C16 14.8 18.2 13.5 20.5 14.5L24 16L27.5 14.5C29.8 13.5 32 14.8 32 17C32 19.5 30 22 29 25H19C18 22 16 19.5 16 17Z" fill={`url(#${uid}-king)`} />
          <rect x="17" y="26.5" width="14" height="3" rx="1.5" fill="#F43F5E" />
          <path d="M14 35H34V32C34 30.8 32.8 30 31.5 30H16.5C15.2 30 14 30.8 14 32V35Z" fill={`url(#${uid}-king)`} />
        </>,
        <>
          <linearGradient id={`${uid}-king`} x1="14" y1="14" x2="34" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </>
      );

    case 'analyze':
      return wrap(
        <>
          <rect x="10" y="10" width="18" height="18" rx="3" fill="#0F172A" fillOpacity="0.65" stroke="#38BDF8" strokeOpacity="0.3" />
          <rect x="11" y="11" width="8" height="8" fill="#38BDF8" fillOpacity="0.22" />
          <rect x="19" y="19" width="8" height="8" fill="#38BDF8" fillOpacity="0.22" />
          <circle cx="25" cy="24" r="9.5" fill="#172135" stroke={`url(#${uid}-lens)`} strokeWidth="2.8" />
          <path d="M32 31L38.5 37.5" stroke={`url(#${uid}-lens)`} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M21 25L23.8 22L26 24L29 20.5" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        <>
          <linearGradient id={`${uid}-lens`} x1="15" y1="14" x2="39" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </>
      );

    case 'review':
      return wrap(
        <>
          <circle cx="24" cy="24" r="14" fill={`url(#${uid}-ok)`} />
          <path d="M18 24.5L22 28.5L30.5 19.5" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </>,
        <>
          <linearGradient id={`${uid}-ok`} x1="10" y1="10" x2="38" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
        </>
      );

    case 'editor':
      return wrap(
        <>
          <rect x="11" y="11" width="12" height="12" fill="#38BDF8" fillOpacity="0.16" />
          <rect x="23" y="23" width="12" height="12" fill="#38BDF8" fillOpacity="0.16" />
          <path d="M15 33L17 25L30.5 11.5C31.7 10.3 33.6 10.3 34.8 11.5L36.5 13.2C37.7 14.4 37.7 16.3 36.5 17.5L23 31L15 33Z" fill={`url(#${uid}-pen)`} />
          <path d="M30.5 11.5C31.7 10.3 33.6 10.3 34.8 11.5L36.5 13.2C37.7 14.4 37.7 16.3 36.5 17.5L34.5 19.5L28.5 13.5L30.5 11.5Z" fill="#FB7185" />
          <path d="M15 33L17 25L23 31L15 33Z" fill="#FDE68A" />
        </>,
        <>
          <linearGradient id={`${uid}-pen`} x1="15" y1="11" x2="36" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FCD34D" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </>
      );

    case 'openings':
      return wrap(
        <>
          <path d="M10 14C10 12.5 11.2 11.5 12.7 11.5H23V35.5H12.5C11.1 35.5 10 34.4 10 33V14Z" fill={`url(#${uid}-bookL)`} />
          <path d="M38 14C38 12.5 36.8 11.5 35.3 11.5H25V35.5H35.5C36.9 35.5 38 34.4 38 33V14Z" fill={`url(#${uid}-bookR)`} />
          <path d="M14 17H20M14 21.5H20M28 17H34M28 21.5H34" stroke="#0F172A" strokeOpacity="0.55" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M29 11.5H32.5V19L30.75 17.5L29 19V11.5Z" fill="#F59E0B" />
        </>,
        <>
          <linearGradient id={`${uid}-bookL`} x1="10" y1="11" x2="23" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
          <linearGradient id={`${uid}-bookR`} x1="25" y1="11" x2="38" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </>
      );

    case 'tournament':
      return wrap(
        <>
          <path d="M16 14H11.5C11.5 18.5 13.2 21.5 16 22" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M32 14H36.5C36.5 18.5 34.8 21.5 32 22" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 11H32V20C32 24.4 28.4 28 24 28C19.6 28 16 24.4 16 20V11Z" fill={`url(#${uid}-cup)`} />
          <rect x="22" y="28" width="4" height="5.5" fill="#D97706" />
          <rect x="17" y="33.5" width="14" height="3.5" rx="1.5" fill={`url(#${uid}-cup)`} />
        </>,
        <>
          <linearGradient id={`${uid}-cup`} x1="16" y1="11" x2="32" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </>
      );

    case 'stats':
      return wrap(
        <>
          <rect x="11" y="25" width="6" height="12" rx="1.5" fill="#38BDF8" />
          <rect x="21" y="18" width="6" height="19" rx="1.5" fill="#34D399" />
          <rect x="31" y="12" width="6" height="25" rx="1.5" fill="#FBBF24" />
          <path d="M12 20L22 13L34 9" stroke="#F8FAFC" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="34" cy="9" r="2" fill="#FDE047" />
        </>
      );

    case 'dailyPuzzle':
      return wrap(
        <>
          <rect x="11" y="12" width="26" height="25" rx="4" fill="#F8FAFC" />
          <path d="M11 16C11 13.79 12.79 12 15 12H33C35.21 12 37 13.79 37 16V19H11V16Z" fill={`url(#${uid}-cal)`} />
          <path d="M24 21.5L26.1 25.8L30.8 26.5L27.4 29.8L28.2 34.4L24 32.2L19.8 34.4L20.6 29.8L17.2 26.5L21.9 25.8L24 21.5Z" fill="#F59E0B" />
        </>,
        <>
          <linearGradient id={`${uid}-cal`} x1="11" y1="12" x2="37" y2="19" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
        </>
      );

    case 'streak':
      return wrap(
        <>
          <path d="M24.5 9C24.5 9 34 15.5 34 25C34 31.2 29.5 36.5 24 36.5C18.5 36.5 14 31.2 14 25C14 20.5 16.5 16.5 19 14C19 17.5 21.2 19 21.2 19C21.2 19 20.5 13 24.5 9Z" fill={`url(#${uid}-fire)`} />
          <path d="M24 22.5C24 22.5 28 25.8 28 29.5C28 32 26.2 34 24 34C21.8 34 20 32 20 29.5C20 26.8 21.8 24.2 24 22.5Z" fill="#FEF08A" />
        </>,
        <>
          <linearGradient id={`${uid}-fire`} x1="24" y1="9" x2="24" y2="36.5" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="50%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#DC2626" />
          </linearGradient>
        </>
      );

    default:
      return wrap(<circle cx="24" cy="24" r="10" fill="#38BDF8" />);
  }
}
