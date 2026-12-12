import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CountryFlag } from './countryFlags.jsx';
import { VeritasEmblem } from './VeritasIcons.jsx';

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getLocalDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parsePoints(pointsStr) {
  if (!pointsStr) return [];
  return pointsStr
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [x, y] = pair.split(',').map(Number);
      return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
    })
    .filter(Boolean);
}

function upgradeSparklineSvg(svg, strokeColor, bottomY, gradId) {
  if (!svg) return;
  const polyline = svg.querySelector('polyline');
  if (!polyline) return;

  const pointsAttr = polyline.getAttribute('points') || '';
  if (svg.dataset.veritasPoints === pointsAttr) return;
  svg.dataset.veritasPoints = pointsAttr;

  polyline.setAttribute('stroke', strokeColor);
  polyline.setAttribute('stroke-opacity', '1');
  polyline.setAttribute('stroke-linecap', 'round');
  polyline.setAttribute('stroke-linejoin', 'round');

  svg.querySelectorAll('[data-veritas-spark]').forEach((el) => el.remove());

  const pts = parsePoints(pointsAttr);
  if (pts.length === 0) return;

  const ns = 'http://www.w3.org/2000/svg';

  const defs = document.createElementNS(ns, 'defs');
  defs.setAttribute('data-veritas-spark', '1');
  const grad = document.createElementNS(ns, 'linearGradient');
  grad.setAttribute('id', gradId);
  grad.setAttribute('x1', '0');
  grad.setAttribute('y1', '0');
  grad.setAttribute('x2', '0');
  grad.setAttribute('y2', '1');

  const stop1 = document.createElementNS(ns, 'stop');
  stop1.setAttribute('offset', '0%');
  stop1.setAttribute('stop-color', strokeColor);
  stop1.setAttribute('stop-opacity', '0.32');

  const stop2 = document.createElementNS(ns, 'stop');
  stop2.setAttribute('offset', '100%');
  stop2.setAttribute('stop-color', strokeColor);
  stop2.setAttribute('stop-opacity', '0.02');

  grad.appendChild(stop1);
  grad.appendChild(stop2);
  defs.appendChild(grad);
  svg.insertBefore(defs, polyline);

  if (pts.length >= 2) {
    const poly = document.createElementNS(ns, 'polygon');
    poly.setAttribute('data-veritas-spark', '1');
    const first = pts[0];
    const last = pts[pts.length - 1];
    const areaPts = `${first.x},${bottomY} ${pointsAttr} ${last.x},${bottomY}`;
    poly.setAttribute('points', areaPts);
    poly.setAttribute('fill', `url(#${gradId})`);
    svg.insertBefore(poly, polyline);
  }

  const step = pts.length > 14 ? Math.ceil(pts.length / 10) : 1;
  pts.forEach((pt, idx) => {
    const isLast = idx === pts.length - 1;
    if (!isLast && idx % step !== 0) return;
    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('data-veritas-spark', '1');
    circle.setAttribute('cx', String(pt.x));
    circle.setAttribute('cy', String(pt.y));
    circle.setAttribute('r', isLast ? '3.3' : '2');
    circle.setAttribute('fill', strokeColor);
    if (isLast) {
      circle.setAttribute('stroke', '#FFFFFF');
      circle.setAttribute('stroke-width', '1.2');
    }
    svg.appendChild(circle);
  });
}

