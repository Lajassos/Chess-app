// ... existing code ...
const BOARD_THEMES = {
  green: { id: 'green', name: 'Classic Green', light: '#eeeed2', dark: '#769656', lastLight: '#f6f669', lastDark: '#baca2b', arrow: 'rgba(235, 168, 45, 0.85)', highlight: 'rgba(215, 65, 55, 0.72)' },
  wood: { id: 'wood', name: 'Walnut Wood', light: '#f0d9b5', dark: '#b58863', lastLight: '#f7ec74', lastDark: '#dac34b', arrow: 'rgba(235, 168, 45, 0.85)', highlight: 'rgba(215, 65, 55, 0.72)' },
  blue: { id: 'blue', name: 'Tournament Blue', light: '#dee3e6', dark: '#8ca2ad', lastLight: '#f6f682', lastDark: '#c9d24a', arrow: 'rgba(235, 168, 45, 0.85)', highlight: 'rgba(215, 65, 55, 0.72)' },
  slate: { id: 'slate', name: 'Dark Slate', light: '#a3a8ad', dark: '#545b63', lastLight: '#d8d675', lastDark: '#9fa043', arrow: 'rgba(235, 168, 45, 0.85)', highlight: 'rgba(215, 65, 55, 0.72)' },
  tournament: { id: 'tournament', name: 'Club Emerald', light: '#e8edf9', dark: '#4f7a65', lastLight: '#f5f57a', lastDark: '#b3c940', arrow: 'rgba(235, 168, 45, 0.85)', highlight: 'rgba(215, 65, 55, 0.72)' },
  colorblind: { id: 'colorblind', name: 'Colorblind Safe', light: '#f0e6d2', dark: '#3b6ea5', lastLight: '#e6c24c', lastDark: '#b89428', arrow: 'rgba(230, 159, 0, 0.92)', highlight: 'rgba(213, 94, 0, 0.78)' },
};
// ... existing code ...
const DEFAULT_SETTINGS = {
  boardThemeId: 'green',
  pieceSetId: 'neo',
  animSpeedId: 'normal',
  showCoordinates: true,
  showLegalMoves: true,
  showEvalBar: true,
  autoFlipPassPlay: false,
  autoQueen: false,
  touchDragOffset: true,
  botPacing: 'human', // human | brisk | instant
  soundEnabled: true,
  soundVolume: 0.75,
  soundTheme: 'wood',
  uiTapSound: false,
  showMultiPvArrows: true,
};
// ... existing code ...
// ============================================================================
// CHESS.JS EDGE-CASE RULES & ACCESSIBILITY HELPERS
// ============================================================================
function hasInsufficientMatingMaterial(chessInstance, color) {
  if (!chessInstance) return false;
  const board = chessInstance.board();
  let knights = 0;
  let bishops = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== color || p.type === 'k') continue;
      if (p.type === 'p' || p.type === 'r' || p.type === 'q') return false;
      if (p.type === 'n') knights++;
      if (p.type === 'b') bishops++;
    }
  }
  // Alone King, King+Knight, or King+Bishop cannot force checkmate
  return knights + bishops <= 1;
}

function getDrawTerminationReason(chessInstance) {
  if (!chessInstance) return 'Draw';
  if (typeof chessInstance.isStalemate === 'function' ? chessInstance.isStalemate() : chessInstance.in_stalemate?.()) {
    return 'Draw by Stalemate';
  }
  if (
    typeof chessInstance.isThreefoldRepetition === 'function'
      ? chessInstance.isThreefoldRepetition()
      : chessInstance.in_threefold_repetition?.()
  ) {
    return 'Draw by Threefold Repetition';
  }
  if (
    typeof chessInstance.isInsufficientMaterial === 'function'
      ? chessInstance.isInsufficientMaterial()
      : chessInstance.insufficient_material?.()
  ) {
    return 'Draw by Insufficient Material';
  }
  const fenParts = chessInstance.fen().split(' ');
  const halfmoveClock = parseInt(fenParts[4] || '0', 10);
  if (halfmoveClock >= 100) {
    return 'Draw by 50-Move Rule';
  }
  return 'Draw';
}

const PIECE_NAMES_SR = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' };

