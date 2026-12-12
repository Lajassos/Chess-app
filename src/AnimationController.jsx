import { useEffect } from 'react';

function replayAnimation(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

const SUBTAB_LABELS = new Set([
  'Online', 'Bots', 'Local', 'Pass & Play', 'Variants',
  'Analysis', 'Openings', 'Masters', 'Lessons', 'Review', 'Game Review', 'Editor', 'Board Editor',
  'Tactics', 'Rated', 'Daily', 'Rush', 'Puzzle Rush', 'Solo', 'Solo Chess', 'Coords', 'Coordinates',
  'Board PNG', 'PGN / FEN', 'Import',
  'Bullet', 'Blitz', 'Rapid', 'Puzzle',
]);

export default function AnimationController() {
  useEffect(() => {
    const animateMain = () => {
      const mainChild = document.querySelector('main > *');
      if (mainChild) {
        replayAnimation(mainChild, 'animate-page-enter');
      }
    };

    const animateBoardFlip = () => {
      const board = document.querySelector('div[role="grid"][aria-label="Chessboard"]');
      if (board) {
        replayAnimation(board, 'animate-board-flip');
      }
    };

    const onClick = (e) => {
      const link = e.target?.closest?.('a[href]');
      if (link) {
        requestAnimationFrame(animateMain);
        return;
      }

      const btn = e.target?.closest?.('button');
      if (!btn) return;
      const text = (btn.textContent || '').trim();
      const aria = (btn.getAttribute('aria-label') || '').trim();
      const title = (btn.getAttribute('title') || '').trim();

      // Board flip pulse
      if (aria === 'Flip board' || title === 'Flip Board (F)') {
        requestAnimationFrame(animateBoardFlip);
        return;
      }

      // ExportShareModal tab switch
      if (text === 'Board PNG' || text === 'PGN / FEN' || text === 'Import') {
        const modal = btn.closest('div.fixed.inset-0.z-50 > div');
        const body = modal?.querySelector('div.p-4.space-y-3');
        requestAnimationFrame(() => replayAnimation(body, 'animate-page-enter'));
        return;
      }

      // Sub-tab switches inside Play / Analyze / Puzzles / History panels
      if (SUBTAB_LABELS.has(text)) {
        const panel =
          btn.closest('aside, section, div.rounded-xl, div.rounded-lg') ||
          btn.parentElement?.parentElement;
        const target =
          panel?.querySelector(':scope > div:nth-child(2)') ||
          btn.parentElement?.nextElementSibling;
        if (target) {
          requestAnimationFrame(() => replayAnimation(target, 'animate-page-enter'));
        }
        return;
      }

      // HistoryPanel rating pool switch
      const lower = text.toLowerCase();
      if (
        lower.startsWith('bullet') ||
        lower.startsWith('blitz') ||
        lower.startsWith('rapid') ||
        lower.startsWith('puzzle')
      ) {
        const panel = btn.closest('div.p-3.space-y-3');
        const sparklineCard = panel?.children?.[1];
        if (sparklineCard?.querySelector('svg polyline')) {
          requestAnimationFrame(() => replayAnimation(sparklineCard, 'animate-page-enter'));
        }
      }
    };

    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'f' || e.key === 'F') {
        requestAnimationFrame(animateBoardFlip);
      }
    };

    document.addEventListener('click', onClick, true);
    window.addEventListener('popstate', animateMain);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', animateMain);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return null;
}
