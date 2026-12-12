import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { VeritasEmblem } from './VeritasIcons';

const SECTION_META = {
  'Board & Pieces': { badge: 'Visuals' },
  'Gameplay & Controls': { badge: 'Play' },
  'In-Game Display & Extras': { badge: 'HUD' },
  'Interface & Theme': { badge: 'Theme' },
  'Sound & Touch Feedback': { badge: 'Audio' },
  'Keyboard Shortcuts': { badge: '7 keys' },
  'Data & Reset': { badge: 'Danger', danger: true },
};

export default function LeftMenuController() {
  const [customizeIconHost, setCustomizeIconHost] = useState(null);
  const lastViewRef = useRef(null);

  useEffect(() => {
    let obs = null;
    let scheduled = false;
    const root = document.getElementById('root');

    const observeRoot = () => {
      if (obs && root) {
        obs.observe(root, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'aria-checked'],
        });
      }
    };

    const syncDrawer = () => {
      scheduled = false;
      if (obs) obs.disconnect();
      try {
        const aside = document.querySelector('aside');
        if (!aside) return;

        const tabButtons = aside.querySelectorAll('div.grid.grid-cols-2 > button');
        const menuTabBtn = tabButtons[0];
        const customizeTabBtn = tabButtons[1];
        const scrollBody = aside.querySelector('.flex-1.overflow-y-auto');
        if (!scrollBody || !menuTabBtn || !customizeTabBtn) return;

        const isMenuView = Boolean(scrollBody.querySelector('a[href="/play/online"]'));
        const isLight = Boolean(document.querySelector('.veritas-light'));

        // Animate Menu <-> Customize swap inside the left drawer
        if (lastViewRef.current !== null && lastViewRef.current !== isMenuView) {
          const target = scrollBody.firstElementChild;
          if (target) {
            target.classList.remove('animate-drawer-swap');
            void target.offsetWidth;
            target.classList.add('animate-drawer-swap');
          }
        }
        lastViewRef.current = isMenuView;

        const existingBack = scrollBody.querySelector('[data-veritas-back-menu]');
        const existingSettingsCard = scrollBody.querySelector('[data-veritas-settings-header]');
        if (isMenuView) {
          if (existingBack) existingBack.remove();
          if (existingSettingsCard) existingSettingsCard.remove();
        }

        const existingCustomize = scrollBody.querySelector('[data-veritas-customize-entry]');
        if (!isMenuView && existingCustomize) {
          existingCustomize.remove();
          setCustomizeIconHost(null);
        }

        if (isMenuView) {
          // Highlight currently active route with Chess.com green left accent bar
          const currentPath = window.location.pathname;
          scrollBody.querySelectorAll('a[href]').forEach((a) => {
            const href = a.getAttribute('href') || '';
            const isActive =
              (href === '/' && currentPath === '/') ||
              (href !== '/' && (currentPath === href || currentPath.startsWith(`${href}/`))) ||
              a.className.includes('bg-[#243452]');
            if (isActive) {
              if (a.getAttribute('data-veritas-active') !== 'true') {
                a.setAttribute('data-veritas-active', 'true');
              }
            } else if (a.hasAttribute('data-veritas-active')) {
              a.removeAttribute('data-veritas-active');
            }
          });

          const buttons = scrollBody.querySelectorAll('button');
          buttons.forEach((btn) => {
            const text = btn.textContent || '';
            if (
              text.includes('Light Ivory UI') ||
              text.includes('Dark Slate UI') ||
              text.includes('Install VERITAS App')
            ) {
              if (btn.style.display !== 'none') btn.style.display = 'none';
            }
          });

          // Hide bottom Connection (Online/Offline) status box in the left menu
          const divs = scrollBody.querySelectorAll('div');
          divs.forEach((div) => {
            const text = div.textContent || '';
            if (
              div.children.length === 2 &&
              text.includes('Connection') &&
              (text.includes('Online') || text.includes('Offline'))
            ) {
              if (div.style.display !== 'none') div.style.display = 'none';
            }
          });

          let customizeBtn = scrollBody.querySelector('[data-veritas-customize-entry]');
          if (!customizeBtn) {
            const menuRoot = scrollBody.firstElementChild;
            const bottomSection = menuRoot?.querySelector('div.border-t:last-child') || menuRoot;
            if (bottomSection) {
              customizeBtn = document.createElement('button');
              customizeBtn.type = 'button';
              customizeBtn.setAttribute('data-veritas-customize-entry', 'true');
              customizeBtn.className = `group w-full flex items-center justify-between px-3 py-1.5 rounded-md text-[15px] font-semibold transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                isLight
                  ? 'text-[#1B2436] hover:bg-[#E7E2D6]'
                  : 'text-white/90 hover:bg-[#111928]'
              }`;
              customizeBtn.innerHTML = `
                <span class="flex items-center gap-3">
                  <span data-veritas-customize-icon class="inline-flex shrink-0 transition-transform duration-150 group-hover:scale-105 group-active:scale-95"></span>
                  <span>Customize</span>
                </span>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 opacity-60 transition-transform duration-150 group-hover:translate-x-0.5"><path d="m9 18 6-6-6-6"/></svg>
              `;
              customizeBtn.addEventListener('click', () => {
                customizeTabBtn.click();
              });
              bottomSection.insertBefore(customizeBtn, bottomSection.firstChild);
            }
          }
          const host = customizeBtn?.querySelector('[data-veritas-customize-icon]') || null;
          setCustomizeIconHost((prev) => (prev === host ? prev : host));
        } else {
          if (!scrollBody.querySelector('[data-veritas-back-menu]')) {
            const backBtn = document.createElement('button');
            backBtn.type = 'button';
            backBtn.setAttribute('data-veritas-back-menu', 'true');
            backBtn.className = `group w-full flex items-center gap-2 px-3 py-2 mb-2.5 rounded-lg text-[14px] font-semibold border transition-all duration-150 active:scale-[0.97] cursor-pointer ${
              isLight
                ? 'bg-[#E7E2D6] border-[#D2CBB9] text-[#1B2436] hover:bg-[#DDD6C5]'
                : 'bg-[#111928]/80 border-white/[0.08] text-white hover:bg-[#243452]'
            }`;
            backBtn.innerHTML = `
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
              <span>Back to Menu</span>
            `;
            backBtn.addEventListener('click', () => {
              menuTabBtn.click();
            });
            scrollBody.insertBefore(backBtn, scrollBody.firstChild);
          }

          // Read active Board Theme colors, Piece Set, Coordinates & UI Theme for live Settings Summary
          const activeBoardBtn = scrollBody.querySelector('div.grid.grid-cols-2 > button.border-white');
          const boardName = activeBoardBtn?.textContent?.trim() || 'Classic Green';
          const swatchStyle = activeBoardBtn?.querySelector('span[style]')?.getAttribute('style') || '';
          const hexMatches = swatchStyle.match(/#[0-9a-fA-F]{3,8}/g) || [];
          const lightSq = hexMatches[0] || '#eeeed2';
          const darkSq = hexMatches[1] || '#769656';

          const activePieceBtn = Array.from(scrollBody.querySelectorAll('div.grid.grid-cols-3 > button.bg-\\[\\#243452\\]'))
            .find((b) => ['neo', 'classic', 'minimal'].includes((b.textContent || '').trim().toLowerCase()));
          const pieceSet = activePieceBtn?.textContent?.trim() || 'Neo';

          const activeCoordBtn = Array.from(scrollBody.querySelectorAll('div.grid.grid-cols-3 > button.bg-\\[\\#243452\\]'))
            .find((b) => ['inside', 'outside', 'off'].includes((b.textContent || '').trim().toLowerCase()));
          const coordMode = activeCoordBtn?.textContent?.trim() || 'Inside';

          let summaryCard = scrollBody.querySelector('[data-veritas-settings-header]');
          if (!summaryCard) {
            summaryCard = document.createElement('div');
            summaryCard.setAttribute('data-veritas-settings-header', 'true');
            const backNode = scrollBody.querySelector('[data-veritas-back-menu]');
            if (backNode && backNode.nextSibling) {
              scrollBody.insertBefore(summaryCard, backNode.nextSibling);
            } else {
              scrollBody.appendChild(summaryCard);
            }
          }

          const nextSummaryKey = `${isLight ? 'L' : 'D'}|${boardName}|${lightSq}|${darkSq}|${pieceSet}|${coordMode}`;
          if (summaryCard.dataset.veritasSummaryKey !== nextSummaryKey) {
            summaryCard.dataset.veritasSummaryKey = nextSummaryKey;
            summaryCard.className = `mb-3 p-2.5 rounded-lg border flex items-center gap-3 ${
              isLight
                ? 'bg-[#EFECE3] border-[#D2CBB9] text-[#1B2436]'
                : 'bg-[#111928]/80 border-white/[0.08] text-white'
            }`;
            summaryCard.innerHTML = `
              <div class="w-11 h-11 rounded overflow-hidden grid grid-cols-2 grid-rows-2 shrink-0 border ${isLight ? 'border-[#C7BFA9]' : 'border-white/15'} shadow-sm" aria-hidden="true">
                <div style="background:${lightSq}" class="relative flex items-start justify-start p-[2px]">
                  ${coordMode !== 'Off' ? `<span style="color:${darkSq};font-size:7px;line-height:1;font-weight:800">8</span>` : ''}
                </div>
                <div style="background:${darkSq}"></div>
                <div style="background:${darkSq}"></div>
                <div style="background:${lightSq}" class="relative flex items-end justify-end p-[2px]">
                  ${coordMode !== 'Off' ? `<span style="color:${darkSq};font-size:7px;line-height:1;font-weight:800">h</span>` : ''}
                </div>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-1.5">
                  <span class="text-[12px] font-bold tracking-tight truncate">${boardName}</span>
                  <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#81B64C]/20 text-[#81B64C] border border-[#81B64C]/40 shrink-0">${isLight ? 'Ivory' : 'Slate'}</span>
                </div>
                <div class="text-[11px] mt-0.5 truncate ${isLight ? 'text-[#5A6577]' : 'text-[#8F9EB5]'}">
                  Pieces: <span class="font-semibold ${isLight ? 'text-[#1B2436]' : 'text-white/90'}">${pieceSet}</span> · Coords: <span class="font-semibold ${isLight ? 'text-[#1B2436]' : 'text-white/90'}">${coordMode}</span>
                </div>
              </div>
            `;
          }

          // Annotate Settings accordion headers with category / active toggle counts
          scrollBody.querySelectorAll('div.border-b').forEach((acc) => {
            const headerBtn = acc.querySelector(':scope > button');
            const labelSpan = headerBtn?.querySelector(':scope > span');
            if (!headerBtn || !labelSpan) return;
            const title = (labelSpan.textContent || '').trim();
            const meta = SECTION_META[title];
            if (!meta) return;

            const switches = acc.querySelectorAll('button[role="switch"]');
            const enabledCount = Array.from(switches).filter((sw) => sw.getAttribute('aria-checked') === 'true').length;
            const badgeText = switches.length > 0 ? `${enabledCount}/${switches.length} on` : meta.badge;

            let badgeEl = headerBtn.querySelector('[data-veritas-acc-badge]');
            if (!badgeEl) {
              badgeEl = document.createElement('span');
              badgeEl.setAttribute('data-veritas-acc-badge', '1');
              const chevron = headerBtn.querySelector('svg');
              if (chevron) {
                headerBtn.insertBefore(badgeEl, chevron);
              } else {
                headerBtn.appendChild(badgeEl);
              }
            }
            if (badgeEl.textContent !== badgeText) {
              badgeEl.textContent = badgeText;
            }
            const nextBadgeClass = meta.danger
              ? 'ml-auto mr-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#C94A4A]/18 text-[#FCA5A5] border border-[#C94A4A]/40 tabular-nums'
              : switches.length > 0 && enabledCount > 0
                ? 'ml-auto mr-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#81B64C]/18 text-[#81B64C] border border-[#81B64C]/40 tabular-nums'
                : `ml-auto mr-2 text-[10px] font-semibold px-1.5 py-0.5 rounded border tabular-nums ${
                    isLight
                      ? 'bg-[#E7E2D6] text-[#5A6577] border-[#D2CBB9]'
                      : 'bg-[#111928]/70 text-[#8F9EB5] border-white/[0.08]'
                  }`;
            if (badgeEl.className !== nextBadgeClass) {
              badgeEl.className = nextBadgeClass;
            }
          });

          // 2-tap confirmation guard & 3D danger styling on Reset All Data button
          scrollBody.querySelectorAll('button').forEach((btn) => {
            const txt = (btn.textContent || '').trim();
            if (txt.includes('Reset Settings, History & Ratings') && !btn.dataset.veritasResetGuard) {
              btn.dataset.veritasResetGuard = '1';
              btn.setAttribute('data-veritas-reset-btn', '1');
              btn.addEventListener(
                'click',
                (e) => {
                  if (btn.dataset.veritasResetArmed !== '1') {
                    e.preventDefault();
                    e.stopPropagation();
                    btn.dataset.veritasResetArmed = '1';
                    btn.style.boxShadow = '0 0 0 2px #FCA5A5';
                    let hint = btn.parentElement?.querySelector('[data-veritas-reset-hint="1"]');
                    if (!hint && btn.parentElement) {
                      hint = document.createElement('div');
                      hint.setAttribute('data-veritas-reset-hint', '1');
                      hint.className = 'text-[12px] font-semibold text-center mt-1.5';
                      hint.style.color = isLight ? '#B91C1C' : '#FCA5A5';
                      hint.textContent = 'Tap again within 3s to confirm full reset';
                      btn.parentElement.appendChild(hint);
                    }
                    setTimeout(() => {
                      btn.dataset.veritasResetArmed = '';
                      btn.style.boxShadow = '';
                      btn.parentElement?.querySelector('[data-veritas-reset-hint="1"]')?.remove();
                    }, 3500);
                  }
                },
                true
              );
            }
          });
        }
      } finally {
        observeRoot();
      }
    };

    const scheduleSync = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(syncDrawer);
    };

    syncDrawer();
    obs = new MutationObserver(scheduleSync);
    observeRoot();
    window.addEventListener('popstate', scheduleSync);
    return () => {
      if (obs) obs.disconnect();
      window.removeEventListener('popstate', scheduleSync);
    };
  }, []);

  return customizeIconHost
    ? createPortal(<VeritasEmblem name="customize" className="w-6 h-6" />, customizeIconHost)
    : null;
}
