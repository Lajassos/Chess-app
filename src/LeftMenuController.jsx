import { useEffect } from 'react';

export default function LeftMenuController() {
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

      const existingBack = scrollBody.querySelector('[data-veritas-back-menu]');
      if (isMenuView && existingBack) {
        existingBack.remove();
      }

      const existingCustomize = scrollBody.querySelector('[data-veritas-customize-entry]');
      if (!isMenuView && existingCustomize) {
        existingCustomize.remove();
      }

      if (isMenuView) {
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

        if (!scrollBody.querySelector('[data-veritas-customize-entry]')) {
          const menuRoot = scrollBody.firstElementChild;
          const bottomSection = menuRoot?.querySelector('div.border-t:last-child') || menuRoot;
          if (bottomSection) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('data-veritas-customize-entry', 'true');
            btn.className = `w-full flex items-center justify-between px-3 py-2.5 rounded-md text-[15px] font-semibold transition-colors cursor-pointer ${
              isLight
                ? 'text-[#1B2436] hover:bg-[#E7E2D6]'
                : 'text-white/90 hover:bg-[#111928]'
            }`;
            btn.innerHTML = `
              <span class="flex items-center gap-3">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-[18px] h-[18px] shrink-0"><line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/></svg>
                <span>Customize</span>
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 opacity-60"><path d="m9 18 6-6-6-6"/></svg>
            `;
            btn.addEventListener('click', () => {
              customizeTabBtn.click();
            });
            bottomSection.insertBefore(btn, bottomSection.firstChild);
          }
        }
      } else {
        if (!scrollBody.querySelector('[data-veritas-back-menu]')) {
          const backBtn = document.createElement('button');
          backBtn.type = 'button';
          backBtn.setAttribute('data-veritas-back-menu', 'true');
          backBtn.className = `w-full flex items-center gap-2 px-3 py-2 mb-3 rounded-lg text-[14px] font-semibold border transition-colors cursor-pointer ${
            isLight
              ? 'bg-[#E7E2D6] border-[#D2CBB9] text-[#1B2436] hover:bg-[#DDD6C5]'
              : 'bg-[#111928]/80 border-white/[0.08] text-white hover:bg-[#243452]'
          }`;
          backBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-4 h-4 shrink-0"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
            <span>Back to Menu</span>
          `;
          backBtn.addEventListener('click', () => {
            menuTabBtn.click();
          });
          scrollBody.insertBefore(backBtn, scrollBody.firstChild);
        }
      }
    };

    syncDrawer();
    const obs = new MutationObserver(syncDrawer);
    const root = document.getElementById('root');
    if (root) {
      obs.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    return () => obs.disconnect();
  }, []);

  return null;
}
