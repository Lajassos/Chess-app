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
  'Show Best Move',
  'Solve',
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
  'Retry',
  'Exit Drill',
  'Start Pos',
  'Analyze',
  'Stop Sprint',
  'Hint',
  'Replay',
  'Start Survival (3 Strikes)',
  'Undo',
  'Reset',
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
        } else if (SLATE_CTA_LABELS.has(text) || text.startsWith('Start Puzzle Battle')) {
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

      // 1l. Solo Chess, Coach Feedback Chips & Accessibility aria-labels
      document.querySelectorAll('button[title]:not([aria-label])').forEach((btn) => {
        const title = btn.getAttribute('title');
        if (title) btn.setAttribute('aria-label', title);
      });

      // Solo Chess active card & Solved ✓
      document.querySelectorAll('main section div.space-y-1\.5 > button.border-white').forEach((card) => {
        card.style.borderColor = '#81B64C';
        card.style.backgroundColor = 'rgba(129, 182, 76, 0.14)';
      });

      // Coach live feedback chips (Best Move, Great Find, Inaccuracy, Mistake, Blunder)
      document.querySelectorAll('main section span').forEach((sp) => {
        const t = (sp.textContent || '').trim();
        if (t === 'Best Move') {
          sp.style.backgroundColor = 'rgba(129, 182, 76, 0.22)';
          sp.style.color = '#81B64C';
          sp.style.border = '1px solid rgba(129, 182, 76, 0.5)';
        } else if (t === 'Great Find') {
          sp.style.backgroundColor = 'rgba(92, 139, 176, 0.22)';
          sp.style.color = '#93C5FD';
          sp.style.border = '1px solid rgba(92, 139, 176, 0.5)';
        }
      });

      // 1k. Tactics, Daily Puzzle Streak, Motif Filters & Puzzle Rush Timer
      document.querySelectorAll('main section span').forEach((sp) => {
        const t = (sp.textContent || '').trim();
        if (/^\d+d streak$/i.test(t)) {
          sp.style.backgroundColor = 'rgba(247, 198, 49, 0.18)';
          sp.style.border = '1px solid rgba(247, 198, 49, 0.45)';
          sp.style.color = '#FDE047';
        } else if (t === 'Solved ✓') {
          sp.style.backgroundColor = 'rgba(129, 182, 76, 0.22)';
          sp.style.border = '1px solid rgba(129, 182, 76, 0.5)';
          sp.style.color = '#A3E635';
        } else if (/^[+-]\d+$/.test(t) && sp.closest('div.text-\\[22px\\]')) {
          sp.style.color = t.startsWith('+') ? '#81B64C' : '#FCA5A5';
        }
      });

      // Active Motif filter pill in #81B64C green
      document.querySelectorAll('main section div.flex.flex-wrap.gap-1 > button').forEach((pill) => {
        if (pill.className.includes('bg-white') && pill.className.includes('text-[#111928]')) {
          pill.style.backgroundColor = '#81B64C';
          pill.style.color = '#FFFFFF';
          pill.style.border = '1px solid #538032';
        } else if (!pill.className.includes('veritas-')) {
          pill.style.backgroundColor = '';
          pill.style.color = '';
          pill.style.border = '';
        }
      });

      // Active Puzzle Rush clock (#F7C631 normal / #FCA5A5 under 15s) & Battle progress bar
      document.querySelectorAll('main section div.text-\\[22px\\].font-mono.font-bold.tabular-nums').forEach((clk) => {
        const m = (clk.textContent || '').trim().match(/^(\d+):(\d{2})$/);
        if (m) {
          const secs = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
          clk.style.color = secs < 15 ? '#FCA5A5' : '#F7C631';
        }
      });
      document.querySelectorAll('main section div.h-2.w-full.rounded-full > div.bg-white').forEach((bar) => {
        bar.style.backgroundColor = '#81B64C';
      });

      // 1i. Board Editor: 12-piece active green ring, Valid/Invalid FEN badge & input border
      document.querySelectorAll('main section div.grid.grid-cols-6.gap-1').forEach((palette) => {
        if (palette.children.length === 12) {
          palette.querySelectorAll('button').forEach((pb) => {
            if (pb.className.includes('border-white')) {
              pb.style.borderColor = '#81B64C';
              pb.style.backgroundColor = 'rgba(129, 182, 76, 0.22)';
              pb.style.boxShadow = '0 0 0 1.5px #81B64C';
            } else {
              pb.style.borderColor = '';
              pb.style.backgroundColor = '';
              pb.style.boxShadow = '';
            }
          });
        }
      });

      document.querySelectorAll('main section span').forEach((sp) => {
        const t = (sp.textContent || '').trim();
        if (t === 'Valid Position' || t === 'Invalid Position') {
          const isValid = t === 'Valid Position';
          sp.style.color = isValid ? '#81B64C' : '#FCA5A5';
          sp.style.fontWeight = '700';
          const fenInput = sp.closest('div')?.parentElement?.querySelector('input[type="text"]');
          if (fenInput) {
            fenInput.style.borderColor = isValid ? 'rgba(129, 182, 76, 0.55)' : 'rgba(201, 74, 74, 0.75)';
          }
        }
      });

      // 1j. Coordinate Trainer: Time/Score/Streak colors, Target Square pill & Sprint Complete card
      document.querySelectorAll('main section div.p-4.rounded-lg.border.text-center').forEach((card) => {
        if ((card.textContent || '').includes('Tap Square')) {
          card.style.borderColor = 'rgba(129, 182, 76, 0.55)';
          const strongs = card.querySelectorAll('strong');
          if (strongs[0]) {
            const sec = parseInt((strongs[0].textContent || '').replace(/\D/g, ''), 10);
            strongs[0].style.color = sec <= 5 ? '#FCA5A5' : '#F7C631';
          }
          if (strongs[1]) strongs[1].style.color = '#81B64C';
          if (strongs[2]) strongs[2].style.color = '#2DD4BF';
          const targetEl = card.querySelector('div.text-\\[44px\\]');
          if (targetEl) {
            targetEl.style.display = 'inline-block';
            targetEl.style.padding = '0.35rem 1.4rem';
            targetEl.style.borderRadius = '0.75rem';
            targetEl.style.backgroundColor = '#172135';
            targetEl.style.border = '1.5px solid rgba(129, 182, 76, 0.6)';
          }
        }
      });

      document.querySelectorAll('main section div.p-3.rounded-md.border.text-center').forEach((card) => {
        if ((card.textContent || '').includes('Sprint Complete!')) {
          card.style.borderColor = '#81B64C';
          card.style.backgroundColor = 'rgba(129, 182, 76, 0.12)';
          const scoreEl = card.querySelector('div.text-\\[22px\\]');
          if (scoreEl) scoreEl.style.color = '#81B64C';
        }
      });

      // 1h. Game Review: Accuracy cards, Estimated Rating pill, Eval Graph colors & Classification Badges
      const badgePalette = {
        Brilliant: { bg: 'rgba(27, 172, 166, 0.22)', border: '#1BACA6', color: '#2DD4BF' },
        Great: { bg: 'rgba(92, 139, 176, 0.22)', border: '#5C8BB0', color: '#93C5FD' },
        Best: { bg: 'rgba(129, 182, 76, 0.22)', border: '#81B64C', color: '#A3E635' },
        Inaccuracy: { bg: 'rgba(247, 198, 49, 0.2)', border: '#F7C631', color: '#FDE047' },
        Mistake: { bg: 'rgba(230, 145, 44, 0.22)', border: '#E6912C', color: '#FDBA74' },
        Blunder: { bg: 'rgba(201, 74, 74, 0.24)', border: '#C94A4A', color: '#FCA5A5' },
      };
      document.querySelectorAll('span[title]').forEach((sp) => {
        const pal = badgePalette[sp.getAttribute('title')];
        if (pal && sp.className.includes('rounded-full')) {
          sp.style.backgroundColor = pal.bg;
          sp.style.borderColor = pal.border;
          sp.style.color = pal.color;
        }
      });

      // White & Black Accuracy cards + Estimated Game Rating pill
      document.querySelectorAll('main section div.grid.grid-cols-2.gap-2').forEach((grid) => {
        const txt = grid.textContent || '';
        if (txt.includes('White Accuracy') && txt.includes('Black Accuracy') && grid.children.length === 2) {
          const wCard = grid.children[0];
          const bCard = grid.children[1];
          wCard.style.borderTop = '3px solid #FFFFFF';
          bCard.style.borderTop = '3px solid #64748B';
          const wVal = parseFloat((wCard.textContent.match(/(\d+(?:\.\d+)?)%/) || [])[1] || '0');
          const bVal = parseFloat((bCard.textContent.match(/(\d+(?:\.\d+)?)%/) || [])[1] || '0');
          const wNum = wCard.querySelector('div.text-\\[22px\\]');
          const bNum = bCard.querySelector('div.text-\\[22px\\]');
          if (wNum && wVal >= 80) wNum.style.color = '#81B64C';
          if (bNum && bVal >= 80) bNum.style.color = '#81B64C';

          const parent = grid.parentElement;
          if (parent && !parent.querySelector('[data-veritas-est-rating]')) {
            const est = Math.round(700 + ((wVal + bVal) / 2) * 18);
            const pill = document.createElement('div');
            pill.setAttribute('data-veritas-est-rating', '1');
            pill.className = 'flex items-center justify-between px-3 py-1.5 rounded-md bg-[#111928]/60 border border-white/[0.08] text-[12px]';
            pill.innerHTML = `<span class="text-[#8F9EB5] font-semibold">Estimated Game Rating</span><span class="px-2 py-0.5 rounded bg-[#81B64C]/20 border border-[#81B64C]/50 text-[#A3E635] font-bold tabular-nums">${est}</span>`;
            grid.insertAdjacentElement('afterend', pill);
          }
        }
      });

      // Review analyzing progress bar
      document.querySelectorAll('main section div.p-6.text-center').forEach((box) => {
        if ((box.textContent || '').includes('Analyzing game move-by-move') && !box.querySelector('[data-veritas-review-bar]')) {
          const bar = document.createElement('div');
          bar.setAttribute('data-veritas-review-bar', '1');
          bar.className = 'mt-3 h-1.5 w-full rounded-full bg-[#1E2B44] overflow-hidden';
          bar.innerHTML = '<div class="h-full w-2/3 rounded-full bg-[#81B64C] animate-pulse"></div>';
          box.appendChild(bar);
        }
      });

      // Eval Advantage Graph line & marker colors
      const evalGraph = document.querySelector('svg[viewBox="0 0 240 64"]');
      if (evalGraph) {
        const poly = evalGraph.querySelector('polyline');
        if (poly) poly.setAttribute('stroke', '#81B64C');
        evalGraph.querySelectorAll('circle').forEach((c) => {
          const fill = (c.getAttribute('fill') || '').toLowerCase();
          if (fill === '#ef4444') c.setAttribute('fill', '#C94A4A');
          else if (fill === '#f59e0b') c.setAttribute('fill', '#E6912C');
          else if (fill === '#38bdf8') c.setAttribute('fill', '#1BACA6');
        });
      }

      // Interactive Lessons completed checkmarks
      document.querySelectorAll('main section span.text-\\[12px\\].font-bold.shrink-0').forEach((sp) => {
        if ((sp.textContent || '').trim() === '✓') {
          sp.textContent = '✓ Completed';
          sp.style.color = '#81B64C';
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

      // 5. Online Play: auto-activate online gameMode when entering Online tab & colorize status
      const onlineHeader = Array.from(document.querySelectorAll('main section span.text-\\[14px\\].font-semibold'))
        .find((el) => (el.textContent || '').trim() === 'Online Multiplayer');
      if (onlineHeader) {
        const isOnlineActive = Boolean(document.querySelector('span[title="Waiting for opponent"], span[title="Opponent connected"]'));
        const hasJoinParam = window.location.search.includes('join=');
        const onlinePanel = onlineHeader.closest('div.space-y-3');
        if (!isOnlineActive && !hasJoinParam && onlinePanel && !onlinePanel.dataset.veritasAutoOnline) {
          const newCodeBtn = Array.from(onlinePanel.querySelectorAll('button')).find(
            (b) => (b.textContent || '').trim() === 'New Code'
          );
          if (newCodeBtn) {
            onlinePanel.dataset.veritasAutoOnline = '1';
            setTimeout(() => newCodeBtn.click(), 50);
          }
        }
        const statusSpan = onlineHeader.nextElementSibling;
        if (statusSpan) {
          const stText = (statusSpan.textContent || '').trim();
          const dot = statusSpan.querySelector('span.rounded-full');
          if (stText.startsWith('Connected') || stText.startsWith('Playing') || stText.startsWith('Spectating')) {
            statusSpan.style.color = '#81B64C';
            if (dot) { dot.style.backgroundColor = '#81B64C'; dot.style.borderColor = '#81B64C'; }
          } else if (stText.includes('Connecting') || stText.includes('Reconnecting')) {
            statusSpan.style.color = '#F7C631';
            if (dot) { dot.style.backgroundColor = '#F7C631'; dot.style.borderColor = '#F7C631'; }
          }
        }
        if (onlinePanel) {
          const cancelBtn = Array.from(onlinePanel.querySelectorAll('button')).find(
            (b) => (b.textContent || '').trim() === 'Cancel Matchmaking'
          );
          const quickMatchCard = cancelBtn?.closest('div.space-y-2');
          if (cancelBtn && quickMatchCard && !quickMatchCard.querySelector('[data-veritas-lobby-hint]')) {
            const hint = document.createElement('div');
            hint.setAttribute('data-veritas-lobby-hint', '1');
            hint.className = 'text-[11px] text-[#8F9EB5] leading-snug pt-0.5';
            hint.textContent = 'Waiting for another live player on this time control. For instant games with a friend, share the Invite link below.';
            quickMatchCard.appendChild(hint);
          } else if (!cancelBtn) {
            onlinePanel.querySelector('[data-veritas-lobby-hint]')?.remove();
          }
        }
      }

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
