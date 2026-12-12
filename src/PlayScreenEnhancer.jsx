import { useEffect } from 'react';

const GREEN_CTA_LABELS = new Set([
  'Start Game',
  'Start Match',
  'Rematch',
  'Accept Rematch',
  'Next Match Game',
  'Find Match',
  'Find Online Opponent',
  'Play Coach',
  'Start Coach Game',
  'Start Tournament',
  'Play Match',
  'Next Puzzle',
  'Start 3-Min Rush',
  'Start Sprint',
  'Play Again',
  'Start Game Review',
  'Analyze Position',
  'Download 1200×1200 PNG',
  'Copy PGN',
  'Load into Analysis',
  'Confirm',
  'New Pass & Play',
  'New Room Game',
  'Done',
]);

const SLATE_CTA_LABELS = new Set([
  'Copy FEN',
  'Cancel Matchmaking',
  'Coach Hint',
  'Show',
  'Start Another Tournament',
  'Shuffle',
  'Clear',
]);

export default function PlayScreenEnhancer() {
  useEffect(() => {
    const enhance = () => {
      // 1. Style primary & secondary CTAs across Play, Variants, Draw Tools, Online, Coach, Tournaments, Puzzles, Review, and Modals
      const buttons = document.querySelectorAll(
        'main section button, div.fixed.inset-0.z-\\[70\\] button, div.fixed.inset-0.z-50 button'
      );
      buttons.forEach((btn) => {
        const text = (btn.textContent || '').trim();
        if (GREEN_CTA_LABELS.has(text) || text.startsWith('New vs ')) {
          btn.classList.remove('veritas-btn-slate');
          btn.classList.add('veritas-cta-green');
        } else if (SLATE_CTA_LABELS.has(text)) {
          btn.classList.remove('veritas-cta-green');
          btn.classList.add('veritas-btn-slate');
        } else if (text === 'Play' && btn.closest('div.space-y-1.pt-1')) {
          btn.classList.add('veritas-cta-green');
        } else if (text === 'Takeback') {
          const inCoachWarning = Boolean(btn.closest('div')?.parentElement?.textContent?.includes('Best:'));
          if (inCoachWarning) {
            btn.classList.remove('veritas-btn-slate');
            btn.classList.add('veritas-cta-green');
          } else {
            btn.classList.remove('veritas-cta-green');
            btn.classList.add('veritas-btn-slate');
          }
        }
      });

      // 1a. Variant selector pills active green highlight
      document.querySelectorAll('main section div.grid.grid-cols-4.gap-1').forEach((grid) => {
        const text = grid.textContent || '';
        if (text.includes('Standard') && text.includes('Chess960') && text.includes('KOTH')) {
          grid.querySelectorAll('button').forEach((vb) => {
            if (vb.className.includes('bg-[#243452]')) {
              vb.style.border = '1px solid #81B64C';
              vb.style.backgroundColor = 'rgba(129, 182, 76, 0.16)';
              vb.style.color = '#FFFFFF';
            } else {
              vb.style.border = '1px solid transparent';
              vb.style.backgroundColor = '';
              vb.style.color = '';
            }
          });
        }
      });

      // 1a-2. 3-Check counter badges in PlayerBar (0/3, 1/3, 2/3, 3/3)
      document.querySelectorAll('main section span.tabular-nums').forEach((sp) => {
        const t = (sp.textContent || '').trim();
        if (/^[0-3]\/3$/.test(t) && sp.className.includes('rounded')) {
          if (t === '3/3') {
            sp.style.backgroundColor = 'rgba(201, 74, 74, 0.25)';
            sp.style.borderColor = '#C94A4A';
            sp.style.color = '#FCA5A5';
          } else if (t === '2/3') {
            sp.style.backgroundColor = 'rgba(230, 145, 44, 0.22)';
            sp.style.borderColor = '#E6912C';
            sp.style.color = '#FDBA74';
          } else if (t === '1/3') {
            sp.style.backgroundColor = 'rgba(247, 198, 49, 0.18)';
            sp.style.borderColor = '#F7C631';
            sp.style.color = '#FDE047';
          } else {
            sp.style.backgroundColor = '';
            sp.style.borderColor = '';
            sp.style.color = '';
          }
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

      // 1c. Online live connection dot, Coach ON badge, Coach Warning alert, Tournaments & Standings
      document.querySelectorAll('main section span.w-2.h-2.rounded-full.bg-white').forEach((dot) => {
        dot.style.backgroundColor = '#81B64C';
        dot.style.boxShadow = '0 0 0 3px rgba(129, 182, 76, 0.25)';
      });

      document.querySelectorAll('main section button').forEach((btn) => {
        const txt = (btn.textContent || '').trim();
        if (txt === 'ON' && btn.className.includes('bg-white')) {
          btn.style.backgroundColor = '#81B64C';
          btn.style.color = '#FFFFFF';
        }
      });

      // Coach Blunder Warning bar
      document.querySelectorAll('main section div').forEach((div) => {
        if (
          div.children.length === 2 &&
          (div.textContent || '').includes('Coach:') &&
          (div.textContent || '').includes('Best:')
        ) {
          div.style.borderColor = 'rgba(230, 145, 44, 0.75)';
          div.style.backgroundColor = 'rgba(230, 145, 44, 0.1)';
        }
      });

      // Tournament active preset & time control & Coaching Style active card
      document
        .querySelectorAll('main section button.bg-\\[\\#243452\\].border-white, main section button.bg-\\[\\#243452\\].border-white\\/40')
        .forEach((card) => {
          card.style.borderColor = '#81B64C';
          card.style.backgroundColor = 'rgba(129, 182, 76, 0.14)';
        });

      // Tournament Swiss Standings "You" row highlight
      document.querySelectorAll('main section div.grid.grid-cols-12.items-center').forEach((row) => {
        if (row.className.includes('bg-[#243452]/50')) {
          row.style.backgroundColor = 'rgba(129, 182, 76, 0.18)';
          row.style.borderLeft = '3px solid #81B64C';
        }
      });

      // Trophy Case rank badges (#1 gold, #2 silver, #3 bronze)
      document.querySelectorAll('main section span.font-bold.shrink-0').forEach((sp) => {
        const t = (sp.textContent || '').trim();
        if (t.startsWith('#1 ·')) sp.style.color = '#F7C631';
        else if (t.startsWith('#2 ·')) sp.style.color = '#CBD5E1';
        else if (t.startsWith('#3 ·')) sp.style.color = '#E6912C';
      });

      // 1d. Zen Mode floating Exit Zen pill & TopNavbar Zen toggle highlight
      const zenBtn = document.querySelector('header button[title="Zen Mode (Z)"]');
      const mainSections = document.querySelectorAll('main > section');
      const isZenActive = mainSections.length === 1 && Boolean(document.querySelector('main > section div.relative.w-full.aspect-square'));
      if (zenBtn) {
        if (isZenActive) {
          zenBtn.style.backgroundColor = 'rgba(129, 182, 76, 0.22)';
          zenBtn.style.color = '#81B64C';
          zenBtn.style.boxShadow = 'inset 0 0 0 1.5px #81B64C';
        } else {
          zenBtn.style.backgroundColor = '';
          zenBtn.style.color = '';
          zenBtn.style.boxShadow = '';
        }
      }
      let exitZenPill = document.querySelector('[data-veritas-exit-zen="1"]');
      if (isZenActive && zenBtn) {
        if (!exitZenPill) {
          exitZenPill = document.createElement('button');
          exitZenPill.type = 'button';
          exitZenPill.setAttribute('data-veritas-exit-zen', '1');
          exitZenPill.className = 'fixed top-16 right-4 z-40 px-3 py-1.5 rounded-full bg-[#172135]/85 backdrop-blur border border-white/15 text-white text-[12px] font-bold shadow-lg opacity-80 hover:opacity-100 transition-opacity cursor-pointer';
          exitZenPill.textContent = 'Exit Zen (Z)';
          exitZenPill.onclick = () => zenBtn.click();
          document.body.appendChild(exitZenPill);
        }
      } else if (exitZenPill) {
        exitZenPill.remove();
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
    return () => {
      obs.disconnect();
      document.querySelector('[data-veritas-exit-zen="1"]')?.remove();
    };
  }, []);

  return null;
}
