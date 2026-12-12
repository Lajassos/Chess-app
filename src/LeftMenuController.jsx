import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { VeritasEmblem } from './VeritasIcons';

export default function LeftMenuController() {
  const [customizeIconHost, setCustomizeIconHost] = useState(null);
  const lastViewRef = useRef(null);

  useEffect(() => {
    const syncDrawer = () => {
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
      if (isMenuView && existingBack) {
        existingBack.remove();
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
            a.setAttribute('data-veritas-active', 'true');
          } else {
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
            btn.style.display = 'none';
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
            div.style.display = 'none';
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
          backBtn.className = `group w-full flex items-center gap-2 px-3 py-2 mb-3 rounded-lg text-[14px] font-semibold border transition-all duration-150 active:scale-[0.97] cursor-pointer ${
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

        // 2-tap confirmation guard on Reset All Data button
        scrollBody.querySelectorAll('button').forEach((btn) => {
          const txt = (btn.textContent || '').trim();
          if (txt.includes('Reset Settings, History & Ratings') && !btn.dataset.veritasResetGuard) {
            btn.dataset.veritasResetGuard = '1';
            btn.style.border = '1px solid rgba(201, 74, 74, 0.45)';
            btn.addEventListener(
              'click',
              (e) => {
                if (btn.dataset.veritasResetArmed !== '1') {
                  e.preventDefault();
                  e.stopPropagation();
                  btn.dataset.veritasResetArmed = '1';
                  btn.style.boxShadow = '0 0 0 2px #E05A5A';
                  let hint = btn.parentElement?.querySelector('[data-veritas-reset-hint="1"]');
                  if (!hint && btn.parentElement) {
                    hint = document.createElement('div');
                    hint.setAttribute('data-veritas-reset-hint', '1');
                    hint.className = 'text-[12px] font-semibold text-center mt-1.5';
                    hint.style.color = '#FCA5A5';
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
    };

    syncDrawer();
    const obs = new MutationObserver(syncDrawer);
    const root = document.getElementById('root');
    if (root) {
      obs.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    window.addEventListener('popstate', syncDrawer);
    return () => {
      obs.disconnect();
      window.removeEventListener('popstate', syncDrawer);
    };
  }, []);

  return customizeIconHost
    ? createPortal(<VeritasEmblem name="customize" className="w-6 h-6" />, customizeIconHost)
    : null;
}