export default function StatsHistoryEnhancer() {
  const [statsHeaderSlot, setStatsHeaderSlot] = useState(null);
  const [playerMeta, setPlayerMeta] = useState({ name: 'Player', flag: 'US', streak: 0 });

  useEffect(() => {
    let rafId = 0;

    const readMeta = () => {
      const dailyState = safeJsonParse(localStorage.getItem('chess_daily_puzzle_v1'), { streak: 0 });
      const settings = safeJsonParse(localStorage.getItem('chess_settings_v5'), {});
      const name = localStorage.getItem('chess_online_name_v1') || 'Player';
      const flag = settings.playerFlag || 'US';
      const streak = dailyState?.streak || 0;
      setPlayerMeta((prev) =>
        prev.name === name && prev.flag === flag && prev.streak === streak
          ? prev
          : { name, flag, streak }
      );
    };

    const enhance = () => {
      readMeta();
      const ratings = safeJsonParse(localStorage.getItem('chess_ratings_v5'), {});
      const savedGames = safeJsonParse(localStorage.getItem('chess_history_v5'), []);
      const activityDays = safeJsonParse(localStorage.getItem('chess_activity_days_v1'), []);

      // =========================================================
      // 1. HISTORY PANEL ENHANCEMENTS
      // =========================================================
      const historySparkSvg = document.querySelector('svg[viewBox="0 0 240 60"]');
      if (historySparkSvg) {
        upgradeSparklineSvg(historySparkSvg, '#81B64C', 58, 'veritas-history-spark-grad');

        const historyRoot = historySparkSvg.closest('div.p-3.space-y-3');
        if (historyRoot) {
          // 1a. Pool selector cards (Bullet, Blitz, Rapid, Puzzle)
          const poolGrid = historyRoot.querySelector('div.grid.grid-cols-4.gap-1');
          let activePool = 'blitz';
          if (poolGrid) {
            poolGrid.querySelectorAll('button').forEach((btn) => {
              const labelDiv = btn.firstElementChild;
              const poolKey = (labelDiv?.textContent || '').trim().toLowerCase();
              if (labelDiv) labelDiv.style.textTransform = 'capitalize';
              const isSelected = btn.classList.contains('border-white');
              if (isSelected) {
                activePool = poolKey || activePool;
                btn.style.borderColor = '#81B64C';
                btn.style.backgroundColor = 'rgba(129, 182, 76, 0.14)';
              } else {
                btn.style.borderColor = '';
                btn.style.backgroundColor = '';
              }
            });
          }

          // 1b. Min / Current / Max labels under sparkline
          const sparkCard = historySparkSvg.parentElement;
          if (sparkCard) {
            const poolData = ratings[activePool] || { rating: 1200, history: [1200] };
            const hist = Array.isArray(poolData.history) && poolData.history.length > 0 ? poolData.history : [poolData.rating || 1200];
            const minVal = Math.min(...hist);
            const maxVal = Math.max(...hist);
            const curVal = poolData.rating || hist[hist.length - 1];

            let footer = sparkCard.querySelector('[data-veritas-spark-labels="1"]');
            if (!footer) {
              footer = document.createElement('div');
              footer.setAttribute('data-veritas-spark-labels', '1');
              footer.className = 'flex items-center justify-between text-[11px] font-semibold text-[#8F9EB5] mt-1.5 pt-1.5 border-t border-white/[0.06] tabular-nums';
              sparkCard.appendChild(footer);
            }
            const sig = `${minVal}|${curVal}|${maxVal}`;
            if (footer.dataset.sig !== sig) {
              footer.dataset.sig = sig;
              footer.innerHTML = `
                <span>Min <strong class="text-white">${minVal}</strong></span>
                <span>Current <strong style="color:#81B64C">${curVal}</strong></span>
                <span>Max <strong class="text-white">${maxVal}</strong></span>
              `;
            }
          }

          // 1c. W / D / L proportional bar beneath W/D/L strip
          const wdlStrip = historyRoot.querySelector('div.grid.grid-cols-4.gap-1\\.5');
          if (wdlStrip) {
            const total = Array.isArray(savedGames) ? savedGames.length : 0;
            const wins = Array.isArray(savedGames) ? savedGames.filter((g) => g.userOutcome === 'win').length : 0;
            const draws = Array.isArray(savedGames) ? savedGames.filter((g) => g.userOutcome === 'draw').length : 0;
            const losses = Math.max(0, total - wins - draws);

            const wPct = total > 0 ? (wins / total) * 100 : 0;
            const dPct = total > 0 ? (draws / total) * 100 : 0;
            const lPct = total > 0 ? (losses / total) * 100 : 0;

            let barWrap = historyRoot.querySelector('[data-veritas-wdl-bar="1"]');
            if (!barWrap) {
              barWrap = document.createElement('div');
              barWrap.setAttribute('data-veritas-wdl-bar', '1');
              barWrap.className = 'bg-[#111928]/60 px-2.5 py-2 rounded-md border border-white/[0.08] space-y-1.5';
              wdlStrip.insertAdjacentElement('afterend', barWrap);
            }
            const barSig = `${wins}|${draws}|${losses}`;
            if (barWrap.dataset.sig !== barSig) {
              barWrap.dataset.sig = barSig;
              barWrap.innerHTML = `
                <div class="h-2 w-full rounded-full overflow-hidden flex bg-[#1B2436]">
                  ${total > 0 ? `
                    <div style="width:${wPct.toFixed(1)}%;background:#81B64C" title="Wins: ${wins}"></div>
                    <div style="width:${dPct.toFixed(1)}%;background:#64748B" title="Draws: ${draws}"></div>
                    <div style="width:${lPct.toFixed(1)}%;background:#C94A4A" title="Losses: ${losses}"></div>
                  ` : ''}
                </div>
                <div class="flex items-center justify-between text-[11px] font-semibold tabular-nums text-[#8F9EB5]">
                  <span style="color:#81B64C">+ ${wins} Won</span>
                  <span style="color:#94A3B8">= ${draws} Drawn</span>
                  <span style="color:#E05A5A">− ${losses} Lost</span>
                </div>
              `;
            }
          }

          // 1d. Saved Positions Play (3D green) & Analyze (3D slate)
          historyRoot.querySelectorAll('button').forEach((btn) => {
            const txt = (btn.textContent || '').trim();
            if (txt === 'Play' && !btn.classList.contains('veritas-cta-green')) {
              btn.classList.add('veritas-cta-green');
            } else if (txt === 'Analyze' && !btn.classList.contains('veritas-btn-slate')) {
              btn.classList.add('veritas-btn-slate');
            }
          });

          // 1e. Recent Games color-coded result badges (+ / − / =)
          const gameRows = historyRoot.querySelectorAll('button.w-full.flex.items-center.justify-between');
          gameRows.forEach((row) => {
            const badge = row.querySelector('span.px-2.py-0\\.5.rounded');
            if (!badge) return;

            if (badge.classList.contains('bg-white/15')) {
              badge.style.backgroundColor = 'rgba(129, 182, 76, 0.2)';
              badge.style.color = '#81B64C';
              badge.style.border = '1px solid rgba(129, 182, 76, 0.45)';
              badge.dataset.outcome = 'win';
            } else if (badge.className.includes('#C94A4A')) {
              badge.style.backgroundColor = 'rgba(201, 74, 74, 0.2)';
              badge.style.color = '#E05A5A';
              badge.style.border = '1px solid rgba(201, 74, 74, 0.45)';
              badge.dataset.outcome = 'loss';
            } else {
              badge.style.backgroundColor = 'rgba(100, 116, 139, 0.22)';
              badge.style.color = '#CBD5E1';
              badge.style.border = '1px solid rgba(100, 116, 139, 0.4)';
              badge.dataset.outcome = 'draw';
            }
          });
        }
      }

      // =========================================================
      // 2. STATS PAGE ENHANCEMENTS
      // =========================================================
      const statsHeading = Array.from(document.querySelectorAll('main h1')).find(
        (h) => (h.textContent || '').trim() === 'Performance & Gauntlet'
      );

      if (statsHeading) {
        const statsRoot = statsHeading.closest('div.w-full.max-w-\\[960px\\]') || statsHeading.closest('div.space-y-5');
        if (statsRoot) {
          // 2a. Player Stats Header Slot (for React Portal with VeritasEmblem & CountryFlag)
          const headerBlock = statsHeading.parentElement;
          if (headerBlock) {
            let slot = headerBlock.querySelector('[data-veritas-stats-player="1"]');
            if (!slot) {
              slot = document.createElement('div');
              slot.setAttribute('data-veritas-stats-player', '1');
              slot.className = 'mb-2';
              headerBlock.insertBefore(slot, statsHeading);
            }
            setStatsHeaderSlot((prev) => (prev === slot ? prev : slot));
          }

          // 2b. StatsPage Rating Strip Sparklines (4 cards)
          statsRoot.querySelectorAll('svg[viewBox="0 0 100 32"]').forEach((svg, idx) => {
            upgradeSparklineSvg(svg, '#81B64C', 30, `veritas-stats-spark-${idx}`);
            const card = svg.parentElement;
            if (card) {
              const deltaSpan = card.querySelector('div.flex.items-center.justify-between span.tabular-nums');
              if (deltaSpan) {
                const txt = (deltaSpan.textContent || '').trim();
                if (txt.startsWith('+')) {
                  deltaSpan.style.color = '#81B64C';
                } else if (txt.startsWith('-') || txt.startsWith('−')) {
                  deltaSpan.style.color = '#E05A5A';
                }
              }
            }
          });

          // 2c. Activity Heatmap (enhance This Week + 28-day intensity grid)
          const thisWeekCard = Array.from(statsRoot.querySelectorAll('span')).find(
            (s) => (s.textContent || '').trim() === 'This Week'
          )?.closest('div.p-4');

          if (thisWeekCard) {
            thisWeekCard.querySelectorAll('div.w-6.h-6.rounded').forEach((sq) => {
              if ((sq.textContent || '').trim() === '✓') {
                sq.style.backgroundColor = '#81B64C';
                sq.style.borderColor = '#538032';
                sq.style.color = '#FFFFFF';
              }
            });

            let heatmapWrap = thisWeekCard.querySelector('[data-veritas-heatmap="1"]');
            if (!heatmapWrap) {
              heatmapWrap = document.createElement('div');
              heatmapWrap.setAttribute('data-veritas-heatmap', '1');
              heatmapWrap.className = 'pt-2 border-t border-white/[0.06] space-y-1.5';
              thisWeekCard.appendChild(heatmapWrap);
            }

            const gamesByDay = {};
            if (Array.isArray(savedGames)) {
              savedGames.forEach((g) => {
                if (g.date) {
                  const key = String(g.date).slice(0, 10);
                  gamesByDay[key] = (gamesByDay[key] || 0) + 1;
                }
              });
            }
            const activeSet = new Set(Array.isArray(activityDays) ? activityDays : []);
            const now = new Date();
            const days = [];
            for (let i = 27; i >= 0; i--) {
              const d = new Date(now);
              d.setDate(now.getDate() - i);
              const key = getLocalDateKey(d);
              const count = gamesByDay[key] || (activeSet.has(key) ? 1 : 0);
              days.push({ key, count });
            }
            const heatSig = days.map((d) => `${d.key}:${d.count}`).join(',');
            if (heatmapWrap.dataset.sig !== heatSig) {
              heatmapWrap.dataset.sig = heatSig;
              const cellsHtml = days
                .map((d) => {
                  let bg = '#1B2436';
                  if (d.count >= 4) bg = '#81B64C';
                  else if (d.count >= 2) bg = '#5D9948';
                  else if (d.count >= 1) bg = '#3B5E28';
                  return `<div class="h-3.5 rounded-[3px] border border-white/[0.06] transition-transform hover:scale-110" style="background:${bg}" title="${d.key} · ${d.count} ${d.count === 1 ? 'game' : 'games'}"></div>`;
                })
                .join('');

              heatmapWrap.innerHTML = `
                <div class="flex items-center justify-between text-[11px] font-semibold text-[#8F9EB5]">
                  <span>28-Day Activity</span>
                  <span class="flex items-center gap-1">
                    <span>Less</span>
                    <span class="w-2.5 h-2.5 rounded-[2px] inline-block" style="background:#1B2436"></span>
                    <span class="w-2.5 h-2.5 rounded-[2px] inline-block" style="background:#3B5E28"></span>
                    <span class="w-2.5 h-2.5 rounded-[2px] inline-block" style="background:#5D9948"></span>
                    <span class="w-2.5 h-2.5 rounded-[2px] inline-block" style="background:#81B64C"></span>
                    <span>More</span>
                  </span>
                </div>
                <div class="grid gap-1" style="grid-template-columns:repeat(14,minmax(0,1fr))">${cellsHtml}</div>
              `;
            }
          }

          // 2d. Bot Gauntlet Cards & CTAs
          statsRoot.querySelectorAll('button').forEach((btn) => {
            const txt = (btn.textContent || '').trim();
            if (txt === 'Play Now' || txt === 'Challenge') {
              btn.classList.add('veritas-cta-green');
            } else if (txt === 'Daily Puzzle' || txt === 'Daily Solved' || txt === 'Open Lessons' || txt === 'Solo Chess') {
              btn.classList.add('veritas-btn-slate');
            }
          });

          const botGrid = statsRoot.querySelector('div.grid.grid-cols-1.sm\\:grid-cols-2.lg\\:grid-cols-3');
          if (botGrid) {
            Array.from(botGrid.children).forEach((card) => {
              const defeatedBadge = Array.from(card.querySelectorAll('span')).find(
                (s) => (s.textContent || '').trim() === 'Defeated'
              );
              if (defeatedBadge) {
                card.style.borderColor = 'rgba(129, 182, 76, 0.7)';
                defeatedBadge.style.backgroundColor = '#81B64C';
                defeatedBadge.style.color = '#FFFFFF';
                defeatedBadge.dataset.veritasDefeated = '1';
              }
            });
          }
        }
      } else {
        setStatsHeaderSlot((prev) => (prev ? null : prev));
      }
    };

    const scheduleEnhance = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(enhance);
    };

    enhance();
    const obs = new MutationObserver(scheduleEnhance);
    const root = document.getElementById('root');
    if (root) {
      obs.observe(root, { childList: true, subtree: true });
    }
    window.addEventListener('storage', scheduleEnhance);
    window.addEventListener('veritas-flag-changed', scheduleEnhance);
    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      window.removeEventListener('storage', scheduleEnhance);
      window.removeEventListener('veritas-flag-changed', scheduleEnhance);
    };
  }, []);

  if (!statsHeaderSlot || !statsHeaderSlot.isConnected) return null;

  return createPortal(
    <div className="flex items-center flex-wrap gap-2">
      <div className="inline-flex items-center gap-2 pr-2.5 pl-1.5 py-1 rounded-full bg-[#172135] border border-white/[0.1]">
        <VeritasEmblem name="player" className="w-6 h-6 shrink-0" />
        <span className="text-[13px] font-bold text-white">{playerMeta.name}</span>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('veritas-open-flag-picker'))}
          title="Change country flag"
          className="p-0.5 rounded hover:bg-[#243452] transition-colors"
        >
          <CountryFlag code={playerMeta.flag} className="w-[19px] h-[13px] rounded-[2px]" />
        </button>
      </div>
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#172135] border border-white/[0.1] text-[12px] font-bold tabular-nums text-white">
        <VeritasEmblem name="streak" className="w-4 h-4 shrink-0" />
        <span>{playerMeta.streak}d streak</span>
      </div>
    </div>,
    statsHeaderSlot
  );
}
