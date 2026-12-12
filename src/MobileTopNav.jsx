import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, Target, Search, History, TrendingUp } from './Icons';

const NAV_ITEMS = [
  { id: 'play', label: 'Play', href: '/play', icon: Play },
  { id: 'puzzles', label: 'Puzzles', href: '/puzzles', icon: Target },
  { id: 'analyze', label: 'Analyze', href: '/analyze', icon: Search },
  { id: 'history', label: 'History', href: '/history', icon: History },
  { id: 'stats', label: 'Stats', href: '/stats', icon: TrendingUp },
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

  const isLight = Boolean(document.querySelector('.veritas-light'));
  const badgeEl = document.querySelector('header nav a[href="/play"] span.rounded-full');
  const unreadBadge = badgeEl ? badgeEl.textContent?.trim() || '' : '';

  return { active, isLight, unreadBadge };
}

export default function MobileTopNav() {
  const [open, setOpen] = useState(false);
  const [headerRight, setHeaderRight] = useState(null);
  const [navState, setNavState] = useState(() =>
    typeof document !== 'undefined' ? readDomNavState() : { active: '', isLight: false, unreadBadge: '' }
  );

  useEffect(() => {
    const sync = () => {
      setNavState(readDomNavState());
      const target = document.querySelector('header > div:last-child');
      if (target) setHeaderRight((prev) => (prev === target ? prev : target));
    };
    sync();
    const obs = new MutationObserver(sync);
    const root = document.getElementById('root');
    if (root) {
      obs.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'href'] });
    }
    window.addEventListener('popstate', sync);
    return () => {
      obs.disconnect();
      window.removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const navigateTo = (href) => {
    const link = document.querySelector(`header nav a[href="${href}"]`);
    if (link) {
      link.click();
    } else {
      window.history.pushState({}, '', href);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    setOpen(false);
    setTimeout(() => setNavState(readDomNavState()), 20);
  };

  if (!headerRight) return null;

  const triggerBtn = (
    <button
      type="button"
      onClick={() => setOpen((v) => !v)}
      aria-label="Open navigation menu"
      aria-expanded={open}
      className="md:hidden relative w-8 h-8 rounded-md hover:bg-[#243452] flex flex-col items-center justify-center gap-[5px] shrink-0 cursor-pointer ml-0.5"
    >
      <span className={`w-5 h-[2px] ${navState.isLight ? 'bg-[#1B2436]' : 'bg-white'} transition-transform duration-200 ${open ? 'translate-y-[7px] rotate-45' : ''}`} />
      <span className={`w-5 h-[2px] ${navState.isLight ? 'bg-[#1B2436]' : 'bg-white'} transition-opacity duration-200 ${open ? 'opacity-0' : ''}`} />
      <span className={`w-5 h-[2px] ${navState.isLight ? 'bg-[#1B2436]' : 'bg-white'} transition-transform duration-200 ${open ? '-translate-y-[7px] -rotate-45' : ''}`} />
      {navState.unreadBadge && !open && (
        <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-white" />
      )}
    </button>
  );

  return (
    <>
      {createPortal(triggerBtn, headerRight)}
      {open && (
        <>
          <div
            className="md:hidden fixed inset-0 z-40 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <nav
            aria-label="Mobile navigation menu"
            className={`md:hidden fixed top-14 right-3 z-50 w-52 rounded-xl border shadow-2xl p-1.5 space-y-0.5 ${
              navState.isLight
                ? 'bg-[#FAF8F2] border-[#D2CBB9]'
                : 'bg-[#172135] border-white/[0.12]'
            }`}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = navState.active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.href)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[14px] font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? navState.isLight
                        ? 'bg-[#DDD6C5] text-[#1B2436]'
                        : 'bg-[#243452] text-white'
                      : navState.isLight
                      ? 'text-[#3D4A60] hover:bg-[#E7E2D6]'
                      : 'text-[#E8ECF4] hover:bg-[#111928]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'play' && navState.unreadBadge && (
                    <span className="px-1.5 py-0.5 rounded-full bg-white text-[#111928] text-[10px] font-bold leading-none tabular-nums">
                      {navState.unreadBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </>
      )}
    </>
  );
}
