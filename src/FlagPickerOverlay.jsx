import React, { useEffect, useState } from 'react';
import { CountryFlag, FLAG_OPTIONS, detectPlayerCountrySync, detectPlayerCountryLive } from './countryFlags';
import { Search, X, Compass } from './Icons';

function readStoredFlagSettings() {
  try {
    const raw = localStorage.getItem('chess_settings_v5');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredFlagSettings(patch) {
  try {
    const prev = readStoredFlagSettings();
    const next = { ...prev, ...patch };
    localStorage.setItem('chess_settings_v5', JSON.stringify(next));
    return next;
  } catch {
    return patch;
  }
}

export default function FlagPickerOverlay() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [flagState, setFlagState] = useState(() => {
    const s = readStoredFlagSettings();
    return {
      code: (s.playerFlag || detectPlayerCountrySync()).toUpperCase(),
      manual: Boolean(s.playerFlagManual),
    };
  });

  useEffect(() => {
    const onOpen = () => {
      const s = readStoredFlagSettings();
      setFlagState({
        code: (s.playerFlag || detectPlayerCountrySync()).toUpperCase(),
        manual: Boolean(s.playerFlagManual),
      });
      setQuery('');
      setOpen(true);
    };
    window.addEventListener('veritas-open-flag-picker', onOpen);
    return () => window.removeEventListener('veritas-open-flag-picker', onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const applyFlag = (newCode, manual, label) => {
    const prevCode = flagState.code;
    saveStoredFlagSettings({ playerFlag: newCode, playerFlagManual: manual });
    setFlagState({ code: newCode, manual });
    window.dispatchEvent(
      new CustomEvent('veritas-flag-changed', {
        detail: { prevCode, newCode, manual },
      })
    );
    setToast(label);
    setOpen(false);
  };

  const handleAutoDetect = () => {
    const syncCode = detectPlayerCountrySync();
    applyFlag(syncCode, false, `Flag set to Auto-detect (${syncCode})`);
    detectPlayerCountryLive().then((liveCode) => {
      if (!liveCode) return;
      const cur = readStoredFlagSettings();
      if (cur.playerFlagManual) return;
      saveStoredFlagSettings({ playerFlag: liveCode, playerFlagManual: false });
      setFlagState({ code: liveCode, manual: false });
      window.dispatchEvent(
        new CustomEvent('veritas-flag-changed', {
          detail: { prevCode: syncCode, newCode: liveCode, manual: false },
        })
      );
    });
  };

  const q = query.trim().toLowerCase();
  const filtered = q
    ? FLAG_OPTIONS.filter((f) => f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q))
    : FLAG_OPTIONS;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-[80] bg-[#0B111C]/80 overflow-y-auto flex items-center justify-center p-4 animate-backdrop-fade"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[440px] bg-[#172135] border border-white/[0.14] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
              <div>
                <h2 className="font-display text-[17px] font-bold text-white">Select Country Flag</h2>
                <p className="text-[12px] text-[#8F9EB5]">
                  {flagState.manual ? 'Manual selection' : 'Auto-detected from your location'} · {FLAG_OPTIONS.length} countries
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close flag picker"
                className="p-1.5 rounded-lg text-[#8F9EB5] hover:text-white hover:bg-white/[0.08] active:scale-95 transition-all duration-150"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-2.5 border-b border-white/[0.08]">
              <button
                type="button"
                onClick={handleAutoDetect}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                  !flagState.manual
                    ? 'bg-[#243452] border-white/40 text-white'
                    : 'bg-[#111928] border-white/[0.1] text-[#E8ECF4] hover:bg-[#1B273F]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-[#8F9EB5] shrink-0" />
                  <div>
                    <div className="text-[13px] font-semibold">Auto-Detect My Country</div>
                    <div className="text-[11px] text-[#8F9EB5]">Uses timezone, language & IP location</div>
                  </div>
                </div>
                {!flagState.manual && (
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white text-[#111928]">Active</span>
                )}
              </button>

              <div className="relative">
                <Search className="w-4 h-4 text-[#8F9EB5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search country name or code (e.g. Bangladesh, BD, US)..."
                  autoFocus
                  className="w-full bg-[#111928] border border-white/[0.12] rounded-lg pl-9 pr-8 py-2 text-[13px] text-white placeholder-[#8F9EB5] focus:outline-none focus:border-white/40 transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8F9EB5] hover:text-white active:scale-90 transition-all duration-150"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-y-auto p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {filtered.length === 0 ? (
                <div className="col-span-full py-8 text-center text-[13px] text-[#8F9EB5]">
                  No matching country found.
                </div>
              ) : (
                filtered.map((f) => {
                  const isSelected = flagState.code === f.code;
                  return (
                    <button
                      key={f.code}
                      type="button"
                      onClick={() => applyFlag(f.code, true, `Flag changed to ${f.name}`)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                        isSelected
                          ? 'bg-[#243452] border-white/45 text-white'
                          : 'bg-[#111928]/70 border-white/[0.06] text-[#E8ECF4] hover:bg-[#1E2B45]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CountryFlag code={f.code} className="w-[22px] h-[15px]" />
                        <span className="text-[13px] font-medium truncate">{f.name}</span>
                      </div>
                      <span className="text-[11px] font-mono text-[#8F9EB5] shrink-0">{f.code}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-[85] bg-[#172135] border border-white/25 text-white px-4 py-2 rounded-md text-[14px] font-semibold shadow-lg animate-toast-up">
          {toast}
        </div>
      )}
    </>
  );
}
