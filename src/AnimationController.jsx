import { useEffect } from 'react';

function replayAnimation(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

export default function AnimationController() {
  useEffect(() => {
    const onClick = (e) => {
      const btn = e.target?.closest?.('button');
      if (!btn) return;
      const text = (btn.textContent || '').trim();

      // ExportShareModal tab switch (Board PNG / PGN / FEN / Import)
      if (text === 'Board PNG' || text === 'PGN / FEN' || text === 'Import') {
        const modal = btn.closest('div.fixed.inset-0.z-50 > div');
        const body = modal?.querySelector('div.p-4.space-y-3');
        requestAnimationFrame(() => replayAnimation(body, 'animate-page-enter'));
        return;
      }

      // AnalyzePanel library mode switch (Openings / Masters / Lessons)
      if (text === 'Openings' || text === 'Masters' || text === 'Lessons') {
        const container = btn.closest('div.space-y-2\\.5');
        const content = container?.children?.[1];
        requestAnimationFrame(() => replayAnimation(content, 'animate-page-enter'));
        return;
      }

      // HistoryPanel rating pool switch (bullet / blitz / rapid / puzzle)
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

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}
