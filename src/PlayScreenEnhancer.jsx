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
  'Practice Drill',
  'Play vs Bot',
  'Practice vs Bot',
  'Game Review',
  'Load Position',
]);

const SLATE_CTA_LABELS = new Set([
  'Copy FEN',
  'Cancel Matchmaking',
  'Coach Hint',
  'Show',
  'Start Another Tournament',
  'Shuffle',
  'Clear',
  'Analyze Line',
  'Step Through',
]);

function toSolidColor(color) {
  if (!color) return '#EBAA2D';
  const m = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (m) return `rgb(${m[1]}, ${m[2]}, ${m[3]})`;
  return color;
}

function upgradeBoardArrows() {
  const arrowSvgs = document.querySelectorAll('svg[viewBox="0 0 100 100"].z-30');
  arrowSvgs.forEach((svg) => {
    const groups = Array.from(svg.children).filter((el) => el.tagName.toLowerCase() === 'g');
    groups.forEach((g) => {
      const origLine = g.querySelector(':scope > line');
      const origPath = g.querySelector(':scope > path');
      const ns = 'http://www.w3.org/2000/svg';

      if (origLine) {
        const x1 = parseFloat(origLine.getAttribute('x1'));
        const y1 = parseFloat(origLine.getAttribute('y1'));
        const x2Raw = parseFloat(origLine.getAttribute('x2'));
        const y2Raw = parseFloat(origLine.getAttribute('y2'));
        const color = origLine.getAttribute('stroke') || '#EBAA2D';
        const sig = `L|${x1}|${y1}|${x2Raw}|${y2Raw}|${color}`;
        if (g.dataset.veritasArrowSig === sig) return;
        g.dataset.veritasArrowSig = sig;

        origLine.style.display = 'none';
        g.querySelectorAll('[data-veritas-arrow="1"]').forEach((el) => el.remove());

        const x2 = x1 + (x2Raw - x1) / 0.92;
        const y2 = y1 + (y2Raw - y1) / 0.92;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        if (len < 1) return;

        const ux = dx / len;
        const uy = dy / len;
        const px = -uy;
        const py = ux;

        const sx = x1 + ux * 2.6;
        const sy = y1 + uy * 2.6;
        const tx = x2 - ux * 1.3;
        const ty = y2 - uy * 1.3;
        const headLen = Math.min(4.4, len * 0.48);
        const bx = tx - ux * headLen;
        const by = ty - uy * headLen;

        const sw = 1.25;
        const hw = 2.85;

        const d = [
          `M ${(sx + px * sw).toFixed(2)} ${(sy + py * sw).toFixed(2)}`,
          `L ${(bx + px * sw).toFixed(2)} ${(by + py * sw).toFixed(2)}`,
          `L ${(bx + px * hw).toFixed(2)} ${(by + py * hw).toFixed(2)}`,
          `L ${tx.toFixed(2)} ${ty.toFixed(2)}`,
          `L ${(bx - px * hw).toFixed(2)} ${(by - py * hw).toFixed(2)}`,
          `L ${(bx - px * sw).toFixed(2)} ${(by - py * sw).toFixed(2)}`,
          `L ${(sx - px * sw).toFixed(2)} ${(sy - py * sw).toFixed(2)}`,
          'Z',
        ].join(' ');

        const pathEl = document.createElementNS(ns, 'path');
        pathEl.setAttribute('data-veritas-arrow', '1');
        pathEl.setAttribute('d', d);
        pathEl.setAttribute('fill', toSolidColor(color));
        pathEl.setAttribute('fill-opacity', '0.84');
        g.appendChild(pathEl);
      } else if (origPath) {
        const dAttr = origPath.getAttribute('d') || '';
        const color = origPath.getAttribute('stroke') || '#EBAA2D';
        const sig = `P|${dAttr}|${color}`;
        if (g.dataset.veritasArrowSig === sig) return;
        g.dataset.veritasArrowSig = sig;

        const m = dAttr.match(/M\s*([\d.-]+)\s+([\d.-]+)\s+L\s*([\d.-]+)\s+([\d.-]+)\s+L\s*([\d.-]+)\s+([\d.-]+)/i);
        if (!m) return;

        origPath.style.display = 'none';
        g.querySelectorAll('[data-veritas-arrow="1"]').forEach((el) => el.remove());

        const x1 = parseFloat(m[1]);
        const y1 = parseFloat(m[2]);
        const mx = parseFloat(m[3]);
        const my = parseFloat(m[4]);
        const x2 = parseFloat(m[5]);
        const y2 = parseFloat(m[6]);

        const len1 = Math.hypot(mx - x1, my - y1);
        const len2 = Math.hypot(x2 - mx, y2 - my);
        if (len1 < 1 || len2 < 1) return;

        const ux1 = (mx - x1) / len1;
        const uy1 = (my - y1) / len1;
        const sx = x1 + ux1 * 2.6;
        const sy = y1 + uy1 * 2.6;

        const ux2 = (x2 - mx) / len2;
        const uy2 = (y2 - my) / len2;
        const px2 = -uy2;
        const py2 = ux2;

        const tx = x2 - ux2 * 1.3;
        const ty = y2 - uy2 * 1.3;
        const headLen = 4.3;
        const bx = tx - ux2 * headLen;
        const by = ty - uy2 * headLen;
        const hw = 2.85;

        const wrap = document.createElementNS(ns, 'g');
        wrap.setAttribute('data-veritas-arrow', '1');
        wrap.setAttribute('opacity', '0.84');

        const stem = document.createElementNS(ns, 'path');
        stem.setAttribute('d', `M ${sx.toFixed(2)} ${sy.toFixed(2)} L ${mx.toFixed(2)} ${my.toFixed(2)} L ${bx.toFixed(2)} ${by.toFixed(2)}`);
        stem.setAttribute('fill', 'none');
        stem.setAttribute('stroke', toSolidColor(color));
        stem.setAttribute('stroke-width', '2.5');
        stem.setAttribute('stroke-linecap', 'butt');
        stem.setAttribute('stroke-linejoin', 'round');

        const head = document.createElementNS(ns, 'polygon');
        head.setAttribute(
          'points',
          `${(bx + px2 * hw).toFixed(2)},${(by + py2 * hw).toFixed(2)} ${tx.toFixed(2)},${ty.toFixed(2)} ${(bx - px2 * hw).toFixed(2)},${(by - py2 * hw).toFixed(2)}`
        );
        head.setAttribute('fill', toSolidColor(color));

        wrap.appendChild(stem);
        wrap.appendChild(head);
        g.appendChild(wrap);
      }
    });
  });
}

