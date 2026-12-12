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
  'Next Puzzle',
  'Start 3-Min Rush',
  'Start Sprint',
  'Play Again',
  'Start Game Review',
  'Analyze Position',
  'Download 1200×1200 PNG',
  'Copy PGN',
  'Load into Analysis',
]);

export default function PlayScreenEnhancer() {
  useEffect(() => {
    const enhance = () => {
      // 1. Style primary Play, Puzzles, Rush, Review, Modal & Export CTAs as Chess.com 3D green buttons
      const buttons = document.querySelectorAll(
        'main section button, div.fixed.inset-0.z-\\[70\\] button, div.fixed.inset-0.z-50 button'
      );
      buttons.forEach((btn) => {
        const text = (btn.textContent || '').trim();
        if (GREEN_CTA_LABELS.has(text) && !btn.classList.contains('veritas-cta-green')) {
          btn.classList.add('veritas-cta-green');
        } else if (text === 'Copy FEN' && !btn.classList.contains('veritas-btn-slate')) {
          btn.classList.add('veritas-btn-slate');
        }
      });

      // 1b. ExportShareModal segmented tab highlight
      const exportModal = document.querySelector('div.fixed.inset-0.z-50');
      if (exportModal) {
        const tabBar = exportModal.querySelector('div.grid.grid-cols-3');
        if (tabBar) {
          tabBar.querySelectorAll('button').forEach((tb) => {
            if (tb.className.includes('bg-[#243452]')) {
              tb.style.borderBottom = '2px solid #81B64C';
            } else {
              tb.style.borderBottom = '';
            }
          });
        }
      }

      // 2. Enhance GameOverModal & PuzzleSolvedModal header banner & rating delta colors
      const modal = document.querySelector('div.fixed.inset-0.z-\\[70\\] > div');
      if (modal) {
        const h2 = modal.querySelector('h2');
        const topBar = modal.firstElementChild;
        const modalText = modal.textContent || '';
        const titleText = (h2?.textContent || '').trim();

        if (topBar) {
          if (
            titleText === 'Victory' ||
            modalText.includes('Tactic Solved') ||
            modalText.includes('Daily Puzzle Solved')
          ) {
            topBar.style.backgroundColor = '#81B64C';
          } else if (titleText === 'Defeat') {
            topBar.style.backgroundColor = '#C94A4A';
          }
        }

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

      // 3. Colorize Puzzles Tactics & Lesson feedback banners
      const feedbackBoxes = document.querySelectorAll('main section div.p-3.rounded-md.text-\\[15px\\]');
      feedbackBoxes.forEach((box) => {
        const t = (box.textContent || '').toLowerCase();
        if (t.includes('solved') || t.includes('correct') || t.includes('best move')) {
          box.style.borderColor = 'rgba(129, 182, 76, 0.75)';
          box.style.backgroundColor = 'rgba(129, 182, 76, 0.14)';
        } else if (t.includes('incorrect') || t.includes('wrong') || t.includes('try again') || t.includes('not quite')) {
          box.style.borderColor = 'rgba(201, 74, 74, 0.8)';
          box.style.backgroundColor = 'rgba(201, 74, 74, 0.14)';
        } else {
          box.style.borderColor = '';
          box.style.backgroundColor = '';
        }
      });

      const lessonFeedbackDivs = document.querySelectorAll('main section div.text-\\[13px\\].font-bold');
      lessonFeedbackDivs.forEach((div) => {
        const t = (div.textContent || '').trim();
        if (t.startsWith('Correct move!')) {
          div.style.color = '#81B64C';
        } else if (t.startsWith('Not quite')) {
          div.style.color = '#E05A5A';
        }
      });

      // 4. Highlight Puzzle Rush SCORE & solved checkmarks in Chess.com green
      const rushScoreLabels = document.querySelectorAll('main section div.text-\\[13px\\]');
      rushScoreLabels.forEach((lbl) => {
        if ((lbl.textContent || '').trim() === 'SCORE' && lbl.nextElementSibling) {
          lbl.nextElementSibling.style.color = '#81B64C';
        }
      });

      const rushBadges = document.querySelectorAll('main section span.w-5.h-5.rounded');
      rushBadges.forEach((badge) => {
        if ((badge.textContent || '').trim() === '✓') {
          badge.style.backgroundColor = '#81B64C';
          badge.style.color = '#FFFFFF';
        }
      });
    };

    enhance();
    const obs = new MutationObserver(enhance);
    const root = document.getElementById('root');
    if (root) {
      obs.observe(root, { childList: true, subtree: true, characterData: true });
    }
    return () => obs.disconnect();
  }, []);

  return null;
}