function formatMoveAnnouncement(move, nextChess) {
  if (!move) return '';
  const side = move.color === 'w' ? 'White' : 'Black';
  let text = '';
  if (move.san === 'O-O' || move.san === 'O-O+' || move.san === 'O-O#') {
    text = `${side} castles kingside`;
  } else if (move.san === 'O-O-O' || move.san === 'O-O-O+' || move.san === 'O-O-O#') {
    text = `${side} castles queenside`;
  } else {
    const pieceName = PIECE_NAMES_SR[move.piece] || 'Piece';
    const action = move.captured ? 'captures on' : 'to';
    text = `${side} plays ${pieceName} ${action} ${move.to}`;
    if (move.promotion) {
      text += `, promoting to ${PIECE_NAMES_SR[move.promotion] || 'Queen'}`;
    }
  }
  if (nextChess) {
    const isMate = typeof nextChess.isCheckmate === 'function' ? nextChess.isCheckmate() : nextChess.in_checkmate?.();
    const isChk = typeof nextChess.isCheck === 'function' ? nextChess.isCheck() : nextChess.in_check?.();
    if (isMate) text += ', checkmate';
    else if (isChk) text += ', check';
  }
  return text;
}
// ... existing code ...
function ChessProvider({ children }) {
// ... existing code ...
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
// ... existing code ...
  // Enqueue premove with automatic back-rank pawn promotion
  const enqueuePremove = useCallback(
    (from, to, promotion) => {
      if (gameStatus !== 'playing') return;
      const piece = chess.get(from);
      let promo = promotion;
      if (!promo && piece && piece.type === 'p' && (to[1] === '8' || to[1] === '1')) {
        promo = 'q';
      }
      setPremoveQueue((prev) => {
        if (prev.length >= 5) return prev;
        return [...prev, { from, to, promotion: promo }];
      });
      soundEngine.play('premove');
    },
    [chess, gameStatus]
  );
// ... existing code ...
      // Check game over conditions with explicit termination reasons
      const isMate = typeof nextChess.isCheckmate === 'function' ? nextChess.isCheckmate() : nextChess.in_checkmate?.();
      const isDraw = typeof nextChess.isDraw === 'function' ? nextChess.isDraw() : nextChess.in_draw?.();
      setLiveAnnouncement(formatMoveAnnouncement(move, nextChess));

      if (isMate) {
        const winner = move.color;
        setGameStatus('finished');
        setGameResult({ winner, reason: 'Checkmate' });
        setShowGameOverModal(true);
        setPremoveQueue([]);
        setLiveAnnouncement(`Game over. ${winner === 'w' ? 'White' : 'Black'} wins by checkmate.`);
        soundEngine.play('gameEnd');
      } else if (isDraw) {
        const reason = getDrawTerminationReason(nextChess);
        setGameStatus('finished');
        setGameResult({ winner: 'draw', reason });
        setShowGameOverModal(true);
        setPremoveQueue([]);
        setLiveAnnouncement(`Game over. ${reason}.`);
        soundEngine.play('gameEnd');
      }
// ... existing code ...
  // Performance.now() delta clock with Timeout vs. Insufficient Material detection
  useEffect(() => {
    if (gameStatus !== 'playing' || !timeControl.base || gameMode === 'puzzle' || gameMode === 'analysis') return;
    if (history.length < 2) return;
    let lastTs = performance.now();
    const iv = setInterval(() => {
      const now = performance.now();
      const delta = (now - lastTs) / 1000;
      lastTs = now;
      const turn = chess.turn();
      if (turn === 'w') {
        setWhiteTime((t) => {
          const next = Math.max(0, t - delta);
          if (next === 0) {
            setGameStatus('finished');
            setPremoveQueue([]);
            const oppInsufficient = hasInsufficientMatingMaterial(chess, 'b');
            const res = oppInsufficient
              ? { winner: 'draw', reason: 'Timeout vs. Insufficient Material' }
              : { winner: 'b', reason: 'White flagged on time' };
            setGameResult(res);
            setShowGameOverModal(true);
            setLiveAnnouncement(`Game over. ${res.reason}.`);
            soundEngine.play('gameEnd');
          }
          return next;
        });
      } else {
        setBlackTime((t) => {
          const next = Math.max(0, t - delta);
          if (next === 0) {
            setGameStatus('finished');
            setPremoveQueue([]);
            const oppInsufficient = hasInsufficientMatingMaterial(chess, 'w');
            const res = oppInsufficient
              ? { winner: 'draw', reason: 'Timeout vs. Insufficient Material' }
              : { winner: 'w', reason: 'Black flagged on time' };
            setGameResult(res);
            setShowGameOverModal(true);
            setLiveAnnouncement(`Game over. ${res.reason}.`);
            soundEngine.play('gameEnd');
          }
          return next;
        });
      }
    }, 100);
    return () => clearInterval(iv);
  }, [gameStatus, timeControl, gameMode, history.length, chess]);
// ... existing code ...
  // Guarded Premove Execution: never fire if game ended, timed out, or viewing history
  useEffect(() => {
    if (gameStatus !== 'playing' || premoveQueue.length === 0) return;
    const isOver = typeof chess.isGameOver === 'function' ? chess.isGameOver() : chess.game_over?.();
    if (isOver) {
      setPremoveQueue([]);
      return;
    }
    if (gameMode === 'bot' && chess.turn() === humanColor && viewPly === history.length) {
      const [nextPm, ...rest] = premoveQueue;
      setPremoveQueue(rest);
      const timer = setTimeout(() => {
        const ok = makeMove(nextPm.from, nextPm.to, nextPm.promotion || 'q');
        if (!ok) {
          setPremoveQueue([]);
          soundEngine.play('premoveCancel');
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [chess, gameStatus, gameMode, humanColor, premoveQueue, viewPly, history.length, makeMove]);
// ... existing code ...
  // Global Keyboard Shortcuts (Arrow navigation, f = flip, z = Zen, / = SAN input, Esc = clear/close)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        if (showExportModal) setShowExportModal(false);
        if (showGameOverModal) setShowGameOverModal(false);
        if (premoveQueue.length > 0) {
          clearPremoveQueue();
        }
        return;
      }

      if (isTyping) return;

      if (e.key === '/') {
        e.preventDefault();
        sanInputRef.current?.focus();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        setOrientation((o) => (o === 'w' ? 'b' : 'w'));
        soundEngine.play('uiTap');
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        setZenMode((z) => !z);
        soundEngine.play('uiTap');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setViewPly((p) => Math.max(0, p - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setViewPly((p) => Math.min(history.length, p + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setViewPly(0);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setViewPly(history.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, showExportModal, showGameOverModal, premoveQueue.length, clearPremoveQueue, history.length]);
// ... existing code ...
      value={{
        // ... existing code ...
        showExportModal, setShowExportModal, explorerHoverArrow, setExplorerHoverArrow,
        liveAnnouncement,
      }}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      {children}
    </ChessContext.Provider>
  );
}
// ... existing code ...
              <DrawerAccordion title="Gameplay & Controls">
                <div className="space-y-2.5 pt-1">
                  <MatteToggle
                    label="Auto-Queen Promotions"
                    checked={settings.autoQueen}
                    onChange={(v) => updateSetting('autoQueen', v)}
                  />
                  <MatteToggle
                    label="Mobile Touch Drag-Offset"
                    checked={settings.touchDragOffset}
                    onChange={(v) => updateSetting('touchDragOffset', v)}
                  />
                  <MatteToggle
                    label="Auto-Flip in Pass & Play"
                    checked={settings.autoFlipPassPlay}
                    onChange={(v) => updateSetting('autoFlipPassPlay', v)}
                  />
                </div>
              </DrawerAccordion>
// ... existing code ...
  // Clamped Anchored Promotion Popover (never clips off rank 1/8 or file a/h)
  const renderPromotionPopover = () => {
    if (!pendingPromotion) return null;
    const fileIdx = pendingPromotion.to.charCodeAt(0) - 97;
    const rankIdx = 8 - parseInt(pendingPromotion.to[1], 10);
    const col = orientation === 'w' ? fileIdx : 7 - fileIdx;
    const row = orientation === 'w' ? rankIdx : 7 - rankIdx;
    const clampedCol = Math.min(7, Math.max(0, col));
    const openDownward = row <= 3;

    return (
      <div
        className="absolute z-50 bg-[#262421] border border-[#4a4844] rounded-[5px] shadow-2xl flex flex-col overflow-hidden"
        style={{
          left: `${clampedCol * 12.5}%`,
          width: '12.5%',
          top: openDownward ? `${row * 12.5}%` : undefined,
          bottom: !openDownward ? `${(7 - row) * 12.5}%` : undefined,
        }}
        role="dialog"
        aria-label="Choose promotion piece"
      >
        {['q', 'r', 'b', 'n'].map((p) => (
          <button
            key={p}
            type="button"
            aria-label={`Promote to ${PIECE_NAMES_SR[p]}`}
            onClick={() => {
              const { from, to } = pendingPromotion;
              setPendingPromotion(null);
              makeMove(from, to, p);
            }}
            className="aspect-square w-full flex items-center justify-center hover:bg-[#3c3a37] transition-colors p-1"
          >
            <ChessPieceSvg type={p} color={pendingPromotion.color} pieceSetId={settings.pieceSetId} />
          </button>
        ))}
      </div>
    );
  };
// ... existing code ...
export default function App() {
  return (
    <ChessProvider>
      <style>{`
        html, body {
          overflow-x: hidden;
          background-color: #302e2b;
        }
        button:focus-visible, [tabindex]:focus-visible, input:focus-visible {
          outline: 2px solid #81b64c;
          outline-offset: 2px;
        }
      `}</style>
      <ChessPlatformShell />
    </ChessProvider>
  );
}