export default function PlayScreenEnhancer() {
  useEffect(() => {
    const enhance = () => {
      // 0. Upgrade Chessboard SVG arrows to Chess.com-style unified crisp geometry
      upgradeBoardArrows();

      // 1. Style primary & secondary CTAs across Play, Endgames, Variants, Draw Tools, Online, Coach, Tournaments, Puzzles, Review, and Modals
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

      // 1f. Multi-PV Engine Lines: compact #1/#2/#3 rank pills & #81B64C / #C94A4A eval badges
      document.querySelectorAll('main section div.space-y-1').forEach((list) => {
        const btns = Array.from(list.children).filter((el) => el.tagName === 'BUTTON');
        if (btns.length === 0) return;
        const looksLikeMultiPv = btns.every((b) => {
          const first = b.firstElementChild;
          return first && first.tagName === 'SPAN' && /^[+-]?\d+\.\d+$|^M\d+$/i.test((first.textContent || '').trim());
        });
        if (!looksLikeMultiPv) return;
        btns.forEach((btn, idx) => {
          btn.classList.add('veritas-multipv-row');
          if (!btn.querySelector('[data-veritas-pv-rank]')) {
            const rank = document.createElement('span');
            rank.setAttribute('data-veritas-pv-rank', '1');
            rank.className = 'px-1.5 py-0.5 rounded bg-[#172135] border border-white/10 text-[11px] font-bold text-[#8F9EB5] tabular-nums shrink-0';
            rank.textContent = `#${idx + 1}`;
            btn.insertBefore(rank, btn.firstChild);
          }
          const evalBadge = btn.querySelector('span.font-mono.font-bold');
          if (evalBadge) {
            const val = (evalBadge.textContent || '').trim();
            if (val.startsWith('-')) {
              evalBadge.style.backgroundColor = 'rgba(201, 74, 74, 0.22)';
              evalBadge.style.color = '#FCA5A5';
              evalBadge.style.border = '1px solid rgba(201, 74, 74, 0.5)';
            } else {
              evalBadge.style.backgroundColor = 'rgba(129, 182, 76, 0.22)';
              evalBadge.style.color = '#A3E635';
              evalBadge.style.border = '1px solid rgba(129, 182, 76, 0.5)';
            }
          }
        });
      });

      // 1g. EvalBar high-contrast #FFFFFF vs #262421 fills
      document.querySelectorAll('div.w-6.shrink-0.rounded.overflow-hidden').forEach((bar) => {
        const segs = Array.from(bar.children).filter((el) => el.tagName === 'DIV');
        segs.forEach((seg) => {
          const bg = (seg.style.backgroundColor || '').toLowerCase();
          if (bg.includes('236, 234, 228') || bg === '#eceae4') {
            seg.style.backgroundColor = '#FFFFFF';
          } else if (bg.includes('58, 56, 53') || bg === '#3a3835') {
            seg.style.backgroundColor = '#262421';
          }
        });
      });

      // 1e. Endgame Drills level & goal badges
      document.querySelectorAll('main section span.px-1\\.5.py-0\\.5.rounded').forEach((badge) => {
        const t = (badge.textContent || '').trim();
        if (t === 'Win' || t === 'Beginner') {
          badge.style.backgroundColor = 'rgba(129, 182, 76, 0.2)';
          badge.style.color = '#81B64C';
          badge.style.border = '1px solid rgba(129, 182, 76, 0.4)';
        } else if (t === 'Intermediate') {
          badge.style.backgroundColor = 'rgba(247, 198, 49, 0.16)';
          badge.style.color = '#F7C631';
          badge.style.border = '1px solid rgba(247, 198, 49, 0.4)';
        } else if (t === 'Master') {
          badge.style.backgroundColor = 'rgba(230, 145, 44, 0.2)';
          badge.style.color = '#E6912C';
          badge.style.border = '1px solid rgba(230, 145, 44, 0.4)';
        } else if (t === 'Draw') {
          badge.style.backgroundColor = 'rgba(100, 116, 139, 0.22)';
          badge.style.color = '#CBD5E1';
          badge.style.border = '1px solid rgba(100, 116, 139, 0.4)';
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
