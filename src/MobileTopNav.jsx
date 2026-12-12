import React, { useEffect, useState } from 'react';

const LINE_1 = [
  { id: 'play', label: 'Play', href: '/play' },
  { id: 'puzzles', label: 'Puzzles', href: '/puzzles' },
  { id: 'analyze', label: 'Analyze', href: '/analyze' },
];

const LINE_2 = [
  { id: 'history', label: 'History', href: '/history' },
  { id: 'stats', label: 'Stats', href: '/stats' },
];

function readDomNavState() {
  const path = window.location.pathname || '/';
  let active = '';
  if (path.startsWith('/play')) active = 'play';
  else if (path.startsWith('/puzzles')) active = 'puzzles';
  else if (path.startsWith('/analyze')) active = 'analyze';
  else if (path.startsWith('/history')) active = 'history';
  else if (path.startsWith('/stats')) active = 'stats';

  if (!active) {
    const activeLink = document.querySelector('header nav a.text-white');
    const href = activeLink?.getAttribute('href') || '';
    if (href.startsWith('/play')) active = 'play';
    else if (href.startsWith('/puzzles')) active = 'puzzles';
    else if (href.startsWith('/analyze')) active = 'analyze';
    else if (href.startsWith('/history')) active = 'history';
    else if (href.startsWith('/stats')) active = 'stats';
  }

  const zenMode = !document.querySelector('main ~ nav.fixed.bottom-0');
  const isLight = Boolean(document.querySelector('.veritas-light'));
  const badgeEl = document.querySelector('header nav a[href="/play"] span.rounded-full');
  const unreadBadge = badgeEl ? badgeEl.textContent?.trim() || '' : '';

  return { active, zenMode, isLight, unreadBadge };
}

export default function MobileTopNav() {
  const [navState, setNavState] = useState(() =>
    typeof document !== 'undefined' ? readDomNavState() : { active: '', zenMode: false, isLight: false, unreadBadge: '' }
  );

  useEffect(() => {
    const sync = () => setNavState(readDomNavState());
    sync();
    const obs = new MutationObserver(sync);
    const root = document.getElementById('root');
    if (root) {
      obs.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'href'] });
    }
    window.addEventListener('popstate', sync);
    window.addEventListener('click', sync);
    return () => {
      obs.disconnect();
      window.removeEventListener('popstate', sync);
      window.removeEventListener('click', sync);
    };
  }, []);

  if (navState.zenMode) return null;

  const navigateTo = (href) => {
    const link = document.querySelector(`header nav a[href="${href}"]`);
    if (link) {
      link.click();
    } else {
      window.history.pushState({}, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    setTimeout(() => setNavState(readDomNavState()), 20);
  };

  const renderBtn = (item) => {
    const isActive = navState.active === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => navigateTo(item.href)}
        className={`h-7 px-2 rounded-md text-[13px] font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
          isActive
            ? navState.isLight
              ? 'bg-[#DDD6C5] text-[#1B2436] border border-[#C3B9A3]'
              : 'bg-[#243452] text-white border border-white/25'
            : navState.isLight
            ? 'text-[#5E6B80] hover:text-[#1B2436] hover:bg-[#E7E2D6] border border-transparent'
            : 'text-[#8F9EB5] hover:text-white hover:bg-[#172135] border border-transparent'
        }`}
      >
        <span>{item.label}</span>
        {item.id === 'play' && navState.unreadBadge && (
          <span className="px-1.5 py-0.5 rounded-full bg-white text-[#111928] text-[10px] font-bold leading-none tabular-nums">
            {navState.unreadBadge}
          </span>
        )}
      </button>
    );
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className={`md:hidden fixed top-14 inset-x-0 z-20 px-3 py-1.5 border-b space-y-1 ${
        navState.isLight
          ? 'bg-[#FAF8F2] border-[#D2CBB9]'
          : 'bg-[#111928] border-white/[0.08]'
      }`}
    >
      <div className="grid grid-cols-3 gap-1">
        {LINE_1.map(renderBtn)}
      </div>
      <div className="grid grid-cols-2 gap-1">
        {LINE_2.map(renderBtn)}
      </div>
    </nav>
  );
}
