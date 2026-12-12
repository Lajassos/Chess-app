import { useEffect } from 'react';

const GREEN_CTA_LABELS = new Set([
  'Start Game',
  'Start Match',
  'Rematch',
  'Accept Rematch',
  'Next Match Game',
  'Find Match',
  'Play Coach',
  'Start Tournament',
]);

export default function PlayScreenEnhancer() {
  useEffect(() => {
    const enhance = () => {
      // 1. Style primary Play & Game Over CTAs as Chess.com 3D green buttons
      const buttons = document.querySelectorAll('main section button, div.fixed.inset-0.z-\\[70\\] button');
      buttons.forEach((btn) => {
        const text = (btn.textContent || '').trim();
        if (GREEN_CTA_LABELS.has(text) && !btn.classList.contains('veritas-cta-green')) {
          btn.classList.add('veritas-cta-green');
        }
      });

      // 2. Enhance GameOverModal header banner & rating delta colors
      const modal = document.querySelector('div.fixed.inset-0.z-\\[70\\] > div');
      if (modal) {
        const h2 = modal.querySelector('h2');
        const topBar = modal.firstElementChild;
        const titleText = (h2?.textContent || '').trim();
        if (topBar && titleText) {
          if (titleText === 'Victory') {
            topBar.style.backgroundColor = '#81B64C';
          } else if (titleText === 'Defeat') {
            topBar.style.backgroundColor = '#C94A4A';
          }
        }

        // Colorize +/- Elo delta spans inside the modal
        const spans = modal.querySelectorAll('span');
        spans.forEach((sp) => {
          const t = (sp.textContent || '').trim();
          if (/^\+\d+$/.test(t)) {
            sp.style.color = '#81B64C';
            sp.style.fontWeight = '800';
          } else if (/^[-−]\d+$/.test(t)) {
            sp.style.color = '#E05A5A';
            sp.style.fontWeight = '800';
          }
        });
      }
    };

    enhance();
    const obs = new MutationObserver(enhance);
    const root = document.getElementById('root');
    if (root) {
      obs.observe(root, { childList: true, subtree: true });
    }
    return () => obs.disconnect();
  }, []);

  return null;
}
