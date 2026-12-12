import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
  createContext,
  useContext,
} from 'react';
import { Chess } from 'chess.js';
import { createRoomSession, createLobbySession } from './onlineSync';
import { VeritasEmblem } from './VeritasIcons';
import {
  Play,
  RotateCcw,
  FlipVertical2,
  Volume2,
  VolumeX,
  Settings,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Flag,
  Handshake,
  Undo2,
  Share2,
  Download,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Search,
  Target,
  Flame,
  BookOpen,
  Edit3,
  Trash2,
  History,
  Award,
  HelpCircle,
  Users,
  Monitor,
  Clock,
  ChevronDown,
  Lightbulb,
  Shuffle,
  Sliders,
  EyeOff,
  Crosshair,
  Shield,
  Bookmark,
  Keyboard,
  Pause,
  Plus,
  Trophy,
  Compass,
  PenTool,
  Calendar,
  TrendingUp,
} from './Icons';

// ============================================================================
// CHESS.JS V0.10 / V1.X COMPATIBILITY & EDGE-CASE RULE HELPERS
// ============================================================================
const isCheckmate = (c) => (typeof c.isCheckmate === 'function' ? c.isCheckmate() : Boolean(c.in_checkmate?.()));
const KOTH_HILL_SQUARES = new Set(['d4', 'e4', 'd5', 'e5']);

function computeFogVisibleSquares(chessObj, color) {
  const vis = new Set();
  const board = chessObj.board();
  const files = 'abcdefgh';
  const addSq = (f, r) => {
    if (f >= 0 && f < 8 && r >= 0 && r < 8) {
      vis.add(files[f] + (8 - r));
      return true;
    }
    return false;
  };
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const p = board[r][f];
      if (!p || p.color !== color) continue;
      vis.add(files[f] + (8 - r));
      if (p.type === 'p') {
        const dir = color === 'w' ? -1 : 1;
        if (r + dir >= 0 && r + dir < 8) {
          if (!board[r + dir][f]) {
            addSq(f, r + dir);
            const startRank = color === 'w' ? 6 : 1;
            if (r === startRank && !board[r + 2 * dir][f]) addSq(f, r + 2 * dir);
          }
          addSq(f - 1, r + dir);
          addSq(f + 1, r + dir);
        }
      } else if (p.type === 'n') {
        for (const [df, dr] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
          addSq(f + df, r + dr);
        }
      } else if (p.type === 'k') {
        for (let df = -1; df <= 1; df++) {
          for (let dr = -1; dr <= 1; dr++) {
            if (df || dr) addSq(f + df, r + dr);
          }
        }
      } else {
        const dirs = [];
        if (p.type === 'b' || p.type === 'q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
        if (p.type === 'r' || p.type === 'q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
        for (const [df, dr] of dirs) {
          let nf = f + df, nr = r + dr;
          while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
            addSq(nf, nr);
            if (board[nr][nf]) break;
            nf += df;
            nr += dr;
          }
        }
      }
    }
  }
  return vis;
}

const isDraw = (c) => (typeof c.isDraw === 'function' ? c.isDraw() : Boolean(c.in_draw?.()));
const isStalemate = (c) => (typeof c.isStalemate === 'function' ? c.isStalemate() : Boolean(c.in_stalemate?.()));
const isThreefold = (c) =>
  typeof c.isThreefoldRepetition === 'function' ? c.isThreefoldRepetition() : Boolean(c.in_threefold_repetition?.());
const isInsufficient = (c) =>
  typeof c.isInsufficientMaterial === 'function' ? c.isInsufficientMaterial() : Boolean(c.insufficient_material?.());
const isCheck = (c) => (typeof c.isCheck === 'function' ? c.isCheck() : Boolean(c.in_check?.()));
const isGameOver = (c) => (typeof c.isGameOver === 'function' ? c.isGameOver() : Boolean(c.game_over?.()));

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
  return knights + bishops <= 1;
}

function getDrawTerminationReason(chessInstance) {
  if (!chessInstance) return 'Draw';
  if (isStalemate(chessInstance)) return 'Draw by Stalemate';
  if (isThreefold(chessInstance)) return 'Draw by Threefold Repetition';
  if (isInsufficient(chessInstance)) return 'Draw by Insufficient Material';
  const halfmoveClock = parseInt((chessInstance.fen().split(' ')[4] || '0'), 10);
  if (halfmoveClock >= 100) return 'Draw by 50-Move Rule';
  return 'Draw';
}

const PIECE_NAMES_SR = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' };
const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function formatMoveAnnouncement(move, nextChess) {
  if (!move) return '';
  const side = move.color === 'w' ? 'White' : 'Black';
  let text = '';
  if (move.san.startsWith('O-O-O')) text = `${side} castles queenside`;
  else if (move.san.startsWith('O-O')) text = `${side} castles kingside`;
  else {
    const pieceName = PIECE_NAMES_SR[move.piece] || 'Piece';
    text = `${side} plays ${pieceName} ${move.captured ? 'captures on' : 'to'} ${move.to}`;
    if (move.promotion) text += `, promoting to ${PIECE_NAMES_SR[move.promotion] || 'Queen'}`;
  }
  if (nextChess) {
    if (isCheckmate(nextChess)) text += ', checkmate';
    else if (isCheck(nextChess)) text += ', check';
  }
  return text;
}

function normalizeFen4(fen) {
  return fen.split(' ').slice(0, 4).join(' ');
}

function squareToCoords(sq, orientation) {
  const f = sq.charCodeAt(0) - 97;
  const r = 8 - parseInt(sq[1], 10);
  return {
    col: orientation === 'w' ? f : 7 - f,
    row: orientation === 'w' ? r : 7 - r,
  };
}

function coordsToSquare(col, row, orientation) {
  if (col < 0 || col > 7 || row < 0 || row > 7) return null;
  const f = orientation === 'w' ? col : 7 - col;
  const r = orientation === 'w' ? 8 - row : row + 1;
  return `${String.fromCharCode(97 + f)}${r}`;
}

function formatClock(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '∞';
  const s = Math.max(0, seconds);
  if (s < 20) {
    const whole = Math.floor(s);
    const tenths = Math.floor((s - whole) * 10);
    return `0:${String(whole).padStart(2, '0')}.${tenths}`;
  }
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

// ============================================================================
// THEMES, SETTINGS, BOTS & TIME CONTROLS
// ============================================================================
const BOARD_THEMES = {
  veritas: {
    id: 'veritas',
    name: 'Veritas Navy',
    light: '#EAE6DC',
    dark: '#485E7E',
    lastLight: '#E2C878',
    lastDark: '#99A155',
    arrow: 'rgba(200, 169, 110, 0.90)',
    highlight: 'rgba(201, 74, 74, 0.72)',
  },
  green: {
    id: 'green',
    name: 'Classic Green',
    light: '#eeeed2',
    dark: '#769656',
    lastLight: '#f6f669',
    lastDark: '#baca2b',
    arrow: 'rgba(235, 168, 45, 0.85)',
    highlight: 'rgba(215, 65, 55, 0.72)',
  },
  wood: {
    id: 'wood',
    name: 'Walnut Wood',
    light: '#f0d9b5',
    dark: '#b58863',
    lastLight: '#f7ec74',
    lastDark: '#dac34b',
    arrow: 'rgba(235, 168, 45, 0.85)',
    highlight: 'rgba(215, 65, 55, 0.72)',
  },
  blue: {
    id: 'blue',
    name: 'Tournament Blue',
    light: '#dee3e6',
    dark: '#8ca2ad',
    lastLight: '#f6f682',
    lastDark: '#c9d24a',
    arrow: 'rgba(235, 168, 45, 0.85)',
    highlight: 'rgba(215, 65, 55, 0.72)',
  },
  slate: {
    id: 'slate',
    name: 'Dark Slate',
    light: '#a3a8ad',
    dark: '#545b63',
    lastLight: '#d8d675',
    lastDark: '#9fa043',
    arrow: 'rgba(235, 168, 45, 0.85)',
    highlight: 'rgba(215, 65, 55, 0.72)',
  },
  tournament: {
    id: 'tournament',
    name: 'Club Emerald',
    light: '#e8edf9',
    dark: '#4f7a65',
    lastLight: '#f5f57a',
    lastDark: '#b3c940',
    arrow: 'rgba(235, 168, 45, 0.85)',
    highlight: 'rgba(215, 65, 55, 0.72)',
  },
  colorblind: {
    id: 'colorblind',
    name: 'Colorblind Safe',
    light: '#f0e6d2',
    dark: '#3b6ea5',
    lastLight: '#e6c24c',
    lastDark: '#b89428',
    arrow: 'rgba(230, 159, 0, 0.92)',
    highlight: 'rgba(213, 94, 0, 0.78)',
  },
};

const ANIM_SPEEDS = {
  instant: { id: 'instant', label: 'Off', ms: 0 },
  fast: { id: 'fast', label: 'Fast', ms: 120 },
  normal: { id: 'normal', label: 'Smooth', ms: 200 },
  slow: { id: 'slow', label: 'Classic', ms: 280 },
};

const DRAW_COLORS = [
  { id: 'gold', label: 'Gold', arrow: 'rgba(200, 169, 110, 0.90)', hl: 'rgba(200, 169, 110, 0.52)', dot: '#C8A96E' },
  { id: 'green', label: 'Green', arrow: 'rgba(129, 182, 76, 0.88)', hl: 'rgba(129, 182, 76, 0.52)', dot: '#81b64c' },
  { id: 'red', label: 'Red', arrow: 'rgba(201, 74, 74, 0.88)', hl: 'rgba(201, 74, 74, 0.52)', dot: '#C94A4A' },
  { id: 'blue', label: 'Blue', arrow: 'rgba(72, 148, 224, 0.88)', hl: 'rgba(72, 148, 224, 0.50)', dot: '#4894e0' },
];

const MASTER_GAMES = [
  {
    id: 'opera',
    title: 'The Opera Game',
    year: 1858,
    players: 'Paul Morphy vs. Duke Karl / Count Isouard',
    eco: 'C41',
    result: '1-0',
    note: 'Rapid development & iconic Queen sacrifice on b8.',
    pgn: '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#',
  },
  {
    id: 'immortal',
    title: 'The Immortal Game',
    year: 1851,
    players: 'Adolf Anderssen vs. Lionel Kieseritzky',
    eco: 'C33',
    result: '1-0',
    note: "King's Gambit brilliance sacrificing both Rooks & Queen.",
    pgn: '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7#',
  },
  {
    id: 'evergreen',
    title: 'The Evergreen Game',
    year: 1852,
    players: 'Adolf Anderssen vs. Jean Dufresne',
    eco: 'C52',
    result: '1-0',
    note: 'Evans Gambit attack culminating in 19. Rad1 Qxf3 20. Rxe7+.',
    pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d3 8. Qb3 Qf6 9. e5 Qg6 10. Re1 Nge7 11. Ba3 b5 12. Qxb5 Rb8 13. Qa4 Bb6 14. Nbd2 Bb7 15. Ne4 Qf5 16. Bxd3 Qh5 17. Nf6+ gxf6 18. exf6 Rg8 19. Rad1 Qxf3 20. Rxe7+ Nxe7 21. Qxd7+ Kxd7 22. Bf5+ Ke8 23. Bd7+ Kf8 24. Bxe7#',
  },
  {
    id: 'kasparov',
    title: "Kasparov's Immortal",
    year: 1999,
    players: 'Garry Kasparov vs. Veselin Topalov',
    eco: 'B07',
    result: '1-0',
    note: 'Wijk aan Zee: Rook sacrifice on d4 & King hunt across the board.',
    pgn: '1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7 8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O 14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5 20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4 25. Re7+ Kb6 26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4 31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1 36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3 40. Qa8 c3 41. Qa4+ Ke1 42. f4 f5 43. Kc1 Rd2 44. Qa7',
  },
  {
    id: 'century',
    title: 'Game of the Century',
    year: 1956,
    players: 'Donald Byrne vs. Bobby Fischer (age 13)',
    eco: 'D92',
    result: '0-1',
    note: '11...Na4! and 17...Be6!! Queen sacrifice windmill.',
    pgn: '1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6 8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 12. Qa3 Nxc3 13. bxc3 Nxe4 14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 18. Bxb6 Bxc4+ 19. Kg1 Ne2+ 20. Kf1 Nxd4+ 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1 26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4 32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+ 38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2#',
  },
];

const DEFAULT_SETTINGS = {
  boardThemeId: 'veritas',
  pieceSetId: 'neo',
  animSpeedId: 'normal',
  showCoordinates: true,
  showLegalMoves: true,
  showEvalBar: false,
  useStockfish: true,
  showOpeningStrip: false,
  showCoachHelpers: false,
  showClockControls: false,
  showSanInput: false,
  showDailyCardInPlay: false,
  showTopBarExtras: false,
  showPlaySetupDuringGame: false,
  autoFlipPassPlay: false,
  autoQueen: false,
  touchDragOffset: true,
  botPacing: 'human',
  soundEnabled: true,
  soundVolume: 0.85,
  soundTheme: 'wood',
  uiTapSound: false,
  showMultiPvArrows: true,
  confirmMoves: false,
  blindfoldMode: false,
  hapticsEnabled: true,
  wakeLockEnabled: true,
  allowPremoves: true,
  showCapturedMaterial: true,
  coordPosition: 'inside',
  uiTheme: 'dark',
  playerFlag: 'BD',
  lowTimeAlert: true,
  highlightLastMove: true,
  coachMode: false,
};

const ENDGAME_DRILLS = [
  {
    id: 'kq_k',
    title: 'Queen + King vs King',
    level: 'Basic',
    goal: 'Win',
    fen: '4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1',
    tip: 'Drive the enemy king to the edge with your king and queen, avoiding stalemate.',
  },
  {
    id: 'kr_k',
    title: 'Rook + King vs King',
    level: 'Basic',
    goal: 'Win',
    fen: '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1',
    tip: 'Cut off the king along a rank or file and use opposition to force mate.',
  },
  {
    id: 'kbb_k',
    title: 'Two Bishops Mate',
    level: 'Intermediate',
    goal: 'Win',
    fen: '4k3/8/8/8/8/8/2BB4/4K3 w - - 0 1',
    tip: 'Keep your bishops on adjacent diagonals to herd the king into a corner.',
  },
  {
    id: 'kp_k',
    title: 'King + Pawn Opposition',
    level: 'Essential',
    goal: 'Win',
    fen: '4k3/8/4P3/4K3/8/8/8/8 w - - 0 1',
    tip: 'Keep your king ahead of the pawn and seize frontal opposition.',
  },
  {
    id: 'lucena',
    title: 'Lucena Position (Bridge)',
    level: 'Master',
    goal: 'Win',
    fen: '1K1k4/1P6/8/8/8/8/r7/4R3 w - - 0 1',
    tip: 'Step your king out and shield against rear checks with your rook on the 4th rank.',
  },
  {
    id: 'philidor',
    title: 'Philidor Defense',
    level: 'Master',
    goal: 'Hold Draw',
    fen: '4k3/8/4p3/4P3/8/8/1r6/4R1K1 b - - 0 1',
    tip: 'Hold the 6th rank until the pawn advances, then check from behind.',
  },
];


const LESSONS = [
  {
    id: 'capture_hanging',
    title: 'Capture Pieces',
    level: 'Beginner',
    summary: 'Spot undefended enemy pieces and win free material.',
    steps: [
      {
        fen: '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1',
        prompt: 'Black left the queen undefended on d5. Capture it with your knight.',
        uci: 'c3d5',
        hint: 'Move your knight from c3 to d5.',
      },
      {
        fen: '4k3/8/4r3/8/8/8/4Q3/4K3 w - - 0 1',
        prompt: 'The rook on e6 has no defender. Capture it along the e-file.',
        uci: 'e2e6',
        hint: 'Slide your queen straight up to e6.',
      },
    ],
  },
  {
    id: 'knight_fork',
    title: 'The Knight Fork',
    level: 'Beginner',
    summary: 'Attack the king and another major piece in one jump.',
    steps: [
      {
        fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
        prompt: 'Fork the Black king on e8 and rook on a8 with a single knight check.',
        uci: 'd5c7',
        hint: 'Jump to c7 to attack both e8 and a8.',
      },
    ],
  },
  {
    id: 'back_rank',
    title: 'Back Rank Checkmate',
    level: 'Beginner',
    summary: 'Punish a king trapped behind unmoved pawns.',
    steps: [
      {
        fen: '6k1/5ppp/8/8/8/8/8/3R2K1 w - - 0 1',
        prompt: 'Black has no escape square for the king. Deliver back-rank checkmate.',
        uci: 'd1d8',
        hint: 'Send your rook all the way to d8.',
      },
    ],
  },
  {
    id: 'absolute_pin',
    title: 'The Absolute Pin',
    level: 'Club',
    summary: 'Immobilize a piece shielding the enemy king.',
    steps: [
      {
        fen: '4k3/4r3/8/8/8/8/4B3/4R1K1 w - - 0 1',
        prompt: 'Give check with the bishop while your rook holds the e-file pin.',
        uci: 'e2b5',
        hint: 'Move your bishop to b5 with check.',
      },
    ],
  },
  {
    id: 'discovered_attack',
    title: 'Discovered Check',
    level: 'Club',
    summary: 'Unleash a hidden rook battery by moving the blocking piece with check.',
    steps: [
      {
        fen: '4k3/8/3q4/8/4B3/8/8/4R1K1 w - - 0 1',
        prompt: 'Step your bishop onto c6 with check to unleash the rook on e1.',
        uci: 'e4c6',
        hint: 'Play Bc6+ to check the king and attack d6.',
      },
    ],
  },
  {
    id: 'pawn_opposition',
    title: 'King Opposition',
    level: 'Master',
    summary: 'Outflank the defending king to escort your passed pawn.',
    steps: [
      {
        fen: '8/8/4k3/8/4P3/4K3/8/8 w - - 0 1',
        prompt: 'Step forward to f4 to seize key squares ahead of your pawn.',
        uci: 'e3f4',
        hint: 'Advance your king to f4.',
      },
    ],
  },
];

const SOLO_PUZZLES = [
  {
    id: 's1',
    title: 'Opening Sweep',
    level: 'Easy',
    pieces: [
      { id: 'p1', type: 'n', square: 'b1' },
      { id: 'p2', type: 'p', square: 'c3' },
      { id: 'p3', type: 'b', square: 'e5' },
      { id: 'p4', type: 'r', square: 'c8' },
    ],
  },
  {
    id: 's2',
    title: 'Diagonal Cross',
    level: 'Easy',
    pieces: [
      { id: 'p1', type: 'b', square: 'c1' },
      { id: 'p2', type: 'n', square: 'f4' },
      { id: 'p3', type: 'r', square: 'e6' },
      { id: 'p4', type: 'p', square: 'e2' },
      { id: 'p5', type: 'q', square: 'h5' },
    ],
  },
  {
    id: 's3',
    title: 'Knight Relay',
    level: 'Medium',
    pieces: [
      { id: 'p1', type: 'n', square: 'd4' },
      { id: 'p2', type: 'p', square: 'e6' },
      { id: 'p3', type: 'b', square: 'c5' },
      { id: 'p4', type: 'r', square: 'e3' },
      { id: 'p5', type: 'n', square: 'g4' },
      { id: 'p6', type: 'q', square: 'g8' },
    ],
  },
  {
    id: 's4',
    title: 'Rook Ladder',
    level: 'Medium',
    pieces: [
      { id: 'p1', type: 'r', square: 'a2' },
      { id: 'p2', type: 'r', square: 'a6' },
      { id: 'p3', type: 'b', square: 'c4' },
      { id: 'p4', type: 'n', square: 'e6' },
      { id: 'p5', type: 'q', square: 'e4' },
      { id: 'p6', type: 'p', square: 'd5' },
    ],
  },
  {
    id: 's5',
    title: 'Royal Finale',
    level: 'Hard',
    pieces: [
      { id: 'p1', type: 'p', square: 'c4' },
      { id: 'p2', type: 'p', square: 'd5' },
      { id: 'p3', type: 'n', square: 'b6' },
      { id: 'p4', type: 'r', square: 'd8' },
      { id: 'p5', type: 'q', square: 'g5' },
      { id: 'p6', type: 'k', square: 'e4' },
    ],
  },
  {
    id: 's6',
    title: 'Master Chain',
    level: 'Hard',
    pieces: [
      { id: 'p1', type: 'b', square: 'a1' },
      { id: 'p2', type: 'p', square: 'd4' },
      { id: 'p3', type: 'r', square: 'd7' },
      { id: 'p4', type: 'n', square: 'f3' },
      { id: 'p5', type: 'q', square: 'h4' },
      { id: 'p6', type: 'n', square: 'e6' },
      { id: 'p7', type: 'k', square: 'c5' },
    ],
  },
];

function canCaptureSolo(piece, toSq, pieces) {
  if (!piece || (piece.captures || 0) >= 2 || piece.square === toSq) return false;
  const target = pieces.find((x) => x.square === toSq);
  if (!target || target.type === 'k') return false;
  const fc = piece.square.charCodeAt(0) - 97;
  const fr = parseInt(piece.square[1], 10) - 1;
  const tc = toSq.charCodeAt(0) - 97;
  const tr = parseInt(toSq[1], 10) - 1;
  const dc = tc - fc;
  const dr = tr - fr;
  const adc = Math.abs(dc);
  const adr = Math.abs(dr);
  const occ = new Set(pieces.map((x) => x.square));
  const pathClear = () => {
    const sc = Math.sign(dc);
    const sr = Math.sign(dr);
    let c = fc + sc;
    let r = fr + sr;
    while (c !== tc || r !== tr) {
      if (occ.has(String.fromCharCode(97 + c) + (r + 1))) return false;
      c += sc;
      r += sr;
    }
    return true;
  };
  if (piece.type === 'n') return (adc === 1 && adr === 2) || (adc === 2 && adr === 1);
  if (piece.type === 'k') return adc <= 1 && adr <= 1;
  if (piece.type === 'p') return adr === 1 && adc === 1 && dr === 1;
  if (piece.type === 'r') return (dc === 0 || dr === 0) && pathClear();
  if (piece.type === 'b') return adc === adr && pathClear();
  if (piece.type === 'q') return (dc === 0 || dr === 0 || adc === adr) && pathClear();
  return false;
}

const BOTS = [
  { id: 'leo', name: 'Leo', elo: 400, piece: 'p', avatar: '/bots/leo.svg?v=5', flag: 'US', style: 'Impulsive', depth: 1, randomness: 0.72, thinkScale: 0.65, description: 'Plays fast and often leaves pieces undefended.' },
  { id: 'maya', name: 'Maya', elo: 800, piece: 'n', avatar: '/bots/maya.svg?v=5', flag: 'CA', style: 'Casual', depth: 2, randomness: 0.48, thinkScale: 0.82, description: 'Spots simple captures and one-move threats.' },
  { id: 'david', name: 'David', elo: 1200, piece: 'b', avatar: '/bots/david.svg?v=5', flag: 'GB', style: 'Solid', depth: 2, randomness: 0.25, thinkScale: 0.96, description: 'Develops cleanly and punishes basic blunders.' },
  { id: 'elena', name: 'Elena', elo: 1600, piece: 'r', avatar: '/bots/elena.svg?v=5', flag: 'DE', style: 'Tactical', depth: 3, randomness: 0.12, thinkScale: 1.08, description: 'Strong club player with sharp tactical vision.' },
  { id: 'viktor', name: 'Viktor', elo: 2000, piece: 'q', avatar: '/bots/viktor.svg?v=5', flag: 'PL', style: 'Positional', depth: 3, randomness: 0.04, thinkScale: 1.18, description: 'Candidate Master precision in endgames.' },
  { id: 'magnus', name: 'Magnus', elo: 2550, piece: 'k', avatar: '/bots/magnus.svg?v=5', flag: 'NO', style: 'Master', depth: 4, randomness: 0.0, thinkScale: 1.25, description: 'Relentless calculation and endgame technique.' },
];

const TOURNAMENT_PRESETS = [
  { id: 'swiss6', name: 'Veritas Swiss Open', format: 'swiss', playersCount: 6, rounds: 4, description: '6 players · 4 rounds · Buchholz tiebreak' },
  { id: 'ko4', name: 'Club Knockout Cup', format: 'knockout', playersCount: 4, rounds: 2, description: '4 players · Semifinals & Final' },
  { id: 'ko8', name: 'Grand Knockout Cup', format: 'knockout', playersCount: 8, rounds: 3, description: '8 players · Quarterfinals, Semis & Final' },
];

function simulateBotTournamentMatch(pA, pB, allowDraw = true) {
  const expA = 1 / (1 + Math.pow(10, (pB.elo - pA.elo) / 400));
  const r = Math.random();
  if (allowDraw) {
    const drawP = 0.18 * (1 - Math.abs(expA - 0.5));
    if (r < drawP) return 0.5;
    return r < drawP + expA * (1 - drawP) ? 1 : 0;
  }
  return r < expA ? 1 : 0;
}

function buildSwissRoundPairings(players, playedPairs, roundNum) {
  const sorted = [...players].sort((a, b) => (b.score - a.score) || (b.elo - a.elo));
  const used = new Set();
  const matches = [];
  let idx = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (used.has(sorted[i].id)) continue;
    used.add(sorted[i].id);
    let oppIdx = -1;
    for (let j = i + 1; j < sorted.length; j++) {
      if (used.has(sorted[j].id)) continue;
      const key = [sorted[i].id, sorted[j].id].sort().join('|');
      if (!playedPairs.includes(key)) {
        oppIdx = j;
        break;
      }
    }
    if (oppIdx === -1) {
      for (let j = i + 1; j < sorted.length; j++) {
        if (!used.has(sorted[j].id)) { oppIdx = j; break; }
      }
    }
    if (oppIdx !== -1) {
      used.add(sorted[oppIdx].id);
      const p1 = sorted[i];
      const p2 = sorted[oppIdx];
      const swapColors = (p1.whites || 0) > (p2.whites || 0) || ((p1.whites || 0) === (p2.whites || 0) && roundNum % 2 === 0);
      const white = swapColors ? p2 : p1;
      const black = swapColors ? p1 : p2;
      matches.push({
        id: `r${roundNum}_m${idx++}`,
        whiteId: white.id,
        blackId: black.id,
        result: null,
      });
    }
  }
  return matches;
}


const TIME_CONTROLS = [
  { id: '1+0', label: '1 min', category: 'bullet', base: 60, inc: 0 },
  { id: '1+1', label: '1 | 1', category: 'bullet', base: 60, inc: 1 },
  { id: '2+1', label: '2 | 1', category: 'bullet', base: 120, inc: 1 },
  { id: '3+0', label: '3 min', category: 'blitz', base: 180, inc: 0 },
  { id: '3+2', label: '3 | 2', category: 'blitz', base: 180, inc: 2 },
  { id: '5+0', label: '5 min', category: 'blitz', base: 300, inc: 0 },
  { id: '10+0', label: '10 min', category: 'rapid', base: 600, inc: 0 },
  { id: '15+10', label: '15 | 10', category: 'rapid', base: 900, inc: 10 },
  { id: 'unlimited', label: 'Unlimited', category: 'rapid', base: null, inc: 0 },
];

function categorizeTimeControl(baseSec, incSec) {
  if (baseSec == null) return 'rapid';
  const est = baseSec + 40 * (incSec || 0);
  if (est < 180) return 'bullet';
  if (est < 600) return 'blitz';
  return 'rapid';
}

function generateChess960Fen() {
  const rank = new Array(8).fill(null);
  const darkSquares = [0, 2, 4, 6];
  const lightSquares = [1, 3, 5, 7];
  rank[darkSquares[Math.floor(Math.random() * 4)]] = 'B';
  rank[lightSquares[Math.floor(Math.random() * 4)]] = 'B';

  const emptyAfterB = () => rank.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  let avail = emptyAfterB();
  rank[avail[Math.floor(Math.random() * avail.length)]] = 'Q';

  avail = emptyAfterB();
  rank[avail[Math.floor(Math.random() * avail.length)]] = 'N';
  avail = emptyAfterB();
  rank[avail[Math.floor(Math.random() * avail.length)]] = 'N';

  avail = emptyAfterB().sort((a, b) => a - b);
  rank[avail[0]] = 'R';
  rank[avail[1]] = 'K';
  rank[avail[2]] = 'R';

  const whiteRank = rank.join('');
  const blackRank = whiteRank.toLowerCase();
  const isStandard = whiteRank === 'RNBQKBNR';
  const castling = isStandard ? 'KQkq' : '-';
  const fen = `${blackRank}/pppppppp/8/8/8/8/PPPPPPPP/${whiteRank} w ${castling} - 0 1`;
  return { fen, backRank: whiteRank, isStandard };
}

function generateOddsFen(oddsSide = 'w', oddsPiece = 'none') {
  const std = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  if (!oddsPiece || oddsPiece === 'none') return std;
  const rows = [
    ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'],
    ['p', 'p', 'p', 'p', 'p', 'p', 'p', 'p'],
    new Array(8).fill(null),
    new Array(8).fill(null),
    new Array(8).fill(null),
    new Array(8).fill(null),
    ['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P'],
    ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'],
  ];
  let castling = ['K', 'Q', 'k', 'q'];
  if (oddsSide === 'w') {
    if (oddsPiece === 'q') rows[7][3] = null;
    else if (oddsPiece === 'r') {
      rows[7][0] = null;
      castling = castling.filter((c) => c !== 'Q');
    } else if (oddsPiece === 'n') rows[7][1] = null;
    else if (oddsPiece === 'p2') {
      rows[6][2] = null;
      rows[6][5] = null;
    }
  } else {
    if (oddsPiece === 'q') rows[0][3] = null;
    else if (oddsPiece === 'r') {
      rows[0][0] = null;
      castling = castling.filter((c) => c !== 'q');
    } else if (oddsPiece === 'n') rows[0][1] = null;
    else if (oddsPiece === 'p2') {
      rows[1][2] = null;
      rows[1][5] = null;
    }
  }
  const placement = rows
    .map((r) => {
      let s = '';
      let empty = 0;
      for (const cell of r) {
        if (!cell) empty++;
        else {
          if (empty) { s += empty; empty = 0; }
          s += cell;
        }
      }
      if (empty) s += empty;
      return s;
    })
    .join('/');
  return `${placement} w ${castling.length ? castling.join('') : '-'} - 0 1`;
}

// ============================================================================
// MARK GLICKMAN GLICKO-2 RATING SYSTEM
// ============================================================================
const GLICKO_SCALE = 173.7178;
const GLICKO_TAU = 0.5;

const DEFAULT_RATINGS = {
  bullet: { rating: 1200, rd: 250, vol: 0.06, games: 0, history: [1200] },
  blitz: { rating: 1200, rd: 250, vol: 0.06, games: 0, history: [1200] },
  rapid: { rating: 1200, rd: 250, vol: 0.06, games: 0, history: [1200] },
  puzzle: { rating: 1200, rd: 200, vol: 0.06, games: 0, history: [1200] },
};

function updateGlicko2(player, oppRating, oppRd, score) {
  const safe = {
    rating: Number.isFinite(player?.rating) ? player.rating : 1200,
    rd: Number.isFinite(player?.rd) && player.rd > 0 ? player.rd : 250,
    vol: Number.isFinite(player?.vol) && player.vol > 0 ? player.vol : 0.06,
    games: Number.isFinite(player?.games) ? player.games : 0,
    history: Array.isArray(player?.history) && player.history.length > 0 ? player.history : [1200],
  };
  const mu = (safe.rating - 1500) / GLICKO_SCALE;
  const phi = safe.rd / GLICKO_SCALE;
  const sigma = safe.vol;
  oppRating = Number.isFinite(oppRating) ? oppRating : 1200;
  oppRd = Number.isFinite(oppRd) && oppRd > 0 ? oppRd : 80;

  const muJ = (oppRating - 1500) / GLICKO_SCALE;
  const phiJ = oppRd / GLICKO_SCALE;
  const gPhiJ = 1 / Math.sqrt(1 + (3 * phiJ * phiJ) / (Math.PI * Math.PI));
  const E = 1 / (1 + Math.exp(-gPhiJ * (mu - muJ)));
  const v = 1 / (gPhiJ * gPhiJ * E * (1 - E));
  const delta = v * gPhiJ * (score - E);

  const a = Math.log(sigma * sigma);
  const f = (x) => {
    const ex = Math.exp(x);
    const num = ex * (delta * delta - phi * phi - v - ex);
    const den = 2 * Math.pow(phi * phi + v + ex, 2);
    return num / den - (x - a) / (GLICKO_TAU * GLICKO_TAU);
  };

  let A = a;
  let B;
  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * GLICKO_TAU) < 0 && k < 20) k++;
    B = a - k * GLICKO_TAU;
  }

  let fA = f(A);
  let fB = f(B);
  for (let i = 0; i < 30 && Math.abs(B - A) > 1e-6; i++) {
    if (Math.abs(fB - fA) < 1e-12) break;
    const C = A + ((A - B) * fA) / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA /= 2;
    }
    B = C;
    fB = fC;
  }

  const sigmaPrime = Math.exp(A / 2);
  const phiStar = Math.sqrt(phi * phi + sigmaPrime * sigmaPrime);
  const phiPrime = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const muPrime = mu + phiPrime * phiPrime * gPhiJ * (score - E);

  const rawRating = muPrime * GLICKO_SCALE + 1500;
  const newRating = Number.isFinite(rawRating) ? Math.round(Math.max(100, Math.min(3200, rawRating))) : Math.round(safe.rating);
  const rawRd = phiPrime * GLICKO_SCALE;
  const newRd = Number.isFinite(rawRd) ? Math.round(Math.max(35, Math.min(350, rawRd))) : Math.round(safe.rd);
  const safeSigma = Number.isFinite(sigmaPrime) ? sigmaPrime : safe.vol;
  const deltaRating = newRating - Math.round(safe.rating);

  return {
    rating: newRating,
    rd: newRd,
    vol: safeSigma,
    games: safe.games + 1,
    history: [...safe.history, newRating].slice(-30),
    delta: deltaRating,
  };
}

// ============================================================================
// OPENING EXPLORER (TRANSPOSITION-AWARE FEN INDEX)
// ============================================================================
const OPENING_REPERTOIRE = [
  {
    moves: [],
    eco: 'A00',
    name: 'Starting Position',
    total: 4250000,
    candidates: [
      { san: 'e4', games: 1980000, w: 38, d: 31, b: 31 },
      { san: 'd4', games: 1460000, w: 39, d: 34, b: 27 },
      { san: 'Nf3', games: 410000, w: 38, d: 36, b: 26 },
      { san: 'c4', games: 320000, w: 38, d: 35, b: 27 },
    ],
  },
  {
    moves: ['e4'],
    eco: 'B00',
    name: "King's Pawn Opening",
    total: 1980000,
    candidates: [
      { san: 'c5', games: 860000, w: 36, d: 31, b: 33 },
      { san: 'e5', games: 610000, w: 39, d: 32, b: 29 },
      { san: 'e6', games: 240000, w: 40, d: 30, b: 30 },
      { san: 'c6', games: 190000, w: 38, d: 33, b: 29 },
    ],
  },
  {
    moves: ['e4', 'c5'],
    eco: 'B20',
    name: 'Sicilian Defense',
    total: 860000,
    candidates: [
      { san: 'Nf3', games: 640000, w: 37, d: 31, b: 32 },
      { san: 'Nc3', games: 110000, w: 36, d: 30, b: 34 },
      { san: 'c3', games: 72000, w: 38, d: 32, b: 30 },
    ],
  },
  {
    moves: ['e4', 'c5', 'Nf3'],
    eco: 'B27',
    name: 'Sicilian Defense: Open',
    total: 640000,
    candidates: [
      { san: 'd6', games: 290000, w: 38, d: 30, b: 32 },
      { san: 'Nc6', games: 210000, w: 37, d: 31, b: 32 },
      { san: 'e6', games: 130000, w: 37, d: 32, b: 31 },
    ],
  },
  {
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3'],
    eco: 'B56',
    name: 'Sicilian Defense: Open Main Line',
    total: 230000,
    candidates: [
      { san: 'a6', games: 135000, w: 37, d: 31, b: 32 },
      { san: 'g6', games: 42000, w: 40, d: 26, b: 34 },
      { san: 'Nc6', games: 38000, w: 39, d: 30, b: 31 },
    ],
  },
  {
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
    eco: 'B90',
    name: 'Sicilian Defense: Najdorf Variation',
    total: 135000,
    candidates: [
      { san: 'Be3', games: 48000, w: 38, d: 30, b: 32 },
      { san: 'Bg5', games: 36000, w: 38, d: 32, b: 30 },
      { san: 'Be2', games: 28000, w: 37, d: 33, b: 30 },
    ],
  },
  {
    moves: ['e4', 'e5'],
    eco: 'C20',
    name: "King's Pawn Game",
    total: 610000,
    candidates: [
      { san: 'Nf3', games: 520000, w: 39, d: 33, b: 28 },
      { san: 'Nc3', games: 38000, w: 38, d: 30, b: 32 },
      { san: 'Bc4', games: 29000, w: 38, d: 31, b: 31 },
    ],
  },
  {
    moves: ['e4', 'e5', 'Nf3'],
    eco: 'C40',
    name: "King's Knight Opening",
    total: 520000,
    candidates: [
      { san: 'Nc6', games: 410000, w: 39, d: 33, b: 28 },
      { san: 'Nf6', games: 82000, w: 36, d: 40, b: 24 },
      { san: 'd6', games: 19000, w: 44, d: 30, b: 26 },
    ],
  },
  {
    moves: ['e4', 'e5', 'Nf3', 'Nc6'],
    eco: 'C44',
    name: "King's Knight: 2...Nc6",
    total: 410000,
    candidates: [
      { san: 'Bb5', games: 245000, w: 40, d: 34, b: 26 },
      { san: 'Bc4', games: 108000, w: 38, d: 31, b: 31 },
      { san: 'd4', games: 44000, w: 39, d: 32, b: 29 },
    ],
  },
  {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
    eco: 'C60',
    name: 'Ruy Lopez (Spanish Opening)',
    total: 245000,
    candidates: [
      { san: 'a6', games: 165000, w: 40, d: 34, b: 26 },
      { san: 'Nf6', games: 56000, w: 37, d: 40, b: 23 },
      { san: 'Bc5', games: 14000, w: 41, d: 32, b: 27 },
    ],
  },
  {
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
    eco: 'C50',
    name: 'Italian Game',
    total: 108000,
    candidates: [
      { san: 'Bc5', games: 58000, w: 39, d: 31, b: 30 },
      { san: 'Nf6', games: 44000, w: 38, d: 31, b: 31 },
    ],
  },
  {
    moves: ['e4', 'e6'],
    eco: 'C00',
    name: 'French Defense',
    total: 240000,
    candidates: [
      { san: 'd4', games: 215000, w: 40, d: 30, b: 30 },
      { san: 'd3', games: 16000, w: 37, d: 32, b: 31 },
    ],
  },
  {
    moves: ['e4', 'c6'],
    eco: 'B10',
    name: 'Caro-Kann Defense',
    total: 190000,
    candidates: [
      { san: 'd4', games: 165000, w: 39, d: 33, b: 28 },
      { san: 'Nc3', games: 18000, w: 37, d: 34, b: 29 },
    ],
  },
  {
    moves: ['d4'],
    eco: 'A40',
    name: "Queen's Pawn Opening",
    total: 1460000,
    candidates: [
      { san: 'Nf6', games: 790000, w: 38, d: 35, b: 27 },
      { san: 'd5', games: 520000, w: 39, d: 35, b: 26 },
      { san: 'e6', games: 74000, w: 40, d: 32, b: 28 },
    ],
  },
  {
    moves: ['d4', 'd5'],
    eco: 'D00',
    name: "Queen's Pawn Game",
    total: 520000,
    candidates: [
      { san: 'c4', games: 385000, w: 40, d: 35, b: 25 },
      { san: 'Nf3', games: 78000, w: 38, d: 35, b: 27 },
      { san: 'Bf4', games: 46000, w: 38, d: 33, b: 29 },
    ],
  },
  {
    moves: ['d4', 'd5', 'c4'],
    eco: 'D06',
    name: "Queen's Gambit",
    total: 385000,
    candidates: [
      { san: 'e6', games: 185000, w: 40, d: 36, b: 24 },
      { san: 'c6', games: 145000, w: 39, d: 36, b: 25 },
      { san: 'dxc4', games: 44000, w: 41, d: 34, b: 25 },
    ],
  },
  {
    moves: ['d4', 'Nf6'],
    eco: 'A45',
    name: 'Indian Defense',
    total: 790000,
    candidates: [
      { san: 'c4', games: 590000, w: 39, d: 35, b: 26 },
      { san: 'Nf3', games: 135000, w: 38, d: 36, b: 26 },
      { san: 'Bf4', games: 48000, w: 38, d: 33, b: 29 },
    ],
  },
  {
    moves: ['d4', 'Nf6', 'c4'],
    eco: 'A50',
    name: 'Indian Defense: 2.c4',
    total: 590000,
    candidates: [
      { san: 'e6', games: 310000, w: 38, d: 36, b: 26 },
      { san: 'g6', games: 215000, w: 40, d: 31, b: 29 },
      { san: 'c5', games: 42000, w: 41, d: 31, b: 28 },
    ],
  },
  {
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7'],
    eco: 'E60',
    name: "King's Indian Defense",
    total: 165000,
    candidates: [
      { san: 'e4', games: 138000, w: 41, d: 30, b: 29 },
      { san: 'Nf3', games: 21000, w: 39, d: 33, b: 28 },
    ],
  },
  {
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'],
    eco: 'E20',
    name: 'Nimzo-Indian Defense',
    total: 142000,
    candidates: [
      { san: 'e3', games: 54000, w: 38, d: 37, b: 25 },
      { san: 'Qc2', games: 48000, w: 39, d: 36, b: 25 },
      { san: 'Nf3', games: 24000, w: 37, d: 37, b: 26 },
    ],
  },
  {
    moves: ['c4'],
    eco: 'A10',
    name: 'English Opening',
    total: 320000,
    candidates: [
      { san: 'e5', games: 112000, w: 38, d: 34, b: 28 },
      { san: 'Nf6', games: 98000, w: 38, d: 36, b: 26 },
      { san: 'c5', games: 62000, w: 38, d: 37, b: 25 },
    ],
  },
  {
    moves: ['Nf3'],
    eco: 'A04',
    name: 'Réti Opening',
    total: 410000,
    candidates: [
      { san: 'd5', games: 185000, w: 38, d: 35, b: 27 },
      { san: 'Nf6', games: 145000, w: 38, d: 37, b: 25 },
      { san: 'c5', games: 52000, w: 39, d: 34, b: 27 },
    ],
  },
];

const OPENING_INDEX = (() => {
  const map = new Map();
  for (const entry of OPENING_REPERTOIRE) {
    const c = new Chess();
    let ok = true;
    for (const san of entry.moves) {
      try {
        if (!c.move(san)) {
          ok = false;
          break;
        }
      } catch {
        ok = false;
        break;
      }
    }
    if (ok) {
      map.set(normalizeFen4(c.fen()), entry);
    }
  }
  return map;
})();

const STANDARD_START_FEN4 = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

function detectOpeningFromHistory(history, startFen) {
  if (!Array.isArray(history) || history.length === 0) return null;
  if (startFen && normalizeFen4(startFen) !== STANDARD_START_FEN4) return null;
  const c = new Chess();
  let found = null;
  for (const m of history) {
    const san = typeof m === 'string' ? m : m?.san;
    if (!san) break;
    try {
      if (!c.move(san)) break;
    } catch {
      break;
    }
    const hit = OPENING_INDEX.get(normalizeFen4(c.fen()));
    if (hit) found = { eco: hit.eco, name: hit.name };
  }
  return found;
}

// ============================================================================
// CURATED 31-PUZZLE TACTICAL LIBRARY (VERIFIED LEGAL POSITIONS)
// ============================================================================
const PUZZLE_THEMES = ['All', 'Mate', 'Fork', 'Pin', 'Back Rank', 'Discovered Attack', 'Endgame'];

const PUZZLES = [
  { id: 'p01', title: 'Back Rank Strike', rating: 650, theme: 'Back Rank', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', moves: ['d1d8'] },
  { id: 'p02', title: 'Queen Corner Mate', rating: 680, theme: 'Mate', fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1', moves: ['f7g7'] },
  { id: 'p03', title: 'Scholar Finish', rating: 720, theme: 'Mate', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', moves: ['h5f7'] },
  { id: 'p04', title: 'Rook Ladder Finish', rating: 750, theme: 'Endgame', fen: '4k3/8/8/8/8/8/R7/1R4K1 w - - 0 1', moves: ['b1b8'] },
  { id: 'p05', title: 'Knight Royal Fork', rating: 820, theme: 'Fork', fen: '4k3/8/3q4/8/4N3/8/8/4K3 w - - 0 1', moves: ['e4d6'] },
  { id: 'p06', title: 'Bishop Pin Win', rating: 860, theme: 'Pin', fen: '3qk3/8/8/8/1B6/8/8/4K3 w - - 0 1', moves: ['b4a5'] },
  { id: 'p07', title: 'Queen Fork on e5', rating: 900, theme: 'Fork', fen: 'r3k3/8/8/8/8/8/4Q3/4K3 w - - 0 1', moves: ['e2e5'] },
  { id: 'p08', title: 'Smothered Prelude', rating: 950, theme: 'Mate', fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1', moves: ['h6f7'] },
  { id: 'p09', title: 'Double Rook Back Rank', rating: 980, theme: 'Back Rank', fen: '3r2k1/5ppp/8/8/8/8/5PPP/2RR2K1 w - - 0 1', moves: ['c1c8', 'd8c8', 'd1d8'] },
  { id: 'p10', title: 'Pawn Promotion Race', rating: 1020, theme: 'Endgame', fen: '8/4P1k1/8/8/8/8/6K1/8 w - - 0 1', moves: ['e7e8q'] },
  { id: 'p11', title: 'Knight Family Fork', rating: 1080, theme: 'Fork', fen: 'r3k2r/8/8/4N3/8/8/8/4K3 w kq - 0 1', moves: ['e5c6'] },
  { id: 'p12', title: 'Arabian Mate', rating: 1120, theme: 'Mate', fen: '7k/7p/5N2/8/8/8/8/R5K1 w - - 0 1', moves: ['a1a8'] },
  { id: 'p13', title: 'Skewer the Queen', rating: 1160, theme: 'Pin', fen: '4k2q/8/8/8/8/8/8/R5K1 w - - 0 1', moves: ['a1a8'] },
  { id: 'p14', title: 'Discovered Rook Check', rating: 1200, theme: 'Discovered Attack', fen: '4k3/8/8/3q4/4B3/8/8/4R1K1 w - - 0 1', moves: ['e4d5'] },
  { id: 'p15', title: 'Back Rank Deflection', rating: 1240, theme: 'Back Rank', fen: '2r3k1/5ppp/8/8/8/2Q5/5PPP/3R2K1 w - - 0 1', moves: ['c3c8'] },
  { id: 'p16', title: 'Battery Checkmate', rating: 1280, theme: 'Mate', fen: '5rk1/5ppp/8/8/2B5/8/5QPP/6K1 w - - 0 1', moves: ['f2f7', 'f8f7', 'c4f7'] },
  { id: 'p17', title: 'Knight Fork c7', rating: 1320, theme: 'Fork', fen: 'r1bqkb1r/ppp2ppp/2n2n2/3Np3/2B1P3/8/PPPP1PPP/R1BQK1NR w KQkq - 0 5', moves: ['d5c7'] },
  { id: 'p18', title: 'Pin & Win Rook', rating: 1360, theme: 'Pin', fen: '4k3/4r3/8/8/8/8/8/4R1K1 w - - 0 1', moves: ['e1e7'] },
  { id: 'p19', title: 'Queen Sacrifice Back Rank', rating: 1420, theme: 'Back Rank', fen: '2r3k1/5ppp/8/8/8/3Q4/5PPP/3R2K1 w - - 0 1', moves: ['d3d8', 'c8d8', 'd1d8'] },
  { id: 'p20', title: 'Opposition Push', rating: 1460, theme: 'Endgame', fen: '8/8/4k3/8/4PK2/8/8/8 w - - 0 1', moves: ['f4g5'] },
  { id: 'p21', title: 'Discovered Queen Win', rating: 1500, theme: 'Discovered Attack', fen: '4k3/4n3/8/1q6/8/4B3/8/4R1K1 w - - 0 1', moves: ['e3c5'] },
  { id: 'p22', title: 'Anastasia Mate', rating: 1550, theme: 'Mate', fen: '5r1k/4N1pp/8/8/8/8/7R/6K1 w - - 0 1', moves: ['h2h7', 'h8h7', 'e7g6'] },
  { id: 'p23', title: 'Knight Fork on f7', rating: 1600, theme: 'Fork', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 4 5', moves: ['g5f7'] },
  { id: 'p24', title: 'Lucena Bridge Setup', rating: 1660, theme: 'Endgame', fen: '3K4/3P1k2/8/8/8/8/4R3/2r5 w - - 0 1', moves: ['e2f2'] },
  { id: 'p25', title: 'Absolute Pin Trap', rating: 1720, theme: 'Pin', fen: 'r1bqk2r/ppp2ppp/2n5/3np3/2B5/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 6', moves: ['c4d5'] },
  { id: 'p26', title: 'Discovered Attack on Queen', rating: 1780, theme: 'Discovered Attack', fen: '3q2k1/5ppp/8/8/3N4/8/5PPP/3R2K1 w - - 0 1', moves: ['d4c6'] },
  { id: 'p27', title: 'Opera Mate Pattern', rating: 1840, theme: 'Mate', fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR3R w k - 0 1', moves: ['b3b8', 'd7b8', 'd1d8'] },
  { id: 'p28', title: 'Back Rank Overload', rating: 1900, theme: 'Back Rank', fen: '2r3k1/5ppp/4q3/8/8/4Q3/5PPP/2R3K1 w - - 0 1', moves: ['c1c8', 'e6c8', 'e3e8'] },
  { id: 'p29', title: 'Knight Fork Endgame', rating: 1980, theme: 'Fork', fen: '8/8/5k2/8/3N4/8/5r2/6K1 w - - 0 1', moves: ['g1f2'] },
  { id: 'p30', title: 'Passed Pawn Breakthrough', rating: 2080, theme: 'Endgame', fen: '8/ppp5/8/PPP5/7k/8/8/6K1 w - - 0 1', moves: ['b5b6'] },
  { id: 'p31', title: 'Greek Gift Sac', rating: 2180, theme: 'Mate', fen: 'r1bq1rk1/ppp2ppp/2n1pn2/3p4/2PP4/2NBPN2/PP3PPP/R1BQK2R w KQ - 0 7', moves: ['d3h7'] },
  { id: 'p32', title: 'King & Pawn Opposition', rating: 740, theme: 'Endgame', fen: '8/8/8/3k4/8/3PK3/8/8 w - - 0 1', moves: ['e3d2'] },
  { id: 'p33', title: 'Back Rank Rook Mate', rating: 790, theme: 'Back Rank', fen: '6k1/5ppp/8/8/8/8/4RPPP/6K1 w - - 0 1', moves: ['e2e8'] },
  { id: 'p34', title: 'Knight Fork on d6', rating: 880, theme: 'Fork', fen: '2r1k3/8/8/4N3/8/8/8/4K3 w - - 0 1', moves: ['e5d7'] },
  { id: 'p35', title: 'Pin the Knight', rating: 920, theme: 'Pin', fen: '4k3/8/3n4/8/1B6/8/8/4K3 w - - 0 1', moves: ['b4d6'] },
  { id: 'p36', title: 'Queen & Bishop Mate', rating: 1040, theme: 'Mate', fen: '5rk1/5ppp/8/8/2B5/8/5QPP/6K1 w - - 0 1', moves: ['f2f7', 'f8f7', 'c4f7'] },
  { id: 'p37', title: 'Discovered Check Win', rating: 1140, theme: 'Discovered Attack', fen: '4k3/8/4N3/8/3q4/8/8/4R1K1 w - - 0 1', moves: ['e6d4'] },
  { id: 'p38', title: 'Queen Fork g7', rating: 1220, theme: 'Fork', fen: 'r4rk1/ppp2ppp/8/8/8/4Q3/PPP2PPP/R4RK1 w - - 0 1', moves: ['e3e7'] },
  { id: 'p39', title: 'Rook Skewer on File', rating: 1290, theme: 'Pin', fen: '4k3/8/8/8/8/4r3/8/R5K1 w - - 0 1', moves: ['a1a8'] },
  { id: 'p40', title: 'Smothered Mate Finish', rating: 1480, theme: 'Mate', fen: '5rkr/6pp/7N/8/8/8/8/6K1 w - - 0 1', moves: ['h6f7'] },
  { id: 'p41', title: 'Back Rank Attraction', rating: 1580, theme: 'Back Rank', fen: '2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1', moves: ['d2d8', 'c8d8', 'd1d8'] },
  { id: 'p42', title: 'Outside Passed Pawn', rating: 1640, theme: 'Endgame', fen: '8/8/1p6/pP6/P7/8/5K2/5k2 w - - 0 1', moves: ['f2e3'] },
  { id: 'p43', title: 'Double Check Mate', rating: 1750, theme: 'Mate', fen: '4k3/8/4N3/8/8/8/8/3R2K1 w - - 0 1', moves: ['d1d8'] },
  { id: 'p44', title: 'Bishop Discovered Attack', rating: 1820, theme: 'Discovered Attack', fen: '3qk3/8/8/8/4B3/8/8/4R1K1 w - - 0 1', moves: ['e4c6'] },
  { id: 'p45', title: 'Knight Fork Tempo', rating: 1920, theme: 'Fork', fen: '2r1k3/8/8/3N4/8/8/8/4K3 w - - 0 1', moves: ['d5c7'] },
  { id: 'p46', title: 'Endgame Rook Cut', rating: 2050, theme: 'Endgame', fen: '8/8/8/4k3/8/4P3/4K3/R7 w - - 0 1', moves: ['a1a4'] },
];

function getLocalDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getYesterdayDateKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

function getDailyPuzzle(dateKey = getLocalDateKey()) {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return PUZZLES[hash % PUZZLES.length] || PUZZLES[0];
}

// ============================================================================
// PHYSICALLY-MODELED WEB AUDIO FOLEY ENGINE
// ============================================================================
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.enabled = true;
    this.volume = 0.75;
    this.theme = 'wood'; // wood | marble | crisp
    this.noiseBuffer = null;
    this.hapticsEnabled = true;
  }

  configure({ enabled, volume, theme, hapticsEnabled }) {
    this.enabled = enabled;
    this.volume = volume;
    this.theme = theme;
    if (typeof hapticsEnabled === 'boolean') this.hapticsEnabled = hapticsEnabled;
  }

  vibrate(type) {
    if (!this.hapticsEnabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try {
      if (type === 'move' || type === 'opponentMove' || type === 'premove') navigator.vibrate(10);
      else if (type === 'capture' || type === 'castle') navigator.vibrate([16, 18, 12]);
      else if (type === 'check') navigator.vibrate([22, 28, 22]);
      else if (type === 'promote') navigator.vibrate([14, 20, 26]);
      else if (type === 'checkmate') navigator.vibrate([35, 35, 55]);
      else if (type === 'error' || type === 'illegal') navigator.vibrate([20, 25, 20]);
      else if (type === 'gameStart' || type === 'gameEnd') navigator.vibrate(25);
      else if (type === 'lowTime') navigator.vibrate(15);
    } catch {}
  }

  ensureCtx() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 16;
      this.compressor.ratio.value = 4;
      this.compressor.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.12);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  // Realistic minimal wooden piece thock (bandpass noise + damped body)
  pieceThock(time, { pitch = 1, gain = 0.7, crispness = 1, decay = 0.042 } = {}) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const v = gain * this.volume;
    const j = 1 + (Math.random() - 0.5) * 0.04;

    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'sine';
    const baseHz = (this.theme === 'marble' ? 240 : this.theme === 'crisp' ? 210 : 165) * pitch * j;
    body.frequency.setValueAtTime(baseHz * 1.45, time);
    body.frequency.exponentialRampToValueAtTime(Math.max(55, baseHz * 0.65), time + decay);
    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(v * 0.55, time + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
    body.connect(bodyGain).connect(this.compressor);
    body.start(time);
    body.stop(time + decay + 0.008);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = (this.theme === 'marble' ? 1650 : this.theme === 'crisp' ? 1350 : 880) * pitch * crispness * j;
    bp.Q.value = 1.6;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(v * 0.72, time);
    nGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.024);

    noise.connect(bp).connect(nGain).connect(this.compressor);
    noise.start(time);
    noise.stop(time + 0.03);
  }

  softPing(time, freq, gain = 0.16, dur = 0.12) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain * this.volume, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g).connect(this.compressor);
    osc.start(time);
    osc.stop(time + dur + 0.01);
  }

  play(type) {
    this.vibrate(type);
    if (!this.enabled || this.volume <= 0.01) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => this._trigger(type)).catch(() => {});
      return;
    }
    this._trigger(type);
  }

  _trigger(type) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;

    if (type === 'move') {
      this.pieceThock(t, { pitch: 1.04, gain: 0.72, decay: 0.04 });
    } else if (type === 'opponentMove') {
      this.pieceThock(t, { pitch: 0.88, gain: 0.64, decay: 0.044 });
    } else if (type === 'capture') {
      this.pieceThock(t, { pitch: 1.45, gain: 0.62, crispness: 1.5, decay: 0.028 });
      this.pieceThock(t + 0.022, { pitch: 0.82, gain: 0.85, crispness: 0.9, decay: 0.052 });
    } else if (type === 'castle') {
      this.pieceThock(t, { pitch: 1.0, gain: 0.68, decay: 0.04 });
      this.pieceThock(t + 0.085, { pitch: 0.88, gain: 0.66, decay: 0.044 });
    } else if (type === 'check') {
      this.pieceThock(t, { pitch: 1.08, gain: 0.72, decay: 0.042 });
      this.softPing(t + 0.012, 740, 0.16, 0.11);
    } else if (type === 'promote') {
      this.pieceThock(t, { pitch: 1.15, gain: 0.68, decay: 0.04 });
      this.softPing(t + 0.02, 587.33, 0.14, 0.12);
      this.softPing(t + 0.075, 880, 0.14, 0.16);
    } else if (type === 'checkmate') {
      this.pieceThock(t, { pitch: 0.9, gain: 0.78, decay: 0.05 });
      this.softPing(t + 0.03, 440, 0.16, 0.18);
      this.softPing(t + 0.12, 554.37, 0.18, 0.28);
    } else if (type === 'gameStart') {
      this.softPing(t, 440, 0.11, 0.14);
      this.softPing(t + 0.08, 554.37, 0.11, 0.18);
    } else if (type === 'gameEnd') {
      this.softPing(t, 440, 0.12, 0.16);
      this.softPing(t + 0.09, 329.63, 0.12, 0.22);
    } else if (type === 'premove') {
      this.pieceThock(t, { pitch: 1.4, gain: 0.36, crispness: 1.3, decay: 0.022 });
    } else if (type === 'premoveCancel') {
      this.pieceThock(t, { pitch: 0.75, gain: 0.3, decay: 0.025 });
    } else if (type === 'lowTime') {
      this.pieceThock(t, { pitch: 2.1, gain: 0.32, crispness: 1.8, decay: 0.015 });
    } else if (type === 'chat') {
      this.softPing(t, 659.25, 0.09, 0.08);
      this.softPing(t + 0.06, 880, 0.08, 0.11);
    } else if (type === 'uiTap') {
      this.pieceThock(t, { pitch: 1.6, gain: 0.22, crispness: 1.4, decay: 0.018 });
    } else if (type === 'error' || type === 'illegal') {
      this.pieceThock(t, { pitch: 0.58, gain: 0.48, crispness: 0.6, decay: 0.045 });
    }
  }
}

const soundEngine = new SoundEngine();

// ============================================================================
// HUMAN-LIKE BOT THINK TIME MODEL
// ============================================================================
function computeHumanThinkTimeMs({
  ply,
  legalCount,
  isCapture,
  isCheckMove,
  evalGap,
  bot,
  timeControl,
  botRemainingSec,
  pacing,
}) {
  if (pacing === 'instant') return 180;
  let baseMs = 950;
  if (legalCount <= 1) baseMs = 340;
  else if (ply < 6) baseMs = 480 + Math.random() * 520;
  else {
    const complexity = Math.min(1.8, legalCount / 26);
    const tension = evalGap < 60 ? 1.35 : evalGap > 220 ? 0.72 : 1.0;
    baseMs = (750 + complexity * 750) * tension;
    if (isCapture && evalGap > 120) baseMs *= 0.62;
    if (isCheckMove) baseMs *= 0.85;
    if (Math.random() < 0.11 && ply >= 10) baseMs *= 1.85; // occasional deep think
  }

  baseMs *= bot.thinkScale || 1;

  if (timeControl?.base) {
    const tcFactor = Math.min(1.25, Math.max(0.32, timeControl.base / 300));
    baseMs *= tcFactor;
    if (botRemainingSec != null && botRemainingSec < 20) {
      baseMs = Math.min(baseMs, 320 + Math.random() * 380);
    }
  }

  if (pacing === 'brisk') baseMs *= 0.55;

  const jitter = 0.78 + Math.random() * 0.44;
  return Math.round(Math.max(320, Math.min(6200, baseMs * jitter)));
}

// ============================================================================
// SELF-CONTAINED CHESS ENGINE WEB WORKER (ALPHA-BETA + MULTI-PV)
// ============================================================================
const WORKER_SCRIPT = `
const PVAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const PST = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
};

function parseFen(fen) {
  const parts = fen.split(' ');
  const rows = parts[0].split('/');
  const board = new Array(64).fill(null);
  for (let r = 0; r < 8; r++) {
    let c = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') c += parseInt(ch, 10);
      else {
        const color = ch === ch.toUpperCase() ? 'w' : 'b';
        board[r * 8 + c] = { type: ch.toLowerCase(), color };
        c++;
      }
    }
  }
  return {
    board,
    turn: parts[1] || 'w',
    castling: parts[2] || '-',
    ep: parts[3] === '-' ? -1 : (8 - parseInt(parts[3][1], 10)) * 8 + (parts[3].charCodeAt(0) - 97),
  };
}

function sqName(idx) {
  return String.fromCharCode(97 + (idx % 8)) + (8 - Math.floor(idx / 8));
}

function isAttacked(board, sq, byColor) {
  const r = Math.floor(sq / 8), c = sq % 8;
  const pDir = byColor === 'w' ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = r + pDir, pc = c + dc;
    if (pr >= 0 && pr < 8 && pc >= 0 && pc < 8) {
      const p = board[pr * 8 + pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }
  const kn = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  for (const [dr, dc] of kn) {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }
  const diag = [[-1,-1],[-1,1],[1,-1],[1,1]];
  for (const [dr, dc] of diag) {
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr; nc += dc;
    }
  }
  const orth = [[-1,0],[1,0],[0,-1],[0,1]];
  for (const [dr, dc] of orth) {
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr; nc += dc;
    }
  }
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[nr * 8 + nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }
  return false;
}

function makeMoveState(st, m) {
  const nb = st.board.slice();
  const piece = nb[m.from];
  nb[m.to] = m.promo ? { type: m.promo, color: piece.color } : piece;
  nb[m.from] = null;
  if (m.epCapture != null) nb[m.epCapture] = null;
  if (m.rookFrom != null) {
    nb[m.rookTo] = nb[m.rookFrom];
    nb[m.rookFrom] = null;
  }
  let castling = st.castling;
  if (piece.type === 'k') {
    castling = piece.color === 'w' ? castling.replace(/[KQ]/g, '') : castling.replace(/[kq]/g, '');
  }
  if (m.from === 63 || m.to === 63) castling = castling.replace('K', '');
  if (m.from === 56 || m.to === 56) castling = castling.replace('Q', '');
  if (m.from === 7 || m.to === 7) castling = castling.replace('k', '');
  if (m.from === 0 || m.to === 0) castling = castling.replace('q', '');
  if (!castling) castling = '-';
  let ep = -1;
  if (piece.type === 'p' && Math.abs(m.to - m.from) === 16) ep = (m.from + m.to) / 2;
  return { board: nb, turn: st.turn === 'w' ? 'b' : 'w', castling, ep };
}

function genMoves(st) {
  const moves = [];
  const us = st.turn, them = us === 'w' ? 'b' : 'w';
  for (let i = 0; i < 64; i++) {
    const p = st.board[i];
    if (!p || p.color !== us) continue;
    const r = Math.floor(i / 8), c = i % 8;
    if (p.type === 'p') {
      const dir = us === 'w' ? -1 : 1;
      const startRow = us === 'w' ? 6 : 1;
      const promoRow = us === 'w' ? 0 : 7;
      const f1 = (r + dir) * 8 + c;
      if (r + dir >= 0 && r + dir < 8 && !st.board[f1]) {
        if (r + dir === promoRow) moves.push({ from: i, to: f1, promo: 'q' });
        else {
          moves.push({ from: i, to: f1 });
          const f2 = (r + 2 * dir) * 8 + c;
          if (r === startRow && !st.board[f2]) moves.push({ from: i, to: f2 });
        }
      }
      for (const dc of [-1, 1]) {
        const nc = c + dc, nr = r + dir;
        if (nc < 0 || nc > 7 || nr < 0 || nr > 7) continue;
        const to = nr * 8 + nc;
        const target = st.board[to];
        if (target && target.color === them) {
          if (nr === promoRow) moves.push({ from: i, to, promo: 'q', cap: target.type });
          else moves.push({ from: i, to, cap: target.type });
        } else if (to === st.ep) {
          moves.push({ from: i, to, epCapture: r * 8 + nc, cap: 'p' });
        }
      }
    } else if (p.type === 'n') {
      for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const to = nr * 8 + nc, t = st.board[to];
        if (!t || t.color === them) moves.push({ from: i, to, cap: t ? t.type : null });
      }
    } else if (p.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
          const to = nr * 8 + nc, t = st.board[to];
          if (!t || t.color === them) moves.push({ from: i, to, cap: t ? t.type : null });
        }
      }
      if (us === 'w' && i === 60 && !isAttacked(st.board, 60, 'b')) {
        if (st.castling.includes('K') && !st.board[61] && !st.board[62] && !isAttacked(st.board, 61, 'b') && !isAttacked(st.board, 62, 'b')) {
          moves.push({ from: 60, to: 62, rookFrom: 63, rookTo: 61 });
        }
        if (st.castling.includes('Q') && !st.board[59] && !st.board[58] && !st.board[57] && !isAttacked(st.board, 59, 'b') && !isAttacked(st.board, 58, 'b')) {
          moves.push({ from: 60, to: 58, rookFrom: 56, rookTo: 59 });
        }
      }
      if (us === 'b' && i === 4 && !isAttacked(st.board, 4, 'w')) {
        if (st.castling.includes('k') && !st.board[5] && !st.board[6] && !isAttacked(st.board, 5, 'w') && !isAttacked(st.board, 6, 'w')) {
          moves.push({ from: 4, to: 6, rookFrom: 7, rookTo: 5 });
        }
        if (st.castling.includes('q') && !st.board[3] && !st.board[2] && !st.board[1] && !isAttacked(st.board, 3, 'w') && !isAttacked(st.board, 2, 'w')) {
          moves.push({ from: 4, to: 2, rookFrom: 0, rookTo: 3 });
        }
      }
    } else {
      const dirs = p.type === 'b' ? [[-1,-1],[-1,1],[1,-1],[1,1]] : p.type === 'r' ? [[-1,0],[1,0],[0,-1],[0,1]] : [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc, t = st.board[to];
          if (!t) moves.push({ from: i, to });
          else {
            if (t.color === them) moves.push({ from: i, to, cap: t.type });
            break;
          }
          nr += dr; nc += dc;
        }
      }
    }
  }
  const legal = [];
  for (const m of moves) {
    const next = makeMoveState(st, m);
    let kSq = -1;
    for (let j = 0; j < 64; j++) {
      const p = next.board[j];
      if (p && p.color === us && p.type === 'k') { kSq = j; break; }
    }
    if (kSq !== -1 && !isAttacked(next.board, kSq, them)) legal.push(m);
  }
  legal.sort((a, b) => ((b.cap ? PVAL[b.cap] : 0) + (b.promo ? 800 : 0)) - ((a.cap ? PVAL[a.cap] : 0) + (a.promo ? 800 : 0)));
  return legal;
}

function evaluate(st) {
  let score = 0;
  for (let i = 0; i < 64; i++) {
    const p = st.board[i];
    if (!p) continue;
    const pstIdx = p.color === 'w' ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8);
    const val = PVAL[p.type] + (PST[p.type][pstIdx] || 0);
    score += p.color === 'w' ? val : -val;
  }
  return st.turn === 'w' ? score : -score;
}

const TT = new Map();
let searchNodes = 0;
let searchDeadline = 0;
let searchAborted = false;

function stateKey(st) {
  let s = st.turn + st.castling + st.ep + '|';
  for (let i = 0; i < 64; i++) {
    const p = st.board[i];
    s += p ? (p.color === 'w' ? p.type.toUpperCase() : p.type) : '.';
  }
  return s;
}

function moveUci(m) {
  return sqName(m.from) + sqName(m.to) + (m.promo || '');
}

function quiesce(st, alpha, beta, qDepth) {
  if ((++searchNodes & 511) === 0 && performance.now() > searchDeadline) {
    searchAborted = true;
    return evaluate(st);
  }
  const standPat = evaluate(st);
  if (qDepth <= 0) return standPat;
  if (standPat >= beta) return beta;
  if (alpha < standPat) alpha = standPat;

  const moves = genMoves(st);
  for (const m of moves) {
    if (!m.cap && !m.promo) continue;
    const score = -quiesce(makeMoveState(st, m), -beta, -alpha, qDepth - 1);
    if (searchAborted) return alpha;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(st, depth, alpha, beta) {
  if ((++searchNodes & 511) === 0 && performance.now() > searchDeadline) {
    searchAborted = true;
    return evaluate(st);
  }
  const origAlpha = alpha;
  const key = stateKey(st);
  const ttHit = TT.get(key);
  if (ttHit && ttHit.depth >= depth) {
    if (ttHit.flag === 0) return ttHit.val;
    if (ttHit.flag === -1 && ttHit.val > alpha) alpha = ttHit.val;
    else if (ttHit.flag === 1 && ttHit.val < beta) beta = ttHit.val;
    if (alpha >= beta) return ttHit.val;
  }

  const moves = genMoves(st);
  if (moves.length === 0) {
    let kSq = -1;
    const them = st.turn === 'w' ? 'b' : 'w';
    for (let j = 0; j < 64; j++) {
      const p = st.board[j];
      if (p && p.color === st.turn && p.type === 'k') { kSq = j; break; }
    }
    if (kSq !== -1 && isAttacked(st.board, kSq, them)) return -19000 - depth * 10;
    return 0;
  }
  if (depth <= 0) return quiesce(st, alpha, beta, 5);

  if (ttHit && ttHit.bestUci) {
    const idx = moves.findIndex((m) => moveUci(m) === ttHit.bestUci);
    if (idx > 0) {
      const tmp = moves[0];
      moves[0] = moves[idx];
      moves[idx] = tmp;
    }
  }

  let best = -Infinity;
  let bestUci = moveUci(moves[0]);
  for (const m of moves) {
    const val = -negamax(makeMoveState(st, m), depth - 1, -beta, -alpha);
    if (searchAborted) return best > -Infinity ? best : alpha;
    if (val > best) {
      best = val;
      bestUci = moveUci(m);
    }
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
  }

  if (TT.size > 25000) TT.clear();
  const flag = best <= origAlpha ? 1 : best >= beta ? -1 : 0;
  TT.set(key, { depth, flag, val: best, bestUci });
  return best;
}

function extractPv(st, firstMove, maxPlies) {
  const pv = [moveUci(firstMove)];
  let cur = makeMoveState(st, firstMove);
  const seen = new Set();
  for (let ply = 0; ply < maxPlies; ply++) {
    const key = stateKey(cur);
    if (seen.has(key)) break;
    seen.add(key);
    const hit = TT.get(key);
    const nm = genMoves(cur);
    if (!nm.length) break;
    let nextMove = hit && hit.bestUci ? nm.find((m) => moveUci(m) === hit.bestUci) : null;
    if (!nextMove) {
      let bestS = -Infinity;
      for (const cand of nm.slice(0, 10)) {
        const sc = -evaluate(makeMoveState(cur, cand));
        if (sc > bestS) { bestS = sc; nextMove = cand; }
      }
    }
    if (!nextMove) break;
    pv.push(moveUci(nextMove));
    cur = makeMoveState(cur, nextMove);
  }
  return pv;
}

function searchRoot(fen, targetDepth, randomness, topN) {
  const st = parseFen(fen);
  const moves = genMoves(st);
  if (moves.length === 0) return { bestMove: null, score: 0, lines: [], legalCount: 0, evalGap: 0 };

  searchNodes = 0;
  searchAborted = false;
  const timeBudget = randomness > 0 ? 850 : 1100;
  searchDeadline = performance.now() + timeBudget;

  let lastCompleted = null;
  const maxD = Math.max(1, targetDepth || 2);
  for (let d = 1; d <= maxD; d++) {
    const iterScored = [];
    for (const m of moves) {
      const next = makeMoveState(st, m);
      const score = -negamax(next, Math.max(0, d - 1), -30000, 30000);
      if (searchAborted) break;
      iterScored.push({ m, uci: moveUci(m), score, isCapture: Boolean(m.cap) });
    }
    if (!searchAborted && iterScored.length === moves.length) {
      iterScored.sort((a, b) => b.score - a.score);
      lastCompleted = iterScored;
      if (Math.abs(iterScored[0].score) > 18000) break;
    } else {
      break;
    }
  }

  const scored = lastCompleted || moves.map((m) => ({
    m,
    uci: moveUci(m),
    score: -evaluate(makeMoveState(st, m)),
    isCapture: Boolean(m.cap),
  })).sort((a, b) => b.score - a.score);

  let chosen = scored[0];
  if (randomness > 0 && scored.length > 1 && Math.random() < randomness) {
    const pool = scored.slice(0, Math.min(scored.length, randomness > 0.5 ? 6 : 3));
    chosen = pool[Math.floor(Math.random() * pool.length)];
  }
  const whiteSign = st.turn === 'w' ? 1 : -1;
  const evalGap = scored.length > 1 ? Math.abs(scored[0].score - scored[1].score) : 999;

  const lines = scored.slice(0, topN || 3).map((item, idx) => ({
    multipv: idx + 1,
    scoreWhite: item.score * whiteSign,
    pv: extractPv(st, item.m, 4),
  }));

  return {
    bestMove: chosen.uci,
    scoreWhite: scored[0].score * whiteSign,
    lines,
    legalCount: moves.length,
    evalGap,
    isCapture: chosen.isCapture,
  };
}

self.onmessage = (e) => {
  const { type, requestId, gameSessionId, fen, depth, randomness, topN } = e.data;
  try {
    if (type === 'bestmove' || type === 'eval' || type === 'multipv') {
      const res = searchRoot(fen, depth || 2, type === 'bestmove' ? (randomness || 0) : 0, topN || 3);
      self.postMessage({ type, requestId, gameSessionId, ...res });
    }
  } catch (err) {
    self.postMessage({ type: 'error', requestId, gameSessionId, message: String(err) });
  }
};
`;

function createEngineWorker() {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  try {
    const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
    return new Worker(URL.createObjectURL(blob));
  } catch {
    return null;
  }
}

function createStockfishHybridWorker(onBackendChange) {
  const fallback = createEngineWorker();
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return fallback;

  let sf = null;
  let sfReady = false;
  let useSf = true;
  let currentReq = null;
  let fallbackTimer = null;
  const listeners = new Set();
  const queue = [];

  const emit = (payload) => {
    listeners.forEach((fn) => {
      try { fn({ data: payload }); } catch {}
    });
  };

  if (fallback) {
    fallback.addEventListener('message', (e) => {
      if (!currentReq || e.data?.requestId !== currentReq.requestId) {
        emit({ ...e.data, engine: 'builtin' });
        return;
      }
      clearTimeout(fallbackTimer);
      currentReq = null;
      emit({ ...e.data, engine: 'builtin' });
      processQueue();
    });
  }

  const processQueue = () => {
    if (currentReq || queue.length === 0) return;
    const next = queue.shift();
    dispatch(next);
  };

  const dispatch = (msg) => {
    if (!sf || !sfReady || !useSf) {
      if (fallback) {
        currentReq = msg;
        fallback.postMessage(msg);
      }
      return;
    }

    currentReq = {
      ...msg,
      linesMap: new Map(),
      turn: (msg.fen || '').split(' ')[1] || 'w',
    };

    const topN = Math.max(1, Math.min(3, msg.topN || 1));
    const isBot = msg.type === 'bestmove';
    const elo = msg.elo || 2000;
    const skill = isBot
      ? Math.max(0, Math.min(20, Math.round(((elo - 400) / 2150) * 20)))
      : 20;
    const sfDepth = isBot
      ? Math.max(2, Math.min(12, 2 + Math.round(((elo - 400) / 2150) * 10)))
      : Math.max(6, Math.min(12, (msg.depth || 2) * 3 + 2));

    clearTimeout(fallbackTimer);
    fallbackTimer = setTimeout(() => {
      if (!currentReq || currentReq.requestId !== msg.requestId) return;
      try { sf.postMessage('stop'); } catch {}
      if (fallback) fallback.postMessage(msg);
    }, 3500);

    try {
      sf.postMessage('stop');
      sf.postMessage(`setoption name MultiPV value ${topN}`);
      sf.postMessage(`setoption name Skill Level value ${skill}`);
      sf.postMessage(`position fen ${msg.fen}`);
      sf.postMessage(`go depth ${sfDepth}`);
    } catch {
      clearTimeout(fallbackTimer);
      if (fallback) fallback.postMessage(msg);
    }
  };

  try {
    const sfBoot = "try{importScripts('https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js');}catch(e){self.postMessage('SF_LOAD_ERROR');}";
    const sfBlob = new Blob([sfBoot], { type: 'application/javascript' });
    sf = new Worker(URL.createObjectURL(sfBlob));
    sf.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : '';
      if (!line) return;
      if (line === 'SF_LOAD_ERROR') {
        sfReady = false;
        onBackendChange?.('builtin');
        try { sf.terminate(); } catch {}
        sf = null;
        return;
      }
      if (line === 'uciok') {
        sfReady = true;
        onBackendChange?.('stockfish');
        return;
      }
      if (!currentReq) return;

      if (line.startsWith('info ') && line.includes(' pv ')) {
        const mpvMatch = line.match(/\bmultipv (\d+)/);
        const pvIdx = mpvMatch ? parseInt(mpvMatch[1], 10) : 1;
        const cpMatch = line.match(/\bscore cp (-?\d+)/);
        const mateMatch = line.match(/\bscore mate (-?\d+)/);
        const pvMatch = line.match(/\bpv (.+)$/);
        if (pvMatch && (cpMatch || mateMatch)) {
          let cp = cpMatch ? parseInt(cpMatch[1], 10) : (parseInt(mateMatch[1], 10) > 0 ? 9000 : -9000);
          const scoreWhite = currentReq.turn === 'w' ? cp : -cp;
          const pv = pvMatch[1].trim().split(/\s+/).slice(0, 6);
          currentReq.linesMap.set(pvIdx, { scoreWhite, pv });
        }
      } else if (line.startsWith('bestmove ')) {
        clearTimeout(fallbackTimer);
        const req = currentReq;
        currentReq = null;
        const parts = line.split(/\s+/);
        const bestMove = parts[1] && parts[1] !== '(none)' ? parts[1] : '';
        const sortedLines = Array.from(req.linesMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([, v]) => v);
        const primaryScore = sortedLines[0]?.scoreWhite ?? 0;
        const evalGap = sortedLines.length >= 2
          ? Math.abs((sortedLines[0]?.scoreWhite ?? 0) - (sortedLines[1]?.scoreWhite ?? 0))
          : 40;
        emit({
          type: req.type,
          requestId: req.requestId,
          gameSessionId: req.gameSessionId,
          bestMove: bestMove || sortedLines[0]?.pv?.[0] || '',
          scoreWhite: primaryScore,
          lines: sortedLines,
          legalCount: 20,
          isCapture: false,
          evalGap,
          engine: 'stockfish',
        });
        processQueue();
      }
    };
    sf.onerror = () => {
      sfReady = false;
      onBackendChange?.('builtin');
    };
    sf.postMessage('uci');
  } catch {
    onBackendChange?.('builtin');
  }

  return {
    postMessage: (msg) => {
      if (msg?.type === 'setUseStockfish') {
        useSf = Boolean(msg.value);
        onBackendChange?.(useSf && sfReady ? 'stockfish' : 'builtin');
        return;
      }
      if (queue.length > 2) queue.shift();
      queue.push(msg);
      processQueue();
    },
    addEventListener: (ev, fn) => { if (ev === 'message') listeners.add(fn); },
    removeEventListener: (ev, fn) => { if (ev === 'message') listeners.delete(fn); },
    terminate: () => {
      clearTimeout(fallbackTimer);
      try { sf?.terminate(); } catch {}
      try { fallback?.terminate(); } catch {}
    },
  };
}

// ============================================================================
// DETERMINISTIC PERSISTENT-ID PIECE TRACKING (GUARANTEED 60FPS GLIDE)
// ============================================================================
function buildTrackedPieces(startFen, historyMoves) {
  let c;
  try {
    c = new Chess(startFen || undefined);
  } catch {
    c = new Chess();
  }
  const idMap = new Map();
  let nextUid = 1;
  const initBoard = c.board();
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      const p = initBoard[r][col];
      if (p) {
        const sq = `${String.fromCharCode(97 + col)}${8 - r}`;
        idMap.set(sq, { id: `pc_${nextUid++}`, type: p.type, color: p.color });
      }
    }
  }

  let lastCaptured = null;
  for (let i = 0; i < historyMoves.length; i++) {
    const mvInput = historyMoves[i];
    let mv = null;
    try {
      mv = c.move(typeof mvInput === 'string' ? mvInput : { from: mvInput.from, to: mvInput.to, promotion: mvInput.promotion });
    } catch {
      break;
    }
    if (!mv) break;
    const moving = idMap.get(mv.from) || { id: `pc_${nextUid++}`, type: mv.piece, color: mv.color };
    idMap.delete(mv.from);

    let capturedSq = mv.to;
    if (mv.flags && mv.flags.includes('e')) {
      capturedSq = `${mv.to[0]}${mv.from[1]}`;
    }
    const capObj = idMap.get(capturedSq);
    if (capObj && i === historyMoves.length - 1) {
      lastCaptured = { ...capObj, square: capturedSq };
    }
    if (capturedSq !== mv.to) idMap.delete(capturedSq);

    idMap.set(mv.to, {
      id: moving.id,
      type: mv.promotion || moving.type,
      color: moving.color,
    });

    // Castling rook tracking so King & Rook glide simultaneously
    if (mv.flags && mv.flags.includes('k')) {
      const rank = mv.color === 'w' ? '1' : '8';
      const rook = idMap.get(`h${rank}`);
      if (rook) {
        idMap.delete(`h${rank}`);
        idMap.set(`f${rank}`, rook);
      }
    } else if (mv.flags && mv.flags.includes('q')) {
      const rank = mv.color === 'w' ? '1' : '8';
      const rook = idMap.get(`a${rank}`);
      if (rook) {
        idMap.delete(`a${rank}`);
        idMap.set(`d${rank}`, rook);
      }
    }
  }

  const pieces = [];
  idMap.forEach((val, square) => {
    pieces.push({ ...val, square });
  });
  pieces.sort((a, b) => (parseInt(a.id.slice(3), 10) || 0) - (parseInt(b.id.slice(3), 10) || 0));
  return { pieces, chessAtPly: c, lastCaptured };
}

// ============================================================================
// SVG CHESS PIECES (NEO, CLASSIC STAUNTON, MINIMALIST) + CANVAS EXPORT HELPER
// ============================================================================
const CBURNETT_PIECES = {
  "wK": "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.63V6M20 8h5\"/><path fill=\"#fff\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#fff\" d=\"M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g>",
  "wQ": "<g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path d=\"M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0m16.5-4.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0\"/><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" d=\"M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0\"/></g>",
  "wR": "<g fill=\"#fff\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3-3v-4h21v4zm-1-22V9h4v2h5V9h5v2h5V9h4v5\"/><path d=\"m34 14-3 3H14l-3-3\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M31 17v12.5H14V17\"/><path d=\"m31 29.5 1.5 2.5h-20l1.5-2.5\"/><path fill=\"none\" stroke-linejoin=\"miter\" d=\"M11 14h23\"/></g>",
  "wB": "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#fff\" stroke-linecap=\"butt\"><path d=\"M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g>",
  "wN": "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#fff\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#fff\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3\"/><path fill=\"#000\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5\"/></g>",
  "wP": "<path fill=\"#fff\" stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z\"/>",
  "bK": "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linejoin=\"miter\" d=\"M22.5 11.6V6\"/><path fill=\"#000\" stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5\"/><path fill=\"#000\" d=\"M11.5 37a22.3 22.3 0 0 0 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10z\"/><path stroke-linejoin=\"miter\" d=\"M20 8h5\"/><path stroke=\"#ececec\" d=\"M32 29.5s8.5-4 6-9.7C34.1 14 25 18 22.5 24.6v2.1-2.1C20 18 9.9 14 7 19.9c-2.5 5.6 4.8 9 4.8 9\"/><path stroke=\"#ececec\" d=\"M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0\"/></g>",
  "bQ": "<g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g stroke=\"none\"><circle cx=\"6\" cy=\"12\" r=\"2.75\"/><circle cx=\"14\" cy=\"9\" r=\"2.75\"/><circle cx=\"22.5\" cy=\"8\" r=\"2.75\"/><circle cx=\"31\" cy=\"9\" r=\"2.75\"/><circle cx=\"39\" cy=\"12\" r=\"2.75\"/></g><path stroke-linecap=\"butt\" d=\"M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5z\"/><path stroke-linecap=\"butt\" d=\"M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z\"/><path fill=\"none\" stroke-linecap=\"butt\" d=\"M11 38.5a35 35 1 0 0 23 0\"/><path fill=\"none\" stroke=\"#ececec\" d=\"M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0m-23 3a35 35 1 0 0 24 0\"/></g>",
  "bR": "<g fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path stroke-linecap=\"butt\" d=\"M9 39h27v-3H9zm3.5-7 1.5-2.5h17l1.5 2.5zm-.5 4v-4h21v4z\"/><path stroke-linecap=\"butt\" stroke-linejoin=\"miter\" d=\"M14 29.5v-13h17v13z\"/><path stroke-linecap=\"butt\" d=\"M14 16.5 11 14h23l-3 2.5zM11 14V9h4v2h5V9h5v2h5V9h4v5z\"/><path fill=\"none\" stroke=\"#ececec\" stroke-linejoin=\"miter\" stroke-width=\"1\" d=\"M12 35.5h21m-20-4h19m-18-2h17m-17-13h17M11 14h23\"/></g>",
  "bB": "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><g fill=\"#000\" stroke-linecap=\"butt\"><path d=\"M9 36c3.4-1 10.1.4 13.5-2 3.4 2.4 10.1 1 13.5 2 0 0 1.6.5 3 2-.7 1-1.6 1-3 .5-3.4-1-10.1.5-13.5-1-3.4 1.5-10.1 0-13.5 1-1.4.5-2.3.5-3-.5 1.4-2 3-2 3-2z\"/><path d=\"M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z\"/><path d=\"M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z\"/></g><path stroke=\"#ececec\" stroke-linejoin=\"miter\" d=\"M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5\"/></g>",
  "bN": "<g fill=\"none\" fill-rule=\"evenodd\" stroke=\"#000\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.5\"><path fill=\"#000\" d=\"M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21\"/><path fill=\"#000\" d=\"M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-2 2.5-3c1 0 1 3 1 3\"/><path fill=\"#ececec\" stroke=\"#ececec\" d=\"M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0m5.43-9.75a.5 1.5 30 1 1-.86-.5.5 1.5 30 1 1 .86.5\"/><path fill=\"#ececec\" stroke=\"none\" d=\"m24.55 10.4-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34s-5.79-6.64-9.19-7.16z\"/></g>",
  "bP": "<path stroke=\"#000\" stroke-linecap=\"round\" stroke-width=\"1.5\" d=\"M22.5 9a4 4 0 0 0-3.22 6.38 6.48 6.48 0 0 0-.87 10.65c-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47a6.46 6.46 0 0 0-.87-10.65A4.01 4.01 0 0 0 22.5 9z\"/>"
};

function getPieceSvgMarkup(type, color, pieceSetId = 'neo') {
  const key = (color === 'w' ? 'w' : 'b') + type.toUpperCase();
  const inner = CBURNETT_PIECES[key] || '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2.5 2.5 40 40">${inner}</svg>`;
}

const ChessPieceSvg = React.memo(function ChessPieceSvg({ type, color, pieceSetId = 'neo', className = 'w-full h-full' }) {
  const markup = useMemo(() => getPieceSvgMarkup(type, color, pieceSetId), [type, color, pieceSetId]);
  return <div className={className} style={{ pointerEvents: 'none', userSelect: 'none' }} dangerouslySetInnerHTML={{ __html: markup }} />;
});

const FLAG_OPTIONS = [
  { code: 'BD', name: 'Bangladesh' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'DE', name: 'Germany' },
  { code: 'PL', name: 'Poland' },
  { code: 'NO', name: 'Norway' },
  { code: 'IN', name: 'India' },
  { code: 'FR', name: 'France' },
  { code: 'ES', name: 'Spain' },
  { code: 'BR', name: 'Brazil' },
  { code: 'JP', name: 'Japan' },
];

function CountryFlag({ code, className = 'w-[18px] h-[13px]' }) {
  const c = (code || '').toUpperCase();
  if (!c) return null;
  const renderSvg = () => {
    switch (c) {
      case 'BD':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="16" fill="#006A4E" />
            <circle cx="10.8" cy="8" r="4.6" fill="#F42A41" />
          </svg>
        );
      case 'US':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="16" fill="#B22234" />
            <path d="M0 2.3H24M0 4.8H24M0 7.3H24M0 9.8H24M0 12.3H24M0 14.8H24" stroke="#FFFFFF" strokeWidth="1.2" />
            <rect width="10.5" height="8.5" fill="#3C3B6E" />
            <circle cx="2.5" cy="2.2" r="0.6" fill="#FFFFFF" />
            <circle cx="5.2" cy="2.2" r="0.6" fill="#FFFFFF" />
            <circle cx="7.9" cy="2.2" r="0.6" fill="#FFFFFF" />
            <circle cx="3.8" cy="4.2" r="0.6" fill="#FFFFFF" />
            <circle cx="6.6" cy="4.2" r="0.6" fill="#FFFFFF" />
            <circle cx="2.5" cy="6.2" r="0.6" fill="#FFFFFF" />
            <circle cx="5.2" cy="6.2" r="0.6" fill="#FFFFFF" />
            <circle cx="7.9" cy="6.2" r="0.6" fill="#FFFFFF" />
          </svg>
        );
      case 'CA':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="6" height="16" fill="#D80621" />
            <rect x="6" width="12" height="16" fill="#FFFFFF" />
            <rect x="18" width="6" height="16" fill="#D80621" />
            <path d="M12 3.2L13 6L15.4 5.4L14.3 7.8L15.8 8.9L12.6 9.6L12.4 12.6H11.6L11.4 9.6L8.2 8.9L9.7 7.8L8.6 5.4L11 6Z" fill="#D80621" />
          </svg>
        );
      case 'GB':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="16" fill="#012169" />
            <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="2.8" />
            <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.4" />
            <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.4" />
            <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.4" />
          </svg>
        );
      case 'DE':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="5.34" fill="#111111" />
            <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
            <rect y="10.66" width="24" height="5.34" fill="#FFCE00" />
          </svg>
        );
      case 'PL':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="8" fill="#FFFFFF" />
            <rect y="8" width="24" height="8" fill="#DC143C" />
          </svg>
        );
      case 'NO':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="16" fill="#BA0C2F" />
            <path d="M8.5 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4" />
            <path d="M8.5 0V16M0 8H24" stroke="#00205B" strokeWidth="2" />
          </svg>
        );
      case 'IN':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="5.34" fill="#FF9933" />
            <rect y="5.33" width="24" height="5.34" fill="#FFFFFF" />
            <rect y="10.66" width="24" height="5.34" fill="#138808" />
            <circle cx="12" cy="8" r="1.9" stroke="#000080" strokeWidth="0.7" fill="none" />
          </svg>
        );
      case 'FR':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="8" height="16" fill="#0055A4" />
            <rect x="8" width="8" height="16" fill="#FFFFFF" />
            <rect x="16" width="8" height="16" fill="#EF4135" />
          </svg>
        );
      case 'ES':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="4" fill="#AA151B" />
            <rect y="4" width="24" height="8" fill="#F1BF00" />
            <rect y="12" width="24" height="4" fill="#AA151B" />
          </svg>
        );
      case 'BR':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="16" fill="#009C3B" />
            <polygon points="12,2 21,8 12,14 3,8" fill="#FFDF00" />
            <circle cx="12" cy="8" r="3" fill="#002776" />
          </svg>
        );
      case 'JP':
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="16" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="4.2" fill="#BC002D" />
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 24 16" className="w-full h-full">
            <rect width="24" height="16" fill="#243452" />
            <circle cx="12" cy="8" r="4.5" stroke="#FFFFFF" strokeWidth="1.2" fill="none" />
            <path d="M7.5 8H16.5M12 3.5V12.5" stroke="#FFFFFF" strokeWidth="1" />
          </svg>
        );
    }
  };
  return (
    <span
      title={FLAG_OPTIONS.find((f) => f.code === c)?.name || c}
      aria-label={FLAG_OPTIONS.find((f) => f.code === c)?.name || c}
      className={`inline-flex overflow-hidden rounded-[2px] border border-white/20 shrink-0 align-middle ${className}`}
    >
      {renderSvg()}
    </span>
  );
}

function PieceCrestAvatar({ piece = 'n', elo, avatar, name }) {
  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    setImgError(false);
  }, [avatar]);
  const bg = '#172135';
  return (
    <div
      className="w-9 h-9 rounded-md overflow-hidden flex items-center justify-center border border-[#2D4063] shrink-0"
      style={{ backgroundColor: bg }}
    >
      {avatar && !imgError ? (
        <img
          src={avatar}
          alt={name || 'Bot'}
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <VeritasEmblem name="player" className="w-full h-full" />
      )}
    </div>
  );
}

// ============================================================================
// TACTILE TAP BUTTON & MATTE CONTROLS (ZERO AI LOOK)
// ============================================================================
function PageLink({ to, href, onClick, className = '', ariaLabel, title, children }) {
  const targetHref = href || TAB_ROUTES[to] || '/';
  return (
    <a
      href={targetHref}
      title={title}
      aria-label={ariaLabel}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onClick?.(e);
      }}
      className={`cursor-pointer select-none transition-transform duration-100 active:opacity-80 ${className}`}
    >
      {children}
    </a>
  );
}

function TapButton({ children, onClick, className = '', disabled = false, title, ariaLabel, type = 'button', style }) {
  const [ripples, setRipples] = useState([]);
  const handleClick = (e) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-3), { id, x, y }]);
    setTimeout(() => setRipples((prev) => prev.filter((r) => r.id !== id)), 420);
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      onClick={handleClick}
      style={style}
      className={`relative overflow-hidden select-none active:opacity-80 transition-transform duration-100 ${disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      {children}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="pointer-events-none absolute rounded-full bg-white/20 animate-tap-ripple"
          style={{ left: r.x - 24, top: r.y - 24, width: 48, height: 48 }}
        />
      ))}
    </button>
  );
}

function MatteToggle({ label, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-[15px] text-white/90">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${checked ? 'bg-white' : 'bg-[#243452]'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform duration-200 ease-out ${checked ? 'translate-x-5 bg-[#111928]' : 'translate-x-0 bg-white'}`}
        />
      </button>
    </div>
  );
}

function DrawerAccordion({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-white/[0.08]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between py-3 px-1 text-left text-[15px] font-semibold text-white hover:text-white transition-colors"
      >
        <span>{title}</span>
        <ChevronDown className={`w-4 h-4 text-[#8F9EB5] transition-transform duration-300 ease-out ${open ? 'rotate-180' : ''}`} />
      </button>
      <div
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="pb-3 px-1">{children}</div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN CHESS CONTEXT & STATE ENGINE
// ============================================================================
const ChessContext = createContext(null);

const TAB_ROUTES = {
  home: '/',
  play: '/play',
  puzzles: '/puzzles',
  analyze: '/analyze',
  history: '/history',
  stats: '/stats',
};

const TAB_TITLES = {
  home: 'VERITAS',
  play: 'VERITAS · Play',
  puzzles: 'VERITAS · Puzzles',
  analyze: 'VERITAS · Analyze',
  history: 'VERITAS · History',
  stats: 'VERITAS · Stats',
};

function parseLocation() {
  try {
    const q = new URLSearchParams(window.location.search).get('join');
    if (q && q.trim()) return { tab: 'play', playSub: 'online' };
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    const parts = path.split('/').filter(Boolean);
    const root = parts[0] || '';
    const sub = parts[1] || '';
    if (!root) return { tab: 'home' };
    if (root === 'play') {
      const validPlay = ['bot', 'local', 'online', 'coach', 'tournament'];
      return { tab: 'play', playSub: validPlay.includes(sub) ? sub : undefined };
    }
    if (root === 'puzzles') {
      const validPuzzles = ['standard', 'rush', 'coords', 'solo', 'endgame'];
      return { tab: 'puzzles', puzzleSub: validPuzzles.includes(sub) ? sub : undefined };
    }
    if (root === 'analyze') {
      const validAnalyze = ['analysis', 'review', 'editor', 'openings'];
      return { tab: 'analyze', analyzeSub: validAnalyze.includes(sub) ? sub : undefined };
    }
    if (root === 'history') return { tab: 'history' };
    if (root === 'stats') return { tab: 'stats' };
    return { tab: 'home' };
  } catch {
    return { tab: 'home' };
  }
}

function getTabFromLocation() {
  return parseLocation().tab;
}

function ChessProvider({ children }) {
  // Persisted Settings
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('chess_settings_v5');
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem('chess_settings_v5', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Unlock Web Audio on first user gesture (required for mobile browsers)
  useEffect(() => {
    const onGesture = () => soundEngine.unlock();
    window.addEventListener('pointerdown', onGesture, { passive: true });
    window.addEventListener('keydown', onGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }, []);

  useEffect(() => {
    soundEngine.configure({
      enabled: settings.soundEnabled,
      volume: settings.soundVolume,
      theme: settings.soundTheme,
      hapticsEnabled: settings.hapticsEnabled,
    });
  }, [settings.soundEnabled, settings.soundVolume, settings.soundTheme, settings.hapticsEnabled]);

  // Mobile Screen Wake Lock (keeps screen awake during games/puzzles)
  const wakeLockRef = useRef(null);
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let cancelled = false;
    const requestLock = async () => {
      if (!settings.wakeLockEnabled || document.visibilityState !== 'visible') return;
      try {
        const sentinel = await navigator.wakeLock.request('screen');
        if (cancelled) {
          sentinel.release().catch(() => {});
          return;
        }
        wakeLockRef.current = sentinel;
      } catch {}
    };
    const releaseLock = () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
    if (settings.wakeLockEnabled) {
      requestLock();
    } else {
      releaseLock();
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && settings.wakeLockEnabled) requestLock();
      else releaseLock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      releaseLock();
    };
  }, [settings.wakeLockEnabled]);


  // Persisted Ratings & Game History
  const [ratings, setRatings] = useState(() => {
    try {
      const saved = localStorage.getItem('chess_ratings_v5');
      return saved ? { ...DEFAULT_RATINGS, ...JSON.parse(saved) } : DEFAULT_RATINGS;
    } catch {
      return DEFAULT_RATINGS;
    }
  });

  const [activityDays, setActivityDays] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('chess_activity_days_v1') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const markTodayActive = useCallback(() => {
    const today = getLocalDateKey();
    setActivityDays((prev) => {
      if (prev.includes(today)) return prev;
      const next = [...prev, today].slice(-60);
      try { localStorage.setItem('chess_activity_days_v1', JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const [savedGames, setSavedGames] = useState(() => {
    try {
      const saved = localStorage.getItem('chess_history_v5');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [coordActive, setCoordActive] = useState(false);
  const [coordFinished, setCoordFinished] = useState(false);
  const [coordTime, setCoordTime] = useState(30);
  const [coordTarget, setCoordTarget] = useState('e4');
  const [coordScore, setCoordScore] = useState(0);
  const [coordAttempts, setCoordAttempts] = useState(0);
  const [coordStreak, setCoordStreak] = useState(0);
  const [coordHideLabels, setCoordHideLabels] = useState(false);
  const [coordFlash, setCoordFlash] = useState(null);
  const [savedPositions, setSavedPositions] = useState(() => {
    try {
      const raw = localStorage.getItem('chess_bookmarks_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [coordBest, setCoordBest] = useState(() => {
    try {
      return parseInt(localStorage.getItem('chess_coord_best_v1') || '0', 10) || 0;
    } catch {
      return 0;
    }
  });
  const [rushBests, setRushBests] = useState(() => {
    try {
      const saved = localStorage.getItem('chess_rush_bests_v5');
      return saved ? JSON.parse(saved) : { timed: 0, survival: 0 };
    } catch {
      return { timed: 0, survival: 0 };
    }
  });

  // Navigation & Shell UI
  const initialJoinCode = useMemo(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('join');
      return q ? q.trim().toUpperCase().slice(0, 16) : '';
    } catch { return ''; }
  }, []);
  const initialWatchMode = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('watch') === '1';
    } catch { return false; }
  }, []);
  const [activeTab, setActiveTab] = useState(() => parseLocation().tab); // home | play | puzzles | analyze | history | stats
  const [playSubTab, setPlaySubTab] = useState(() => (initialJoinCode ? 'online' : parseLocation().playSub || 'bot')); // bot | local | online | tournament
  const [analyzeSubTab, setAnalyzeSubTab] = useState(() => parseLocation().analyzeSub || 'analysis'); // analysis | review | editor | openings
  const [puzzleSubTab, setPuzzleSubTab] = useState(() => parseLocation().puzzleSub || 'standard'); // standard | rush | coords | solo | endgame
  const isPopNavRef = useRef(false);
  const prevTabRef = useRef(activeTab);

  useEffect(() => {
    const onPopState = () => {
      isPopNavRef.current = true;
      const loc = parseLocation();
      setActiveTab(loc.tab);
      if (loc.playSub) setPlaySubTab(loc.playSub);
      if (loc.puzzleSub) setPuzzleSubTab(loc.puzzleSub);
      if (loc.analyzeSub) setAnalyzeSubTab(loc.analyzeSub);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = TAB_TITLES[activeTab] || 'VERITAS';
    if (prevTabRef.current !== activeTab) {
      prevTabRef.current = activeTab;
      try {
        window.scrollTo({ top: 0, behavior: 'instant' });
      } catch {
        try { window.scrollTo(0, 0); } catch {}
      }
    }
    let targetPath = TAB_ROUTES[activeTab] || '/';
    if (activeTab === 'play' && playSubTab !== 'bot') targetPath = `/play/${playSubTab}`;
    else if (activeTab === 'puzzles' && puzzleSubTab !== 'standard') targetPath = `/puzzles/${puzzleSubTab}`;
    else if (activeTab === 'analyze' && analyzeSubTab !== 'analysis') targetPath = `/analyze/${analyzeSubTab}`;
    if (isPopNavRef.current) {
      isPopNavRef.current = false;
      return;
    }
    try {
      const curPath = window.location.pathname.replace(/\/+$/, '') || '/';
      if (curPath !== targetPath) {
        const search = activeTab === 'play' ? window.location.search : '';
        window.history.pushState({ tab: activeTab }, '', `${targetPath}${search}`);
      }
    } catch {}
  }, [activeTab, playSubTab, puzzleSubTab, analyzeSubTab]);
  const [libraryMode, setLibraryMode] = useState('openings'); // openings | masters | lessons
  const [activeLessonId, setActiveLessonId] = useState(LESSONS[0].id);
  const [lessonStepIdx, setLessonStepIdx] = useState(0);
  const [lessonFeedback, setLessonFeedback] = useState(null);
  const [lessonsDone, setLessonsDone] = useState(() => {
    try {
      const p = JSON.parse(localStorage.getItem('chess_lessons_done_v1') || '[]');
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  });
  const [soloIdx, setSoloIdx] = useState(0);
  const [soloPieces, setSoloPieces] = useState(() => SOLO_PUZZLES[0].pieces.map((p) => ({ ...p, color: 'w', captures: 0 })));
  const [soloHistory, setSoloHistory] = useState([]);
  const [soloSolvedIds, setSoloSolvedIds] = useState(() => {
    try {
      const p = JSON.parse(localStorage.getItem('chess_solo_done_v1') || '[]');
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  });
  const [tournament, setTournament] = useState(() => {
    try {
      const raw = localStorage.getItem('chess_tournament_v1');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });
  const [tournamentTrophies, setTournamentTrophies] = useState(() => {
    try {
      const raw = localStorage.getItem('chess_tournament_trophies_v1');
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });
  const [tournamentPresetId, setTournamentPresetId] = useState('swiss6');
  const [tournamentTcId, setTournamentTcId] = useState('5+0');
  const [lastTournamentNotice, setLastTournamentNotice] = useState(null);
  const activeTournamentMatchRef = useRef(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('customize');
  const [zenMode, setZenMode] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2400);
  }, []);

  const loadSoloPuzzle = useCallback((idx) => {
    const safeIdx = ((idx % SOLO_PUZZLES.length) + SOLO_PUZZLES.length) % SOLO_PUZZLES.length;
    setSoloIdx(safeIdx);
    setSoloPieces(SOLO_PUZZLES[safeIdx].pieces.map((p) => ({ ...p, color: 'w', captures: 0 })));
    setSoloHistory([]);
    setSelectedSquare(null);
  }, []);

  const makeSoloMove = useCallback((from, to) => {
    const mover = soloPieces.find((p) => p.square === from);
    if (!canCaptureSolo(mover, to, soloPieces)) return false;
    setSoloHistory((prev) => [...prev, soloPieces]);
    const next = soloPieces
      .filter((p) => p.square !== to)
      .map((p) => (p.id === mover.id ? { ...p, square: to, captures: (p.captures || 0) + 1 } : p));
    setSoloPieces(next);
    setSelectedSquare(null);
    if (next.length === 1) {
      soundEngine.play('promote');
      markTodayActive();
      if (gameMode === 'bot' && activeTournamentMatchRef.current) {
        const tm = activeTournamentMatchRef.current;
        activeTournamentMatchRef.current = null;
        const userScore = resultObj.winner === 'draw' ? 0.5 : resultObj.winner === humanColor ? 1 : 0;
        setTournament((prev) => {
          if (!prev || prev.id !== tm.tournamentId || prev.status !== 'active') return prev;
          const next = JSON.parse(JSON.stringify(prev));
          const curRoundObj = next.roundsData[next.currentRound - 1];
          if (!curRoundObj) return prev;
          const userMatch = curRoundObj.matches.find((m) => m.id === tm.matchId);
          if (!userMatch) return prev;

          if (next.format === 'knockout' && userScore === 0.5) {
            userMatch.whiteId = tm.blackId;
            userMatch.blackId = tm.whiteId;
            userMatch.tiebreak = (userMatch.tiebreak || 0) + 1;
            setLastTournamentNotice('Draw! Sudden-death tiebreak rematch scheduled.');
            try { localStorage.setItem('chess_tournament_v1', JSON.stringify(next)); } catch {}
            return next;
          }

          const userIsWhite = userMatch.whiteId === 'you';
          userMatch.result = userScore === 0.5 ? '1/2-1/2' : (userIsWhite ? (userScore === 1 ? '1-0' : '0-1') : (userScore === 1 ? '0-1' : '1-0'));

          const pMap = Object.fromEntries(next.players.map((p) => [p.id, p]));
          for (const m of curRoundObj.matches) {
            if (m.result != null) continue;
            const wP = pMap[m.whiteId];
            const bP = pMap[m.blackId];
            if (!wP || !bP) continue;
            const resA = simulateBotTournamentMatch(wP, bP, next.format === 'swiss');
            m.result = resA === 0.5 ? '1/2-1/2' : resA === 1 ? '1-0' : '0-1';
          }

          for (const m of curRoundObj.matches) {
            const wP = pMap[m.whiteId];
            const bP = pMap[m.blackId];
            if (!wP || !bP || !m.result) continue;
            wP.whites = (wP.whites || 0) + 1;
            const pairKey = [wP.id, bP.id].sort().join('|');
            if (!next.playedPairs.includes(pairKey)) next.playedPairs.push(pairKey);
            if (!wP.opponents.includes(bP.id)) wP.opponents.push(bP.id);
            if (!bP.opponents.includes(wP.id)) bP.opponents.push(wP.id);
            if (m.result === '1-0') { wP.score += 1; if (next.format === 'knockout') bP.eliminated = true; }
            else if (m.result === '0-1') { bP.score += 1; if (next.format === 'knockout') wP.eliminated = true; }
            else { wP.score += 0.5; bP.score += 0.5; }
          }

          for (const p of next.players) {
            p.buchholz = p.opponents.reduce((acc, oid) => acc + (pMap[oid]?.score || 0), 0);
          }

          const isLastRound = next.currentRound >= next.totalRounds;
          const userEliminated = next.format === 'knockout' && pMap['you']?.eliminated;

          if (isLastRound || userEliminated) {
            if (next.format === 'knockout' && !isLastRound) {
              let rNum = next.currentRound;
              let prevMatches = curRoundObj.matches;
              while (rNum < next.totalRounds) {
                rNum++;
                const winners = prevMatches.map((m) => (m.result === '1-0' ? m.whiteId : m.blackId));
                const nextMatches = [];
                for (let k = 0; k < winners.length; k += 2) {
                  if (winners[k] && winners[k + 1]) {
                    const wP = pMap[winners[k]];
                    const bP = pMap[winners[k + 1]];
                    const rA = simulateBotTournamentMatch(wP, bP, false);
                    nextMatches.push({ id: `r${rNum}_m${k / 2}`, whiteId: wP.id, blackId: bP.id, result: rA === 1 ? '1-0' : '0-1' });
                  }
                }
                next.roundsData.push({ round: rNum, matches: nextMatches });
                prevMatches = nextMatches;
              }
            }
            next.status = 'completed';
            if (next.format === 'knockout') {
              const finalMatch = next.roundsData[next.roundsData.length - 1]?.matches?.[0];
              next.championId = finalMatch ? (finalMatch.result === '1-0' ? finalMatch.whiteId : finalMatch.blackId) : null;
              next.userRank = next.championId === 'you' ? 1 : (userEliminated ? (next.currentRound === 1 ? next.players.length : 2) : 2);
            } else {
              const ranked = [...next.players].sort((a, b) => (b.score - a.score) || (b.buchholz - a.buchholz) || (b.elo - a.elo));
              next.championId = ranked[0]?.id || null;
              next.userRank = ranked.findIndex((p) => p.id === 'you') + 1;
            }
            const champName = pMap[next.championId]?.name || 'Champion';
            setLastTournamentNotice(next.userRank === 1 ? `Champion! You won ${next.name}!` : `${next.name} complete · Placed #${next.userRank} (${champName} won)`);
            if (next.userRank <= 3) {
              const trophy = { id: next.id, name: next.name, format: next.format, rank: next.userRank, date: new Date().toLocaleDateString(), score: pMap['you']?.score ?? 0 };
              setTournamentTrophies((tp) => {
                const updated = [trophy, ...tp.filter((x) => x.id !== trophy.id)].slice(0, 20);
                try { localStorage.setItem('chess_tournament_trophies_v1', JSON.stringify(updated)); } catch {}
                return updated;
              });
            }
          } else {
            const nextRoundNum = next.currentRound + 1;
            next.currentRound = nextRoundNum;
            let nextMatches = [];
            if (next.format === 'knockout') {
              const winners = curRoundObj.matches.map((m) => (m.result === '1-0' ? m.whiteId : m.blackId));
              for (let k = 0; k < winners.length; k += 2) {
                if (winners[k] && winners[k + 1]) {
                  const swap = nextRoundNum % 2 === 0;
                  nextMatches.push({
                    id: `r${nextRoundNum}_m${k / 2}`,
                    whiteId: swap ? winners[k + 1] : winners[k],
                    blackId: swap ? winners[k] : winners[k + 1],
                    result: null,
                  });
                }
              }
            } else {
              nextMatches = buildSwissRoundPairings(next.players, next.playedPairs, nextRoundNum);
            }
            next.roundsData.push({ round: nextRoundNum, matches: nextMatches });
            setLastTournamentNotice(`Round ${tm.round} recorded · Round ${nextRoundNum} ready`);
          }
          try { localStorage.setItem('chess_tournament_v1', JSON.stringify(next)); } catch {}
          return next;
        });
      } else {
        setLastTournamentNotice(null);
      }
      const curId = SOLO_PUZZLES[soloIdx].id;
      setSoloSolvedIds((prev) => {
        if (prev.includes(curId)) return prev;
        const upd = [...prev, curId];
        try { localStorage.setItem('chess_solo_done_v1', JSON.stringify(upd)); } catch {}
        return upd;
      });
      showToast(`Solo Chess Solved · ${SOLO_PUZZLES[soloIdx].title}`);
    } else {
      soundEngine.play('capture');
    }
    return true;
  }, [soloPieces, soloIdx, markTodayActive, showToast]);

  const undoSoloMove = useCallback(() => {
    if (soloHistory.length === 0) return;
    const prev = soloHistory[soloHistory.length - 1];
    setSoloPieces(prev);
    setSoloHistory((h) => h.slice(0, -1));
    setSelectedSquare(null);
  }, [soloHistory]);

  const loadLessonStep = useCallback((lessonId, stepIndex = 0) => {
    const lesson = LESSONS.find((l) => l.id === lessonId) || LESSONS[0];
    const step = lesson.steps[stepIndex] || lesson.steps[0];
    setActiveLessonId(lesson.id);
    setLessonStepIdx(stepIndex);
    setLessonFeedback(null);
    setGameMode('lesson');
    setStartFen(step.fen);
    setChess(new Chess(step.fen));
    setHistory([]);
    setViewPly(0);
    setOrientation('w');
    setGameStatus('playing');
    setSelectedSquare(null);
    setHintArrow(null);
  }, []);


  const [installPrompt, setInstallPrompt] = useState(null);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      showToast('VERITAS installed');
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [showToast]);

  const promptInstall = useCallback(async () => {
    if (!installPrompt) return;
    try {
      installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') setInstallPrompt(null);
    } catch {}
  }, [installPrompt]);

  // Core Game State
  const [startFen, setStartFen] = useState(new Chess().fen());
  const [chess, setChess] = useState(() => new Chess());
  const [history, setHistory] = useState([]);
  const [viewPly, setViewPly] = useState(0);
  const [orientation, setOrientation] = useState('w');
  const [suppressTransition, setSuppressTransition] = useState(false);
  const [justDroppedId, setJustDroppedId] = useState(null);
  const [captureGhost, setCaptureGhost] = useState(null);

  const [gameMode, setGameMode] = useState(() => (initialJoinCode ? 'online' : 'bot')); // bot | local | online | puzzle | analysis
  const [selectedBot, setSelectedBot] = useState(BOTS[2]);
  const [timeControl, setTimeControl] = useState(TIME_CONTROLS[4]); // 3|2
  const [humanColor, setHumanColor] = useState('w');
  const [colorChoice, setColorChoice] = useState('w');
  const [gameVariant, setGameVariant] = useState('standard');
  const [activeVariant, setActiveVariant] = useState('standard');
  const [checkCounts, setCheckCounts] = useState({ w: 0, b: 0 });
  const [chess960Info, setChess960Info] = useState(() => generateChess960Fen());
  const [oddsConfig, setOddsConfig] = useState({ side: 'w', piece: 'n' });
  const [customVariantFen, setCustomVariantFen] = useState('');
  const [customTcOpen, setCustomTcOpen] = useState(false);
  const [customTcMins, setCustomTcMins] = useState(7);
  const [customTcInc, setCustomTcInc] = useState(3);
  const [pendingMove, setPendingMove] = useState(null);
  const [coachWarning, setCoachWarning] = useState(null);
  const [coachLevel, setCoachLevel] = useState('casual'); // casual | balanced | challenging
  const [coachFeedback, setCoachFeedback] = useState('Ready when you are. Play a move and I will guide you.');
  const [gameStatus, setGameStatus] = useState('playing'); // playing | finished
  const [gameResult, setGameResult] = useState(null);
  const [lastRatingDelta, setLastRatingDelta] = useState(null);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [showPuzzleSolvedModal, setShowPuzzleSolvedModal] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);

  // Clocks & Bot Thinking
  const [whiteTime, setWhiteTime] = useState(TIME_CONTROLS[4].base);
  const [blackTime, setBlackTime] = useState(TIME_CONTROLS[4].base);
  const [clockPaused, setClockPaused] = useState(false);
  const [seriesLength, setSeriesLength] = useState(1); // 1 | 3 | 5
  const [matchSeries, setMatchSeries] = useState({ active: false, length: 1, gameNum: 1, userScore: 0, botScore: 0 });
  const [botThinking, setBotThinking] = useState(false);
  const [botThinkLabel, setBotThinkLabel] = useState('Thinking');
  const botTimerRef = useRef(null);
  const puzzleModalTimerRef = useRef(null);
  const lastLowTimeSecRef = useRef(null);

  // Board Interaction & Annotations
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [premoveQueue, setPremoveQueue] = useState([]);
  const [userHighlights, setUserHighlights] = useState([]);
  const [userArrows, setUserArrows] = useState([]);
  const [drawMode, setDrawMode] = useState(false);
  const [drawColor, setDrawColor] = useState('gold');
  const [hintArrow, setHintArrow] = useState(null);
  const [explorerHoverArrow, setExplorerHoverArrow] = useState(null);
  const sanInputRef = useRef(null);

  // Analysis, Multi-PV, What-If Variations & Game Review
  const [evalScore, setEvalScore] = useState(0);
  const [multiPvLines, setMultiPvLines] = useState([]);
  const [savedMainLine, setSavedMainLine] = useState(null);
  const [reviewData, setReviewData] = useState(null);
  const [isReviewing, setIsReviewing] = useState(false);
  const [retryState, setRetryState] = useState(null); // { ply, bestUci, feedback }

  // Board Editor State
  const [editorFen, setEditorFen] = useState(new Chess().fen());
  const [editorTool, setEditorTool] = useState({ mode: 'move', piece: 'wQ' });

  // Puzzles & Puzzle Rush State
  const [puzzleFilter, setPuzzleFilter] = useState('All');
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [puzzleMoveIdx, setPuzzleMoveIdx] = useState(0);
  const [puzzleFeedback, setPuzzleFeedback] = useState('Find the best move');
  const [puzzleDelta, setPuzzleDelta] = useState(null);
  const [rushActive, setRushActive] = useState(false);
  const [rushMode, setRushMode] = useState('timed'); // timed | survival
  const [rushTime, setRushTime] = useState(180);
  const [rushStrikes, setRushStrikes] = useState(0);
  const [rushScore, setRushScore] = useState(0);
  const [rushLog, setRushLog] = useState([]); // [{ id, title, fen, solved }]
  const [rushFinished, setRushFinished] = useState(false);
  const [battleBot, setBattleBot] = useState(BOTS[2]);
  const [battleOppScore, setBattleOppScore] = useState(0);
  const [battleOppStrikes, setBattleOppStrikes] = useState(0);
  const [dailyPuzzleState, setDailyPuzzleState] = useState(() => {
    try {
      const raw = localStorage.getItem('chess_daily_puzzle_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.streak === 'number') return parsed;
      }
    } catch {}
    return { lastSolvedDate: null, streak: 0, bestStreak: 0 };
  });
  const todayKey = getLocalDateKey();
  const dailyPuzzle = useMemo(() => getDailyPuzzle(todayKey), [todayKey]);
  const dailySolvedToday = dailyPuzzleState.lastSolvedDate === todayKey;

  // Online Multiplayer (MQTT over WSS + BroadcastChannel)
  const clientIdRef = useRef(`u_${Math.random().toString(36).slice(2, 10)}`);
  const [onlinePlayerName, setOnlinePlayerName] = useState(() => {
    try { return localStorage.getItem('chess_online_name_v1') || 'Player'; } catch { return 'Player'; }
  });
  useEffect(() => {
    try { localStorage.setItem('chess_online_name_v1', onlinePlayerName); } catch {}
  }, [onlinePlayerName]);
  const [onlineRoomCode, setOnlineRoomCode] = useState(() => initialJoinCode || `VRT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
  const [onlineStatus, setOnlineStatus] = useState('idle'); // idle | connecting | connected | reconnecting
  const onlineConnected = onlineStatus === 'connected';
  const [onlineRole, setOnlineRole] = useState(() => (initialJoinCode ? (initialWatchMode ? 'spectator' : 'guest') : 'host')); // host | guest | spectator
  const [onlineTakebackOffer, setOnlineTakebackOffer] = useState(null); // null | incoming | outgoing
  const [onlinePlayers, setOnlinePlayers] = useState({ w: null, b: null });
  const [spectatorCount, setSpectatorCount] = useState(0);
  const [onlineOpponent, setOnlineOpponent] = useState(null); // { clientId, name, rating, connected }
  const [onlineDrawOffer, setOnlineDrawOffer] = useState(null); // null | incoming | outgoing
  const [onlineRematchOffer, setOnlineRematchOffer] = useState(null); // null | incoming | outgoing
  const [onlineChat, setOnlineChat] = useState([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  useEffect(() => {
    if (activeTab === 'play') {
      setUnreadChatCount(0);
      if (playSubTab === 'online' && gameMode !== 'online') {
        startNewGame({ mode: 'online', color: colorChoice, tc: timeControl });
      } else if (gameMode === 'puzzle' || gameMode === 'lesson') {
        const targetMode = playSubTab === 'local' ? 'local' : playSubTab === 'online' ? 'online' : 'bot';
        startNewGame({ mode: targetMode });
      }
    }
  }, [activeTab, gameMode, playSubTab]);
  const [lobbySearching, setLobbySearching] = useState(false);
  const [lobbyChallenges, setLobbyChallenges] = useState([]);
  const channelRef = useRef(null);
  const lobbyRef = useRef(null);

  // Dual Web Workers
  const botWorkerRef = useRef(null);
  const evalWorkerRef = useRef(null);
  const [engineBackend, setEngineBackend] = useState('builtin');
  const gameSessionRef = useRef(1);
  const reqIdRef = useRef(1);

  useEffect(() => {
    botWorkerRef.current = createStockfishHybridWorker((b) => setEngineBackend(b));
    evalWorkerRef.current = createStockfishHybridWorker();
    return () => {
      botWorkerRef.current?.terminate();
      evalWorkerRef.current?.terminate();
      clearTimeout(botTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const val = settings.useStockfish !== false;
    botWorkerRef.current?.postMessage({ type: 'setUseStockfish', value: val });
    evalWorkerRef.current?.postMessage({ type: 'setUseStockfish', value: val });
  }, [settings.useStockfish]);

  // Derived Board State at viewPly
  const viewedHistory = useMemo(() => history.slice(0, viewPly), [history, viewPly]);
  const { pieces: trackedPieces, chessAtPly, lastCaptured } = useMemo(
    () => buildTrackedPieces(startFen, viewedHistory),
    [startFen, viewedHistory]
  );

  const lastMove = useMemo(() => {
    if (viewPly === 0 || !history[viewPly - 1]) return null;
    return { from: history[viewPly - 1].from, to: history[viewPly - 1].to };
  }, [history, viewPly]);

  const openingInfo = useMemo(() => detectOpeningFromHistory(viewedHistory, startFen), [viewedHistory, startFen]);

  const materialBalance = useMemo(() => {
    const b = chessAtPly.board();
    const counts = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 8; col++) {
        const p = b[r][col];
        if (p && p.type !== 'k') counts[p.color][p.type]++;
      }
    }
    const startCounts = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    const capturedByWhite = [];
    const capturedByBlack = [];
    let wScore = 0;
    let bScore = 0;
    for (const t of ['q', 'r', 'b', 'n', 'p']) {
      wScore += counts.w[t] * PIECE_VALUES[t];
      bScore += counts.b[t] * PIECE_VALUES[t];
      for (let i = 0; i < Math.max(0, startCounts[t] - counts.b[t]); i++) capturedByWhite.push(t);
      for (let i = 0; i < Math.max(0, startCounts[t] - counts.w[t]); i++) capturedByBlack.push(t);
    }
    return { diff: wScore - bScore, capturedByWhite, capturedByBlack };
  }, [chessAtPly]);

  const flipBoard = useCallback(() => {
    setSuppressTransition(true);
    setOrientation((o) => (o === 'w' ? 'b' : 'w'));
    requestAnimationFrame(() => requestAnimationFrame(() => setSuppressTransition(false)));
  }, []);

  const clearPremoveQueue = useCallback(() => {
    setPremoveQueue((prev) => {
      if (prev.length > 0) soundEngine.play('premoveCancel');
      return [];
    });
  }, []);

  const recordFinishedGame = useCallback(
    (resultObj, finalChess, finalHist) => {
      const pool = timeControl?.category || 'rapid';
      let delta = null;
      if (gameMode === 'bot' || (gameMode === 'online' && onlineOpponent && onlineRole !== 'spectator')) {
        const score = resultObj.winner === 'draw' ? 0.5 : resultObj.winner === humanColor ? 1 : 0;
        if (gameMode === 'bot') {
          setMatchSeries((prev) => {
            if (!prev.active) return prev;
            return {
              ...prev,
              userScore: prev.userScore + score,
              botScore: prev.botScore + (1 - score),
            };
          });
        }
        const oppElo = gameMode === 'bot' ? selectedBot.elo : (onlineOpponent?.rating || 1200);
        const updated = updateGlicko2(ratings?.[pool], oppElo, 85, score);
        delta = updated.delta;
        setLastRatingDelta(updated.delta);
        setRatings((prev) => {
          const nextRatings = { ...prev, [pool]: updated };
          try {
            localStorage.setItem('chess_ratings_v5', JSON.stringify(nextRatings));
          } catch {}
          return nextRatings;
        });
      } else {
        setLastRatingDelta(null);
      }

      const opening = detectOpeningFromHistory(finalHist, startFen);
      const entry = {
        id: `g_${Date.now()}`,
        date: new Date().toLocaleDateString(),
        opponent: gameMode === 'bot' ? `${selectedBot.name} (${selectedBot.elo})` : gameMode === 'online' ? (onlineOpponent ? `${onlineOpponent.name} (${onlineOpponent.rating})` : `Room ${onlineRoomCode}`) : 'Pass & Play',
        result: resultObj.winner === 'draw' ? '1/2-1/2' : resultObj.winner === 'w' ? '1-0' : '0-1',
        userOutcome:
          resultObj.winner === 'draw' ? 'draw' : (gameMode === 'bot' || gameMode === 'online') ? (resultObj.winner === humanColor ? 'win' : 'loss') : resultObj.winner === 'w' ? 'win' : 'loss',
        reason: resultObj.reason,
        moves: finalHist.length,
        opening: opening ? `${opening.eco} ${opening.name}` : 'Unclassified',
        pgn: finalChess.pgn(),
        startFen,
        history: finalHist,
        timeControl: timeControl?.label || 'Unlimited',
      };
      markTodayActive();
      setSavedGames((prev) => {
        const next = [entry, ...prev].slice(0, 40);
        try {
          localStorage.setItem('chess_history_v5', JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [gameMode, humanColor, selectedBot, timeControl, onlineRoomCode, startFen]
  );

  const startNewGame = useCallback(
    ({ mode = gameMode, bot = selectedBot, tc = timeControl, color = colorChoice, customFen = null, keepSeries = false, seriesLen = seriesLength, isTournamentMatch = false, variant = gameVariant } = {}) => {
      if (!isTournamentMatch) {
        activeTournamentMatchRef.current = null;
        setLastTournamentNotice(null);
      }
      clearTimeout(botTimerRef.current);
      gameSessionRef.current += 1;
      let fresh;
      try {
        fresh = new Chess(customFen || undefined);
      } catch {
        showToast('Invalid custom FEN — starting standard position');
        fresh = new Chess();
      }
      let resolvedColor = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
      if (keepSeries && mode === 'bot') {
        resolvedColor = humanColor === 'w' ? 'b' : 'w';
        setMatchSeries((prev) => ({ ...prev, gameNum: prev.gameNum + 1 }));
      } else if (mode === 'bot' && seriesLen > 1) {
        setMatchSeries({ active: true, length: seriesLen, gameNum: 1, userScore: 0, botScore: 0 });
      } else if (!keepSeries) {
        setMatchSeries({ active: false, length: 1, gameNum: 1, userScore: 0, botScore: 0 });
      }
      setActiveVariant(isTournamentMatch ? 'standard' : (variant || 'standard'));
      setCheckCounts({ w: 0, b: 0 });
      setStartFen(fresh.fen());
      setChess(fresh);
      setHistory([]);
      setViewPly(0);
      setGameMode(mode);
      setSelectedBot(bot);
      setTimeControl(tc);
      setHumanColor(resolvedColor);
      setOrientation((mode === 'bot' || mode === 'online') ? resolvedColor : 'w');
      setPendingMove(null);
      setCoachWarning(null);
      if (mode === 'bot' && color === 'random') {
        showToast(`Playing as ${resolvedColor === 'w' ? 'White' : 'Black'}`);
      }
      setWhiteTime(tc?.base ?? null);
      setBlackTime(tc?.base ?? null);
      setClockPaused(false);
      setGameStatus('playing');
      setGameResult(null);
      setLastRatingDelta(null);
      setShowGameOverModal(false);
      setShowPuzzleSolvedModal(false);
      setOnlineRematchOffer(null);
      setOnlineDrawOffer(null);
      setOnlineTakebackOffer(null);
      setConfirmResign(false);
      setBotThinking(false);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setPremoveQueue([]);
      setUserHighlights([]);
      setUserArrows([]);
      setHintArrow(null);
      setSavedMainLine(null);
      setReviewData(null);
      setRetryState(null);
      setEvalScore(0);
      setMultiPvLines([]);
      setOnlineDrawOffer(null);
      setOnlineTakebackOffer(null);
      setOnlineRematchOffer(null);
      lastLowTimeSecRef.current = null;
      soundEngine.play('gameStart');
    },
    [gameMode, selectedBot, timeControl, colorChoice, humanColor, seriesLength, showToast, gameVariant]
  );

  const startTournament = useCallback(
    (presetId = tournamentPresetId, tcId = tournamentTcId) => {
      const preset = TOURNAMENT_PRESETS.find((p) => p.id === presetId) || TOURNAMENT_PRESETS[0];
      const tc = TIME_CONTROLS.find((t) => t.id === tcId) || TIME_CONTROLS[5];
      const userRating = ratings?.[tc.category]?.rating || 1200;
      const you = { id: 'you', name: 'You', elo: userRating, botId: null, avatar: null, score: 0, buchholz: 0, whites: 0, opponents: [], eliminated: false };
      let botPool = [];
      if (preset.id === 'ko4') {
        botPool = ['maya', 'david', 'elena'].map((id) => BOTS.find((b) => b.id === id)).filter(Boolean);
      } else if (preset.id === 'swiss6') {
        botPool = ['maya', 'david', 'elena', 'viktor', 'magnus'].map((id) => BOTS.find((b) => b.id === id)).filter(Boolean);
      } else {
        botPool = [
          ...BOTS,
          { id: 'club_ace', name: 'Soren', elo: 1400, botId: 'david', avatar: '/bots/david.svg?v=5', style: 'Solid' },
        ];
      }
      const botPlayers = botPool.map((b) => ({
        id: b.id,
        name: b.name,
        elo: b.elo,
        botId: b.botId || b.id,
        avatar: b.avatar,
        score: 0,
        buchholz: 0,
        whites: 0,
        opponents: [],
        eliminated: false,
      }));
      const players = [you, ...botPlayers];
      let firstMatches = [];
      if (preset.format === 'knockout') {
        if (preset.playersCount === 4) {
          firstMatches = [
            { id: 'r1_m0', whiteId: 'you', blackId: botPlayers[0].id, result: null },
            { id: 'r1_m1', whiteId: botPlayers[1].id, blackId: botPlayers[2].id, result: null },
          ];
        } else {
          firstMatches = [
            { id: 'r1_m0', whiteId: 'you', blackId: botPlayers[0].id, result: null },
            { id: 'r1_m1', whiteId: botPlayers[2].id, blackId: botPlayers[3].id, result: null },
            { id: 'r1_m2', whiteId: botPlayers[1].id, blackId: botPlayers[6].id, result: null },
            { id: 'r1_m3', whiteId: botPlayers[4].id, blackId: botPlayers[5].id, result: null },
          ];
        }
      } else {
        firstMatches = buildSwissRoundPairings(players, [], 1);
      }
      const newT = {
        id: `t_${Date.now()}`,
        presetId: preset.id,
        name: preset.name,
        format: preset.format,
        tcId: tc.id,
        tcLabel: tc.label,
        totalRounds: preset.rounds,
        currentRound: 1,
        status: 'active',
        players,
        playedPairs: [],
        roundsData: [{ round: 1, matches: firstMatches }],
        championId: null,
        userRank: null,
      };
      setTournament(newT);
      try { localStorage.setItem('chess_tournament_v1', JSON.stringify(newT)); } catch {}
      showToast(`${preset.name} started`);
    },
    [tournamentPresetId, tournamentTcId, ratings, showToast]
  );

  const playNextTournamentMatch = useCallback(() => {
    if (!tournament || tournament.status !== 'active') return;
    const curRoundObj = tournament.roundsData[tournament.currentRound - 1];
    const match = curRoundObj?.matches?.find((m) => m.result == null && (m.whiteId === 'you' || m.blackId === 'you'));
    if (!match) {
      showToast('No pending match in current round');
      return;
    }
    const userColor = match.whiteId === 'you' ? 'w' : 'b';
    const oppId = userColor === 'w' ? match.blackId : match.whiteId;
    const oppPlayer = tournament.players.find((p) => p.id === oppId);
    const realBot = BOTS.find((b) => b.id === (oppPlayer?.botId || oppId)) || BOTS[2];
    const tc = TIME_CONTROLS.find((t) => t.id === tournament.tcId) || TIME_CONTROLS[5];
    activeTournamentMatchRef.current = {
      tournamentId: tournament.id,
      round: tournament.currentRound,
      matchId: match.id,
      whiteId: match.whiteId,
      blackId: match.blackId,
      opponentId: oppId,
      userColor,
    };
    startNewGame({ mode: 'bot', bot: realBot, tc, color: userColor, seriesLen: 1, isTournamentMatch: true });
    showToast(`Round ${tournament.currentRound} vs ${oppPlayer?.name || realBot.name}`);
  }, [tournament, startNewGame, showToast]);

  const abandonTournament = useCallback(() => {
    activeTournamentMatchRef.current = null;
    setTournament(null);
    try { localStorage.removeItem('chess_tournament_v1'); } catch {}
    showToast('Tournament cleared');
  }, [showToast]);


  const enqueuePremove = useCallback(
    (from, to, promotion) => {
      if (gameStatus !== 'playing') return;
      const piece = chess.get(from);
      let promo = promotion;
      if (!promo && piece && piece.type === 'p' && (to[1] === '8' || to[1] === '1')) {
        promo = 'q';
      }
      setPremoveQueue((prev) => (prev.length >= 5 ? prev : [...prev, { from, to, promotion: promo }]));
      soundEngine.play('premove');
    },
    [chess, gameStatus]
  );

  // Load a Puzzle
  const loadPuzzle = useCallback((puzzle, isRush = false) => {
    clearTimeout(botTimerRef.current);
    clearTimeout(puzzleModalTimerRef.current);
    gameSessionRef.current += 1;
    const c = new Chess(puzzle.fen);
    setStartFen(puzzle.fen);
    setChess(c);
    setHistory([]);
    setViewPly(0);
    setGameMode('puzzle');
    setOrientation(c.turn());
    setGameStatus('playing');
    setGameResult(null);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setPremoveQueue([]);
    setHintArrow(null);
    setPuzzleMoveIdx(0);
    setPuzzleDelta(null);
    setShowPuzzleSolvedModal(false);
    setPuzzleFeedback(isRush ? `${puzzle.theme} (${puzzle.rating})` : `Find the best move for ${c.turn() === 'w' ? 'White' : 'Black'}`);
  }, []);

  const launchDailyPuzzle = useCallback(() => {
    const idx = PUZZLES.findIndex((p) => p.id === dailyPuzzle.id);
    setPuzzleFilter('All');
    setRushActive(false);
    setCoordActive(false);
    setPuzzleSubTab('standard');
    setActiveTab('puzzles');
    setPuzzleIdx(idx >= 0 ? idx : 0);
    loadPuzzle(dailyPuzzle, false);
  }, [dailyPuzzle, loadPuzzle]);

  const filteredPuzzles = useMemo(
    () => (puzzleFilter === 'All' ? PUZZLES : PUZZLES.filter((p) => p.theme === puzzleFilter)),
    [puzzleFilter]
  );

  // Core Move Execution
  const makeMove = useCallback(
    (from, to, promotion = 'q', { isRemote = false, isBotMove = false, droppedPieceId = null } = {}) => {
      // Retry Mistake Drill inside Game Review
      if (retryState && analyzeSubTab === 'review') {
        const testC = new Chess(chessAtPly.fen());
        const mv = testC.move({ from, to, promotion });
        if (!mv) return false;
        const playedUci = `${from}${to}${mv.promotion || ''}`;
        if (playedUci.slice(0, 4) === retryState.bestUci.slice(0, 4)) {
          soundEngine.play('promote');
          setRetryState({ ...retryState, feedback: 'correct' });
          setHintArrow({ from: retryState.bestUci.slice(0, 2), to: retryState.bestUci.slice(2, 4), color: '#C8A96E' });
        } else {
          soundEngine.play('error');
          setRetryState({ ...retryState, feedback: 'wrong' });
        }
        return true;
      }

      // Puzzle Mode Handling
      if (gameMode === 'puzzle') {
        const activeList = rushActive ? [...PUZZLES].sort((a, b) => a.rating - b.rating) : filteredPuzzles;
        const curPuzzle = activeList[puzzleIdx % activeList.length];
        if (!curPuzzle) return false;
        const expected = curPuzzle.moves[puzzleMoveIdx];
        const nextC = new Chess(chess.fen());
        const mv = nextC.move({ from, to, promotion });
        if (!mv) return false;
        const uci = `${from}${to}${mv.promotion || ''}`;

        if (expected && uci.slice(0, 4) === expected.slice(0, 4)) {
          if (droppedPieceId) setJustDroppedId(droppedPieceId);
          const nextHist = [...history, mv];
          setChess(nextC);
          setHistory(nextHist);
          setViewPly(nextHist.length);
          setSelectedSquare(null);
          setHintArrow(null);
          soundEngine.play(mv.captured ? 'capture' : isCheck(nextC) ? 'check' : 'move');

          if (puzzleMoveIdx + 1 >= curPuzzle.moves.length) {
            soundEngine.play('promote');
            setPuzzleFeedback('Solved!');
            if (rushActive) {
              const nextScore = rushScore + 1;
              setRushScore(nextScore);
              setRushLog((l) => [...l, { ...curPuzzle, solved: true }]);
              setTimeout(() => {
                const nextIdx = (puzzleIdx + 1) % activeList.length;
                setPuzzleIdx(nextIdx);
                loadPuzzle(activeList[nextIdx], true);
              }, 480);
            } else {
              clearTimeout(puzzleModalTimerRef.current);
              puzzleModalTimerRef.current = setTimeout(() => setShowPuzzleSolvedModal(true), 150);
              try {
                const upd = updateGlicko2(ratings?.puzzle, curPuzzle.rating, 80, 1);
                setPuzzleDelta(upd.delta);
                setRatings((prev) => {
                  const nextR = { ...prev, puzzle: upd };
                  try {
                    localStorage.setItem('chess_ratings_v5', JSON.stringify(nextR));
                  } catch {}
                  return nextR;
                });
              } catch {}
              if (curPuzzle.id === dailyPuzzle.id && dailyPuzzleState.lastSolvedDate !== todayKey) {
                const nextStreak = dailyPuzzleState.lastSolvedDate === getYesterdayDateKey() ? dailyPuzzleState.streak + 1 : 1;
                const nextBest = Math.max(dailyPuzzleState.bestStreak || 0, nextStreak);
                const nextState = { lastSolvedDate: todayKey, streak: nextStreak, bestStreak: nextBest };
                setDailyPuzzleState(nextState);
                try {
                  localStorage.setItem('chess_daily_puzzle_v1', JSON.stringify(nextState));
                } catch {}
                markTodayActive();
                showToast(`Daily Puzzle Solved (${nextStreak}-day streak)`);
              }
            }
          } else {
            // Auto-play opponent response in multi-move puzzle
            const replyUci = curPuzzle.moves[puzzleMoveIdx + 1];
            setPuzzleMoveIdx(puzzleMoveIdx + 2);
            setTimeout(() => {
              const c2 = new Chess(nextC.fen());
              const rm = c2.move({ from: replyUci.slice(0, 2), to: replyUci.slice(2, 4), promotion: replyUci[4] || 'q' });
              if (rm) {
                setChess(c2);
                setHistory((h) => {
                  const nh = [...h, rm];
                  setViewPly(nh.length);
                  return nh;
                });
                soundEngine.play(rm.captured ? 'capture' : 'opponentMove');
              }
            }, 340);
          }
          return true;
        } else {
          soundEngine.play('error');
          setPuzzleFeedback('Incorrect — try another move');
          if (rushActive) {
            const nextStrikes = rushStrikes + 1;
            setRushStrikes(nextStrikes);
            setRushLog((l) => [...l, { ...curPuzzle, solved: false }]);
            if (nextStrikes >= 3) {
              setRushActive(false);
              setRushFinished(true);
              setRushBests((prev) => {
                const key = rushMode === 'timed' ? 'timed' : rushMode === 'battle' ? 'battle' : 'survival';
                const nextB = { ...prev, [key]: Math.max(prev[key] || 0, rushScore) };
                try {
                  localStorage.setItem('chess_rush_bests_v5', JSON.stringify(nextB));
                } catch {}
                return nextB;
              });
            } else {
              setTimeout(() => {
                const nextIdx = (puzzleIdx + 1) % activeList.length;
                setPuzzleIdx(nextIdx);
                loadPuzzle(activeList[nextIdx], true);
              }, 420);
            }
          } else {
            setRatings((prev) => {
              const upd = updateGlicko2(prev.puzzle, curPuzzle.rating, 80, 0);
              setPuzzleDelta(upd.delta);
              const nextR = { ...prev, puzzle: upd };
              try {
                localStorage.setItem('chess_ratings_v5', JSON.stringify(nextR));
              } catch {}
              return nextR;
            });
          }
          return false;
        }
      }

      // Interactive Lesson Mode Handling
      if (gameMode === 'lesson') {
        const lesson = LESSONS.find((l) => l.id === activeLessonId) || LESSONS[0];
        const step = lesson.steps[lessonStepIdx];
        if (!step) return false;
        const nextC = new Chess(chess.fen());
        const mv = nextC.move({ from, to, promotion });
        if (!mv) return false;
        const uci = `${from}${to}${mv.promotion || ''}`;
        if (uci.slice(0, 4) === step.uci.slice(0, 4)) {
          soundEngine.play('promote');
          setChess(nextC);
          setHistory([mv]);
          setViewPly(1);
          setSelectedSquare(null);
          setHintArrow(null);
          setLessonFeedback('correct');
          if (lessonStepIdx + 1 < lesson.steps.length) {
            setTimeout(() => {
              loadLessonStep(lesson.id, lessonStepIdx + 1);
            }, 650);
          } else {
            markTodayActive();
            setLessonsDone((prev) => {
              if (prev.includes(lesson.id)) return prev;
              const nextDone = [...prev, lesson.id];
              try { localStorage.setItem('chess_lessons_done_v1', JSON.stringify(nextDone)); } catch {}
              return nextDone;
            });
            showToast(`Lesson Completed · ${lesson.title}`);
          }
          return true;
        } else {
          soundEngine.play('error');
          setLessonFeedback('wrong');
          return false;
        }
      }

      // Free Analysis Branching ("What-If" Variation)
      if (gameMode === 'analysis' && viewPly < history.length) {
        if (!savedMainLine) setSavedMainLine(history);
        const branchChess = new Chess(chessAtPly.fen());
        const mv = branchChess.move({ from, to, promotion });
        if (!mv) return false;
        if (droppedPieceId) setJustDroppedId(droppedPieceId);
        const nextHist = [...history.slice(0, viewPly), mv];
        setChess(branchChess);
        setHistory(nextHist);
        setViewPly(nextHist.length);
        setSelectedSquare(null);
        setHintArrow(null);
        soundEngine.play(mv.captured ? 'capture' : isCheck(branchChess) ? 'check' : 'move');
        return true;
      }

      if (gameStatus !== 'playing' && gameMode !== 'analysis') return false;
      if (gameMode === 'online' && !isRemote) {
        if (onlineRole === 'spectator') return false;
        if (chess.turn() !== humanColor) return false;
      }

      const nextChess = new Chess(chess.fen());
      let mv = null;
      try {
        mv = nextChess.move({ from, to, promotion });
      } catch {
        if (isRemote && gameMode === 'online') {
          channelRef.current?.send({ type: 'sync_request' });
        }
        return false;
      }
      if (!mv) return false;

      if (droppedPieceId) setJustDroppedId(droppedPieceId);
      if (mv.captured) {
        const capSq = mv.flags?.includes('e') ? `${mv.to[0]}${mv.from[1]}` : mv.to;
        const capColor = mv.color === 'w' ? 'b' : 'w';
        setCaptureGhost({ type: mv.captured, color: capColor, square: capSq, id: Date.now() });
        setTimeout(() => setCaptureGhost(null), 220);
      }

      const nextHist = [...history, mv];
      setChess(nextChess);
      setHistory(nextHist);
      setViewPly(nextHist.length);
      setSelectedSquare(null);
      setUserHighlights([]);
      setUserArrows([]);
      setHintArrow(null);
      setConfirmResign(false);
      setCoachWarning(null);

      // Coach Assist: detect >=1.5 pawn blunder in bot games
      if (
        settings.coachMode &&
        gameMode === 'bot' &&
        !isBotMove &&
        mv.color === humanColor &&
        !isCheckmate(nextChess) &&
        !isDraw(nextChess)
      ) {
        try {
          const preRes = searchRoot(chess.fen(), 2, 0, 1);
          const postRes = searchRoot(nextChess.fen(), 2, 0, 1);
          const preBest = preRes?.[0];
          const postBest = postRes?.[0];
          if (preBest && postBest && preBest.uci && preBest.uci.slice(0, 4) !== `${from}${to}`) {
            const beforeWhiteCp = chess.turn() === 'w' ? preBest.score : -preBest.score;
            const afterWhiteCp = nextChess.turn() === 'w' ? postBest.score : -postBest.score;
            const humanSign = humanColor === 'w' ? 1 : -1;
            const swingCp = (beforeWhiteCp - afterWhiteCp) * humanSign;
            if (swingCp >= 150) {
              const probe = new Chess(chess.fen());
              const bestMv = probe.move({
                from: preBest.uci.slice(0, 2),
                to: preBest.uci.slice(2, 4),
                promotion: preBest.uci.length === 5 ? preBest.uci[4] : 'q',
              });
              if (bestMv) {
                setCoachWarning({
                  playedSan: mv.san,
                  bestSan: bestMv.san,
                  bestFrom: preBest.uci.slice(0, 2),
                  bestTo: preBest.uci.slice(2, 4),
                  swingCp: Math.round(swingCp),
                });
                if (playSubTab === 'coach') {
                  setCoachFeedback(`Watch out: ${mv.san} drops material or advantage. ${bestMv.san} was stronger.`);
                }
              }
            } else if (playSubTab === 'coach') {
              if (swingCp >= 70) setCoachFeedback(`${mv.san} is slightly inaccurate. Check piece activity and king safety.`);
              else if (swingCp <= -60) setCoachFeedback(`Strong move (${mv.san})! You improved your position.`);
              else setCoachFeedback(`Solid move (${mv.san}). Keep developing and controlling the center.`);
            }
          }
        } catch {}
      }

      // Increment clock on move
      if (timeControl?.base && timeControl.inc > 0 && gameMode !== 'analysis' && nextHist.length >= 2) {
        if (mv.color === 'w') setWhiteTime((t) => (t != null ? t + timeControl.inc : t));
        else setBlackTime((t) => (t != null ? t + timeControl.inc : t));
      }

      // Acoustic SFX
      if (isCheckmate(nextChess)) soundEngine.play('checkmate');
      else if (isCheck(nextChess)) soundEngine.play('check');
      else if (mv.promotion) soundEngine.play('promote');
      else if (mv.san.startsWith('O-O')) soundEngine.play('castle');
      else if (mv.captured) soundEngine.play('capture');
      else soundEngine.play(isBotMove || isRemote ? 'opponentMove' : 'move');

      // Broadcast online move
      if (gameMode === 'online' && !isRemote && channelRef.current) {
        channelRef.current.send({ type: 'move', from, to, promotion, ply: nextHist.length, whiteMs: whiteTime, blackMs: blackTime });
        setOnlineDrawOffer(null);
      }

      // Pass & Play Auto-Flip
      if (gameMode === 'local' && settings.autoFlipPassPlay) {
        setTimeout(() => flipBoard(), 220);
      }

      setLiveAnnouncement(formatMoveAnnouncement(mv, nextChess));

      // Variant: 3-Check counter
      let updatedChecks = checkCounts;
      if (gameMode !== 'analysis' && activeVariant === '3check' && isCheck(nextChess)) {
        updatedChecks = { ...checkCounts, [mv.color]: (checkCounts[mv.color] || 0) + 1 };
        setCheckCounts(updatedChecks);
      }

      // Check Game Termination
      if (gameMode !== 'analysis') {
        if (activeVariant === 'koth' && mv.piece === 'k' && KOTH_HILL_SQUARES.has(mv.to)) {
          const res = { winner: mv.color, reason: 'King of the Hill' };
          soundEngine.play('checkmate');
          setGameStatus('finished');
          setGameResult(res);
          setShowGameOverModal(true);
          setPremoveQueue([]);
          setLiveAnnouncement(`Game over. ${mv.color === 'w' ? 'White' : 'Black'} wins by King of the Hill.`);
          recordFinishedGame(res, nextChess, nextHist);
        } else if (activeVariant === '3check' && updatedChecks[mv.color] >= 3) {
          const res = { winner: mv.color, reason: '3-Check (3 checks delivered)' };
          soundEngine.play('checkmate');
          setGameStatus('finished');
          setGameResult(res);
          setShowGameOverModal(true);
          setPremoveQueue([]);
          setLiveAnnouncement(`Game over. ${mv.color === 'w' ? 'White' : 'Black'} wins by 3-Check.`);
          recordFinishedGame(res, nextChess, nextHist);
        } else if (isCheckmate(nextChess)) {
          const res = { winner: mv.color, reason: 'Checkmate' };
          setGameStatus('finished');
          setGameResult(res);
          setShowGameOverModal(true);
          setPremoveQueue([]);
          setLiveAnnouncement(`Game over. ${mv.color === 'w' ? 'White' : 'Black'} wins by checkmate.`);
          recordFinishedGame(res, nextChess, nextHist);
        } else if (isDraw(nextChess)) {
          const reason = getDrawTerminationReason(nextChess);
          const res = { winner: 'draw', reason };
          setGameStatus('finished');
          setGameResult(res);
          setShowGameOverModal(true);
          setPremoveQueue([]);
          setLiveAnnouncement(`Game over. ${reason}.`);
          recordFinishedGame(res, nextChess, nextHist);
        }
      }
      return true;
    },
    [
      retryState,
      analyzeSubTab,
      chessAtPly,
      gameMode,
      rushActive,
      filteredPuzzles,
      puzzleIdx,
      puzzleMoveIdx,
      chess,
      history,
      rushScore,
      rushStrikes,
      rushMode,
      loadPuzzle,
      viewPly,
      savedMainLine,
      gameStatus,
      timeControl,
      settings.autoFlipPassPlay,
      flipBoard,
      recordFinishedGame,
      activeVariant,
      checkCounts,
    ]
  );

  // Clear justDroppedId right after render
  useEffect(() => {
    if (!justDroppedId) return;
    const t = requestAnimationFrame(() => setJustDroppedId(null));
    return () => cancelAnimationFrame(t);
  }, [justDroppedId]);

  // Bot Turn Trigger (Human-Paced Web Worker)
  useEffect(() => {
    if (gameMode !== 'bot' || gameStatus !== 'playing') return;
    if (chess.turn() === humanColor) return;
    const worker = botWorkerRef.current;
    if (!worker) return;

    const session = gameSessionRef.current;
    const reqId = ++reqIdRef.current;
    setBotThinking(true);
    setBotThinkLabel(selectedBot.elo >= 1600 ? 'Calculating' : 'Thinking');

    const botRem = humanColor === 'w' ? blackTime : whiteTime;
    const scramble = botRem != null && botRem < 20;
    const depth = scramble ? Math.max(1, selectedBot.depth - 1) : selectedBot.depth;
    const randomness = scramble ? Math.min(0.85, selectedBot.randomness + 0.15) : selectedBot.randomness;

    const onMsg = (e) => {
      const data = e.data;
      if (data.requestId !== reqId || data.gameSessionId !== session) return;
      worker.removeEventListener('message', onMsg);
      if (!data.bestMove) {
        setBotThinking(false);
        return;
      }

      const delay = computeHumanThinkTimeMs({
        ply: history.length,
        legalCount: data.legalCount,
        isCapture: data.isCapture,
        isCheckMove: false,
        evalGap: data.evalGap,
        bot: selectedBot,
        timeControl,
        botRemainingSec: botRem,
        pacing: settings.botPacing,
      });

      botTimerRef.current = setTimeout(() => {
        if (gameSessionRef.current !== session) return;
        setBotThinking(false);
        const uci = data.bestMove;
        makeMove(uci.slice(0, 2), uci.slice(2, 4), uci[4] || 'q', { isBotMove: true });
      }, delay);
    };

    // Immediate variant winning move check for KOTH and 3-Check
    if (activeVariant === 'koth' || (activeVariant === '3check' && (checkCounts[chess.turn()] || 0) >= 2)) {
      const legal = chess.moves({ verbose: true });
      let instantWin = null;
      if (activeVariant === 'koth') {
        instantWin = legal.find((m) => m.piece === 'k' && KOTH_HILL_SQUARES.has(m.to));
      } else if (activeVariant === '3check') {
        for (const m of legal) {
          const testC = new Chess(chess.fen());
          testC.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
          if (isCheck(testC)) { instantWin = m; break; }
        }
      }
      if (instantWin) {
        botTimerRef.current = setTimeout(() => {
          if (gameSessionRef.current !== session) return;
          setBotThinking(false);
          makeMove(instantWin.from, instantWin.to, instantWin.promotion || 'q', { isBotMove: true });
        }, 380);
        return () => clearTimeout(botTimerRef.current);
      }
    }

    worker.addEventListener('message', onMsg);
    worker.postMessage({
      type: 'bestmove',
      requestId: reqId,
      gameSessionId: session,
      fen: chess.fen(),
      depth,
      randomness,
      elo: selectedBot.elo,
    });

    return () => {
      worker.removeEventListener('message', onMsg);
      clearTimeout(botTimerRef.current);
    };
  }, [chess, gameMode, gameStatus, humanColor, selectedBot, timeControl, settings.botPacing, history.length, makeMove, activeVariant, checkCounts]);

  // Live Eval & Multi-PV Worker
  useEffect(() => {
    const worker = evalWorkerRef.current;
    if (!worker || (!settings.showEvalBar && activeTab !== 'analyze')) return;
    const reqId = ++reqIdRef.current;
    const fen = chessAtPly.fen();

    const onMsg = (e) => {
      const data = e.data;
      if (data.requestId !== reqId) return;
      worker.removeEventListener('message', onMsg);
      if (typeof data.scoreWhite === 'number') setEvalScore(data.scoreWhite);
      if (Array.isArray(data.lines)) {
        const formatted = data.lines.map((ln) => {
          const temp = new Chess(fen);
          const sans = [];
          for (const uci of ln.pv) {
            const m = temp.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
            if (!m) break;
            sans.push(m.san);
          }
          return { ...ln, sans };
        });
        setMultiPvLines(formatted);
      }
    };

    worker.addEventListener('message', onMsg);
    worker.postMessage({ type: 'multipv', requestId: reqId, fen, depth: activeTab === 'analyze' ? 3 : 2, topN: 3 });
    return () => worker.removeEventListener('message', onMsg);
  }, [chessAtPly, settings.showEvalBar, activeTab]);

  // Performance.now() Delta Clock + Low-Time Ticks + Timeout vs Insufficient Material
  useEffect(() => {
    if (gameStatus !== 'playing' || clockPaused || !timeControl?.base || gameMode === 'puzzle' || gameMode === 'analysis' || (gameMode !== 'online' && activeTab !== 'play')) return;
    if (history.length < 2) return;
    let lastTs = performance.now();
    const iv = setInterval(() => {
      const now = performance.now();
      const delta = (now - lastTs) / 1000;
      lastTs = now;
      const turn = chess.turn();
      const updateSide = (setter, loserColor, winnerColor) => {
        setter((t) => {
          if (t == null) return t;
          const next = Math.max(0, t - delta);
          if (next <= 10 && next > 0) {
            const sec = Math.ceil(next);
            if (lastLowTimeSecRef.current !== sec) {
              lastLowTimeSecRef.current = sec;
              soundEngine.play('lowTime');
            }
          }
          if (next === 0) {
            setGameStatus('finished');
            setPremoveQueue([]);
            const oppInsufficient = hasInsufficientMatingMaterial(chess, winnerColor);
            const res = oppInsufficient
              ? { winner: 'draw', reason: 'Timeout vs. Insufficient Material' }
              : { winner: winnerColor, reason: `${loserColor === 'w' ? 'White' : 'Black'} flagged on time` };
            setGameResult(res);
            setShowGameOverModal(true);
            setLiveAnnouncement(`Game over. ${res.reason}.`);
            soundEngine.play('gameEnd');
            recordFinishedGame(res, chess, history);
          }
          return next;
        });
      };
      if (turn === 'w') updateSide(setWhiteTime, 'w', 'b');
      else updateSide(setBlackTime, 'b', 'w');
    }, 100);
    return () => clearInterval(iv);
  }, [gameStatus, clockPaused, timeControl, gameMode, activeTab, history, chess, recordFinishedGame]);

  // Puzzle Rush & Puzzle Battle Countdown Timer
  useEffect(() => {
    if (!rushActive || (rushMode !== 'timed' && rushMode !== 'battle')) return;
    const iv = setInterval(() => {
      setRushTime((t) => {
        if (t <= 15 && t > 1) soundEngine.play('lowTime');
        if (t <= 1) {
          setRushActive(false);
          setRushFinished(true);
          soundEngine.play('gameEnd');
          setRushBests((prev) => {
            const key = rushMode === 'battle' ? 'battle' : 'timed';
            const nextB = { ...prev, [key]: Math.max(prev[key] || 0, rushScore) };
            try {
              localStorage.setItem('chess_rush_bests_v5', JSON.stringify(nextB));
            } catch {}
            return nextB;
          });
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [rushActive, rushMode, rushScore]);

  // Puzzle Battle Bot Opponent Simulation
  useEffect(() => {
    if (!rushActive || rushMode !== 'battle' || battleOppStrikes >= 3) return;
    const baseMs = Math.max(4200, Math.round(16500 - (battleBot.elo - 400) * 5.2));
    const jitter = Math.round((Math.random() - 0.5) * 2400);
    const t = setTimeout(() => {
      const strikeProb = Math.max(0.05, 0.24 - (battleBot.elo - 400) * 0.00008);
      if (Math.random() < strikeProb) {
        setBattleOppStrikes((s) => Math.min(3, s + 1));
      } else {
        setBattleOppScore((s) => s + 1);
      }
    }, baseMs + jitter);
    return () => clearTimeout(t);
  }, [rushActive, rushMode, battleOppScore, battleOppStrikes, battleBot]);

  // Guarded Multi-Move Premove Execution
  useEffect(() => {
    if (gameStatus !== 'playing' || premoveQueue.length === 0) return;
    if (isGameOver(chess)) {
      setPremoveQueue([]);
      return;
    }
    if ((gameMode === 'bot' || gameMode === 'online') && chess.turn() === humanColor && viewPly === history.length) {
      const [nextPm, ...rest] = premoveQueue;
      setPremoveQueue(rest);
      const timer = setTimeout(() => {
        const ok = makeMove(nextPm.from, nextPm.to, nextPm.promotion || 'q');
        if (!ok) {
          setPremoveQueue([]);
          soundEngine.play('premoveCancel');
        }
      }, 65);
      return () => clearTimeout(timer);
    }
  }, [chess, gameStatus, gameMode, humanColor, premoveQueue, viewPly, history.length, makeMove]);

  const onlineLatestRef = useRef({});
  onlineLatestRef.current = {
    makeMove, startNewGame, humanColor, timeControl, activeVariant, startFen, history,
    whiteTime, blackTime, gameStatus, onlinePlayerName, ratings, onlineRole, onlineOpponent,
    recordFinishedGame, chess, showToast, colorChoice, activeTab, onlineRoomCode, settings,
  };

  // Online Room Sync (MQTT over WSS + BroadcastChannel)
  useEffect(() => {
    const active = gameMode === 'online' || playSubTab === 'online';
    if (!active || !onlineRoomCode) {
      setOnlineStatus('idle');
      return;
    }
    const cleanCode = onlineRoomCode.trim().toUpperCase();
    if (!cleanCode) return;

    setOnlineOpponent(null);
    setOnlineDrawOffer(null);
    setOnlineTakebackOffer(null);
    setOnlinePlayers({ w: null, b: null });
    setSpectatorCount(0);
    setOnlineRematchOffer(null);
    setOnlineChat([]);
    setUnreadChatCount(0);

    const session = createRoomSession({
      roomCode: cleanCode,
      clientId: clientIdRef.current,
      onStatus: (st) => {
        setOnlineStatus(st);
        if (st === 'connected') {
          const cur = onlineLatestRef.current;
          const pool = cur.timeControl?.category || 'rapid';
          const myRating = cur.ratings?.[pool]?.rating || 1200;
          session.send({
            type: 'join',
            name: cur.onlinePlayerName || 'Player',
            rating: myRating,
            flag: cur.settings?.playerFlag || 'BD',
            isHost: cur.onlineRole === 'host',
            isSpectator: cur.onlineRole === 'spectator',
          });
        }
      },
      onMessage: (msg) => {
        const cur = onlineLatestRef.current;
        if (msg.type === 'join') {
          if (msg.isSpectator || (cur.onlineOpponent && cur.onlineOpponent.clientId !== msg.clientId)) {
            setSpectatorCount((c) => c + 1);
            cur.showToast(`${msg.name || 'Spectator'} is watching`);
          } else {
            const opp = { clientId: msg.clientId, name: msg.name || 'Opponent', rating: msg.rating || 1200, flag: msg.flag || 'UN', connected: true };
            setOnlineOpponent(opp);
            cur.showToast(`${opp.name} joined room ${cleanCode}`);
          }
          const pool = cur.timeControl?.category || 'rapid';
          const myRating = cur.ratings?.[pool]?.rating || 1200;
          const amHost = cur.onlineRole === 'host' || (!msg.isHost && !msg.isSpectator && clientIdRef.current < msg.clientId);
          if (amHost) {
            const hColor = cur.history.length > 0
              ? cur.humanColor
              : (cur.colorChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : cur.colorChoice);
            if (cur.history.length === 0) {
              setHumanColor(hColor);
              setOrientation(hColor);
            }
            const meInfo = { name: cur.onlinePlayerName || 'Player', rating: myRating, flag: cur.settings?.playerFlag || 'BD' };
            const oppInfo = (cur.onlineOpponent && cur.onlineOpponent.clientId !== msg.clientId)
              ? { name: cur.onlineOpponent.name, rating: cur.onlineOpponent.rating, flag: cur.onlineOpponent.flag }
              : (!msg.isSpectator ? { name: msg.name || 'Opponent', rating: msg.rating || 1200, flag: msg.flag || 'UN' } : null);
            const playersObj = {
              w: hColor === 'w' ? meInfo : oppInfo,
              b: hColor === 'b' ? meInfo : oppInfo,
            };
            setOnlinePlayers(playersObj);
            session.send({
              type: 'welcome',
              name: cur.onlinePlayerName || 'Player',
              rating: myRating,
              flag: cur.settings?.playerFlag || 'BD',
              hostColor: hColor,
              hasGuest: Boolean(cur.onlineOpponent && cur.onlineOpponent.clientId !== msg.clientId),
              players: playersObj,
              tc: cur.timeControl,
              variant: cur.activeVariant,
              startFen: cur.startFen,
              moves: cur.history.map((m) => ({ from: m.from, to: m.to, promotion: m.promotion })),
              whiteTime: cur.whiteTime,
              blackTime: cur.blackTime,
            });
          }
        } else if (msg.type === 'welcome') {
          const opp = { clientId: msg.clientId, name: msg.name || 'Opponent', rating: msg.rating || 1200, flag: msg.flag || 'UN', connected: true };
          setOnlineOpponent(opp);
          if (msg.players) setOnlinePlayers(msg.players);
          if (cur.onlineRole === 'spectator' || msg.hasGuest) {
            setOnlineRole('spectator');
            setOrientation('w');
            cur.showToast(`Spectating room ${cleanCode}`);
          } else {
            const guestColor = msg.hostColor === 'w' ? 'b' : 'w';
            setHumanColor(guestColor);
            setOrientation(guestColor);
          }
          if (msg.tc) setTimeControl(msg.tc);
          if (msg.variant) setActiveVariant(msg.variant);
          if (Array.isArray(msg.moves) && msg.moves.length > 0 && cur.history.length === 0) {
            try {
              const syncChess = new Chess(msg.startFen || undefined);
              const syncHist = [];
              for (const mv of msg.moves) {
                const res = syncChess.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
                if (res) syncHist.push(res);
              }
              setStartFen(msg.startFen || new Chess().fen());
              setChess(syncChess);
              setHistory(syncHist);
              setViewPly(syncHist.length);
            } catch {}
          }
          if (msg.whiteTime != null) setWhiteTime(msg.whiteTime);
          if (msg.blackTime != null) setBlackTime(msg.blackTime);
        } else if (msg.type === 'move') {
          if (typeof msg.ply === 'number') {
            if (msg.ply <= cur.history.length) return;
            if (msg.ply > cur.history.length + 1) {
              session.send({ type: 'sync_request' });
              return;
            }
          }
          cur.makeMove(msg.from, msg.to, msg.promotion || 'q', { isRemote: true });
          if (msg.whiteMs != null) setWhiteTime(msg.whiteMs);
          if (msg.blackMs != null) setBlackTime(msg.blackMs);
        } else if (msg.type === 'sync_request') {
          if (cur.onlineRole === 'host' || cur.history.length > 0) {
            session.send({
              type: 'sync_state',
              startFen: cur.startFen,
              moves: cur.history.map((m) => ({ from: m.from, to: m.to, promotion: m.promotion })),
              whiteTime: cur.whiteTime,
              blackTime: cur.blackTime,
              tc: cur.timeControl,
              variant: cur.activeVariant,
            });
          }
        } else if (msg.type === 'sync_state' && Array.isArray(msg.moves)) {
          if (msg.moves.length >= cur.history.length) {
            try {
              const syncChess = new Chess(msg.startFen || undefined);
              const syncHist = [];
              for (const mv of msg.moves) {
                const res = syncChess.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
                if (res) syncHist.push(res);
              }
              setStartFen(msg.startFen || new Chess().fen());
              setChess(syncChess);
              setHistory(syncHist);
              setViewPly(syncHist.length);
              if (msg.whiteTime != null) setWhiteTime(msg.whiteTime);
              if (msg.blackTime != null) setBlackTime(msg.blackTime);
            } catch {}
          }
        } else if (msg.type === 'resign') {
          if (cur.gameStatus === 'playing') {
            const res = { winner: cur.humanColor, reason: `${cur.onlineOpponent?.name || 'Opponent'} resigned` };
            setGameStatus('finished');
            setGameResult(res);
            setShowGameOverModal(true);
            setPremoveQueue([]);
            soundEngine.play('gameEnd');
            cur.recordFinishedGame(res, cur.chess, cur.history);
          }
        } else if (msg.type === 'draw_offer') {
          if (cur.gameStatus === 'playing') {
            setOnlineDrawOffer('incoming');
            cur.showToast('Opponent offered a draw');
          }
        } else if (msg.type === 'draw_accept') {
          if (cur.gameStatus === 'playing') {
            const res = { winner: 'draw', reason: 'Draw by Agreement' };
            setOnlineDrawOffer(null);
            setGameStatus('finished');
            setGameResult(res);
            setShowGameOverModal(true);
            soundEngine.play('gameEnd');
            cur.recordFinishedGame(res, cur.chess, cur.history);
          }
        } else if (msg.type === 'draw_decline') {
          setOnlineDrawOffer(null);
          cur.showToast('Opponent declined your draw offer');
        } else if (msg.type === 'takeback_offer') {
          if (cur.gameStatus === 'playing' && cur.onlineRole !== 'spectator') {
            setOnlineTakebackOffer('incoming');
            cur.showToast('Opponent requested a takeback');
          }
        } else if (msg.type === 'takeback_accept' && typeof msg.targetPly === 'number') {
          setOnlineTakebackOffer(null);
          try {
            const nextHist = cur.history.slice(0, Math.max(0, msg.targetPly));
            const fresh = new Chess(cur.startFen || undefined);
            nextHist.forEach((m) => fresh.move(m.san));
            setChess(fresh);
            setHistory(nextHist);
            setViewPly(nextHist.length);
            soundEngine.play('move');
            cur.showToast('Takeback accepted');
          } catch {}
        } else if (msg.type === 'takeback_decline') {
          setOnlineTakebackOffer(null);
          cur.showToast('Takeback declined');
        } else if (msg.type === 'rematch_offer') {
          setOnlineRematchOffer('incoming');
          cur.showToast('Opponent wants a rematch!');
        } else if (msg.type === 'rematch_accept') {
          const nextCol = cur.humanColor === 'w' ? 'b' : 'w';
          cur.startNewGame({ mode: 'online', color: nextCol, tc: cur.timeControl });
        } else if (msg.type === 'chat' && msg.text) {
          setOnlineChat((prev) => [...prev.slice(-29), { id: msg.msgId || Date.now(), sender: msg.name || 'Opponent', text: msg.text, isMe: false }]);
          soundEngine.play('chat');
          if (cur.activeTab !== 'play') {
            setUnreadChatCount((n) => n + 1);
          }
        } else if (msg.type === 'leave') {
          setOnlineOpponent((prev) => (prev ? { ...prev, connected: false } : null));
          cur.showToast('Opponent left the room');
        }
      },
    });

    channelRef.current = session;
    return () => {
      session.close();
      channelRef.current = null;
      setOnlineStatus('idle');
    };
  }, [gameMode, playSubTab, onlineRoomCode]);

  // Public Quick Matchmaking Lobby
  useEffect(() => {
    if (!lobbySearching && playSubTab !== 'online') {
      setLobbyChallenges([]);
      return;
    }
    let matched = false;
    const lobby = createLobbySession({
      clientId: clientIdRef.current,
      onMessage: (msg) => {
        if (msg.type === 'seeking' && msg.roomCode) {
          const cur = onlineLatestRef.current;
          setLobbyChallenges((prev) => {
            const now = Date.now();
            const filtered = prev.filter((c) => c.clientId !== msg.clientId && now - c.ts < 12000);
            return [{ ...msg, ts: now }, ...filtered].slice(0, 12);
          });
          if (lobbySearching && !matched && msg.tcId === cur.timeControl?.id && !msg.paired) {
            if (clientIdRef.current < msg.clientId) {
              matched = true;
              const myCode = `VRT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
              lobby.send({ type: 'match', targetId: msg.clientId, roomCode: myCode, hostName: cur.onlinePlayerName || 'Player' });
              setOnlineRole('host');
              setOnlineRoomCode(myCode);
              setLobbySearching(false);
              cur.startNewGame({ mode: 'online', color: 'w', tc: cur.timeControl });
              cur.showToast(`Matched with ${msg.name || 'Player'}!`);
            }
          }
        } else if (msg.type === 'match' && msg.targetId === clientIdRef.current && msg.roomCode && !matched) {
          matched = true;
          const cur = onlineLatestRef.current;
          setOnlineRole('guest');
          setOnlineRoomCode(msg.roomCode);
          setLobbySearching(false);
          cur.startNewGame({ mode: 'online', color: 'b', tc: cur.timeControl });
          cur.showToast(`Matched with ${msg.hostName || 'Player'}!`);
        }
      },
    });
    lobbyRef.current = lobby;
    let timer = null;
    if (lobbySearching) {
      const broadcastSeek = () => {
        if (matched) return;
        const cur = onlineLatestRef.current;
        const pool = cur.timeControl?.category || 'rapid';
        const myRating = cur.ratings?.[pool]?.rating || 1200;
        lobby.send({
          type: 'seeking',
          roomCode: cur.onlineRoomCode,
          name: cur.onlinePlayerName || 'Player',
          rating: myRating,
          tcId: cur.timeControl?.id || '10+0',
          tcLabel: cur.timeControl?.label || '10 | 0',
        });
      };
      broadcastSeek();
      timer = setInterval(broadcastSeek, 2500);
    }
    return () => {
      if (timer) clearInterval(timer);
      lobby.close();
      lobbyRef.current = null;
    };
  }, [lobbySearching, playSubTab]);

  const acceptLobbyChallenge = useCallback((ch) => {
    if (!ch) return;
    lobbyRef.current?.send({ type: 'match', targetId: ch.clientId, roomCode: ch.roomCode, hostName: onlinePlayerName || 'Player' });
    setOnlineRole('guest');
    setOnlineRoomCode(ch.roomCode);
    setLobbySearching(false);
    startNewGame({ mode: 'online', color: 'b', tc: timeControl });
    showToast(`Joining ${ch.name || 'Player'}...`);
  }, [onlinePlayerName, startNewGame, timeControl, showToast]);

  const respondTakebackOffer = useCallback((accept) => {
    setOnlineTakebackOffer(null);
    if (accept && history.length > 0) {
      const targetPly = Math.max(0, history.length - 1);
      channelRef.current?.send({ type: 'takeback_accept', targetPly });
      const nextHist = history.slice(0, targetPly);
      const fresh = new Chess(startFen || undefined);
      for (const m of nextHist) { try { fresh.move(m.san); } catch { break; } }
      setChess(fresh);
      setHistory(nextHist);
      setViewPly(nextHist.length);
      soundEngine.play('move');
    } else {
      channelRef.current?.send({ type: 'takeback_decline' });
    }
  }, [history, startFen]);

  const respondDrawOffer = useCallback((accept) => {
    setOnlineDrawOffer(null);
    if (accept) {
      channelRef.current?.send({ type: 'draw_accept' });
      const res = { winner: 'draw', reason: 'Draw by Agreement' };
      setGameStatus('finished');
      setGameResult(res);
      setShowGameOverModal(true);
      soundEngine.play('gameEnd');
      recordFinishedGame(res, chess, history);
    } else {
      channelRef.current?.send({ type: 'draw_decline' });
    }
  }, [chess, history, recordFinishedGame]);

  const handleOnlineRematch = useCallback(() => {
    if (onlineRematchOffer === 'incoming') {
      channelRef.current?.send({ type: 'rematch_accept' });
      const nextCol = humanColor === 'w' ? 'b' : 'w';
      startNewGame({ mode: 'online', color: nextCol, tc: timeControl });
    } else {
      channelRef.current?.send({ type: 'rematch_offer' });
      setOnlineRematchOffer('outgoing');
      showToast('Rematch offer sent');
    }
  }, [onlineRematchOffer, humanColor, timeControl, startNewGame, showToast]);

  const sendOnlineChat = useCallback((text) => {
    const clean = text.trim();
    if (!clean || !channelRef.current) return;
    channelRef.current.send({ type: 'chat', name: onlinePlayerName || 'Player', text: clean });
    setOnlineChat((prev) => [...prev.slice(-29), { id: Date.now(), sender: onlinePlayerName || 'You', text: clean, isMe: true }]);
    setUnreadChatCount(0);
  }, [onlinePlayerName]);

  // Game Review Engine (Classifications + Brilliant Sacrifice + Accuracy)
  const runGameReview = useCallback(async () => {
    if (history.length === 0 || !evalWorkerRef.current) return;
    setIsReviewing(true);
    setActiveTab('analyze');
    setAnalyzeSubTab('review');
    setRetryState(null);

    const worker = evalWorkerRef.current;
    const evalPos = (fen) =>
      new Promise((resolve) => {
        const reqId = ++reqIdRef.current;
        const onMsg = (e) => {
          if (e.data.requestId !== reqId) return;
          worker.removeEventListener('message', onMsg);
          resolve(e.data);
        };
        worker.addEventListener('message', onMsg);
        worker.postMessage({ type: 'eval', requestId: reqId, fen, depth: 2, topN: 1 });
      });

    const c = new Chess(startFen);
    const evals = [];
    const moveReviews = [];
    const first = await evalPos(c.fen());
    let prevEval = first.scoreWhite || 0;
    let prevBest = first.bestMove || '';
    evals.push(prevEval);

    let wAccSum = 0, wCount = 0, bAccSum = 0, bCount = 0;

    for (let i = 0; i < history.length; i++) {
      const mv = history[i];
      const beforeMat = c.board().flat().reduce((s, p) => s + (p ? (p.color === mv.color ? PIECE_VALUES[p.type] : -PIECE_VALUES[p.type]) : 0), 0);
      try { c.move(mv.san); } catch { break; }
      const afterMat = c.board().flat().reduce((s, p) => s + (p ? (p.color === mv.color ? PIECE_VALUES[p.type] : -PIECE_VALUES[p.type]) : 0), 0);
      const res = await evalPos(c.fen());
      const curEval = res.scoreWhite || 0;
      evals.push(curEval);

      const sign = mv.color === 'w' ? 1 : -1;
      const cpLoss = Math.max(0, (prevEval - curEval) * sign);
      const playedUci = `${mv.from}${mv.to}${mv.promotion || ''}`;
      const isBook = i < 6 && Boolean(OPENING_INDEX.get(normalizeFen4(c.fen())));
      const isSacrifice = afterMat < beforeMat && curEval * sign >= prevEval * sign - 35 && playedUci.slice(0, 4) === prevBest.slice(0, 4);

      let badge = 'good';
      if (isBook) badge = 'book';
      else if (isSacrifice && i >= 6) badge = 'brilliant';
      else if (cpLoss <= 15 && playedUci.slice(0, 4) === prevBest.slice(0, 4)) badge = 'best';
      else if (cpLoss <= 35) badge = 'great';
      else if (prevEval * sign >= 300 && curEval * sign < 120) badge = 'missed';
      else if (cpLoss <= 90) badge = 'inaccuracy';
      else if (cpLoss <= 210) badge = 'mistake';
      else badge = 'blunder';

      const acc = Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.004354 * cpLoss) - 3.1668));
      if (mv.color === 'w') { wAccSum += acc; wCount++; }
      else { bAccSum += acc; bCount++; }

      moveReviews.push({
        ply: i + 1,
        san: mv.san,
        color: mv.color,
        badge,
        cpLoss: Math.round(cpLoss),
        evalAfter: curEval,
        bestUci: prevBest,
      });

      prevEval = curEval;
      prevBest = res.bestMove || '';
    }

    setReviewData({
      evals,
      moves: moveReviews,
      whiteAcc: wCount ? Math.round(wAccSum / wCount) : 100,
      blackAcc: bCount ? Math.round(bAccSum / bCount) : 100,
    });
    setIsReviewing(false);
  }, [history, startFen]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        if (showExportModal) setShowExportModal(false);
        if (showGameOverModal) setShowGameOverModal(false);
        if (premoveQueue.length > 0) clearPremoveQueue();
        return;
      }
      if (isTyping) return;

      if (e.key === '/') {
        e.preventDefault();
        sanInputRef.current?.focus();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        flipBoard();
        if (settings.uiTapSound) soundEngine.play('uiTap');
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        setZenMode((z) => !z);
        if (settings.uiTapSound) soundEngine.play('uiTap');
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
      } else if (e.key === 'Enter' && pendingMove) {
        e.preventDefault();
        confirmPendingMove();
      } else if (e.key === 'Escape' && pendingMove) {
        e.preventDefault();
        cancelPendingMove();
      } else if ((e.key === 'h' || e.key === 'H') && gameStatus === 'playing') {
        e.preventDefault();
        requestHint();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, showExportModal, showGameOverModal, premoveQueue.length, clearPremoveQueue, flipBoard, history.length, settings.uiTapSound]);

  // Match Actions
  const confirmPendingMove = useCallback(() => {
    if (!pendingMove) return;
    const { from, to, promotion } = pendingMove;
    setPendingMove(null);
    makeMove(from, to, promotion);
  }, [pendingMove, makeMove]);

  const cancelPendingMove = useCallback(() => {
    setPendingMove(null);
    setSelectedSquare(null);
  }, []);

  const handleTakeback = useCallback(() => {
    setPendingMove(null);
    setCoachWarning(null);
    if (gameMode === 'online') {
      if (onlineRole === 'spectator' || gameStatus !== 'playing' || history.length === 0) return;
      channelRef.current?.send({ type: 'takeback_offer' });
      setOnlineTakebackOffer('outgoing');
      showToast('Takeback request sent');
      return;
    }
    if ((gameMode !== 'bot' && gameMode !== 'local' && gameMode !== 'analysis') || history.length === 0) return;
    clearTimeout(botTimerRef.current);
    setBotThinking(false);
    const popCount = gameMode === 'bot' && chess.turn() === humanColor && history.length >= 2 ? 2 : 1;
    const nextHist = history.slice(0, Math.max(0, history.length - popCount));
    const fresh = new Chess(startFen);
    for (const m of nextHist) { try { fresh.move(m.san); } catch { break; } }
    setChess(fresh);
    setHistory(nextHist);
    setViewPly(nextHist.length);
    setGameStatus('playing');
    setGameResult(null);
    setShowGameOverModal(false);
    soundEngine.play('move');
  }, [gameMode, history, chess, humanColor, startFen]);

  const handleResign = useCallback(() => {
    if (gameStatus !== 'playing' || (gameMode === 'online' && onlineRole === 'spectator')) return;
    const winner = (gameMode === 'bot' || gameMode === 'online') ? (humanColor === 'w' ? 'b' : 'w') : chess.turn() === 'w' ? 'b' : 'w';
    if (gameMode === 'online') {
      channelRef.current?.send({ type: 'resign' });
    }
    const res = { winner, reason: 'Resignation' };
    setGameStatus('finished');
    setGameResult(res);
    setShowGameOverModal(true);
    setConfirmResign(false);
    setPremoveQueue([]);
    soundEngine.play('gameEnd');
    recordFinishedGame(res, chess, history);
  }, [gameStatus, gameMode, humanColor, chess, history, recordFinishedGame]);

  const handleOfferDraw = useCallback(() => {
    if (gameStatus !== 'playing' || (gameMode === 'online' && onlineRole === 'spectator')) return;
    if (gameMode === 'bot') {
      setBotThinking(true);
      setBotThinkLabel('Evaluating draw');
      setTimeout(() => {
        setBotThinking(false);
        const botSign = humanColor === 'w' ? -1 : 1;
        if (evalScore * botSign <= 60 && history.length >= 10) {
          const res = { winner: 'draw', reason: 'Draw by Agreement' };
          setGameStatus('finished');
          setGameResult(res);
          setShowGameOverModal(true);
          soundEngine.play('gameEnd');
          recordFinishedGame(res, chess, history);
        } else {
          showToast(`${selectedBot.name} declined your draw offer.`);
        }
      }, 1100);
    } else if (gameMode === 'online') {
      channelRef.current?.send({ type: 'draw_offer' });
      setOnlineDrawOffer('outgoing');
      showToast('Draw offer sent');
    } else {
      const res = { winner: 'draw', reason: 'Draw by Agreement' };
      setGameStatus('finished');
      setGameResult(res);
      setShowGameOverModal(true);
      soundEngine.play('gameEnd');
      recordFinishedGame(res, chess, history);
    }
  }, [gameStatus, gameMode, humanColor, evalScore, history, selectedBot, chess, recordFinishedGame, showToast]);

  const requestHint = useCallback(() => {
    if (gameMode === 'puzzle') {
      const activeList = rushActive ? [...PUZZLES].sort((a, b) => a.rating - b.rating) : filteredPuzzles;
      const p = activeList[puzzleIdx % activeList.length];
      const uci = p?.moves[puzzleMoveIdx];
      if (uci) setHintArrow({ from: uci.slice(0, 2), to: uci.slice(2, 4), color: '#C8A96E' });
      return;
    }
    if (multiPvLines[0]?.pv?.[0]) {
      const uci = multiPvLines[0].pv[0];
      setHintArrow({ from: uci.slice(0, 2), to: uci.slice(2, 4), color: '#C8A96E' });
      return;
    }
    const legal = chess.moves({ verbose: true });
    if (legal.length > 0) {
      const best = legal.find((m) => m.flags.includes('c') || m.san.includes('#') || m.san.includes('+')) || legal[0];
      setHintArrow({ from: best.from, to: best.to, color: '#C8A96E' });
    } else {
      showToast('No legal moves available');
    }
  }, [gameMode, rushActive, filteredPuzzles, puzzleIdx, puzzleMoveIdx, multiPvLines, chess, showToast]);

  const importPgnOrFen = useCallback(
    (text) => {
      const trimmed = text.trim();
      if (!trimmed) return false;
      try {
        // Try FEN first
        if (trimmed.split(' ').length >= 4 && trimmed.includes('/')) {
          const c = new Chess(trimmed);
          startNewGame({ mode: 'analysis', customFen: c.fen() });
          setActiveTab('analyze');
          setAnalyzeSubTab('analysis');
          showToast('FEN position loaded');
          return true;
        }
        // Try PGN
        const c = new Chess();
        if (typeof c.loadPgn === 'function') c.loadPgn(trimmed);
        else c.load_pgn?.(trimmed);
        const hist = c.history({ verbose: true });
        if (hist.length === 0) return false;
        setStartFen(new Chess().fen());
        setChess(c);
        setHistory(hist);
        setViewPly(hist.length);
        setGameMode('analysis');
        setActiveTab('analyze');
        setAnalyzeSubTab('analysis');
        showToast(`Loaded PGN (${hist.length} plies)`);
        return true;
      } catch {
        showToast('Invalid FEN or PGN format');
        return false;
      }
    },
    [startNewGame, showToast]
  );

  const pickNextCoordSquare = useCallback((prevSq) => {
    const files = 'abcdefgh';
    let sq = prevSq;
    while (sq === prevSq) {
      sq = files[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8));
    }
    return sq;
  }, []);

  const startCoordSprint = useCallback((side = 'w') => {
    setOrientation(side);
    setCoordScore(0);
    setCoordAttempts(0);
    setCoordStreak(0);
    setCoordTime(30);
    setCoordFinished(false);
    setCoordFlash(null);
    setCoordTarget(pickNextCoordSquare(''));
    setCoordActive(true);
    soundEngine.play('gameStart');
  }, [pickNextCoordSquare]);

  const handleCoordGuess = useCallback((sq) => {
    if (!coordActive) return;
    const ok = sq === coordTarget;
    setCoordAttempts((a) => a + 1);
    setCoordFlash({ sq, ok, id: Date.now() });
    setTimeout(() => setCoordFlash(null), 260);
    if (ok) {
      setCoordScore((s) => s + 1);
      setCoordStreak((st) => st + 1);
      setCoordTarget((prev) => pickNextCoordSquare(prev));
      soundEngine.play('move');
    } else {
      setCoordStreak(0);
      soundEngine.play('illegal');
    }
  }, [coordActive, coordTarget, pickNextCoordSquare]);

  useEffect(() => {
    if (!coordActive) return;
    const id = setInterval(() => {
      setCoordTime((prev) => {
        if (prev <= 1) {
          setCoordActive(false);
          setCoordFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [coordActive]);

  useEffect(() => {
    if (coordFinished && coordScore > coordBest) {
      setCoordBest(coordScore);
      try {
        localStorage.setItem('chess_coord_best_v1', String(coordScore));
      } catch {}
    }
  }, [coordFinished, coordScore, coordBest]);

  const savePositionBookmark = useCallback((customName = '') => {
    const fen = chessAtPly.fen();
    const label = (customName || '').trim() || openingInfo?.name || `Position (Move ${Math.ceil(viewPly / 2) || 1})`;
    const entry = {
      id: `pos_${Date.now()}`,
      name: label,
      eco: openingInfo?.eco || '',
      fen,
      createdAt: new Date().toISOString(),
    };
    setSavedPositions((prev) => {
      const next = [entry, ...prev.filter((p) => p.fen !== fen)].slice(0, 30);
      try {
        localStorage.setItem('chess_bookmarks_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
    showToast('Position bookmarked');
  }, [chessAtPly, openingInfo, viewPly, showToast]);

  const deletePositionBookmark = useCallback((id) => {
    setSavedPositions((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem('chess_bookmarks_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const resetAllData = useCallback(() => {
    try {
      localStorage.removeItem('chess_settings_v5');
      localStorage.removeItem('chess_ratings_v5');
      localStorage.removeItem('chess_history_v5');
      localStorage.removeItem('chess_rush_bests_v5');
      localStorage.removeItem('chess_bookmarks_v1');
      localStorage.removeItem('chess_coord_best_v1');
      localStorage.removeItem('chess_activity_days_v1');
      localStorage.removeItem('chess_lessons_done_v1');
      localStorage.removeItem('chess_solo_done_v1');
      localStorage.removeItem('chess_tournament_v1');
      localStorage.removeItem('chess_tournament_trophies_v1');
      setTournament(null);
      setTournamentTrophies([]);
      setActivityDays([]);
      setLessonsDone([]);
      setSoloSolvedIds([]);
    } catch {}
    setSettings(DEFAULT_SETTINGS);
    setRatings(DEFAULT_RATINGS);
    setSavedGames([]);
    setSavedPositions([]);
    setCoordBest(0);
    setRushBests({ timed: 0, survival: 0 });
    showToast('Local data reset to defaults');
  }, [showToast]);

  return (
    <ChessContext.Provider
      value={{
        settings, updateSetting, ratings, setRatings, savedGames, rushBests, activityDays,
        activeTab, setActiveTab, playSubTab, setPlaySubTab, analyzeSubTab, setAnalyzeSubTab,
        puzzleSubTab, setPuzzleSubTab, drawerOpen, setDrawerOpen, drawerTab, setDrawerTab,
        zenMode, setZenMode, showExportModal, setShowExportModal, toastMsg, showToast,
        startFen, chess, chessAtPly, history, setHistory, viewPly, setViewPly,
        trackedPieces, lastCaptured, lastMove, openingInfo, materialBalance,
        orientation, setOrientation, flipBoard, suppressTransition, justDroppedId, captureGhost,
        gameMode, setGameMode, selectedBot, setSelectedBot, timeControl, setTimeControl,
        humanColor, setHumanColor, colorChoice, setColorChoice,
        gameVariant, setGameVariant, activeVariant, checkCounts, chess960Info, setChess960Info,
        oddsConfig, setOddsConfig, customVariantFen, setCustomVariantFen,
        customTcOpen, setCustomTcOpen, customTcMins, setCustomTcMins, customTcInc, setCustomTcInc,
        pendingMove, setPendingMove, confirmPendingMove, cancelPendingMove,
        coachWarning, setCoachWarning, coachLevel, setCoachLevel, coachFeedback, setCoachFeedback,
        gameStatus, gameResult, lastRatingDelta,
        showGameOverModal, setShowGameOverModal, showPuzzleSolvedModal, setShowPuzzleSolvedModal, confirmResign, setConfirmResign,
        installPrompt, isOnline, promptInstall,
        whiteTime, blackTime, botThinking, botThinkLabel,
        selectedSquare, setSelectedSquare, pendingPromotion, setPendingPromotion,
        premoveQueue, enqueuePremove, clearPremoveQueue,
        userHighlights, setUserHighlights, userArrows, setUserArrows,
        drawMode, setDrawMode, drawColor, setDrawColor,
        clearAnnotations: () => { setUserHighlights([]); setUserArrows([]); },
        hintArrow, setHintArrow, explorerHoverArrow, setExplorerHoverArrow, sanInputRef,
        evalScore, multiPvLines, engineBackend, savedMainLine, setSavedMainLine,
        reviewData, isReviewing, runGameReview, retryState, setRetryState,
        clockPaused, setClockPaused,
        toggleClockPause: () => setClockPaused((p) => { showToast(!p ? 'Clock paused' : 'Clock resumed'); return !p; }),
        addBonusTime: (sec = 15) => {
          if (gameStatus !== 'playing' || timeControl?.base == null) return;
          if (gameMode === 'bot') {
            if (humanColor === 'w') setWhiteTime((t) => (t != null ? t + sec : t));
            else setBlackTime((t) => (t != null ? t + sec : t));
          } else {
            if (chess.turn() === 'w') setWhiteTime((t) => (t != null ? t + sec : t));
            else setBlackTime((t) => (t != null ? t + sec : t));
          }
          showToast(`+${sec}s added`);
        },
        seriesLength, setSeriesLength, matchSeries,
        tournament, tournamentTrophies, tournamentPresetId, setTournamentPresetId,
        tournamentTcId, setTournamentTcId, startTournament, playNextTournamentMatch,
        abandonTournament, lastTournamentNotice,
        editorFen, setEditorFen, editorTool, setEditorTool,
        libraryMode, setLibraryMode, activeLessonId, lessonStepIdx, lessonFeedback, lessonsDone, loadLessonStep,
        soloIdx, soloPieces, soloHistory, soloSolvedIds, loadSoloPuzzle, makeSoloMove, undoSoloMove,
        puzzleFilter, setPuzzleFilter, filteredPuzzles, puzzleIdx, setPuzzleIdx,
        dailyPuzzle, dailyPuzzleState, dailySolvedToday, launchDailyPuzzle,
        puzzleMoveIdx, puzzleFeedback, puzzleDelta, loadPuzzle,
        rushActive, setRushActive, rushMode, setRushMode, rushTime, setRushTime,
        rushStrikes, setRushStrikes, rushScore, setRushScore, rushLog, setRushLog,
        rushFinished, setRushFinished, battleBot, setBattleBot, battleOppScore, setBattleOppScore, battleOppStrikes, setBattleOppStrikes,
        coordActive, setCoordActive, coordFinished, coordTime, coordTarget,
        coordScore, coordAttempts, coordStreak, coordBest,
        coordHideLabels, setCoordHideLabels, coordFlash,
        startCoordSprint, handleCoordGuess,
        savedPositions, savePositionBookmark, deletePositionBookmark,
        onlineRoomCode, setOnlineRoomCode, onlineConnected, onlineStatus,
        onlinePlayerName, setOnlinePlayerName, onlineRole, setOnlineRole,
        onlineOpponent, onlineDrawOffer, respondDrawOffer, onlineTakebackOffer, respondTakebackOffer, onlinePlayers, spectatorCount,
        onlineRematchOffer, handleOnlineRematch,
        onlineChat, sendOnlineChat, unreadChatCount, setUnreadChatCount,
        lobbySearching, setLobbySearching, lobbyChallenges, acceptLobbyChallenge,
        startNewGame, makeMove, handleTakeback, handleResign, handleOfferDraw,
        requestHint, importPgnOrFen, resetAllData, liveAnnouncement,
      }}
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      {children}
    </ChessContext.Provider>
  );
}

const useChess = () => useContext(ChessContext);

// ============================================================================
// INTERACTIVE CHESS BOARD (60FPS GLIDE, TOUCH DRAG-OFFSET, ARROWS, PREMOVES)
// ============================================================================
function ChessBoard() {
  const {
    settings, chess, chessAtPly, trackedPieces, lastMove, orientation,
    suppressTransition, justDroppedId, captureGhost, gameMode, humanColor,
    gameStatus, viewPly, history, selectedSquare, setSelectedSquare,
    pendingPromotion, setPendingPromotion, pendingMove, setPendingMove, premoveQueue, enqueuePremove,
    clearPremoveQueue, userHighlights, setUserHighlights, userArrows, setUserArrows, drawMode, drawColor,
    hintArrow, explorerHoverArrow, multiPvLines, activeTab, analyzeSubTab, puzzleSubTab, coordActive, coordHideLabels, coordFlash, handleCoordGuess,
    soloPieces, makeSoloMove,
    editorFen, setEditorFen, editorTool, makeMove, retryState, activeVariant, onlineRole,
  } = useChess();

  const boardRef = useRef(null);
  const [dragState, setDragState] = useState(null);
  const [rightDragFrom, setRightDragFrom] = useState(null);
  const [drawDrag, setDrawDrag] = useState(null);

  const isEditor = activeTab === 'analyze' && analyzeSubTab === 'editor';
  const isCoordMode = activeTab === 'puzzles' && puzzleSubTab === 'coords' && coordActive;
  const isSoloMode = activeTab === 'puzzles' && puzzleSubTab === 'solo';
  const theme = BOARD_THEMES[settings.boardThemeId] || BOARD_THEMES.green;
  const animMs = suppressTransition ? 0 : ANIM_SPEEDS[settings.animSpeedId]?.ms ?? 200;

  // Editor Board Pieces
  const editorPieces = useMemo(() => {
    if (!isEditor) return [];
    const parts = editorFen.split(' ')[0].split('/');
    const list = [];
    for (let r = 0; r < 8; r++) {
      let c = 0;
      for (const ch of parts[r] || '') {
        if (ch >= '1' && ch <= '8') c += parseInt(ch, 10);
        else {
          const sq = `${String.fromCharCode(97 + c)}${8 - r}`;
          list.push({ id: `ed_${sq}`, square: sq, type: ch.toLowerCase(), color: ch === ch.toUpperCase() ? 'w' : 'b' });
          c++;
        }
      }
    }
    return list;
  }, [isEditor, editorFen]);

  const isFogActive = activeVariant === 'fog' && gameStatus === 'playing' && gameMode !== 'analysis' && activeTab === 'play';
  const fogVisibleSquares = useMemo(() => {
    if (!isFogActive) return null;
    const persp = gameMode === 'bot' ? humanColor : chess.turn();
    return computeFogVisibleSquares(chess, persp);
  }, [isFogActive, chess, gameMode, humanColor]);

  const activePieces = isEditor ? editorPieces : isSoloMode ? soloPieces : trackedPieces;

  const legalTargets = useMemo(() => {
    if (isEditor || !selectedSquare || !settings.showLegalMoves) return new Map();
    if (isSoloMode) {
      const mover = soloPieces.find((p) => p.square === selectedSquare);
      const map = new Map();
      if (mover && (mover.captures || 0) < 2) {
        soloPieces.forEach((target) => {
          if (canCaptureSolo(mover, target.square, soloPieces)) {
            map.set(target.square, { to: target.square, captured: target.type });
          }
        });
      }
      return map;
    }
    const moves = chessAtPly.moves({ square: selectedSquare, verbose: true });
    const map = new Map();
    moves.forEach((m) => map.set(m.to, m));
    return map;
  }, [isEditor, isSoloMode, soloPieces, selectedSquare, chessAtPly, settings.showLegalMoves]);

  const kingInCheckSq = useMemo(() => {
    if (isEditor || !isCheck(chessAtPly)) return null;
    const turn = chessAtPly.turn();
    const b = chessAtPly.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = b[r][c];
        if (p && p.type === 'k' && p.color === turn) return `${String.fromCharCode(97 + c)}${8 - r}`;
      }
    }
    return null;
  }, [isEditor, chessAtPly]);

  const getSquareFromClient = useCallback(
    (clientX, clientY, isTouch = false) => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const offsetY = isTouch && settings.touchDragOffset ? -54 : 0;
      const col = Math.floor(((clientX - rect.left) / rect.width) * 8);
      const row = Math.floor(((clientY + offsetY - rect.top) / rect.height) * 8);
      return coordsToSquare(col, row, orientation);
    },
    [orientation, settings.touchDragOffset]
  );

  const editBoardSquare = useCallback(
    (sq, pieceCode) => {
      const parts = editorFen.split(' ');
      const grid = Array.from({ length: 8 }, () => Array(8).fill(null));
      const rows = parts[0].split('/');
      for (let r = 0; r < 8; r++) {
        let c = 0;
        for (const ch of rows[r] || '') {
          if (ch >= '1' && ch <= '8') c += parseInt(ch, 10);
          else grid[r][c++] = ch;
        }
      }
      const f = sq.charCodeAt(0) - 97;
      const r = 8 - parseInt(sq[1], 10);
      grid[r][f] = pieceCode;
      const newPlacement = grid
        .map((row) => {
          let out = '', empty = 0;
          for (const cell of row) {
            if (!cell) empty++;
            else {
              if (empty) { out += empty; empty = 0; }
              out += cell;
            }
          }
          if (empty) out += empty;
          return out;
        })
        .join('/');
      parts[0] = newPlacement;
      setEditorFen(parts.join(' '));
    },
    [editorFen, setEditorFen]
  );

  const attemptMove = useCallback(
    (from, to, droppedId = null) => {
      if (from === to) return false;
      if (isSoloMode) {
        return makeSoloMove(from, to);
      }
      if (gameMode === 'online' && onlineRole === 'spectator') return false;
      const isBotTurnWait = (gameMode === 'bot' || gameMode === 'online') && gameStatus === 'playing' && chess.turn() !== humanColor && viewPly === history.length;
      if (isBotTurnWait) {
        if (settings.allowPremoves === false) return false;
        enqueuePremove(from, to);
        setSelectedSquare(null);
        return true;
      }

      const piece = chessAtPly.get(from);
      const isPromo = piece?.type === 'p' && ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'));
      const legal = chessAtPly.moves({ square: from, verbose: true }).some((m) => m.to === to);
      if (!legal) return false;

      if (isPromo && !settings.autoQueen) {
        setPendingPromotion({ from, to, color: piece.color });
        setSelectedSquare(null);
        return true;
      }
      if (settings.confirmMoves && (gameMode === 'bot' || gameMode === 'local') && gameStatus === 'playing' && viewPly === history.length) {
        try {
          const probe = new Chess(chess.fen());
          const mv = probe.move({ from, to, promotion: 'q' });
          if (mv) {
            setPendingMove({ from, to, promotion: 'q', san: mv.san });
            setSelectedSquare(null);
            return true;
          }
        } catch {}
      }
      return makeMove(from, to, 'q', { droppedPieceId: droppedId });
    },
    [gameMode, gameStatus, chess, humanColor, viewPly, history.length, enqueuePremove, chessAtPly, settings.allowPremoves, settings.autoQueen, settings.confirmMoves, makeMove, setSelectedSquare, setPendingPromotion, setPendingMove]
  );

  const handlePointerDown = (e) => {
    if (e.button === 2) {
      const sq = getSquareFromClient(e.clientX, e.clientY, false);
      if (sq) setRightDragFrom(sq);
      return;
    }
    if (e.pointerType !== 'touch' && e.button !== 0) return;

    const isTouch = e.pointerType === 'touch';
    const sq = getSquareFromClient(e.clientX, e.clientY, false);
    if (!sq) return;

    if (isCoordMode) {
      handleCoordGuess(sq);
      return;
    }
    if (isEditor) {
      if (editorTool.mode === 'erase') editBoardSquare(sq, null);
      else if (editorTool.mode === 'place') {
        const ch = editorTool.piece[0] === 'w' ? editorTool.piece[1].toUpperCase() : editorTool.piece[1].toLowerCase();
        editBoardSquare(sq, ch);
      }
      return;
    }
    if (drawMode) {
      e.preventDefault();
      setDrawDrag({ from: sq, to: sq });
      return;
    }

    setUserHighlights([]);
    setUserArrows([]);
    setPendingPromotion(null);

    const clickedPiece = activePieces.find((p) => p.square === sq);
    if (selectedSquare && selectedSquare !== sq) {
      const moved = attemptMove(selectedSquare, sq);
      if (moved) return;
    }

    if (clickedPiece) {
      const canDrag =
        isSoloMode ? (clickedPiece.captures || 0) < 2 : (
          gameMode === 'analysis' ||
          retryState ||
          (gameMode === 'bot' && clickedPiece.color === humanColor) ||
          (gameMode !== 'bot' && clickedPiece.color === chessAtPly.turn())
        );

      if (canDrag) {
        setSelectedSquare(sq);
        const rect = boardRef.current.getBoundingClientRect();
        setDragState({
          piece: clickedPiece,
          from: sq,
          startX: e.clientX,
          startY: e.clientY,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          hoverSq: sq,
          isDragging: false,
          isTouch,
        });
      } else {
        setSelectedSquare(null);
      }
    } else {
      setSelectedSquare(null);
    }
  };

  useEffect(() => {
    if (!dragState) return;
    const onMove = (e) => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return;
      const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      const hoverSq = getSquareFromClient(e.clientX, e.clientY, dragState.isTouch);
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              x: e.clientX - rect.left,
              y: e.clientY - rect.top,
              hoverSq,
              isDragging: prev.isDragging || dist > (dragState.isTouch ? 12 : 5),
            }
          : null
      );
    };
    const onUp = (e) => {
      if (dragState.isDragging) {
        const targetSq = getSquareFromClient(e.clientX, e.clientY, dragState.isTouch);
        if (targetSq && targetSq !== dragState.from) {
          attemptMove(dragState.from, targetSq, dragState.piece.id);
        }
      }
      setDragState(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragState, getSquareFromClient, attemptMove]);

  useEffect(() => {
    if (!drawDrag) return;
    const cObj = DRAW_COLORS.find((c) => c.id === drawColor) || DRAW_COLORS[0];
    const onMove = (e) => {
      const sq = getSquareFromClient(e.clientX, e.clientY, false);
      if (sq) setDrawDrag((prev) => (prev ? { ...prev, to: sq } : null));
    };
    const onUp = (e) => {
      const targetSq = getSquareFromClient(e.clientX, e.clientY, false) || drawDrag.to;
      if (targetSq === drawDrag.from) {
        setUserHighlights((prev) => {
          const exists = prev.some((h) => (typeof h === 'string' ? h === targetSq : h.sq === targetSq));
          if (exists) return prev.filter((h) => (typeof h === 'string' ? h !== targetSq : h.sq !== targetSq));
          return [...prev, { sq: targetSq, color: cObj.hl }];
        });
      } else {
        const key = `${drawDrag.from}-${targetSq}`;
        setUserArrows((prev) =>
          prev.some((a) => a.key === key)
            ? prev.filter((a) => a.key !== key)
            : [...prev, { key, from: drawDrag.from, to: targetSq, color: cObj.arrow }]
        );
      }
      setDrawDrag(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [drawDrag, drawColor, getSquareFromClient, setUserHighlights, setUserArrows]);

  const handleContextMenu = (e) => {
    e.preventDefault();
    if (premoveQueue.length > 0) {
      clearPremoveQueue();
      setRightDragFrom(null);
      return;
    }
    const sq = getSquareFromClient(e.clientX, e.clientY, false);
    if (!sq || !rightDragFrom) return;
    if (sq === rightDragFrom) {
      setUserHighlights((prev) => (prev.includes(sq) ? prev.filter((s) => s !== sq) : [...prev, sq]));
    } else {
      const key = `${rightDragFrom}-${sq}`;
      setUserArrows((prev) => (prev.some((a) => a.key === key) ? prev.filter((a) => a.key !== key) : [...prev, { key, from: rightDragFrom, to: sq, color: theme.arrow }]));
    }
    setRightDragFrom(null);
  };

  // Combine all board arrows (User + Hint + Explorer Hover + Multi-PV)
  const allArrows = useMemo(() => {
    const arr = [...userArrows];
    if (drawDrag && drawDrag.to && drawDrag.to !== drawDrag.from) {
      const cObj = DRAW_COLORS.find((c) => c.id === drawColor) || DRAW_COLORS[0];
      arr.push({ key: 'draw_preview', from: drawDrag.from, to: drawDrag.to, color: cObj.arrow });
    }
    if (activeTab === 'analyze' && analyzeSubTab === 'analysis' && settings.showMultiPvArrows) {
      multiPvLines.slice(0, 3).forEach((ln, idx) => {
        const uci = ln.pv?.[0];
        if (uci) {
          arr.push({
            key: `mpv_${idx}_${uci}`,
            from: uci.slice(0, 2),
            to: uci.slice(2, 4),
            color: idx === 0 ? 'rgba(129, 182, 76, 0.85)' : 'rgba(130, 148, 168, 0.55)',
          });
        }
      });
    }
    if (explorerHoverArrow) {
      arr.push({ key: 'exp_hover', ...explorerHoverArrow, color: 'rgba(129, 182, 76, 0.82)' });
    }
    if (hintArrow) {
      arr.push({ key: 'hint_arr', ...hintArrow });
    }
    return arr;
  }, [userArrows, drawDrag, drawColor, activeTab, analyzeSubTab, settings.showMultiPvArrows, multiPvLines, explorerHoverArrow, hintArrow]);

  // Render SVG Arrows (supports L-shaped Knight arrows)
  const renderArrowSvg = (arrow) => {
    const a = squareToCoords(arrow.from, orientation);
    const b = squareToCoords(arrow.to, orientation);
    const x1 = a.col * 12.5 + 6.25, y1 = a.row * 12.5 + 6.25;
    const x2 = b.col * 12.5 + 6.25, y2 = b.row * 12.5 + 6.25;
    const dx = Math.abs(a.col - b.col), dy = Math.abs(a.row - b.row);
    const isKnight = (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
    const markerId = `ah_${arrow.key.replace(/[^a-zA-Z0-9]/g, '')}`;

    return (
      <g key={arrow.key}>
        <defs>
          <marker id={markerId} markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto">
            <polygon points="0 0, 4 2, 0 4" fill={arrow.color} />
          </marker>
        </defs>
        {isKnight ? (
          <path
            d={`M ${x1} ${y1} L ${dx === 2 ? x2 : x1} ${dx === 2 ? y1 : y2} L ${x2} ${y2}`}
            fill="none"
            stroke={arrow.color}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd={`url(#${markerId})`}
          />
        ) : (
          <line
            x1={x1}
            y1={y1}
            x2={x2 - (x2 - x1) * 0.08}
            y2={y2 - (y2 - y1) * 0.08}
            stroke={arrow.color}
            strokeWidth="2.1"
            strokeLinecap="round"
            markerEnd={`url(#${markerId})`}
          />
        )}
      </g>
    );
  };

  // Clamped Anchored Promotion Popover
  const renderPromotionPopover = () => {
    if (!pendingPromotion) return null;
    const { col, row } = squareToCoords(pendingPromotion.to, orientation);
    const clampedCol = Math.min(7, Math.max(0, col));
    const openDownward = row <= 3;

    return (
      <div
        className="absolute z-50 bg-[#172135] border border-white/[0.12] rounded-lg flex flex-col overflow-hidden"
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
            onClick={(e) => {
              e.stopPropagation();
              const { from, to } = pendingPromotion;
              setPendingPromotion(null);
              if (settings.confirmMoves && (gameMode === 'bot' || gameMode === 'local') && gameStatus === 'playing' && viewPly === history.length) {
                try {
                  const probe = new Chess(chess.fen());
                  const mv = probe.move({ from, to, promotion: p });
                  if (mv) {
                    setPendingMove({ from, to, promotion: p, san: mv.san });
                    return;
                  }
                } catch {}
              }
              makeMove(from, to, p);
            }}
            className="aspect-square w-full flex items-center justify-center hover:bg-[#243452] transition-colors p-1"
          >
            <ChessPieceSvg type={p} color={pendingPromotion.color} pieceSetId={settings.pieceSetId} />
          </button>
        ))}
      </div>
    );
  };

  const coordPos = settings.coordPosition || (settings.showCoordinates ? 'inside' : 'off');
  const rankLabels = orientation === 'w' ? ['8','7','6','5','4','3','2','1'] : ['1','2','3','4','5','6','7','8'];
  const fileLabels = orientation === 'w' ? ['a','b','c','d','e','f','g','h'] : ['h','g','f','e','d','c','b','a'];

  const boardCore = (
    <div
      ref={boardRef}
      onPointerDown={handlePointerDown}
      onContextMenu={handleContextMenu}
      className="relative w-full aspect-square rounded-md overflow-hidden select-none touch-none"
      role="grid"
      aria-label="Chessboard"
    >
      {/* 64 Squares Layer */}
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {Array.from({ length: 64 }).map((_, idx) => {
          const row = Math.floor(idx / 8);
          const col = idx % 8;
          const sq = coordsToSquare(col, row, orientation);
          const isLight = (row + col) % 2 === 0;
          const isFogged = Boolean(fogVisibleSquares && !fogVisibleSquares.has(sq));
          const isKothHill = activeVariant === 'koth' && KOTH_HILL_SQUARES.has(sq) && activeTab === 'play';
          const isLast = !isFogged && settings.highlightLastMove !== false && !isEditor && lastMove && (lastMove.from === sq || lastMove.to === sq);
          const isSelected = selectedSquare === sq;
          const userHlObj = userHighlights.find((h) => (typeof h === 'string' ? h === sq : h.sq === sq));
          const pmIdx = premoveQueue.findIndex((p) => p.from === sq || p.to === sq);
          const isPendingSq = pendingMove && (pendingMove.from === sq || pendingMove.to === sq);
          const isHoverTarget = dragState?.isDragging && dragState.hoverSq === sq;
          const legalMove = legalTargets.get(sq);

          let bg = isLight ? theme.light : theme.dark;
          if (isLast) bg = isLight ? theme.lastLight : theme.lastDark;

          return (
            <div key={sq} className="relative w-full h-full" style={{ backgroundColor: bg }}>
              {isSelected && <div className="absolute inset-0 bg-[#f6f669]/55" />}
              {userHlObj && <div className="absolute inset-0" style={{ backgroundColor: typeof userHlObj === 'object' ? userHlObj.color : theme.highlight }} />}
              {pmIdx !== -1 && <div className="absolute inset-0 bg-[#b83227]/55" />}
              {coordFlash && coordFlash.sq === sq && (
                <div className={`absolute inset-0 pointer-events-none z-20 ${coordFlash.ok ? 'bg-emerald-500/70' : 'bg-rose-500/75'}`} />
              )}
              {isPendingSq && (
                <div className="absolute inset-0 pointer-events-none z-10 ring-2 ring-inset ring-white bg-white/20" />
              )}
              {isKothHill && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                  <div className="w-[34%] h-[34%] rotate-45 border border-white/30 bg-white/10" />
                </div>
              )}
              {kingInCheckSq === sq && !isFogged && (
                <div className="absolute inset-0" style={{ background: 'radial-gradient(circle, rgba(220,40,35,0.9) 10%, rgba(190,25,25,0.45) 68%, transparent 100%)' }} />
              )}
              {isHoverTarget && (
                <div className="absolute inset-0 border-[3px] border-white/80 pointer-events-none z-20" />
              )}

              {/* Embedded Coordinates */}
              {coordPos === 'inside' && !(isCoordMode && coordHideLabels) && col === 0 && (
                <span
                  className="absolute top-[2px] left-[3px] text-[12px] font-bold leading-none pointer-events-none"
                  style={{ color: isLight ? theme.dark : theme.light }}
                >
                  {sq[1]}
                </span>
              )}
              {coordPos === 'inside' && !(isCoordMode && coordHideLabels) && row === 7 && (
                <span
                  className="absolute bottom-[2px] right-[3px] text-[12px] font-bold leading-none pointer-events-none"
                  style={{ color: isLight ? theme.dark : theme.light }}
                >
                  {sq[0]}
                </span>
              )}

              {/* Legal Move Cues */}
              {legalMove && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                  {legalMove.captured ? (
                    <div
                      className="w-[86%] h-[86%] rounded-full transition-transform duration-150"
                      style={{
                        border: '3.5px solid rgba(0, 0, 0, 0.22)',
                      }}
                    />
                  ) : (
                    <div
                      className="w-[26%] h-[26%] rounded-full transition-transform duration-150"
                      style={{
                        backgroundColor: 'rgba(0, 0, 0, 0.22)',
                      }}
                    />
                  )}
                </div>
              )}

              {/* Fog of War Veil */}
              {isFogged && (
                <div className="absolute inset-0 bg-[#0E1624]/95 border border-white/[0.06]/40 pointer-events-none z-30" />
              )}

              {/* Multi-Premove Queue Badge */}
              {premoveQueue.length >= 2 && premoveQueue.map((pm, i) =>
                pm.to === sq ? (
                  <span key={i} className="absolute top-0.5 right-0.5 z-20 w-4 h-4 rounded-full bg-[#b83227] text-white text-[12px] font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                ) : null
              )}
            </div>
          );
        })}
      </div>

      {/* Capture Dissolve Ghost */}
      {captureGhost && (
        (() => {
          const { col, row } = squareToCoords(captureGhost.square, orientation);
          return (
            <div
              className="absolute top-0 left-0 w-[12.5%] h-[12.5%] pointer-events-none z-10"
              style={{ transform: `translate3d(${col * 100}%, ${row * 100}%, 0)`, willChange: 'transform' }}
            >
              <div className="w-full h-full animate-capture-fade" style={{ willChange: 'transform, opacity' }}>
                <ChessPieceSvg type={captureGhost.type} color={captureGhost.color} pieceSetId={settings.pieceSetId} />
              </div>
            </div>
          );
        })()
      )}

      {/* 60fps Coordinate-Tracked Piece Layer */}
      <div className="absolute inset-0 pointer-events-none">
        {activePieces.map((p) => {
          const { col, row } = squareToCoords(p.square, orientation);
          const isBeingDragged = dragState?.isDragging && dragState.piece.id === p.id;
          const isJustMoved = lastMove && lastMove.to === p.square;
          const duration = justDroppedId === p.id ? 0 : animMs;

          const shouldSettle = isJustMoved && justDroppedId !== p.id && duration > 0;
          return (
            <div
              key={p.id}
              className="absolute top-0 left-0 w-[12.5%] h-[12.5%] p-[0.4%]"
              style={{
                transform: `translate3d(${col * 100}%, ${row * 100}%, 0)`,
                transition: duration > 0 ? `transform ${duration}ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 140ms ease-out` : 'none',
                opacity: (isBeingDragged || (settings.blindfoldMode && !isEditor) || (fogVisibleSquares && !fogVisibleSquares.has(p.square))) ? 0 : 1,
                zIndex: isJustMoved ? 25 : 15,
                willChange: 'transform, opacity',
                backfaceVisibility: 'hidden',
              }}
            >
              <ChessPieceSvg type={p.type} color={p.color} pieceSetId={settings.pieceSetId} />
            </div>
          );
        })}
      </div>

      {/* Dragged Floating Piece (With Mobile Touch Drag-Offset) */}
      {dragState?.isDragging && !(settings.blindfoldMode && !isEditor) && (
        <div
          className="absolute top-0 left-0 w-[12.5%] h-[12.5%] pointer-events-none z-40"
          style={{
            transform: `translate3d(${dragState.x}px, ${dragState.y - (dragState.isTouch && settings.touchDragOffset ? 54 : 0)}px, 0) translate(-50%, -50%) scale(${dragState.isTouch ? 1.18 : 1.08})`,
            willChange: 'transform',
            backfaceVisibility: 'hidden',
          }}
        >
          <ChessPieceSvg type={dragState.piece.type} color={dragState.piece.color} pieceSetId={settings.pieceSetId} />
        </div>
      )}

      {/* SVG Tactical Arrows Overlay */}
      {allArrows.length > 0 && (
        <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none z-30">
          {allArrows.map(renderArrowSvg)}
        </svg>
      )}

      {/* Promotion Popover */}
      {renderPromotionPopover()}
    </div>
  );

  if (coordPos === 'outside' && !(isCoordMode && coordHideLabels)) {
    return (
      <div className="w-full select-none">
        <div className="flex items-stretch gap-1">
          <div className="flex flex-col justify-around items-center w-3.5 shrink-0 text-[12px] font-bold text-[#8F9EB5] tabular-nums">
            {rankLabels.map((r) => (
              <span key={r}>{r}</span>
            ))}
          </div>
          <div className="flex-1 min-w-0">{boardCore}</div>
        </div>
        <div className="flex items-center pl-4.5 pt-1 text-[12px] font-bold text-[#8F9EB5]" style={{ paddingLeft: '18px' }}>
          {fileLabels.map((f) => (
            <span key={f} className="flex-1 text-center">{f}</span>
          ))}
        </div>
      </div>
    );
  }

  return boardCore;
}

// ============================================================================
// EVALUATION BAR & PLAYER PLATE
// ============================================================================
function EvalBar() {
  const { evalScore, orientation } = useChess();
  const clamped = Math.max(-1000, Math.min(1000, evalScore));
  const whitePct = 50 + (clamped / 1000) * 46;
  const topIsWhite = orientation === 'b';
  const label =
    Math.abs(evalScore) > 15000
      ? `M${Math.max(1, Math.round((20000 - Math.abs(evalScore)) / 10))}`
      : (Math.abs(evalScore) / 100).toFixed(1);

  return (
    <div className="w-6 shrink-0 rounded overflow-hidden bg-[#111928]/60 border border-white/[0.08] flex flex-col relative select-none">
      <div
        className="w-full transition-all duration-700 ease-out"
        style={{
          height: `${topIsWhite ? whitePct : 100 - whitePct}%`,
          backgroundColor: topIsWhite ? '#eceae4' : '#3a3835',
        }}
      />
      <div
        className="w-full flex-1"
        style={{ backgroundColor: topIsWhite ? '#3a3835' : '#eceae4' }}
      />
      <span
        className={`absolute left-0 right-0 text-center text-[10.5px] font-bold tabular-nums leading-none px-0.5 ${
          (evalScore >= 0) === topIsWhite ? 'top-1.5 text-[#172135]' : 'bottom-1.5 text-[#172135]'
        }`}
        style={{
          color: (evalScore >= 0 && !topIsWhite) || (evalScore < 0 && topIsWhite) ? '#172135' : '#FFFFFF',
        }}
      >
        {label}
      </span>
    </div>
  );
}

const MINI_PIECE_GLYPHS = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

function MiniBoardPreview({ fen, size = 80 }) {
  const rows = useMemo(() => {
    const boardPart = (fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR').split(' ')[0];
    return boardPart.split('/').slice(0, 8).map((rank) => {
      const cells = [];
      for (const ch of rank) {
        if (/[1-8]/.test(ch)) {
          for (let i = 0; i < Number(ch); i++) cells.push(null);
        } else {
          const isW = ch === ch.toUpperCase();
          cells.push((isW ? 'w' : 'b') + ch.toLowerCase());
        }
      }
      while (cells.length < 8) cells.push(null);
      return cells.slice(0, 8);
    });
  }, [fen]);

  return (
    <div
      className="grid grid-cols-8 rounded overflow-hidden border border-white/[0.12] shrink-0 select-none"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {rows.map((rank, rIdx) =>
        rank.map((piece, cIdx) => {
          const isLight = (rIdx + cIdx) % 2 === 0;
          return (
            <div
              key={`${rIdx}-${cIdx}`}
              className={`flex items-center justify-center leading-none ${
                isLight ? 'bg-[#D6DFEC] text-[#111928]' : 'bg-[#283B5E] text-white'
              }`}
              style={{ fontSize: Math.max(8, Math.floor(size / 9.5)) }}
            >
              {piece ? (
                <span className={piece[0] === 'w' ? 'text-white drop-shadow-[0_1px_1px_rgba(17,25,40,0.85)]' : 'text-[#0B111C]'}>
                  {MINI_PIECE_GLYPHS[piece] || ''}
                </span>
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );
}

function PlayerBar({ side }) {
  const {
    activeTab, gameMode, selectedBot, humanColor, whiteTime, blackTime, chess, settings,
    gameStatus, materialBalance, botThinking, botThinkLabel, ratings, timeControl, clockPaused, activeVariant, checkCounts,
    onlineOpponent, onlinePlayerName, onlineConnected, onlineRole, onlinePlayers, activePuzzle,
  } = useChess();
  const isNonMatchView = activeTab === 'puzzles' || activeTab === 'analyze' || activeTab === 'history';
  if (isNonMatchView) {
    const isBottom = side === humanColor;
    const label = activeTab === 'puzzles'
      ? (isBottom ? (chess.turn() === 'w' ? 'White to Move' : 'Black to Move') : (activePuzzle?.title || 'Tactical Puzzle'))
      : (side === 'w' ? 'White' : 'Black');
    return (
      <div className="flex items-center justify-between gap-2 py-1.5 px-0.5 text-[13px] text-[#8F9EB5]">
        <span className="font-semibold text-white/90 truncate">{label}</span>
        {activeTab === 'puzzles' && !isBottom && activePuzzle?.rating && (
          <span className="text-[12px] font-medium text-[#8F9EB5] tabular-nums">Rating {activePuzzle.rating}</span>
        )}
      </div>
    );
  }
  const isBotSide = gameMode === 'bot' && side !== humanColor;
  const isSpectating = gameMode === 'online' && onlineRole === 'spectator';
  const isOnlineOpp = gameMode === 'online' && !isSpectating && side !== humanColor;
  const specPlayer = isSpectating ? onlinePlayers?.[side] : null;
  const isTurn = gameStatus === 'playing' && chess.turn() === side;
  const seconds = side === 'w' ? whiteTime : blackTime;
  const isLow = settings.lowTimeAlert !== false && seconds != null && seconds < 20;
  const pool = timeControl?.category || 'rapid';
  const userRating = ratings[pool]?.rating || 1200;

  const playerFlagCode = isBotSide
    ? selectedBot.flag
    : isSpectating
    ? specPlayer?.flag
    : isOnlineOpp
    ? onlineOpponent?.flag
    : gameMode === 'local'
    ? null
    : (settings.playerFlag || 'BD');
  const captured = side === 'w' ? materialBalance.capturedByWhite : materialBalance.capturedByBlack;
  const adv = side === 'w' ? materialBalance.diff : -materialBalance.diff;

  return (
    <div className="flex items-center justify-between gap-2.5 py-2 px-0.5">
      <div className="flex items-center gap-2.5 min-w-0">
        <PieceCrestAvatar piece={isBotSide ? selectedBot.piece : 'k'} elo={isBotSide ? selectedBot.elo : isOnlineOpp ? (onlineOpponent?.rating || 1200) : userRating} avatar={isBotSide ? selectedBot.avatar : null} name={isBotSide ? selectedBot.name : isOnlineOpp ? (onlineOpponent?.name || 'Opponent') : undefined} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[16px] font-bold text-white truncate">
              {isBotSide ? selectedBot.name : isSpectating ? (specPlayer?.name || (side === 'w' ? 'White' : 'Black')) : isOnlineOpp ? (onlineOpponent?.name || 'Waiting...') : gameMode === 'local' ? (side === 'w' ? 'White' : 'Black') : (gameMode === 'online' ? onlinePlayerName : 'You')}
            </span>
            {playerFlagCode && <CountryFlag code={playerFlagCode} />}
            <span className="text-[14px] text-[#8F9EB5] tabular-nums">
              ({isBotSide ? selectedBot.elo : isSpectating ? (specPlayer?.rating || '—') : isOnlineOpp ? (onlineOpponent?.rating || '—') : userRating})
            </span>
            {isOnlineOpp && (
              <span className={`w-2 h-2 rounded-full ${onlineOpponent?.connected ? 'bg-white' : onlineConnected ? 'border border-white/40 bg-transparent' : 'bg-[#243452]'}`} title={onlineOpponent?.connected ? 'Opponent connected' : 'Waiting for opponent'} />
            )}
            {activeVariant === '3check' && gameMode !== 'puzzle' && gameMode !== 'analysis' && (
              <span className="text-[12px] font-bold px-1.5 py-0.5 rounded bg-[#243452] text-white border border-[#2D4063] tabular-nums">
                {checkCounts[side] || 0}/3
              </span>
            )}
            {isBotSide && botThinking && (
              <span className="inline-flex items-center text-[12px] font-medium text-[#8F9EB5] bg-[#172135] px-2 py-0.5 rounded border border-white/[0.08]">
                {botThinkLabel}
              </span>
            )}
          </div>
          {settings.showCapturedMaterial !== false && (
            <div className="flex items-center gap-1 h-4">
              {captured.slice(0, 10).map((t, i) => (
                <div key={i} className="w-3.5 h-3.5 -ml-1 first:ml-0">
                  <ChessPieceSvg type={t} color={side === 'w' ? 'b' : 'w'} />
                </div>
              ))}
              {adv > 0 && <span className="text-[13px] font-semibold text-[#8F9EB5] ml-1 tabular-nums">+{adv}</span>}
            </div>
          )}
        </div>
      </div>

      {gameMode !== 'puzzle' && gameMode !== 'analysis' && (
        <div
          className={`px-3.5 py-1.5 rounded-md font-mono text-[17px] font-bold tabular-nums min-w-[86px] text-center border transition-colors ${
            isLow && isTurn
              ? 'bg-[#8f2d26] text-white border-[#b83e35]'
              : isTurn
              ? 'bg-white text-[#121B2C] border-white'
              : 'bg-[#172135] text-[#8F9EB5] border-white/[0.08]'
          }`}
        >
          {clockPaused && isTurn ? 'PAUSED' : formatClock(seconds)}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// RIGHT-HAND PANELS: PLAY, PUZZLES, ANALYZE (MULTI-PV, EXPLORER, REVIEW, EDITOR), HISTORY
// ============================================================================
function MoveListAndSanInput() {
  const { history, viewPly, setViewPly, makeMove, chessAtPly, sanInputRef, reviewData, settings, activeTab } = useChess();
  const liveOpening = useMemo(() => {
    const hit = OPENING_INDEX.get(normalizeFen4(chessAtPly.fen()));
    return hit || null;
  }, [chessAtPly]);
  const [sanValue, setSanValue] = useState('');
  const [sanError, setSanError] = useState(false);

  const pairs = useMemo(() => {
    const out = [];
    for (let i = 0; i < history.length; i += 2) {
      out.push({ num: i / 2 + 1, w: history[i], b: history[i + 1], wPly: i + 1, bPly: i + 2 });
    }
    return out;
  }, [history]);

  const isSanValid = useMemo(() => {
    if (!sanValue.trim()) return false;
    try {
      const c = new Chess(chessAtPly.fen());
      return Boolean(c.move(sanValue.trim()));
    } catch {
      return false;
    }
  }, [sanValue, chessAtPly]);

  const submitSan = (e) => {
    e.preventDefault();
    const raw = sanValue.trim();
    if (!raw) return;
    try {
      const c = new Chess(chessAtPly.fen());
      const mv = c.move(raw);
      if (mv && makeMove(mv.from, mv.to, mv.promotion || 'q')) {
        setSanValue('');
        setSanError(false);
        return;
      }
    } catch {}
    setSanError(true);
    soundEngine.play('error');
    setTimeout(() => setSanError(false), 360);
  };

  const renderMoveBadge = (badge) => {
    const map = {
      brilliant: { s: '!!', bg: '#0C3B4E', border: '#38BDF8', text: '#38BDF8', label: 'Brilliant' },
      great: { s: '!', bg: '#13384C', border: '#60A5FA', text: '#93C5FD', label: 'Great' },
      best: { s: '★', bg: '#12382D', border: '#34D399', text: '#6EE7B7', label: 'Best' },
      book: { s: '📖', bg: '#2B241A', border: '#D4B475', text: '#E7CFA0', label: 'Book' },
      inaccuracy: { s: '?!', bg: '#3B3014', border: '#FBBF24', text: '#FDE68A', label: 'Inaccuracy' },
      mistake: { s: '?', bg: '#422612', border: '#F97316', text: '#FDBA74', label: 'Mistake' },
      blunder: { s: '??', bg: '#45161B', border: '#EF4444', text: '#FCA5A5', label: 'Blunder' },
      missed: { s: '×', bg: '#3D1924', border: '#FB7185', text: '#FDA4AF', label: 'Missed Win' },
    };
    const m = map[badge];
    if (!m || badge === 'book') return null;
    return (
      <span
        title={m.label}
        style={{ backgroundColor: m.bg, borderColor: m.border, color: m.text }}
        className="inline-flex items-center justify-center min-w-[20px] h-[18px] px-1 rounded-full border text-[10px] font-extrabold leading-none tracking-tighter tabular-nums shrink-0"
      >
        {m.s}
      </span>
    );
  };

  const badgeSymbol = (ply) => {
    const item = reviewData?.moves?.find((m) => m.ply === ply);
    if (!item) return null;
    return renderMoveBadge(item.badge);
  };

  return (
    <div className="flex flex-col border-t border-white/[0.08]">
      {liveOpening && (activeTab === 'analyze' || settings.showOpeningStrip) && (
        <div className="px-2.5 py-1.5 bg-[#172135] border-b border-white/[0.08] flex items-center justify-between gap-2 text-[13px]">
          <span className="text-white font-semibold truncate">{liveOpening.name}</span>
          <span className="text-white font-mono tabular-nums shrink-0">{liveOpening.eco}</span>
        </div>
      )}
      <div className="max-h-[190px] overflow-y-auto bg-[#111928]/60 px-2 py-1.5 text-[15px] font-medium">
        {pairs.length === 0 ? (
          <div className="py-6 text-center text-[#8F9EB5] text-[14px]">Moves will appear here</div>
        ) : (
          pairs.map((row) => (
            <div key={row.num} className="grid grid-cols-[32px_1fr_1fr] items-center py-0.5 rounded hover:bg-[#1B273D]">
              <span className="text-[#8F9EB5] text-[14px] tabular-nums pl-1">{row.num}.</span>
              <button
                type="button"
                onClick={() => setViewPly(row.wPly)}
                className={`flex items-center justify-between gap-1.5 text-left px-2 py-0.5 rounded transition-colors ${viewPly === row.wPly ? 'bg-[#243452] text-white font-bold' : 'text-white/90 hover:bg-[#1E2B44]'}`}
              >
                <span className="truncate">{row.w.san}</span>
                {badgeSymbol(row.wPly)}
              </button>
              {row.b ? (
                <button
                  type="button"
                  onClick={() => setViewPly(row.bPly)}
                  className={`flex items-center justify-between gap-1.5 text-left px-2 py-0.5 rounded transition-colors ${viewPly === row.bPly ? 'bg-[#243452] text-white font-bold' : 'text-white/90 hover:bg-[#1E2B44]'}`}
                >
                  <span className="truncate">{row.b.san}</span>
                  {badgeSymbol(row.bPly)}
                </button>
              ) : (
                <span />
              )}
            </div>
          ))
        )}
      </div>

      {/* History Scrub Controls (only when board dock is hidden) + Keyboard SAN Move Input */}
      {(activeTab !== 'play' && activeTab !== 'analyze' || activeTab === 'analyze' || settings.showSanInput) && (
      <div className="flex items-center justify-between gap-2 bg-[#172135] px-2 py-1.5 border-t border-white/[0.08]">
        {activeTab !== 'play' && activeTab !== 'analyze' && (
        <div className="flex items-center gap-1">
          <TapButton onClick={() => setViewPly(0)} className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5]" ariaLabel="First move">
            <ChevronsLeft className="w-[19px] h-[19px]" />
          </TapButton>
          <TapButton onClick={() => setViewPly((p) => Math.max(0, p - 1))} className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5]" ariaLabel="Previous move">
            <ChevronLeft className="w-[19px] h-[19px]" />
          </TapButton>
          <TapButton onClick={() => setViewPly((p) => Math.min(history.length, p + 1))} className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5]" ariaLabel="Next move">
            <ChevronRight className="w-[19px] h-[19px]" />
          </TapButton>
          <TapButton onClick={() => setViewPly(history.length)} className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5]" ariaLabel="Latest move">
            <ChevronsRight className="w-[19px] h-[19px]" />
          </TapButton>
        </div>
        )}

        {/* Keyboard SAN Move Input */}
        {(activeTab === 'analyze' || settings.showSanInput) && (
        <form onSubmit={submitSan} className="flex items-center gap-1 flex-1">
          <input
            ref={sanInputRef}
            type="text"
            value={sanValue}
            onChange={(e) => setSanValue(e.target.value)}
            placeholder="Move (e.g. Nf3)"
            aria-label="Keyboard algebraic move input"
            className={`w-full bg-[#111928] text-[14px] text-white placeholder-[#8F9EB5] px-2.5 py-1 rounded border transition-colors ${
              sanError ? 'border-[#C94A4A] animate-shake' : isSanValid ? 'border-white' : 'border-white/[0.1]'
            }`}
          />
        </form>
        )}
      </div>
      )}
    </div>
  );
}

function PlayPanel() {
  const {
    playSubTab, setPlaySubTab, selectedBot, setSelectedBot, timeControl, setTimeControl,
    humanColor, setHumanColor, colorChoice, setColorChoice,
    gameVariant, setGameVariant, chess960Info, setChess960Info,
    oddsConfig, setOddsConfig, customVariantFen, setCustomVariantFen,
    customTcOpen, setCustomTcOpen, customTcMins, setCustomTcMins, customTcInc, setCustomTcInc,
    chess, startNewGame, gameMode, gameStatus, handleTakeback,
    handleOfferDraw, handleResign, confirmResign, setConfirmResign, requestHint,
    settings, updateSetting, onlineRoomCode, setOnlineRoomCode, onlineConnected, onlineStatus,
    onlinePlayerName, setOnlinePlayerName, onlineRole, setOnlineRole,
    onlineOpponent, onlineDrawOffer, respondDrawOffer,
    onlineChat, sendOnlineChat,
    lobbySearching, setLobbySearching, lobbyChallenges, acceptLobbyChallenge,
    showToast, openingInfo,
    runGameReview, history,
    clockPaused, toggleClockPause, addBonusTime, seriesLength, setSeriesLength, matchSeries,
    dailyPuzzle, dailyPuzzleState, dailySolvedToday, launchDailyPuzzle,
    savedGames,
    tournament, tournamentTrophies, tournamentPresetId, setTournamentPresetId,
    tournamentTcId, setTournamentTcId, startTournament, playNextTournamentMatch, abandonTournament,
    coachLevel, setCoachLevel, coachFeedback, setCoachFeedback,
  } = useChess();
  const [botTier, setBotTier] = useState('all');
  const [chatDraft, setChatDraft] = useState('');
  const chatEndRef = useRef(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [onlineChat.length]);
  const [setupExpanded, setSetupExpanded] = useState(true);
  const [optionsExpanded, setOptionsExpanded] = useState(false);
  const defeatedBotIds = useMemo(() => {
    const won = new Set();
    (savedGames || []).forEach((g) => {
      if (g.userOutcome === 'win' && g.opponent) {
        const match = BOTS.find((b) => g.opponent === `${b.name} (${b.elo})`);
        if (match) won.add(match.id);
      }
    });
    return won;
  }, [savedGames]);
  useEffect(() => {
    if (gameStatus === 'playing' && history.length > 0 && !settings.showPlaySetupDuringGame && playSubTab !== 'tournament') {
      setSetupExpanded(false);
    } else if (gameStatus !== 'playing' || history.length === 0) {
      setSetupExpanded(true);
    }
  }, [gameStatus, history.length, settings.showPlaySetupDuringGame, playSubTab]);

  const showSetupSections = playSubTab === 'tournament' || settings.showPlaySetupDuringGame || setupExpanded || gameStatus !== 'playing';

  const filteredBots = useMemo(() => {
    if (botTier === 'beginner') return BOTS.filter((b) => b.elo <= 800);
    if (botTier === 'club') return BOTS.filter((b) => b.elo > 800 && b.elo <= 1600);
    if (botTier === 'master') return BOTS.filter((b) => b.elo > 1600);
    return BOTS;
  }, [botTier]);

  const applyCustomTc = (mins, inc) => {
    const safeMins = Math.max(0.5, Math.min(180, Number(mins) || 5));
    const safeInc = Math.max(0, Math.min(60, Number(inc) || 0));
    const base = Math.round(safeMins * 60);
    setTimeControl({
      id: 'custom',
      label: `${safeMins} | ${safeInc}`,
      category: categorizeTimeControl(base, safeInc),
      base,
      inc: safeInc,
    });
  };

  const resolveVariantFen = () => {
    if (gameVariant === 'chess960') return chess960Info.fen;
    if (gameVariant === 'odds') return generateOddsFen(oddsConfig.side, oddsConfig.piece);
    if (gameVariant === 'fen') return customVariantFen.trim() || null;
    return null;
  };

  const isCustomFenValid = useMemo(() => {
    if (!customVariantFen.trim()) return false;
    try {
      new Chess(customVariantFen.trim());
      return true;
    } catch {
      return false;
    }
  }, [customVariantFen]);

  return (
    <div className="flex flex-col h-full">
      {/* Compact Active Match Header when Setup is collapsed */}
      {!showSetupSections && (
        <div className="px-3 py-2 bg-[#111928]/60 border-b border-white/[0.08] flex items-center justify-between gap-2">
          <div className="text-[14px] font-semibold text-white truncate">
            {gameMode === 'bot' ? `Playing vs ${selectedBot.name} (${selectedBot.elo})` : gameMode === 'local' ? 'Pass & Play' : 'Room Match'}
          </div>
          <TapButton
            onClick={() => setSetupExpanded(true)}
            className="px-2.5 py-1 rounded bg-[#243452] hover:bg-[#2D4063] text-white text-[13px] font-semibold shrink-0"
          >
            New / Setup
          </TapButton>
        </div>
      )}

      {/* Mode Sub-Tabs */}
      {showSetupSections && (
      <div className="grid grid-cols-5 bg-[#111928]/60 p-1 gap-1 border-b border-white/[0.08]">
        {[
          { id: 'bot', label: 'Bots', icon: Monitor },
          { id: 'online', label: 'Online', icon: Share2 },
          { id: 'coach', label: 'Coach', icon: BookOpen },
          { id: 'local', label: 'Local', icon: Users },
          { id: 'tournament', label: 'Tourney', icon: Trophy },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <TapButton
              key={t.id}
              onClick={() => setPlaySubTab(t.id)}
              className={`flex items-center justify-center gap-1 py-2 px-1 rounded-md text-[12px] sm:text-[13px] font-semibold transition-colors whitespace-nowrap ${
                playSubTab === t.id ? 'bg-[#243452] text-white' : 'text-[#8F9EB5] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </TapButton>
          );
        })}
      </div>
      )}

      {/* Opening Strip */}
      {settings.showOpeningStrip && openingInfo && (
        <div className="px-3 py-1.5 bg-[#111928]/60 border-b border-white/[0.08] flex items-center gap-2 text-[14px]">
          <span className="px-1.5 py-0.5 rounded bg-[#243452] text-white font-bold text-[12px]">{openingInfo.eco}</span>
          <span className="text-white/90 truncate">{openingInfo.name}</span>
        </div>
      )}

      {/* Setup Content */}
      <div key={playSubTab} className="p-3 space-y-3 overflow-y-auto flex-1 animate-subtab-fade" style={{ willChange: "transform, opacity" }}>
        {showSetupSections && (
          <>
        {playSubTab === 'bot' && (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px] font-semibold tracking-normal text-[#8F9EB5]">
                <span className="inline-flex items-center gap-2">
                  <span>Opponent</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#111928]/70 border border-white/[0.08] text-[11px] font-semibold text-white tabular-nums">
                    {defeatedBotIds.size}/{BOTS.length}
                  </span>
                </span>
                <div className="flex items-center gap-1">
                  {[
                    ['all', 'All'],
                    ['beginner', 'Beg'],
                    ['club', 'Club'],
                    ['master', 'Master'],
                  ].map(([id, lbl]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setBotTier(id)}
                      className={`px-1.5 py-0.5 rounded text-[12px] font-bold normal-case ${
                        botTier === id ? 'bg-[#243452] text-white' : 'text-[#8F9EB5] hover:text-white'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5 max-h-[240px] overflow-y-auto pr-0.5">
                {filteredBots.map((bot) => {
                  const tierLabel = bot.elo <= 800 ? 'Beginner' : bot.elo <= 1600 ? 'Club' : 'Master';
                  const isDefeated = defeatedBotIds.has(bot.id);
                  return (
                    <TapButton
                      key={bot.id}
                      onClick={() => setSelectedBot(bot)}
                      className={`w-full flex items-center justify-between p-2 rounded-md border text-left transition-colors ${
                        selectedBot.id === bot.id
                          ? 'bg-[#26354F] border-white'
                          : 'bg-[#111928]/60 border-white/[0.06] hover:bg-[#1B273D]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PieceCrestAvatar piece={bot.piece} elo={bot.elo} avatar={bot.avatar} name={bot.name} />
                        <div className="min-w-0">
                          <div className="text-[15px] font-bold text-white flex items-center gap-1.5">
                            {bot.name}
                            <CountryFlag code={bot.flag} className="w-[16px] h-[11px]" />
                            <span className="text-[13px] font-normal text-[#8F9EB5] tabular-nums">{bot.elo}</span>
                            {isDefeated && (
                              <span className="px-1 py-0.2 rounded bg-white/15 border border-white/40 text-white text-[10.5px] font-bold">
                                ✓
                              </span>
                            )}
                          </div>
                          <div className="text-[13px] text-[#8F9EB5] truncate">{tierLabel} · {bot.style}</div>
                        </div>
                      </div>
                    </TapButton>
                  );
                })}
              </div>
            </div>

            {optionsExpanded && (
              <>
            {/* Play As & Bot Pacing */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="text-[13px] text-[#8F9EB5] font-semibold mb-1">Play As</div>
                <div className="grid grid-cols-3 gap-0.5 bg-[#111928]/60 p-1 rounded-md">
                  {[
                    { id: 'w', label: 'White' },
                    { id: 'random', label: 'Rand' },
                    { id: 'b', label: 'Black' },
                  ].map((c) => (
                    <TapButton
                      key={c.id}
                      onClick={() => setColorChoice(c.id)}
                      className={`py-1.5 rounded text-[13px] font-semibold ${
                        colorChoice === c.id ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
                      }`}
                    >
                      {c.label}
                    </TapButton>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[13px] text-[#8F9EB5] font-semibold mb-1">Bot Pacing</div>
                <div className="grid grid-cols-3 gap-0.5 bg-[#111928]/60 p-1 rounded-md">
                  {['human', 'brisk', 'instant'].map((p) => (
                    <TapButton
                      key={p}
                      onClick={() => updateSetting('botPacing', p)}
                      className={`py-1.5 rounded text-[13px] font-semibold capitalize ${
                        settings.botPacing === p ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
                      }`}
                    >
                      {p}
                    </TapButton>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-2.5 py-2 rounded-md bg-[#111928]/60 border border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-[17px] h-[17px] text-white" />
                <div>
                  <div className="text-[14px] font-semibold text-white">Play Coach</div>
                  <div className="text-[12px] text-[#8F9EB5]">Warn on blunders with 1-tap takeback</div>
                </div>
              </div>
              <TapButton
                onClick={() => updateSetting('coachMode', !settings.coachMode)}
                className={`px-2.5 py-1 rounded text-[13px] font-bold ${
                  settings.coachMode ? 'bg-white text-[#111928]' : 'bg-[#243452] text-[#8F9EB5]'
                }`}
              >
                {settings.coachMode ? 'ON' : 'OFF'}
              </TapButton>
            </div>
              </>
            )}
          </>
        )}

        {playSubTab === 'tournament' && (
          <div className="space-y-3">
            {!tournament ? (
              <>
                <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-bold tracking-normal text-white flex items-center gap-1.5">
                      <Trophy className="w-[17px] h-[17px]" />
                      Single-Player Tournaments
                    </span>
                    <span className="text-[12px] text-[#8F9EB5]">Local · Offline Ready</span>
                  </div>
                  <div className="space-y-1.5">
                    {TOURNAMENT_PRESETS.map((p) => (
                      <TapButton
                        key={p.id}
                        onClick={() => setTournamentPresetId(p.id)}
                        className={`w-full text-left p-2.5 rounded-md border transition-colors ${
                          tournamentPresetId === p.id
                            ? 'bg-[#243452] border-white text-white'
                            : 'bg-[#172135] border-white/[0.08] text-white/90 hover:border-[#3A4F75]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[15px] font-bold">{p.name}</span>
                          <span className="text-[12px] px-1.5 py-0.5 rounded bg-[#111928]/60 text-white capitalize font-semibold">
                            {p.format}
                          </span>
                        </div>
                        <div className="text-[13px] text-[#8F9EB5] mt-0.5">{p.description}</div>
                      </TapButton>
                    ))}
                  </div>
                  <div>
                    <div className="text-[12px] font-semibold text-[#8F9EB5] mb-1">Time Control</div>
                    <div className="grid grid-cols-4 gap-1">
                      {['3+0', '5+0', '10+0', '15+10'].map((id) => {
                        const tc = TIME_CONTROLS.find((t) => t.id === id);
                        return (
                          <TapButton
                            key={id}
                            onClick={() => setTournamentTcId(id)}
                            className={`py-1.5 rounded text-[13px] font-semibold border ${
                              tournamentTcId === id
                                ? 'bg-[#243452] border-white text-white'
                                : 'bg-[#172135] border-white/[0.08] text-white/90'
                            }`}
                          >
                            {tc?.label}
                          </TapButton>
                        );
                      })}
                    </div>
                  </div>
                  <TapButton
                    onClick={() => startTournament(tournamentPresetId, tournamentTcId)}
                    className="w-full py-2.5 bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold rounded-md text-[15px] flex items-center justify-center gap-1.5"
                  >
                    <Trophy className="w-[19px] h-[19px]" />
                    Start Tournament
                  </TapButton>
                </div>

                {tournamentTrophies.length > 0 && (
                  <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] space-y-1.5">
                    <div className="text-[13px] font-bold tracking-normal text-[#8F9EB5]">Trophy Case ({tournamentTrophies.length})</div>
                    <div className="space-y-1 max-h-[120px] overflow-y-auto">
                      {tournamentTrophies.map((t) => (
                        <div key={t.id} className="flex items-center justify-between text-[13px] px-2 py-1.5 rounded bg-[#172135] border border-white/[0.08]">
                          <span className="font-semibold text-white truncate">{t.name}</span>
                          <span className="text-white font-bold shrink-0">#{t.rank} · {t.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2.5">
                <div className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-bold text-white">{tournament.name}</div>
                      <div className="text-[13px] text-[#8F9EB5]">
                        Round {tournament.currentRound} of {tournament.totalRounds} · {tournament.tcLabel} · <span className="capitalize">{tournament.format}</span>
                      </div>
                    </div>
                    <TapButton
                      onClick={abandonTournament}
                      className="px-2 py-1 rounded bg-[#172135] hover:bg-[#243452] border border-white/[0.08] text-[13px] text-[#8F9EB5] hover:text-white"
                    >
                      {tournament.status === 'completed' ? 'New' : 'Abandon'}
                    </TapButton>
                  </div>
                </div>

                {tournament.status === 'active' ? (() => {
                  const curRound = tournament.roundsData[tournament.currentRound - 1];
                  const nextMatch = curRound?.matches?.find((m) => m.result == null && (m.whiteId === 'you' || m.blackId === 'you'));
                  if (!nextMatch) return null;
                  const userIsW = nextMatch.whiteId === 'you';
                  const oppId = userIsW ? nextMatch.blackId : nextMatch.whiteId;
                  const opp = tournament.players.find((p) => p.id === oppId);
                  return (
                    <div className="bg-[#111928]/60 p-3 rounded-md border border-white/60 space-y-2">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-bold tracking-normal text-white">
                          Round {tournament.currentRound} Pairing{nextMatch.tiebreak ? ` · Tiebreak #${nextMatch.tiebreak}` : ''}
                        </span>
                        <span className="text-white/90 font-semibold">You play {userIsW ? 'White' : 'Black'}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {opp?.avatar && <img src={opp.avatar} alt={opp.name} className="w-8 h-8 rounded-md object-cover border border-white/[0.08]" />}
                          <div className="min-w-0">
                            <div className="text-[15px] font-bold text-white truncate">vs {opp?.name}</div>
                            <div className="text-[13px] text-[#8F9EB5] tabular-nums">Rating {opp?.elo} · Score {opp?.score}</div>
                          </div>
                        </div>
                        <TapButton
                          onClick={playNextTournamentMatch}
                          className="px-3 py-2 bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold rounded-md text-[14px] shrink-0"
                        >
                          Play Match
                        </TapButton>
                      </div>
                    </div>
                  );
                })() : (
                  <div className="bg-[#111928]/60 p-3 rounded-md border border-white text-center space-y-2">
                    <div className="text-[13px] font-bold tracking-normal text-white">Tournament Complete</div>
                    <div className="text-[17px] font-bold text-white">
                      {tournament.userRank === 1
                        ? 'You Won the Championship!'
                        : `Finished #${tournament.userRank} · Champion: ${tournament.players.find((p) => p.id === tournament.championId)?.name || 'Bot'}`}
                    </div>
                    <TapButton
                      onClick={abandonTournament}
                      className="px-4 py-1.5 bg-[#243452] hover:bg-[#2D4063] text-white font-semibold rounded-md text-[14px]"
                    >
                      Start Another Tournament
                    </TapButton>
                  </div>
                )}

                {tournament.format === 'swiss' ? (
                  <div className="bg-[#111928]/60 rounded-md border border-white/[0.08] overflow-hidden">
                    <div className="px-2.5 py-1.5 border-b border-white/[0.08] text-[12px] font-bold tracking-normal text-[#8F9EB5] grid grid-cols-12">
                      <span className="col-span-1">#</span>
                      <span className="col-span-6">Player</span>
                      <span className="col-span-2 text-right">Pts</span>
                      <span className="col-span-3 text-right">TB</span>
                    </div>
                    <div className="divide-y divide-[#1D2A42]">
                      {[...tournament.players]
                        .sort((a, b) => (b.score - a.score) || (b.buchholz - a.buchholz) || (b.elo - a.elo))
                        .map((p, idx) => (
                          <div key={p.id} className={`px-2.5 py-1.5 text-[13px] grid grid-cols-12 items-center ${p.id === 'you' ? 'bg-[#243452]/50 font-bold text-white' : 'text-white/90'}`}>
                            <span className="col-span-1 text-[#8F9EB5] tabular-nums">{idx + 1}</span>
                            <span className="col-span-6 truncate">{p.name} <span className="text-[12px] text-[#8F9EB5]">({p.elo})</span></span>
                            <span className="col-span-2 text-right font-bold tabular-nums text-white">{p.score}</span>
                            <span className="col-span-3 text-right tabular-nums text-[#8F9EB5]">{p.buchholz.toFixed(1)}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {tournament.roundsData.map((rd) => (
                      <div key={rd.round} className="bg-[#111928]/60 p-2 rounded-md border border-white/[0.08] space-y-1">
                        <div className="text-[12px] font-bold tracking-normal text-[#8F9EB5]">
                          {rd.round === tournament.totalRounds ? 'Final' : rd.round === tournament.totalRounds - 1 ? 'Semifinals' : `Round ${rd.round}`}
                        </div>
                        {rd.matches.map((m) => {
                          const wP = tournament.players.find((p) => p.id === m.whiteId);
                          const bP = tournament.players.find((p) => p.id === m.blackId);
                          return (
                            <div key={m.id} className="flex items-center justify-between text-[13px] px-2 py-1 rounded bg-[#172135] border border-white/[0.08]">
                              <span className={`truncate flex-1 ${m.result === '1-0' ? 'text-white font-bold' : 'text-white/90'}`}>
                                {wP?.name}
                              </span>
                              <span className="px-2 text-[12px] font-mono text-[#8F9EB5] shrink-0">
                                {m.result || 'vs'}
                              </span>
                              <span className={`truncate flex-1 text-right ${m.result === '0-1' ? 'text-white font-bold' : 'text-white/90'}`}>
                                {bP?.name}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {playSubTab === 'coach' && (
          <div className="space-y-3">
            <div className="bg-[#111928]/70 border border-white/[0.08] rounded-md p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-white">Coach Feedback</span>
                <span className="text-[12px] font-medium text-[#8F9EB5] capitalize">{coachLevel}</span>
              </div>
              <p className="text-[13px] text-[#D3CEBE] leading-snug">{coachFeedback}</p>
            </div>
            <div className="space-y-1.5">
              <div className="text-[12px] font-semibold text-[#8F9EB5]">Coaching Style</div>
              {[
                { id: 'casual', title: 'Casual', desc: 'Friendly feedback with unlimited hints & takebacks', botId: 'maya' },
                { id: 'balanced', title: 'Balanced', desc: 'Club-level sparring with move quality alerts', botId: 'david' },
                { id: 'challenging', title: 'Challenging', desc: 'Tactical pressure against stronger opposition', botId: 'elena' },
              ].map((lvl) => (
                <TapButton
                  key={lvl.id}
                  onClick={() => {
                    setCoachLevel(lvl.id);
                    const b = BOTS.find((x) => x.id === lvl.botId) || selectedBot;
                    setSelectedBot(b);
                  }}
                  className={`w-full p-2.5 rounded-md border text-left transition-colors ${
                    coachLevel === lvl.id ? 'bg-[#243452] border-white/40 text-white' : 'bg-[#111928]/50 border-white/[0.08] text-white/90 hover:border-white/25'
                  }`}
                >
                  <div className="text-[14px] font-bold">{lvl.title}</div>
                  <div className="text-[12px] text-[#8F9EB5]">{lvl.desc}</div>
                </TapButton>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <TapButton
                onClick={requestHint}
                className="py-2 rounded-md bg-[#243452] hover:bg-[#2D4063] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5"
              >
                <Lightbulb className="w-4 h-4" />
                Coach Hint
              </TapButton>
              <TapButton
                onClick={handleTakeback}
                className="py-2 rounded-md bg-[#243452] hover:bg-[#2D4063] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                Takeback
              </TapButton>
            </div>
            <TapButton
              onClick={() => {
                setCoachFeedback('Game started. Focus on controlling the center and developing your knights and bishops.');
                startNewGame({ mode: 'bot', bot: selectedBot, tc: timeControl, color: colorChoice, variant: 'standard' });
                setSetupExpanded(false);
              }}
              className="w-full py-2.5 rounded-md bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold text-[15px] flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Coach Game
            </TapButton>
          </div>
        )}

        {playSubTab === 'online' && (
          <div className="space-y-3">
            <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-white">Online Multiplayer</span>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#8F9EB5]">
                  <span className={`w-2 h-2 rounded-full ${onlineConnected ? 'bg-white' : 'border border-white/40 bg-transparent'}`} />
                  {onlineRole === 'spectator'
                    ? `Spectating${spectatorCount > 0 ? ` · ${spectatorCount + 1} watching` : ''}`
                    : onlineOpponent?.connected
                    ? `Playing vs ${onlineOpponent.name}${spectatorCount > 0 ? ` · ${spectatorCount} watching` : ''}`
                    : onlineConnected
                    ? 'Connected'
                    : onlineStatus === 'reconnecting'
                    ? 'Reconnecting...'
                    : 'Connecting...'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[13px] text-[#8F9EB5] shrink-0">Your Name</span>
                <input
                  type="text"
                  maxLength={18}
                  value={onlinePlayerName}
                  onChange={(e) => setOnlinePlayerName(e.target.value)}
                  placeholder="Player"
                  className="flex-1 bg-[#111928] border border-white/[0.1] rounded px-2.5 py-1.5 text-[14px] text-white"
                />
              </div>
            </div>

            <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-semibold text-white">Quick Match ({timeControl.label})</span>
                <span className={`text-[12px] text-[#8F9EB5] ${lobbySearching ? 'text-white' : ''}`}>
                  {lobbySearching
                    ? `Searching · ${lobbyChallenges.length} online`
                    : lobbyChallenges.length > 0
                    ? `${lobbyChallenges.length} waiting`
                    : 'Live lobby'}
                </span>
              </div>
              <TapButton
                onClick={() => setLobbySearching((v) => !v)}
                className={`w-full py-2 rounded-md font-semibold text-[14px] flex items-center justify-center gap-2 border ${
                  lobbySearching
                    ? 'bg-[#243452] text-white border-white/30 hover:bg-[#2D4063]'
                    : 'bg-white text-[#111928] border-white hover:bg-[#E8ECF4]'
                }`}
              >
                <Users className="w-4 h-4" />
                {lobbySearching ? 'Cancel Matchmaking' : 'Find Online Opponent'}
              </TapButton>
              {lobbyChallenges.length > 0 && (
                <div className="space-y-1 pt-1">
                  <div className="text-[12px] text-[#8F9EB5]">Open Challenges</div>
                  {lobbyChallenges.map((ch) => (
                    <div key={ch.clientId} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#172135] border border-white/[0.08]">
                      <div className="min-w-0 truncate text-[13px] text-white">
                        <span className="font-semibold">{ch.name}</span>{' '}
                        <span className="text-[#8F9EB5]">({ch.rating}) · {ch.tcLabel}</span>
                      </div>
                      <TapButton
                        onClick={() => acceptLobbyChallenge(ch)}
                        className="px-2.5 py-1 rounded bg-white text-[#111928] text-[12px] font-bold shrink-0"
                      >
                        Play
                      </TapButton>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-semibold text-white">Play a Friend</span>
                <button
                  type="button"
                  onClick={() => {
                    const code = `VRT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
                    setOnlineRole('host');
                    setOnlineRoomCode(code);
                    startNewGame({ mode: 'online', color: colorChoice, tc: timeControl });
                    showToast(`Created room ${code}`);
                  }}
                  className="text-[12px] font-semibold text-white underline underline-offset-2 hover:text-[#E8ECF4]"
                >
                  New Code
                </button>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={onlineRoomCode}
                  onChange={(e) => {
                    setOnlineRole('guest');
                    setOnlineRoomCode(e.target.value.toUpperCase());
                    if (gameMode !== 'online') startNewGame({ mode: 'online', color: colorChoice, tc: timeControl });
                  }}
                  placeholder="VRT-XXXX"
                  className="flex-1 bg-[#111928] border border-white/[0.1] rounded px-2.5 py-1.5 text-[15px] font-mono text-white"
                />
                <TapButton
                  onClick={() => {
                    navigator.clipboard?.writeText(onlineRoomCode);
                    showToast('Room code copied');
                  }}
                  title="Copy Room Code"
                  className="px-2.5 bg-[#243452] hover:bg-[#2D4063] text-white rounded text-[13px]"
                >
                  <Copy className="w-4 h-4" />
                </TapButton>
                <TapButton
                  onClick={() => {
                    const url = `${window.location.origin}/play?join=${encodeURIComponent(onlineRoomCode)}`;
                    navigator.clipboard?.writeText(url);
                    showToast('Invite link copied!');
                  }}
                  title="Copy Invite Link"
                  className="px-2.5 bg-white hover:bg-[#E8ECF4] text-[#111928] font-semibold rounded text-[13px] flex items-center gap-1"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Invite</span>
                </TapButton>
                <TapButton
                  onClick={() => {
                    const url = `${window.location.origin}/play?join=${encodeURIComponent(onlineRoomCode)}&watch=1`;
                    navigator.clipboard?.writeText(url);
                    showToast('Spectator link copied!');
                  }}
                  title="Copy Spectator Link"
                  className="px-2.5 bg-[#243452] hover:bg-[#2D4063] text-white font-semibold rounded text-[12px]"
                >
                  Watch
                </TapButton>
              </div>
            </div>

            {onlineDrawOffer === 'incoming' && gameStatus === 'playing' && (
              <div className="p-2.5 rounded-md bg-[#172135] border border-white/40 flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-white">Opponent offers a draw</span>
                <div className="flex gap-1.5">
                  <TapButton onClick={() => respondDrawOffer(true)} className="px-2.5 py-1 rounded bg-white text-[#111928] text-[12px] font-bold">
                    Accept
                  </TapButton>
                  <TapButton onClick={() => respondDrawOffer(false)} className="px-2.5 py-1 rounded bg-[#243452] text-white text-[12px] font-semibold">
                    Decline
                  </TapButton>
                </div>
              </div>
            )}

            {onlineOpponent && (
              <div className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08] space-y-2">
                <div className="text-[12px] font-semibold text-[#8F9EB5]">Room Chat</div>
                <div className="max-h-24 overflow-y-auto space-y-1 text-[13px]">
                  {onlineChat.length === 0 ? (
                    <div className="text-[#8F9EB5] text-[12px]">Say hello to {onlineOpponent.name}.</div>
                  ) : (
                    onlineChat.map((m) => (
                      <div key={m.id} className="text-white">
                        <span className="font-semibold text-[#8F9EB5]">{m.isMe ? 'You' : m.sender}: </span>
                        <span>{m.text}</span>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatDraft.trim()) return;
                    sendOnlineChat(chatDraft);
                    setChatDraft('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder="Message..."
                    className="flex-1 bg-[#111928] border border-white/[0.1] rounded px-2 py-1 text-[13px] text-white"
                  />
                  <TapButton type="submit" className="px-2.5 py-1 rounded bg-[#243452] hover:bg-[#2D4063] text-white text-[12px] font-semibold">
                    Send
                  </TapButton>
                </form>
              </div>
            )}
          </div>
        )}

        {/* Collapsible Game Options Bar */}
        {playSubTab !== 'tournament' && (
          <button
            type="button"
            onClick={() => setOptionsExpanded((v) => !v)}
            className="w-full px-3 py-2 rounded-md bg-[#111928]/60 hover:bg-[#19263D] border border-white/[0.08] flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0 text-[13px]">
              <Clock className="w-4 h-4 text-[#8F9EB5] shrink-0" />
              <span className="font-semibold text-white tabular-nums">{timeControl.label}</span>
              <span className="text-[#8F9EB5] truncate">
                · {gameVariant === 'standard' ? 'Standard' : gameVariant === 'chess960' ? '960' : gameVariant === '3check' ? '3-Check' : gameVariant === 'koth' ? 'KOTH' : gameVariant === 'fog' ? 'Fog' : gameVariant}
                {playSubTab === 'bot' ? ` · ${colorChoice === 'random' ? 'Random' : colorChoice === 'w' ? 'White' : 'Black'}` : ''}
                {playSubTab === 'bot' && seriesLength > 1 ? ` · Bo${seriesLength}` : ''}
              </span>
            </div>
            <span className="text-[12px] font-semibold text-[#8F9EB5] shrink-0 flex items-center gap-1">
              {optionsExpanded ? 'Hide' : 'Options'}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${optionsExpanded ? 'rotate-180' : ''}`} />
            </span>
          </button>
        )}

        {/* Game Variant & Setup */}
        {optionsExpanded && playSubTab !== 'online' && playSubTab !== 'tournament' && (
          <div>
            <div className="flex items-center justify-between text-[13px] font-semibold tracking-normal text-[#8F9EB5] mb-1.5">
              <span>Variant & Setup</span>
              {gameVariant !== 'standard' && (
                <span className="text-white capitalize">
                  {gameVariant === 'chess960' ? 'Fischer 960' : gameVariant === '3check' ? '3-Check' : gameVariant === 'koth' ? 'King of the Hill' : gameVariant === 'fog' ? 'Fog of War' : gameVariant}
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1 bg-[#111928]/60 p-1 rounded-md">
              {[
                { id: 'standard', label: 'Standard' },
                { id: 'chess960', label: 'Chess960' },
                { id: '3check', label: '3-Check' },
                { id: 'koth', label: 'KOTH' },
                { id: 'fog', label: 'Fog' },
                { id: 'odds', label: 'Odds' },
                { id: 'fen', label: 'FEN' },
              ].map((v) => (
                <TapButton
                  key={v.id}
                  onClick={() => {
                    setGameVariant(v.id);
                    if (v.id === 'chess960') setChess960Info(generateChess960Fen());
                  }}
                  className={`py-1.5 rounded text-[13px] font-semibold ${
                    gameVariant === v.id ? 'bg-[#243452] text-white' : 'text-[#8F9EB5] hover:text-white'
                  }`}
                >
                  {v.label}
                </TapButton>
              ))}
            </div>

            {gameVariant === 'chess960' && (
              <div className="mt-1.5 p-2 rounded-md bg-[#111928]/60 border border-white/[0.08] flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-mono tracking-widest text-white font-bold">
                    {chess960Info.backRank.split('').join(' ')}
                  </div>
                  <div className="text-[12px] text-[#8F9EB5]">
                    {chess960Info.isStandard ? 'Standard back-rank (castling enabled)' : 'Custom 960 layout (castling disabled)'}
                  </div>
                </div>
                <TapButton
                  onClick={() => setChess960Info(generateChess960Fen())}
                  className="px-2 py-1 bg-[#243452] hover:bg-[#2D4063] text-white rounded text-[13px] font-semibold flex items-center gap-1 shrink-0"
                >
                  <Shuffle className="w-4 h-4 text-white" />
                  Shuffle
                </TapButton>
              </div>
            )}

            {gameVariant === 'odds' && (
              <div className="mt-1.5 p-2 rounded-md bg-[#111928]/60 border border-white/[0.08] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] text-[#8F9EB5] font-semibold">Side Without Piece</span>
                  <div className="grid grid-cols-2 gap-1 bg-[#172135] p-0.5 rounded">
                    {['w', 'b'].map((s) => (
                      <TapButton
                        key={s}
                        onClick={() => setOddsConfig((prev) => ({ ...prev, side: s }))}
                        className={`px-2 py-0.5 rounded-[2px] text-[13px] font-semibold ${
                          oddsConfig.side === s ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
                        }`}
                      >
                        {s === 'w' ? 'White' : 'Black'}
                      </TapButton>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'n', label: '-Knight' },
                    { id: 'r', label: '-Rook' },
                    { id: 'q', label: '-Queen' },
                    { id: 'p2', label: '-2 Pawns' },
                  ].map((op) => (
                    <TapButton
                      key={op.id}
                      onClick={() => setOddsConfig((prev) => ({ ...prev, piece: op.id }))}
                      className={`py-1 rounded text-[13px] font-semibold border ${
                        oddsConfig.piece === op.id
                          ? 'bg-[#26354F] border-white text-white'
                          : 'bg-[#172135] border-white/[0.06] text-[#8F9EB5]'
                      }`}
                    >
                      {op.label}
                    </TapButton>
                  ))}
                </div>
              </div>
            )}

            {(gameVariant === '3check' || gameVariant === 'koth' || gameVariant === 'fog') && (
              <div className="mt-1.5 px-2.5 py-2 rounded-md bg-[#111928]/60 border border-white/[0.08] text-[12px] text-[#8F9EB5]">
                {gameVariant === '3check' && 'Deliver 3 checks to your opponent’s King to win immediately.'}
                {gameVariant === 'koth' && 'March your King to any of the 4 center squares (d4, e4, d5, e5) to win.'}
                {gameVariant === 'fog' && 'Only squares occupied or seen by your pieces are revealed on the board.'}
              </div>
            )}

            {gameVariant === 'fen' && (
              <div className="mt-1.5 p-2 rounded-md bg-[#111928]/60 border border-white/[0.08] space-y-1.5">
                <div className="flex gap-1">
                  <input
                    type="text"
                    value={customVariantFen}
                    onChange={(e) => setCustomVariantFen(e.target.value)}
                    placeholder="Paste starting FEN..."
                    className="flex-1 min-w-0 bg-[#111928] border border-white/[0.08] rounded px-2 py-1 text-[13px] font-mono text-white placeholder-[#6B7A93]"
                  />
                  <TapButton
                    onClick={() => setCustomVariantFen(chess.fen())}
                    className="px-2 py-1 bg-[#243452] hover:bg-[#2D4063] text-white rounded text-[12px] font-semibold shrink-0"
                  >
                    Use Board
                  </TapButton>
                </div>
                {customVariantFen.trim() && (
                  <div className={`text-[12px] font-semibold ${isCustomFenValid ? 'text-white' : 'text-white'}`}>
                    {isCustomFenValid ? 'Valid FEN ready to play' : 'Invalid FEN string'}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Time Control Grid */}
        {optionsExpanded && (
        <div>
          <div className="flex items-center justify-between text-[13px] font-semibold tracking-normal text-[#8F9EB5] mb-1.5">
            <span>Time Control</span>
            <button
              type="button"
              onClick={() => {
                const next = !customTcOpen;
                setCustomTcOpen(next);
                if (next) applyCustomTc(customTcMins, customTcInc);
              }}
              className={`flex items-center gap-1 text-[12px] px-1.5 py-0.5 rounded ${
                customTcOpen || timeControl.id === 'custom'
                  ? 'bg-[#26354F] text-white'
                  : 'text-[#8F9EB5] hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4" />
              Custom
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {TIME_CONTROLS.map((tc) => (
              <TapButton
                key={tc.id}
                onClick={() => { setTimeControl(tc); setCustomTcOpen(false); }}
                className={`py-1.5 px-2 rounded-md text-[14px] font-semibold border transition-colors ${
                  timeControl.id === tc.id
                    ? 'bg-[#26354F] border-white text-white'
                    : 'bg-[#111928]/60 border-white/[0.06] text-[#8F9EB5] hover:bg-[#1B273D]'
                }`}
              >
                {tc.label}
              </TapButton>
            ))}
          </div>
          {customTcOpen && (
            <div className="mt-1.5 p-2.5 rounded-md bg-[#111928]/60 border border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#8F9EB5] font-semibold">Minutes: <strong className="text-white">{customTcMins}</strong></span>
                <span className="text-[#8F9EB5] font-semibold">Inc: <strong className="text-white">{customTcInc}s</strong></span>
                <span className="px-1.5 py-0.5 rounded bg-[#243452] text-white text-[12px] font-semibold capitalize">
                  {categorizeTimeControl(customTcMins * 60, customTcInc)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="range"
                  min="1"
                  max="60"
                  step="1"
                  value={customTcMins}
                  onChange={(e) => {
                    const m = parseInt(e.target.value, 10);
                    setCustomTcMins(m);
                    applyCustomTc(m, customTcInc);
                  }}
                  className="w-full accent-white"
                />
                <input
                  type="range"
                  min="0"
                  max="30"
                  step="1"
                  value={customTcInc}
                  onChange={(e) => {
                    const inc = parseInt(e.target.value, 10);
                    setCustomTcInc(inc);
                    applyCustomTc(customTcMins, inc);
                  }}
                  className="w-full accent-white"
                />
              </div>
            </div>
          )}
        </div>

        )}

        {/* Match Series Selector (Bot mode) */}
        {optionsExpanded && playSubTab === 'bot' && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-bold tracking-normal text-[#8F9EB5] flex items-center gap-1">
              <Trophy className="w-4 h-4 text-white" /> Format
            </span>
            <div className="grid grid-cols-3 gap-1 w-44">
              {[
                { len: 1, label: 'Single' },
                { len: 3, label: 'Bo3' },
                { len: 5, label: 'Bo5' },
              ].map((opt) => (
                <TapButton
                  key={opt.len}
                  onClick={() => setSeriesLength(opt.len)}
                  className={`py-1 rounded-md text-[13px] font-semibold border ${
                    seriesLength === opt.len
                      ? 'bg-[#26354F] border-white text-white'
                      : 'bg-[#111928]/60 border-white/[0.06] text-[#8F9EB5]'
                  }`}
                >
                  {opt.label}
                </TapButton>
              ))}
            </div>
          </div>
        )}

        {/* Active Match Series Scoreboard */}
        {matchSeries.active && gameMode === 'bot' && (
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-[#111928]/60 border border-white/50 text-[14px]">
            <span className="text-white font-bold">
              Bo{matchSeries.length} · Game {matchSeries.gameNum}
            </span>
            <span className="text-white font-bold tabular-nums">
              You {matchSeries.userScore} – {matchSeries.botScore} {selectedBot.name}
            </span>
          </div>
        )}

        {/* Primary Play Action */}
        {playSubTab !== 'tournament' && (
          <TapButton
            onClick={() => startNewGame({ mode: playSubTab, bot: selectedBot, tc: timeControl, color: colorChoice, customFen: resolveVariantFen(), seriesLen: seriesLength })}
            className="w-full py-2.5 rounded-lg bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold text-[17px] flex items-center justify-center gap-2"
          >
            <Play className="w-[19px] h-[19px] fill-current" />
            New {playSubTab === 'bot' ? `vs ${selectedBot.name}` : playSubTab === 'local' ? 'Pass & Play' : 'Room Game'}
          </TapButton>
        )}

          </>
        )}

        {/* Daily Puzzle Quick-Card */}
        {settings.showDailyCardInPlay && playSubTab === 'bot' && (
          <TapButton
            onClick={launchDailyPuzzle}
            className="w-full p-2.5 rounded-md bg-[#111928]/60 hover:bg-[#19263D] border border-white/[0.08] hover:border-white/60 flex items-center justify-between gap-2 text-left transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${dailySolvedToday ? 'bg-white/15 text-white' : 'bg-white/15 text-white'}`}>
                <Calendar className="w-[17px] h-[17px]" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-white truncate">
                  Daily Puzzle · {dailyPuzzle.title}
                </div>
                <div className="text-[12px] text-[#8F9EB5]">
                  {dailyPuzzle.theme} · {dailyPuzzle.rating}
                  {dailyPuzzleState.streak > 0 ? ` · ${dailyPuzzleState.streak}d streak` : ''}
                </div>
              </div>
            </div>
            <span className={`px-2 py-0.5 rounded text-[12px] font-bold shrink-0 ${
              dailySolvedToday
                ? 'bg-white/15 text-white'
                : 'bg-white text-[#111928]'
            }`}>
              {dailySolvedToday ? 'Solved ✓' : 'Solve'}
            </span>
          </TapButton>
        )}

        {/* Match Actions */}
        <div className={`grid gap-1.5 pt-1 ${settings.showCoachHelpers ? 'grid-cols-4' : 'grid-cols-2'}`}>
          {settings.showCoachHelpers && (
            <>
              <TapButton onClick={requestHint} className="py-2 bg-[#1E2B44] hover:bg-[#243452] text-white/90 rounded-md text-[13px] font-semibold flex flex-col items-center gap-1">
                <Lightbulb className="w-[17px] h-[17px]" />
                Hint
              </TapButton>
              <TapButton
                onClick={handleTakeback}
                disabled={history.length === 0 || (gameMode !== 'bot' && gameMode !== 'local' && gameMode !== 'analysis')}
                className="py-2 bg-[#1E2B44] hover:bg-[#243452] text-white/90 rounded-md text-[13px] font-semibold flex flex-col items-center gap-1"
              >
                <Undo2 className="w-[17px] h-[17px]" />
                Takeback
              </TapButton>
            </>
          )}
          <TapButton
            onClick={handleOfferDraw}
            disabled={gameStatus !== 'playing'}
            className="py-2 bg-[#1E2B44] hover:bg-[#243452] text-white/90 rounded-md text-[13px] font-semibold flex flex-col items-center gap-1"
          >
            <Handshake className="w-[17px] h-[17px]" />
            Draw
          </TapButton>
          {confirmResign ? (
            <TapButton onClick={handleResign} className="py-2 bg-[#b83227] hover:bg-[#ca392d] text-white rounded-md text-[13px] font-bold flex flex-col items-center gap-1">
              <Flag className="w-[17px] h-[17px]" />
              Confirm
            </TapButton>
          ) : (
            <TapButton
              onClick={() => setConfirmResign(true)}
              disabled={gameStatus !== 'playing'}
              className="py-2 bg-[#1E2B44] hover:bg-[#243452] text-white/90 rounded-md text-[13px] font-semibold flex flex-col items-center gap-1"
            >
              <Flag className="w-[17px] h-[17px]" />
              Resign
            </TapButton>
          )}
        </div>

        {settings.showClockControls && gameStatus === 'playing' && timeControl?.base != null && (
          <div className="grid grid-cols-2 gap-1.5">
            <TapButton
              onClick={toggleClockPause}
              className={`py-1.5 rounded-md text-[13px] font-semibold flex items-center justify-center gap-1.5 border ${
                clockPaused
                  ? 'bg-white text-[#111928] border-white'
                  : 'bg-[#1E2B44] hover:bg-[#243452] text-white/90 border-white/[0.08]'
              }`}
            >
              {clockPaused ? <Play className="w-[17px] h-[17px] fill-current" /> : <Pause className="w-[17px] h-[17px]" />}
              {clockPaused ? 'Resume Clock' : 'Pause Clock'}
            </TapButton>
            <TapButton
              onClick={() => addBonusTime(15)}
              className="py-1.5 rounded-md text-[13px] font-semibold bg-[#1E2B44] hover:bg-[#243452] text-white/90 border border-white/[0.08] flex items-center justify-center gap-1"
            >
              <Plus className="w-[17px] h-[17px] text-white" />
              +15s Time
            </TapButton>
          </div>
        )}

        {history.length >= 4 && (
          <TapButton
            onClick={runGameReview}
            className="w-full py-2 rounded-md bg-[#1E2B44] hover:bg-[#243452] border border-white/[0.1] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5"
          >
            <Search className="w-[17px] h-[17px] text-white" />
            Game Review
          </TapButton>
        )}
      </div>

      {gameMode === 'online' && (
        <div className="px-3 pb-2 space-y-2 border-t border-white/[0.08] pt-2">
          {onlineDrawOffer === 'incoming' && gameStatus === 'playing' && (
            <div className="p-2.5 rounded-md bg-[#111928]/80 border border-white/40 flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-white">Opponent offers a draw</span>
              <div className="flex gap-1.5">
                <TapButton onClick={() => respondDrawOffer(true)} className="px-2.5 py-1 rounded bg-white text-[#111928] text-[12px] font-bold">
                  Accept
                </TapButton>
                <TapButton onClick={() => respondDrawOffer(false)} className="px-2.5 py-1 rounded bg-[#243452] text-white text-[12px] font-semibold">
                  Decline
                </TapButton>
              </div>
            </div>
          )}
          {onlineTakebackOffer === 'incoming' && gameStatus === 'playing' && (
            <div className="p-2.5 rounded-md bg-[#111928]/80 border border-white/40 flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-white">Opponent requests takeback</span>
              <div className="flex gap-1.5">
                <TapButton onClick={() => respondTakebackOffer(true)} className="px-2.5 py-1 rounded bg-white text-[#111928] text-[12px] font-bold">
                  Accept
                </TapButton>
                <TapButton onClick={() => respondTakebackOffer(false)} className="px-2.5 py-1 rounded bg-[#243452] text-white text-[12px] font-semibold">
                  Decline
                </TapButton>
              </div>
            </div>
          )}

          <div className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#8F9EB5]">
                Messages {onlineOpponent ? `· ${onlineOpponent.name}` : ''}
              </span>
              {onlineChat.length > 0 && (
                <span className="text-[11px] font-mono text-[#8F9EB5]">{onlineChat.length}</span>
              )}
            </div>
            <div className="max-h-24 overflow-y-auto space-y-1 text-[13px]">
              {onlineChat.length === 0 ? (
                <div className="text-[#8F9EB5] text-[12px]">
                  {onlineOpponent ? `Send a message to ${onlineOpponent.name}.` : 'Waiting for opponent to join room...'}
                </div>
              ) : (
                onlineChat.map((m) => (
                  <div key={m.id} className="text-white leading-snug">
                    <span className="font-semibold text-[#8F9EB5]">{m.isMe ? 'You' : m.sender}: </span>
                    <span>{m.text}</span>
                  </div>
                ))
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="flex flex-wrap gap-1">
              {['Good luck!', 'Nice move!', 'Good game!', 'Rematch?'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendOnlineChat(q)}
                  className="px-2 py-0.5 rounded bg-[#172135] hover:bg-[#243452] border border-white/[0.08] text-[11px] font-medium text-[#E8ECF4]"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatDraft.trim()) return;
                sendOnlineChat(chatDraft);
                setChatDraft('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-[#111928] border border-white/[0.1] rounded px-2.5 py-1 text-[13px] text-white placeholder-[#6B7A93]"
              />
              <TapButton type="submit" className="px-3 py-1 rounded bg-white hover:bg-[#E8ECF4] text-[#111928] text-[12px] font-bold">
                Send
              </TapButton>
            </form>
          </div>
        </div>
      )}

      <MoveListAndSanInput />
    </div>
  );
}

function PuzzlesPanel() {
  const {
    puzzleSubTab, setPuzzleSubTab, puzzleFilter, setPuzzleFilter, filteredPuzzles,
    puzzleIdx, setPuzzleIdx, puzzleFeedback, puzzleDelta, loadPuzzle, ratings, requestHint,
    rushActive, setRushActive, rushMode, setRushMode, rushTime, setRushTime,
    rushStrikes, setRushStrikes, rushScore, setRushScore, rushLog, setRushLog,
    rushFinished, setRushFinished, rushBests, battleBot, setBattleBot, battleOppScore, setBattleOppScore, battleOppStrikes, setBattleOppStrikes, startNewGame, setActiveTab, setAnalyzeSubTab,
    orientation, setOrientation,
    coordActive, setCoordActive, coordFinished, coordTime, coordTarget,
    coordScore, coordAttempts, coordStreak, coordBest,
    coordHideLabels, setCoordHideLabels, startCoordSprint,
    dailyPuzzle, dailyPuzzleState, dailySolvedToday, launchDailyPuzzle,
    soloIdx, soloPieces, soloHistory, soloSolvedIds, loadSoloPuzzle, undoSoloMove,
  } = useChess();

  const curPuzzle = filteredPuzzles[puzzleIdx % filteredPuzzles.length] || PUZZLES[0];

  const startRush = (mode) => {
    const sorted = [...PUZZLES].sort((a, b) => a.rating - b.rating);
    setRushMode(mode);
    setRushTime(180);
    setRushStrikes(0);
    setRushScore(0);
    setBattleOppScore(0);
    setBattleOppStrikes(0);
    setRushLog([]);
    setRushFinished(false);
    setRushActive(true);
    setPuzzleIdx(0);
    loadPuzzle(sorted[0], true);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="grid grid-cols-5 bg-[#111928]/60 p-1 gap-1 border-b border-white/[0.08]">
        <TapButton
          onClick={() => { setPuzzleSubTab('standard'); setRushActive(false); setCoordActive(false); loadPuzzle(curPuzzle, false); }}
          className={`py-2 rounded-md text-[13px] font-semibold flex items-center justify-center gap-1 ${
            puzzleSubTab === 'standard' ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
          }`}
        >
          <Target className="w-[17px] h-[17px]" /> Tactics
        </TapButton>
        <TapButton
          onClick={() => { setPuzzleSubTab('rush'); setCoordActive(false); }}
          className={`py-2 rounded-md text-[13px] font-semibold flex items-center justify-center gap-1 ${
            puzzleSubTab === 'rush' ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
          }`}
        >
          <Flame className="w-[17px] h-[17px]" /> Rush
        </TapButton>
        <TapButton
          onClick={() => { setPuzzleSubTab('coords'); setRushActive(false); }}
          className={`py-2 rounded-md text-[13px] font-semibold flex items-center justify-center gap-1 ${
            puzzleSubTab === 'coords' ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
          }`}
        >
          <Crosshair className="w-[17px] h-[17px]" /> Coords
        </TapButton>
        <TapButton
          onClick={() => { setPuzzleSubTab('solo'); setRushActive(false); setCoordActive(false); }}
          className={`py-2 rounded-md text-[13px] font-semibold flex items-center justify-center gap-1 ${
            puzzleSubTab === 'solo' ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
          }`}
        >
          <Award className="w-[17px] h-[17px]" /> Solo
        </TapButton>
        <TapButton
          onClick={() => { setPuzzleSubTab('endgame'); setRushActive(false); setCoordActive(false); }}
          className={`py-2 rounded-md text-[13px] font-semibold flex items-center justify-center gap-1 ${
            puzzleSubTab === 'endgame' ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
          }`}
        >
          <Shield className="w-[17px] h-[17px]" /> Endgames
        </TapButton>
      </div>

      <div key={puzzleSubTab} className="p-3 space-y-3 overflow-y-auto flex-1 animate-subtab-fade" style={{ willChange: "transform, opacity" }}>
        {puzzleSubTab === 'solo' ? (
          <div className="space-y-3">
            <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[13px] font-bold text-white">Solo Chess</div>
                  <div className="text-[15px] font-bold text-white">{SOLO_PUZZLES[soloIdx].title} · {SOLO_PUZZLES[soloIdx].level}</div>
                </div>
                <span className="text-[13px] font-bold text-[#8F9EB5] tabular-nums">
                  {soloSolvedIds.length}/{SOLO_PUZZLES.length} Solved
                </span>
              </div>
              <p className="text-[13px] text-[#8F9EB5]">
                Every move must capture a piece. Each piece can capture at most 2 times. Finish with 1 piece left.
              </p>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[14px] font-semibold text-white tabular-nums">
                  Remaining: {soloPieces.length} {soloPieces.length === 1 ? 'piece (Solved ✓)' : 'pieces'}
                </span>
                <div className="flex gap-1.5">
                  <TapButton
                    onClick={undoSoloMove}
                    disabled={soloHistory.length === 0}
                    className="px-2.5 py-1 rounded bg-[#243452] text-white/90 text-[13px] font-semibold disabled:opacity-40"
                  >
                    Undo
                  </TapButton>
                  <TapButton
                    onClick={() => loadSoloPuzzle(soloIdx)}
                    className="px-2.5 py-1 rounded bg-[#243452] text-white/90 text-[13px] font-semibold"
                  >
                    Reset
                  </TapButton>
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              {SOLO_PUZZLES.map((sp, i) => (
                <TapButton
                  key={sp.id}
                  onClick={() => loadSoloPuzzle(i)}
                  className={`w-full flex items-center justify-between p-2 rounded-md border text-left ${
                    soloIdx === i ? 'bg-[#26354F] border-white' : 'bg-[#111928]/60 border-white/[0.06]'
                  }`}
                >
                  <div>
                    <div className="text-[14px] font-bold text-white">{i + 1}. {sp.title}</div>
                    <div className="text-[12px] text-[#8F9EB5]">{sp.level} · {sp.pieces.length} pieces</div>
                  </div>
                  {soloSolvedIds.includes(sp.id) && (
                    <span className="text-[12px] font-bold text-white">Solved ✓</span>
                  )}
                </TapButton>
              ))}
            </div>
          </div>
        ) : puzzleSubTab === 'coords' ? (
          <div className="space-y-3">
            <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] flex items-center justify-between">
              <div>
                <div className="text-[13px] font-semibold text-[#8F9EB5]">Coordinate Trainer</div>
                <div className="text-[14px] text-white/90">Tap the target square on the board</div>
              </div>
              <div className="text-right">
                <div className="text-[12px] text-[#8F9EB5]">Best (30s)</div>
                <div className="text-[18px] font-bold text-white tabular-nums">{coordBest}</div>
              </div>
            </div>

            {coordActive ? (
              <div className="bg-[#111928]/60 p-4 rounded-lg border border-white text-center space-y-3">
                <div className="flex items-center justify-between text-[14px] text-[#8F9EB5] font-semibold">
                  <span>Time: <strong className="text-white tabular-nums">{coordTime}s</strong></span>
                  <span>Score: <strong className="text-white tabular-nums">{coordScore}</strong></span>
                  <span>Streak: <strong className="text-white tabular-nums">{coordStreak}</strong></span>
                </div>
                <div className="py-3">
                  <div className="text-[13px] font-medium text-[#8F9EB5] mb-1">Tap Square</div>
                  <div className="text-[44px] font-mono font-extrabold text-white leading-none tracking-wider">
                    {coordTarget}
                  </div>
                </div>
                <TapButton
                  onClick={() => setCoordActive(false)}
                  className="w-full py-2 bg-[#243452] hover:bg-[#2D4063] text-white rounded-md text-[14px] font-semibold"
                >
                  Stop Sprint
                </TapButton>
              </div>
            ) : (
              <div className="space-y-2.5">
                {coordFinished && (
                  <div className="bg-[#111928]/60 p-3 rounded-md border border-white text-center space-y-1">
                    <div className="text-[14px] font-semibold text-white">Sprint Complete!</div>
                    <div className="text-[22px] font-bold text-white tabular-nums">
                      {coordScore} squares
                    </div>
                    <div className="text-[13px] text-[#8F9EB5]">
                      Accuracy: {coordAttempts > 0 ? Math.round((coordScore / coordAttempts) * 100) : 0}% ({coordScore}/{coordAttempts})
                    </div>
                  </div>
                )}

                <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] text-white/90 font-semibold">Board Perspective</span>
                    <div className="grid grid-cols-2 gap-1 bg-[#172135] p-0.5 rounded">
                      {['w', 'b'].map((s) => (
                        <TapButton
                          key={s}
                          onClick={() => setOrientation(s)}
                          className={`px-2.5 py-1 rounded-[2px] text-[13px] font-semibold ${
                            orientation === s ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
                          }`}
                        >
                          {s === 'w' ? 'White' : 'Black'}
                        </TapButton>
                      ))}
                    </div>
                  </div>
                  <MatteToggle
                    label="Hide Board Coordinates (Hard)"
                    checked={coordHideLabels}
                    onChange={setCoordHideLabels}
                  />
                </div>

                <TapButton
                  onClick={() => startCoordSprint(orientation)}
                  className="w-full py-2.5 rounded-lg bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold text-[16px] flex items-center justify-center gap-2"
                >
                  <Play className="w-[19px] h-[19px] fill-current" />
                  Start 30s Sprint
                </TapButton>
              </div>
            )}
          </div>
        ) : puzzleSubTab === 'endgame' ? (
          <div className="space-y-2">
            <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08]">
              <div className="text-[13px] font-semibold text-[#8F9EB5]">Endgame Drills</div>
              <div className="text-[14px] text-white/90">Practice essential checkmates and theoretical draws against Viktor (2000).</div>
            </div>
            {ENDGAME_DRILLS.map((drill) => (
              <div key={drill.id} className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08] space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[15px] font-bold text-white">{drill.title}</div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="px-1.5 py-0.5 rounded bg-[#243452] text-[#8F9EB5] text-[12px] font-semibold">{drill.level}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white/15 text-white text-[12px] font-bold">{drill.goal}</span>
                  </div>
                </div>
                <p className="text-[13px] text-[#8F9EB5] leading-snug">{drill.tip}</p>
                <TapButton
                  onClick={() => {
                    const sideToMove = drill.fen.split(' ')[1] || 'w';
                    const viktor = BOTS.find((b) => b.id === 'viktor') || BOTS[4];
                    const unlim = TIME_CONTROLS.find((t) => t.id === 'unlimited') || TIME_CONTROLS[TIME_CONTROLS.length - 1];
                    startNewGame({ mode: 'bot', bot: viktor, tc: unlim, color: sideToMove, customFen: drill.fen });
                    setActiveTab('play');
                  }}
                  className="w-full py-1.5 bg-[#243452] hover:bg-[#2D4063] text-white rounded text-[13px] font-semibold flex items-center justify-center gap-1.5"
                >
                  <Play className="w-4 h-4 fill-current text-white" />
                  Practice Drill
                </TapButton>
              </div>
            ))}
          </div>
        ) : puzzleSubTab === 'standard' ? (
          <>
            {/* Daily Puzzle Card */}
            <div className={`p-3 rounded-lg border flex items-center justify-between gap-2.5 ${
              dailySolvedToday
                ? 'bg-[#111928]/60 border-white/40'
                : 'bg-[#162136] border-white/60'
            }`}>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[12px] font-bold tracking-normal text-white">
                  <Calendar className="w-4 h-4" />
                  <span>Daily Puzzle</span>
                  {dailyPuzzleState.streak > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-[#243452] text-white normal-case">
                      {dailyPuzzleState.streak}d streak
                    </span>
                  )}
                  {dailySolvedToday && (
                    <span className="px-1.5 py-0.5 rounded bg-white/15 text-white normal-case">
                      Solved ✓
                    </span>
                  )}
                </div>
                <div className="text-[15px] font-bold text-white truncate mt-0.5">
                  {dailyPuzzle.title}
                </div>
                <div className="text-[13px] text-[#8F9EB5]">
                  {dailyPuzzle.theme} · {dailyPuzzle.rating}
                  {dailyPuzzleState.bestStreak > 1 ? ` · Best ${dailyPuzzleState.bestStreak}d` : ''}
                </div>
              </div>
              <TapButton
                onClick={launchDailyPuzzle}
                className={`px-3 py-1.5 rounded-md text-[13px] font-bold shrink-0 ${
                  curPuzzle.id === dailyPuzzle.id
                    ? 'bg-[#243452] text-[#8F9EB5]'
                    : dailySolvedToday
                    ? 'bg-[#243452] hover:bg-[#2D4063] text-white'
                    : 'bg-white hover:bg-[#E8ECF4] text-[#111928]'
                }`}
              >
                {curPuzzle.id === dailyPuzzle.id ? 'Active' : dailySolvedToday ? 'Replay' : 'Solve'}
              </TapButton>
            </div>

            <div className="flex items-center justify-between bg-[#111928]/60 p-3 rounded-md border border-white/[0.08]">
              <div>
                <div className="text-[13px] text-[#8F9EB5] font-semibold">Puzzle Rating</div>
                <div className="text-[22px] font-bold text-white tabular-nums flex items-center gap-2">
                  {ratings.puzzle.rating}
                  {puzzleDelta != null && (
                    <span className={`text-[14px] font-bold ${puzzleDelta >= 0 ? 'text-white' : 'text-white'}`}>
                      {puzzleDelta >= 0 ? `+${puzzleDelta}` : puzzleDelta}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[14px] font-bold text-white">{curPuzzle.title}</div>
                <div className="text-[13px] text-[#8F9EB5]">{curPuzzle.theme} · {curPuzzle.rating}</div>
              </div>
            </div>

            {/* Motif Filters */}
            <div className="flex flex-wrap gap-1">
              {PUZZLE_THEMES.map((th) => (
                <TapButton
                  key={th}
                  onClick={() => {
                    setPuzzleFilter(th);
                    const nextList = th === 'All' ? PUZZLES : PUZZLES.filter((p) => p.theme === th);
                    setPuzzleIdx(0);
                    if (nextList[0]) loadPuzzle(nextList[0], false);
                  }}
                  className={`px-2 py-1 rounded text-[13px] font-semibold ${
                    puzzleFilter === th ? 'bg-white text-[#111928]' : 'bg-[#111928]/60 text-[#8F9EB5] hover:bg-[#1E2B44]'
                  }`}
                >
                  {th}
                </TapButton>
              ))}
            </div>

            <div className="p-3 rounded-md bg-[#111928]/60 border border-white/[0.08] text-[15px] text-white font-medium">
              {puzzleFeedback}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <TapButton onClick={requestHint} className="py-2 bg-[#1E2B44] hover:bg-[#243452] text-white rounded-md text-[14px] font-semibold flex items-center justify-center gap-1.5">
                <HelpCircle className="w-[19px] h-[19px]" /> Hint
              </TapButton>
              <TapButton
                onClick={() => {
                  const next = (puzzleIdx + 1) % filteredPuzzles.length;
                  setPuzzleIdx(next);
                  loadPuzzle(filteredPuzzles[next], false);
                }}
                className="py-2 bg-white hover:bg-[#E8ECF4] text-[#111928] rounded-md text-[14px] font-bold"
              >
                Next Puzzle
              </TapButton>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            {!rushActive && !rushFinished && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08] text-center">
                    <div className="text-[12px] text-[#8F9EB5]">3-Min Best</div>
                    <div className="text-[20px] font-bold text-white tabular-nums">{rushBests.timed || 0}</div>
                  </div>
                  <div className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08] text-center">
                    <div className="text-[12px] text-[#8F9EB5]">Survival</div>
                    <div className="text-[20px] font-bold text-white tabular-nums">{rushBests.survival || 0}</div>
                  </div>
                  <div className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08] text-center">
                    <div className="text-[12px] text-[#8F9EB5]">Battle Best</div>
                    <div className="text-[20px] font-bold text-white tabular-nums">{rushBests.battle || 0}</div>
                  </div>
                </div>
                <TapButton onClick={() => startRush('timed')} className="w-full py-2.5 bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold rounded-lg">
                  Start 3-Min Rush
                </TapButton>
                <TapButton onClick={() => startRush('survival')} className="w-full py-2.5 bg-[#243452] hover:bg-[#2D4063] text-white font-bold rounded-lg">
                  Start Survival (3 Strikes)
                </TapButton>
                <div className="pt-2 border-t border-white/[0.08] space-y-2">
                  <div className="flex items-center justify-between text-[12px] font-semibold text-[#8F9EB5]">
                    <span>Puzzle Battle Opponent</span>
                    <span className="text-white">{battleBot.name} ({battleBot.elo})</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {BOTS.map((b) => (
                      <TapButton
                        key={b.id}
                        onClick={() => setBattleBot(b)}
                        className={`py-1.5 px-2 rounded-md text-[12px] font-semibold border ${
                          battleBot.id === b.id ? 'bg-[#243452] border-white/40 text-white' : 'bg-[#111928]/60 border-white/[0.08] text-[#8F9EB5]'
                        }`}
                      >
                        {b.name}
                      </TapButton>
                    ))}
                  </div>
                  <TapButton onClick={() => startRush('battle')} className="w-full py-2.5 bg-[#1E2B44] hover:bg-[#2D4063] border border-white/30 text-white font-bold rounded-lg">
                    Start Puzzle Battle (3-Min vs {battleBot.name})
                  </TapButton>
                </div>
              </>
            )}

            {rushActive && (
              <div className="space-y-3">
                {rushMode === 'battle' && (
                  <div className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08] space-y-2">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="font-bold text-white">You: {rushScore}</span>
                      <span className="text-[12px] text-[#8F9EB5] font-semibold">Puzzle Battle</span>
                      <span className="font-bold text-white">{battleBot.name}: {battleOppScore}</span>
                    </div>
                    <div className="h-2 w-full bg-[#1E2B44] rounded-full overflow-hidden flex">
                      <div
                        className="h-full bg-white transition-all duration-300"
                        style={{ width: `${rushScore + battleOppScore === 0 ? 50 : Math.round((rushScore / (rushScore + battleOppScore)) * 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[12px] text-[#8F9EB5]">
                      <span>Your Strikes: {rushStrikes}/3</span>
                      <span>{battleBot.name} Strikes: {battleOppStrikes}/3</span>
                    </div>
                  </div>
                )}
                <div className="flex items-center justify-between bg-[#111928]/60 p-3 rounded-md border border-white/[0.08]">
                  <div>
                    <div className="text-[13px] text-[#8F9EB5]">SCORE</div>
                    <div className="text-[26px] font-bold text-white tabular-nums">{rushScore}</div>
                  </div>
                  {(rushMode === 'timed' || rushMode === 'battle') && (
                    <div className="text-[22px] font-mono font-bold text-white tabular-nums">{formatClock(rushTime)}</div>
                  )}
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className={`w-6 h-6 rounded flex items-center justify-center font-bold text-[14px] ${i < rushStrikes ? 'bg-[#C94A4A] text-white' : 'bg-[#1E2B44] text-[#8F9EB5]'}`}>
                        ×
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {rushLog.map((item, i) => (
                    <span key={i} className={`w-5 h-5 rounded text-[12px] font-bold flex items-center justify-center ${item.solved ? 'bg-white text-[#111928]' : 'bg-[#C94A4A] text-white'}`}>
                      {item.solved ? '✓' : '×'}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {rushFinished && (
              <div className="space-y-3">
                <div className="bg-[#111928]/60 p-4 rounded-md border border-white/[0.08] text-center space-y-1">
                  <div className="text-[14px] text-[#8F9EB5]">
                    {rushMode === 'battle'
                      ? rushScore > battleOppScore
                        ? 'Puzzle Battle Victory'
                        : rushScore < battleOppScore
                        ? 'Puzzle Battle Defeat'
                        : 'Puzzle Battle Draw'
                      : 'Run Complete'}
                  </div>
                  <div className="text-[32px] font-bold text-white tabular-nums">{rushScore} Solved</div>
                  {rushMode === 'battle' && (
                    <div className="text-[14px] text-[#8F9EB5]">
                      vs {battleBot.name} ({battleOppScore} solved)
                    </div>
                  )}
                </div>
                {rushLog.filter((x) => !x.solved).length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[13px] font-semibold text-[#8F9EB5]">Review Missed Puzzles</div>
                    {rushLog.filter((x) => !x.solved).map((m, i) => (
                      <TapButton
                        key={i}
                        onClick={() => {
                          startNewGame({ mode: 'analysis', customFen: m.fen });
                          setActiveTab('analyze');
                          setAnalyzeSubTab('analysis');
                        }}
                        className="w-full flex items-center justify-between p-2 rounded bg-[#111928]/60 hover:bg-[#1E2B44] text-[14px] text-white"
                      >
                        <span>{m.title} ({m.rating})</span>
                        <span className="text-white font-semibold">Analyze</span>
                      </TapButton>
                    ))}
                  </div>
                )}
                <TapButton onClick={() => startRush(rushMode)} className="w-full py-2.5 bg-white text-[#111928] font-bold rounded-md">
                  Play Again
                </TapButton>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AnalyzePanel() {
  const {
    analyzeSubTab, setAnalyzeSubTab, multiPvLines, engineBackend, chessAtPly, makeMove, savePositionBookmark,
    savedMainLine, setSavedMainLine, setHistory, setViewPly, startFen,
    setExplorerHoverArrow, reviewData, isReviewing, runGameReview,
    retryState, setRetryState, setHintArrow, editorFen, setEditorFen, importPgnOrFen,
    editorTool, setEditorTool, startNewGame, setActiveTab, settings, updateSetting,
    libraryMode, setLibraryMode, activeLessonId, lessonStepIdx, lessonFeedback, lessonsDone, loadLessonStep,
  } = useChess();

  const [openingSearch, setOpeningSearch] = useState('');
  const bookEntry = useMemo(() => OPENING_INDEX.get(normalizeFen4(chessAtPly.fen())), [chessAtPly]);
  const filteredOpenings = useMemo(() => {
    const q = openingSearch.trim().toLowerCase();
    return OPENING_REPERTOIRE.filter((o) => {
      if (o.moves.length === 0) return false;
      if (!q) return true;
      return o.name.toLowerCase().includes(q) || o.eco.toLowerCase().includes(q) || o.moves.join(' ').toLowerCase().includes(q);
    });
  }, [openingSearch]);

  const editorValid = useMemo(() => {
    try {
      new Chess(editorFen);
      return true;
    } catch {
      return false;
    }
  }, [editorFen]);

  return (
    <div className="flex flex-col h-full">
      <div className="grid grid-cols-4 bg-[#111928]/60 p-1 gap-1 border-b border-white/[0.08]">
        {[
          { id: 'analysis', label: 'Analysis', icon: BookOpen },
          { id: 'review', label: 'Review', icon: Search },
          { id: 'editor', label: 'Editor', icon: Edit3 },
          { id: 'openings', label: 'Library', icon: Compass },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <TapButton
              key={t.id}
              onClick={() => {
                setAnalyzeSubTab(t.id);
                if (t.id === 'analysis') startNewGame({ mode: 'analysis', customFen: chessAtPly.fen() });
              }}
              className={`py-2 rounded-md text-[14px] font-semibold flex items-center justify-center gap-1 ${
                analyzeSubTab === t.id ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </TapButton>
          );
        })}
      </div>

      <div key={analyzeSubTab} className="p-3 space-y-3 overflow-y-auto flex-1 animate-subtab-fade" style={{ willChange: "transform, opacity" }}>
        {analyzeSubTab === 'analysis' && (
          <>
            {/* What-If Variation Banner */}
            {savedMainLine && (
              <div className="flex items-center justify-between bg-[#1B273D] border border-white/60 px-2.5 py-1.5 rounded-md text-[14px]">
                <span className="text-white font-semibold">What-If Variation</span>
                <TapButton
                  onClick={() => {
                    setHistory(savedMainLine);
                    setViewPly(savedMainLine.length);
                    setSavedMainLine(null);
                  }}
                  className="px-2 py-0.5 bg-[#243452] text-white rounded text-[13px]"
                >
                  Restore Main Line
                </TapButton>
              </div>
            )}

            {/* Multi-PV Top 3 Lines */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold tracking-normal text-[#8F9EB5]">Engine Lines (Multi-PV)</span>
                  <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#111928]/60 border border-white/[0.08] text-white">
                    {engineBackend === 'stockfish' ? 'Stockfish 10' : 'Built-in JS'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => updateSetting('showMultiPvArrows', !settings.showMultiPvArrows)}
                  className="text-[13px] text-white hover:underline"
                >
                  Arrows: {settings.showMultiPvArrows ? 'On' : 'Off'}
                </button>
              </div>
              <div className="space-y-1">
                {multiPvLines.length === 0 ? (
                  <div className="text-[14px] text-[#8F9EB5] bg-[#111928]/60 p-2 rounded">Calculating lines...</div>
                ) : (
                  multiPvLines.map((ln) => (
                    <TapButton
                      key={ln.multipv}
                      onClick={() => {
                        const uci = ln.pv?.[0];
                        if (uci) makeMove(uci.slice(0, 2), uci.slice(2, 4), uci[4] || 'q');
                      }}
                      className="w-full flex items-center gap-2 bg-[#111928]/60 hover:bg-[#243452] px-2.5 py-1.5 rounded-md border border-white/[0.06] text-left"
                    >
                      <span className={`px-1.5 py-0.5 rounded text-[13px] font-mono font-bold tabular-nums shrink-0 ${ln.scoreWhite >= 0 ? 'bg-white text-[#121B2C]' : 'bg-[#243452] text-white'}`}>
                        {ln.scoreWhite >= 0 ? `+${(ln.scoreWhite / 100).toFixed(1)}` : (ln.scoreWhite / 100).toFixed(1)}
                      </span>
                      <span className="text-[14px] text-white/90 truncate font-mono">{ln.sans.join(' ')}</span>
                    </TapButton>
                  ))
                )}
              </div>
            </div>

            {/* Opening Explorer */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold tracking-normal text-[#8F9EB5]">Opening Explorer</span>
                {bookEntry && <span className="text-[13px] text-[#8F9EB5] tabular-nums">{bookEntry.total.toLocaleString()} games</span>}
              </div>
              {bookEntry ? (
                <div className="bg-[#111928]/60 rounded-md border border-white/[0.08] overflow-hidden">
                  <div className="px-2.5 py-1.5 border-b border-white/[0.06] text-[14px] font-semibold text-white flex items-center gap-1.5">
                    <span className="px-1 py-0.5 rounded bg-[#243452] text-[12px]">{bookEntry.eco}</span>
                    <span className="truncate">{bookEntry.name}</span>
                  </div>
                  <div className="divide-y divide-[#1B273D]">
                    {bookEntry.candidates.map((cand) => (
                      <button
                        key={cand.san}
                        type="button"
                        onMouseEnter={() => {
                          try {
                            const tmp = new Chess(chessAtPly.fen());
                            const m = tmp.move(cand.san);
                            if (m) setExplorerHoverArrow({ from: m.from, to: m.to });
                          } catch {}
                        }}
                        onMouseLeave={() => setExplorerHoverArrow(null)}
                        onClick={() => {
                          setExplorerHoverArrow(null);
                          try {
                            const tmp = new Chess(chessAtPly.fen());
                            const m = tmp.move(cand.san);
                            if (m) makeMove(m.from, m.to, m.promotion || 'q');
                          } catch {}
                        }}
                        className="w-full px-2.5 py-2 hover:bg-[#243452] flex items-center gap-2 text-left transition-colors"
                      >
                        <span className="w-11 text-[15px] font-bold text-white">{cand.san}</span>
                        <span className="w-14 text-[13px] text-[#8F9EB5] tabular-nums">{Math.round(cand.games / 1000)}k</span>
                        <div className="flex-1 h-3.5 rounded-[2px] overflow-hidden flex text-[10.5px] font-bold leading-none">
                          <div style={{ width: `${cand.w}%` }} className="bg-white text-[#121B2C] flex items-center justify-center">{cand.w}%</div>
                          <div style={{ width: `${cand.d}%` }} className="bg-[#7b7873] text-white flex items-center justify-center">{cand.d}%</div>
                          <div style={{ width: `${cand.b}%` }} className="bg-[#3d3a37] text-white flex items-center justify-center">{cand.b}%</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] text-[14px] text-[#8F9EB5]">
                  Out of built-in master book. Use the Multi-PV engine lines above.
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <TapButton
                onClick={() => {
                  startNewGame({ mode: 'bot', customFen: chessAtPly.fen() });
                  setActiveTab('play');
                }}
                className="py-2 bg-[#243452] hover:bg-[#2D4063] text-white rounded-md text-[14px] font-semibold"
              >
                Play vs. Bot Here
              </TapButton>
              <TapButton
                onClick={() => savePositionBookmark()}
                className="py-2 bg-[#111928]/60 hover:bg-[#1E2B44] border border-white/[0.08] text-white rounded-md text-[14px] font-semibold flex items-center justify-center gap-1.5"
              >
                <Bookmark className="w-[17px] h-[17px]" />
                Save Position
              </TapButton>
            </div>
          </>
        )}

        {analyzeSubTab === 'review' && (
          <div className="space-y-3">
            {isReviewing ? (
              <div className="p-6 text-center text-[15px] text-white/90 bg-[#111928]/60 rounded-md">
                Analyzing game move-by-move...
              </div>
            ) : !reviewData ? (
              <div className="p-4 text-center space-y-2.5 bg-[#111928]/60 rounded-md border border-white/[0.08]">
                <p className="text-[14px] text-[#8F9EB5]">Run full accuracy and blunder detection on the current game.</p>
                <TapButton onClick={runGameReview} className="px-4 py-2 bg-white text-[#111928] font-bold rounded-md text-[15px]">
                  Start Game Review
                </TapButton>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] text-center">
                    <div className="text-[13px] text-[#8F9EB5]">White Accuracy</div>
                    <div className="text-[22px] font-bold text-white tabular-nums">{reviewData.whiteAcc}%</div>
                  </div>
                  <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08] text-center">
                    <div className="text-[13px] text-[#8F9EB5]">Black Accuracy</div>
                    <div className="text-[22px] font-bold text-white tabular-nums">{reviewData.blackAcc}%</div>
                  </div>
                </div>

                {/* Interactive Evaluation Advantage Graph */}
                {(() => {
                  const evals = reviewData.evals || [0];
                  const total = Math.max(1, evals.length - 1);
                  const pts = evals.map((ev, i) => {
                    const x = (i / total) * 240;
                    const y = 32 - (Math.max(-800, Math.min(800, ev)) / 800) * 26;
                    return { x, y, ev, i };
                  });
                  const linePts = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                  const areaPts = `0,32 ${linePts} 240,32`;
                  const clampedPly = Math.max(0, Math.min(evals.length - 1, viewPly));
                  const curPt = pts[clampedPly] || pts[0];
                  const curEv = curPt ? curPt.ev : 0;
                  const evText = curEv >= 0 ? `+${(curEv / 100).toFixed(1)}` : (curEv / 100).toFixed(1);
                  const handleScrub = (e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    if (!rect.width) return;
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    const targetPly = Math.round(ratio * total);
                    setViewPly(targetPly);
                  };
                  return (
                    <div className="bg-[#111928]/60 p-2.5 rounded-md border border-white/[0.08] space-y-1.5">
                      <div className="flex items-center justify-between text-[12px] font-semibold">
                        <span className="text-[#8F9EB5] tracking-normal">Eval Graph · Tap to Jump</span>
                        <span className="text-white tabular-nums">
                          {clampedPly === 0 ? 'Start' : `Ply ${clampedPly}`} ·{' '}
                          <strong className={curEv >= 50 ? 'text-white' : curEv <= -50 ? 'text-[#8F9EB5]' : 'text-white'}>
                            {evText}
                          </strong>
                        </span>
                      </div>
                      <svg
                        viewBox="0 0 240 64"
                        className="w-full h-16 cursor-pointer touch-none select-none"
                        onPointerDown={handleScrub}
                        onPointerMove={(e) => { if (e.buttons === 1) handleScrub(e); }}
                      >
                        <defs>
                          <linearGradient id="evalAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#F3F1E7" stopOpacity="0.28" />
                            <stop offset="50%" stopColor="#C8A96E" stopOpacity="0.06" />
                            <stop offset="100%" stopColor="#090F1A" stopOpacity="0.45" />
                          </linearGradient>
                        </defs>
                        <line x1="0" y1="32" x2="240" y2="32" stroke="#2B3C59" strokeWidth="1" strokeDasharray="2 2" />
                        <polygon fill="url(#evalAreaGrad)" points={areaPts} />
                        <polyline fill="none" stroke="#C8A96E" strokeWidth="1.8" points={linePts} />
                        {reviewData.moves
                          .filter((m) => ['blunder', 'mistake', 'brilliant'].includes(m.badge) && pts[m.ply])
                          .map((m) => {
                            const mp = pts[m.ply];
                            const col = m.badge === 'blunder' ? '#ef4444' : m.badge === 'mistake' ? '#f59e0b' : '#38bdf8';
                            return <circle key={m.ply} cx={mp.x} cy={mp.y} r="2.4" fill={col} />;
                          })}
                        {curPt && (
                          <>
                            <line x1={curPt.x} y1="2" x2={curPt.x} y2="62" stroke="#F3F1E7" strokeWidth="1" strokeOpacity="0.55" />
                            <circle cx={curPt.x} cy={curPt.y} r="3.4" fill="#F3F1E7" stroke="#121B2C" strokeWidth="1.2" />
                          </>
                        )}
                      </svg>
                    </div>
                  );
                })()}

                {/* Retry Mistake Drill */}
                {retryState && (
                  <div className="bg-[#1B273D] border border-white p-2.5 rounded-md text-[14px] space-y-1.5">
                    <div className="font-bold text-white">
                      {retryState.feedback === 'correct'
                        ? 'Correct! You found the best move.'
                        : retryState.feedback === 'wrong'
                        ? 'Not quite — try again on the board.'
                        : 'Play the best move on the board!'}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setHintArrow({ from: retryState.bestUci.slice(0, 2), to: retryState.bestUci.slice(2, 4), color: '#C8A96E' })}
                        className="text-white font-semibold hover:underline"
                      >
                        Show Best Move
                      </button>
                      <button type="button" onClick={() => setRetryState(null)} className="text-[#8F9EB5] hover:text-white">
                        Exit Drill
                      </button>
                    </div>
                  </div>
                )}

                {/* Mistakes & Blunders List */}
                <div className="space-y-1 max-h-[170px] overflow-y-auto">
                  {reviewData.moves
                    .filter((m) => ['brilliant', 'mistake', 'blunder', 'missed'].includes(m.badge))
                    .map((m) => (
                      <div key={m.ply} className="flex items-center justify-between bg-[#111928]/60 px-2.5 py-1.5 rounded-md text-[14px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[#8F9EB5] tabular-nums">{Math.ceil(m.ply / 2)}.</span>
                          <span className="font-bold text-white">{m.san}</span>
                          {renderMoveBadge(m.badge)}
                          <span className="capitalize text-[12px] font-medium text-[#8F9EB5] truncate">{m.badge}</span>
                        </div>
                        {m.bestUci && m.badge !== 'brilliant' && (
                          <TapButton
                            onClick={() => {
                              setViewPly(m.ply - 1);
                              setRetryState({ ply: m.ply, bestUci: m.bestUci, feedback: null });
                            }}
                            className="px-2 py-0.5 bg-[#243452] hover:bg-[#4c4a46] text-white rounded text-[13px]"
                          >
                            Retry
                          </TapButton>
                        )}
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>
        )}

        {analyzeSubTab === 'editor' && (
          <div className="space-y-3">
            <div className="grid grid-cols-6 gap-1 bg-[#111928]/60 p-2 rounded-md border border-white/[0.08]">
              {['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'].map((pc) => (
                <button
                  key={pc}
                  type="button"
                  onClick={() => setEditorTool({ mode: 'place', piece: pc })}
                  className={`aspect-square p-1 rounded border ${
                    editorTool.mode === 'place' && editorTool.piece === pc
                      ? 'bg-[#243452] border-white'
                      : 'bg-[#2a2825] border-transparent hover:bg-[#34322e]'
                  }`}
                >
                  <ChessPieceSvg type={pc[1].toLowerCase()} color={pc[0]} />
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <TapButton
                onClick={() => setEditorTool({ mode: 'erase', piece: null })}
                className={`py-1.5 rounded-md text-[14px] font-semibold flex items-center justify-center gap-1 ${
                  editorTool.mode === 'erase' ? 'bg-[#C94A4A] text-white' : 'bg-[#1E2B44] text-white/90'
                }`}
              >
                <Trash2 className="w-[17px] h-[17px]" /> Erase
              </TapButton>
              <TapButton onClick={() => setEditorFen(new Chess().fen())} className="py-1.5 bg-[#1E2B44] text-white/90 rounded-md text-[14px] font-semibold">
                Start Pos
              </TapButton>
              <TapButton onClick={() => setEditorFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1')} className="py-1.5 bg-[#1E2B44] text-white/90 rounded-md text-[14px] font-semibold">
                Clear
              </TapButton>
            </div>

            <div>
              <div className="flex items-center justify-between text-[13px] mb-1">
                <span className="text-[#8F9EB5] font-semibold">FEN String</span>
                <span className={editorValid ? 'text-white' : 'text-white'}>
                  {editorValid ? 'Valid Position' : 'Invalid Position'}
                </span>
              </div>
              <input
                type="text"
                value={editorFen}
                onChange={(e) => setEditorFen(e.target.value)}
                className="w-full bg-[#111928] border border-white/[0.1] rounded px-2.5 py-1.5 text-[13px] font-mono text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <TapButton
                disabled={!editorValid}
                onClick={() => {
                  startNewGame({ mode: 'analysis', customFen: editorFen });
                  setAnalyzeSubTab('analysis');
                }}
                className="py-2 bg-[#243452] text-white rounded-md text-[14px] font-semibold"
              >
                Analyze
              </TapButton>
              <TapButton
                disabled={!editorValid}
                onClick={() => {
                  startNewGame({ mode: 'bot', customFen: editorFen });
                  setActiveTab('play');
                }}
                className="py-2 bg-white text-[#111928] rounded-md text-[14px] font-bold"
              >
                Play vs Bot
              </TapButton>
            </div>
          </div>
        )}
        {analyzeSubTab === 'openings' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1 bg-[#111928]/60 p-1 rounded-md border border-white/[0.08]">
              {[
                { id: 'openings', label: 'Openings' },
                { id: 'masters', label: 'Masters' },
                { id: 'lessons', label: 'Lessons' },
              ].map((m) => (
                <TapButton
                  key={m.id}
                  onClick={() => setLibraryMode(m.id)}
                  className={`py-1 rounded text-[13px] font-semibold ${
                    libraryMode === m.id ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'
                  }`}
                >
                  {m.label}
                </TapButton>
              ))}
            </div>
            {libraryMode === 'lessons' ? (
              <div className="space-y-2.5">
                {(() => {
                  const curLesson = LESSONS.find((l) => l.id === activeLessonId) || LESSONS[0];
                  const curStep = curLesson.steps[lessonStepIdx] || curLesson.steps[0];
                  return (
                    <div className="bg-[#111928]/60 border border-white/[0.08] rounded-md p-2.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-bold text-white">
                          {curLesson.level} · Step {lessonStepIdx + 1}/{curLesson.steps.length}
                        </span>
                        <span className="text-[12px] text-[#8F9EB5] font-semibold">
                          {lessonsDone.length}/{LESSONS.length} Completed
                        </span>
                      </div>
                      <div className="text-[15px] font-bold text-white">{curLesson.title}</div>
                      <p className="text-[13px] text-white/90 leading-relaxed">{curStep.prompt}</p>
                      {lessonFeedback === 'correct' && (
                        <div className="text-[13px] font-bold text-white">Correct move!</div>
                      )}
                      {lessonFeedback === 'wrong' && (
                        <div className="text-[13px] font-bold text-white">Not quite — {curStep.hint}</div>
                      )}
                      <div className="flex gap-1.5 pt-1">
                        <TapButton
                          onClick={() => loadLessonStep(curLesson.id, lessonStepIdx)}
                          className="flex-1 py-1.5 rounded bg-[#243452] text-white text-[13px] font-semibold"
                        >
                          Load Position
                        </TapButton>
                        <TapButton
                          onClick={() => setHintArrow({ from: curStep.uci.slice(0, 2), to: curStep.uci.slice(2, 4), color: '#C8A96E' })}
                          className="px-3 py-1.5 rounded bg-[#172135] border border-white/[0.08] text-white text-[13px] font-semibold"
                        >
                          Hint
                        </TapButton>
                      </div>
                    </div>
                  );
                })()}
                <div className="space-y-1.5">
                  {LESSONS.map((ls) => (
                    <TapButton
                      key={ls.id}
                      onClick={() => loadLessonStep(ls.id, 0)}
                      className={`w-full flex items-center justify-between p-2 rounded-md border text-left ${
                        activeLessonId === ls.id ? 'bg-[#26354F] border-white' : 'bg-[#111928]/60 border-white/[0.06]'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-[14px] font-bold text-white truncate">{ls.title}</div>
                        <div className="text-[12px] text-[#8F9EB5] truncate">{ls.level} · {ls.summary}</div>
                      </div>
                      {lessonsDone.includes(ls.id) && (
                        <span className="text-[12px] font-bold text-white shrink-0">✓</span>
                      )}
                    </TapButton>
                  ))}
                </div>
              </div>
            ) : libraryMode === 'masters' ? (
              <div className="space-y-2">
                {MASTER_GAMES.map((mg) => {
                  const loadMaster = (runReviewAfter = false) => {
                    importPgnOrFen(mg.pgn);
                    if (!runReviewAfter) {
                      setViewPly(0);
                      setAnalyzeSubTab('analysis');
                    } else {
                      setTimeout(() => runGameReview(), 80);
                    }
                  };
                  return (
                    <div key={mg.id} className="p-2.5 bg-[#111928]/60 border border-white/[0.06] rounded-md space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-[#243452] text-white font-mono text-[12px] font-bold">{mg.eco}</span>
                            <span className="text-[14px] font-bold text-white truncate">{mg.title} ({mg.year})</span>
                          </div>
                          <div className="text-[13px] text-white/90 mt-0.5 truncate">{mg.players} · <span className="text-white font-semibold">{mg.result}</span></div>
                          <div className="text-[13px] text-[#8F9EB5] mt-0.5 leading-snug">{mg.note}</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                        <TapButton
                          onClick={() => loadMaster(false)}
                          className="py-1 rounded-md bg-[#1E2B44] hover:bg-[#243452] text-white/90 text-[13px] font-semibold"
                        >
                          Step Through
                        </TapButton>
                        <TapButton
                          onClick={() => loadMaster(true)}
                          className="py-1 rounded-md bg-white hover:bg-[#E8ECF4] text-[#111928] text-[13px] font-bold"
                        >
                          Game Review
                        </TapButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
            <>
            <input
              type="text"
              value={openingSearch}
              onChange={(e) => setOpeningSearch(e.target.value)}
              placeholder="Search opening, ECO, or moves (e.g. Sicilian, B20)..."
              className="w-full px-2.5 py-1.5 bg-[#111928]/60 border border-white/[0.1] rounded-md text-[14px] text-white placeholder-[#6F7E94] focus:outline-none focus:border-white"
            />
            <div className="space-y-1.5">
              {filteredOpenings.map((op) => {
                const top = op.candidates?.[0];
                const moveStr = op.moves
                  .map((m, idx) => (idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ${m}` : m))
                  .join(' ');
                const loadOpening = (targetMode) => {
                  const c = new Chess();
                  for (const san of op.moves) {
                    try { c.move(san); } catch { break; }
                  }
                  if (targetMode === 'analysis') {
                    startNewGame({ mode: 'analysis' });
                    setHistory(c.history({ verbose: true }));
                    setViewPly(c.history().length);
                    setAnalyzeSubTab('analysis');
                  } else {
                    startNewGame({ mode: 'bot', customFen: c.fen() });
                    setActiveTab('play');
                  }
                };
                return (
                  <div key={`${op.eco}-${op.name}`} className="p-2.5 bg-[#111928]/60 border border-white/[0.06] rounded-md space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-[#243452] text-white font-mono text-[12px] font-bold">{op.eco}</span>
                          <span className="text-[14px] font-bold text-white truncate">{op.name}</span>
                        </div>
                        <div className="text-[13px] text-[#8F9EB5] font-mono mt-0.5 truncate">{moveStr}</div>
                      </div>
                    </div>
                    {top && (
                      <div className="h-1.5 rounded-full overflow-hidden flex bg-[#172135]">
                        <div style={{ width: `${top.w}%` }} className="bg-white" />
                        <div style={{ width: `${top.d}%` }} className="bg-[#7c7972]" />
                        <div style={{ width: `${top.b}%` }} className="bg-[#1b1a18]" />
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <TapButton
                        onClick={() => loadOpening('analysis')}
                        className="py-1 rounded-md bg-[#1E2B44] hover:bg-[#243452] text-white/90 text-[13px] font-semibold"
                      >
                        Analyze Line
                      </TapButton>
                      <TapButton
                        onClick={() => loadOpening('bot')}
                        className="py-1 rounded-md bg-white hover:bg-[#E8ECF4] text-[#111928] text-[13px] font-bold"
                      >
                        Play vs Bot
                      </TapButton>
                    </div>
                  </div>
                );
              })}
              {filteredOpenings.length === 0 && (
                <div className="text-center py-6 text-[14px] text-[#8F9EB5]">No openings match "{openingSearch}".</div>
              )}
            </div>
            </>
            )}
          </div>
        )}
      </div>

      {analyzeSubTab !== 'editor' && analyzeSubTab !== 'openings' && <MoveListAndSanInput />}
    </div>
  );
}

function HistoryPanel() {
  const { ratings, savedGames, savedPositions, deletePositionBookmark, startNewGame, setActiveTab, setAnalyzeSubTab, importPgnOrFen } = useChess();
  const wCount = savedGames.filter((g) => g.userOutcome === 'win').length;
  const dCount = savedGames.filter((g) => g.userOutcome === 'draw').length;
  const lCount = savedGames.filter((g) => g.userOutcome === 'loss').length;
  const winPct = savedGames.length > 0 ? Math.round((wCount / savedGames.length) * 100) : 0;
  const [pool, setPool] = useState('blitz');
  const poolData = ratings[pool] || DEFAULT_RATINGS.blitz;
  const hist = poolData.history || [1200];
  const minR = Math.min(...hist) - 20;
  const maxR = Math.max(...hist) + 20;

  return (
    <div className="p-3 space-y-3 overflow-y-auto h-full">
      {/* Glicko-2 Rating Pools */}
      <div className="grid grid-cols-4 gap-1">
        {['bullet', 'blitz', 'rapid', 'puzzle'].map((p) => (
          <TapButton
            key={p}
            onClick={() => setPool(p)}
            className={`py-2 px-1 rounded-md border text-center ${
              pool === p ? 'bg-[#26354F] border-white' : 'bg-[#111928]/60 border-white/[0.06]'
            }`}
          >
            <div className="text-[12px] text-[#8F9EB5] font-semibold">{p}</div>
            <div className="text-[17px] font-bold text-white tabular-nums">{ratings[p]?.rating || 1200}</div>
          </TapButton>
        ))}
      </div>

      {/* SVG Rating Sparkline */}
      <div className="bg-[#111928]/60 p-3 rounded-md border border-white/[0.08]">
        <div className="flex items-center justify-between text-[13px] text-[#8F9EB5] mb-2">
          <span className="capitalize font-semibold text-white">{pool} Glicko-2 History</span>
          <span className="tabular-nums">RD ±{poolData.rd} · {poolData.games} games</span>
        </div>
        <svg viewBox="0 0 240 60" className="w-full h-14">
          <polyline
            fill="none"
            stroke="#C8A96E"
            strokeWidth="2.2"
            points={hist
              .map((val, idx) => {
                const x = hist.length === 1 ? 120 : (idx / (hist.length - 1)) * 232 + 4;
                const y = 54 - ((val - minR) / Math.max(1, maxR - minR)) * 48;
                return `${x},${y}`;
              })
              .join(' ')}
          />
        </svg>
      </div>

      {/* W / D / L Stats Strip */}
      <div className="grid grid-cols-4 gap-1.5 bg-[#111928]/60 p-2 rounded-md border border-white/[0.08] text-center">
        <div>
          <div className="text-[12px] text-[#8F9EB5]">Games</div>
          <div className="text-[16px] font-bold text-white tabular-nums">{savedGames.length}</div>
        </div>
        <div>
          <div className="text-[12px] text-[#8F9EB5]">Wins</div>
          <div className="text-[16px] font-bold text-white tabular-nums">{wCount}</div>
        </div>
        <div>
          <div className="text-[12px] text-[#8F9EB5]">Draws</div>
          <div className="text-[16px] font-bold text-white/90 tabular-nums">{dCount}</div>
        </div>
        <div>
          <div className="text-[12px] text-[#8F9EB5]">Win %</div>
          <div className="text-[16px] font-bold text-white tabular-nums">{winPct}%</div>
        </div>
      </div>

      {/* Saved Positions Bookmarks */}
      {savedPositions.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[13px] font-semibold tracking-normal text-[#8F9EB5] flex items-center gap-1.5">
            <Bookmark className="w-[17px] h-[17px] text-white" />
            Saved Positions ({savedPositions.length})
          </div>
          <div className="space-y-1 max-h-[150px] overflow-y-auto pr-0.5">
            {savedPositions.map((pos) => (
              <div key={pos.id} className="flex items-center justify-between gap-2 p-2 rounded-md bg-[#111928]/60 border border-white/[0.06]">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-white truncate">
                    {pos.eco && <span className="text-white mr-1 font-mono text-[12px]">{pos.eco}</span>}
                    {pos.name}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <TapButton
                    onClick={() => {
                      importPgnOrFen(pos.fen);
                      setActiveTab('analyze');
                      setAnalyzeSubTab('analysis');
                    }}
                    className="px-2 py-1 bg-[#243452] hover:bg-[#2D4063] text-white rounded text-[12px] font-semibold"
                  >
                    Analyze
                  </TapButton>
                  <TapButton
                    onClick={() => {
                      startNewGame({ mode: 'bot', customFen: pos.fen });
                      setActiveTab('play');
                    }}
                    className="px-2 py-1 bg-white hover:bg-[#E8ECF4] text-[#111928] rounded text-[12px] font-bold"
                  >
                    Play
                  </TapButton>
                  <button
                    type="button"
                    onClick={() => deletePositionBookmark(pos.id)}
                    className="p-1 text-[#8F9EB5] hover:text-white"
                    title="Delete bookmark"
                  >
                    <Trash2 className="w-[17px] h-[17px]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Games List */}
      <div className="space-y-1.5">
        <div className="text-[13px] font-semibold tracking-normal text-[#8F9EB5]">Recent Games</div>
        {savedGames.length === 0 ? (
          <div className="p-6 text-center text-[14px] text-[#8F9EB5] bg-[#111928]/60 rounded-md">
            Completed games will be archived here.
          </div>
        ) : (
          savedGames.map((g) => (
            <TapButton
              key={g.id}
              onClick={() => {
                if (g.pgn) importPgnOrFen(g.pgn);
                setActiveTab('analyze');
                setAnalyzeSubTab('analysis');
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-md bg-[#111928]/60 hover:bg-[#243452] border border-white/[0.06] text-left"
            >
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-white truncate">{g.opponent}</div>
                <div className="text-[13px] text-[#8F9EB5] truncate">{g.opening} · {g.timeControl}</div>
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[13px] font-bold shrink-0 ${
                  g.userOutcome === 'win' ? 'bg-white/15 text-white' : g.userOutcome === 'loss' ? 'bg-[#C94A4A]/20 text-white' : 'bg-[#243452] text-white/90'
                }`}
              >
                {g.result}
              </span>
            </TapButton>
          ))
        )}
      </div>
    </div>
  );
}

// ============================================================================
// EXPORT / SHARE MODAL (1200×1200 CANVAS PNG SNAPSHOT + PGN/FEN)
// ============================================================================
function ExportShareModal() {
  const {
    showExportModal, setShowExportModal, chessAtPly, chess, settings, orientation,
    lastMove, openingInfo, importPgnOrFen, showToast,
  } = useChess();
  const [tab, setTab] = useState('png'); // png | pgn | import
  const [includeFooter, setIncludeFooter] = useState(true);
  const [previewUrl, setPreviewUrl] = useState('');
  const [importText, setImportText] = useState('');

  const theme = BOARD_THEMES[settings.boardThemeId] || BOARD_THEMES.green;

  useEffect(() => {
    if (!showExportModal || tab !== 'png') return;
    let cancelled = false;
    const renderSnapshot = async () => {
      const size = 1200;
      const footerH = includeFooter ? 110 : 0;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size + footerH;
      const ctx = canvas.getContext('2d');
      const sqSize = size / 8;

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const sq = coordsToSquare(c, r, orientation);
          const isLight = (r + c) % 2 === 0;
          const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
          ctx.fillStyle = isLast ? (isLight ? theme.lastLight : theme.lastDark) : isLight ? theme.light : theme.dark;
          ctx.fillRect(c * sqSize, r * sqSize, sqSize, sqSize);
        }
      }

      const b = chessAtPly.board();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = b[r][c];
          if (!p) continue;
          const sq = `${String.fromCharCode(97 + c)}${8 - r}`;
          const pos = squareToCoords(sq, orientation);
          const svg = getPieceSvgMarkup(p.type, p.color, settings.pieceSetId);
          const img = new Image();
          img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
          await new Promise((res) => { img.onload = res; img.onerror = res; });
          ctx.drawImage(img, pos.col * sqSize + 8, pos.row * sqSize + 8, sqSize - 16, sqSize - 16);
        }
      }

      if (includeFooter) {
        ctx.fillStyle = '#172135';
        ctx.fillRect(0, size, size, footerH);
        ctx.fillStyle = '#F3F1E7';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.fillText(openingInfo ? `${openingInfo.eco} · ${openingInfo.name}` : 'Chess Position Snapshot', 36, size + 68);
      }

      if (!cancelled) setPreviewUrl(canvas.toDataURL('image/png'));
    };
    renderSnapshot();
    return () => { cancelled = true; };
  }, [showExportModal, tab, includeFooter, chessAtPly, orientation, lastMove, theme, settings.pieceSetId, openingInfo]);

  if (!showExportModal) return null;

  const fullPgn = `[Event "Chess Match"]\n[Site "VERITAS"]\n[Date "${new Date().toISOString().slice(0, 10).replace(/-/g, '.')}"]\n[White "White"]\n[Black "Black"]\n[Result "*"]\n\n${chess.pgn() || '*'}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setShowExportModal(false)}>
      <div className="w-full max-w-md bg-[#172135] border border-white/[0.12] rounded-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
          <span className="font-bold text-white text-[17px]">Share & Export</span>
          <button type="button" onClick={() => setShowExportModal(false)} className="text-[#8F9EB5] hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="grid grid-cols-3 bg-[#111928]/60 p-1 gap-1 border-b border-white/[0.08]">
          {[{ id: 'png', label: 'Board PNG' }, { id: 'pgn', label: 'PGN / FEN' }, { id: 'import', label: 'Import' }].map((t) => (
            <TapButton key={t.id} onClick={() => setTab(t.id)} className={`py-1.5 rounded-md text-[14px] font-semibold ${tab === t.id ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'}`}>
              {t.label}
            </TapButton>
          ))}
        </div>

        <div className="p-4 space-y-3">
          {tab === 'png' && (
            <>
              {previewUrl && <img src={previewUrl} alt="Board preview" className="w-full rounded-md border border-white/[0.08]" />}
              <MatteToggle label="Include Match Footer" checked={includeFooter} onChange={setIncludeFooter} />
              <TapButton
                onClick={() => {
                  if (!previewUrl) return;
                  const a = document.createElement('a');
                  a.href = previewUrl;
                  a.download = `chess-board-${Date.now()}.png`;
                  a.click();
                  showToast('PNG downloaded');
                }}
                className="w-full py-2.5 bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold rounded-md flex items-center justify-center gap-2 text-[15px]"
              >
                <Download className="w-[19px] h-[19px]" /> Download 1200×1200 PNG
              </TapButton>
            </>
          )}

          {tab === 'pgn' && (
            <>
              <textarea readOnly value={fullPgn} rows={6} className="w-full bg-[#111928] border border-white/[0.1] rounded-md p-2.5 text-[13px] font-mono text-white/90" />
              <div className="grid grid-cols-2 gap-2">
                <TapButton
                  onClick={() => { navigator.clipboard?.writeText(fullPgn); showToast('PGN copied'); }}
                  className="py-2 bg-white text-[#111928] font-bold rounded-md text-[14px]"
                >
                  Copy PGN
                </TapButton>
                <TapButton
                  onClick={() => { navigator.clipboard?.writeText(chessAtPly.fen()); showToast('FEN copied'); }}
                  className="py-2 bg-[#243452] text-white font-semibold rounded-md text-[14px]"
                >
                  Copy FEN
                </TapButton>
              </div>
            </>
          )}

          {tab === 'import' && (
            <>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Paste a FEN or PGN string here..."
                rows={5}
                className="w-full bg-[#111928] border border-white/[0.1] rounded-md p-2.5 text-[14px] font-mono text-white"
              />
              <TapButton
                onClick={() => {
                  if (importPgnOrFen(importText)) setShowExportModal(false);
                }}
                className="w-full py-2.5 bg-white text-[#111928] font-bold rounded-md text-[15px]"
              >
                Load into Analysis
              </TapButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3-LINE SLIDE-OUT CUSTOMIZATION DRAWER & TOP NAVBAR
// ============================================================================
function SlideOutDrawer() {
  const {
    drawerOpen, setDrawerOpen, drawerTab, setDrawerTab, settings, updateSetting,
    activeTab, setActiveTab, setPlaySubTab, setAnalyzeSubTab, setPuzzleSubTab, setLibraryMode, loadLessonStep,
    resetAllData, installPrompt, promptInstall, isOnline,
  } = useChess();
  const [settingsQuery, setSettingsQuery] = useState('');
  const q = settingsQuery.trim().toLowerCase();
  const matchesSetting = (text) => !q || text.toLowerCase().includes(q);
  const coordPos = settings.coordPosition || (settings.showCoordinates ? 'inside' : 'off');

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity duration-300 ${drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        aria-hidden={!drawerOpen}
        className={`fixed top-0 left-0 bottom-0 z-50 w-[300px] max-w-[86vw] bg-[#172135] border-r border-white/[0.08] flex flex-col transition-transform duration-150 ease-out ${drawerOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none'}`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-white/[0.08]">
          <div className="flex items-center gap-2 font-bold text-white">
            <img src="/icons/logo.svg" alt="VERITAS" className="w-6 h-6 rounded-md" />
            <span className="tracking-[0.14em]">VERITAS</span>
          </div>
          <button type="button" onClick={() => setDrawerOpen(false)} className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5]">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="grid grid-cols-2 bg-[#111928]/60 p-1 gap-1 border-b border-white/[0.08]">
          <TapButton onClick={() => setDrawerTab('menu')} className={`py-1.5 rounded-md text-[14px] font-semibold ${drawerTab === 'menu' ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'}`}>
            Menu
          </TapButton>
          <TapButton onClick={() => setDrawerTab('customize')} className={`py-1.5 rounded-md text-[14px] font-semibold ${drawerTab === 'customize' ? 'bg-[#243452] text-white' : 'text-[#8F9EB5]'}`}>
            Customize
          </TapButton>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {drawerTab === 'menu' ? (
            <div className="space-y-3">
              <div>
                <div className="px-3 pb-1 text-[11px] font-semibold text-[#8F9EB5]">Play</div>
                <div className="space-y-0.5">
                  <PageLink href="/play/online" onClick={() => { setActiveTab('play'); setPlaySubTab('online'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="playOnline" className="w-6 h-6" /> Play Online
                  </PageLink>
                  <PageLink href="/play" onClick={() => { setActiveTab('play'); setPlaySubTab('bot'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="playBot" className="w-6 h-6" /> Play Bots
                  </PageLink>
                  <PageLink href="/play/coach" onClick={() => { setActiveTab('play'); setPlaySubTab('coach'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="playCoach" className="w-6 h-6" /> Play Coach
                  </PageLink>
                  <PageLink href="/play/tournament" onClick={() => { setActiveTab('play'); setPlaySubTab('tournament'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="tournament" className="w-6 h-6" /> Tournaments
                  </PageLink>
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-2.5">
                <div className="px-3 pb-1 text-[11px] font-semibold text-[#8F9EB5]">Puzzles</div>
                <div className="space-y-0.5">
                  <PageLink href="/puzzles" onClick={() => { setActiveTab('puzzles'); setPuzzleSubTab('standard'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="puzzles" className="w-6 h-6" /> Rated Puzzles
                  </PageLink>
                  <PageLink href="/puzzles/rush" onClick={() => { setActiveTab('puzzles'); setPuzzleSubTab('rush'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="puzzleRush" className="w-6 h-6" /> Puzzle Rush & Battle
                  </PageLink>
                  <PageLink href="/puzzles/solo" onClick={() => { setActiveTab('puzzles'); setPuzzleSubTab('solo'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="soloChess" className="w-6 h-6" /> Solo Chess
                  </PageLink>
                  <PageLink href="/puzzles/coords" onClick={() => { setActiveTab('puzzles'); setPuzzleSubTab('coords'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="coords" className="w-6 h-6" /> Coordinate Vision
                  </PageLink>
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-2.5">
                <div className="px-3 pb-1 text-[11px] font-semibold text-[#8F9EB5]">Learn & Analyze</div>
                <div className="space-y-0.5">
                  <PageLink href="/analyze" onClick={() => { setActiveTab('analyze'); setAnalyzeSubTab('analysis'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="analyze" className="w-6 h-6" /> Analysis & Review
                  </PageLink>
                  <PageLink href="/analyze/openings" onClick={() => { setActiveTab('analyze'); setAnalyzeSubTab('openings'); setLibraryMode('lessons'); loadLessonStep(LESSONS[0].id, 0); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="openings" className="w-6 h-6" /> Interactive Lessons
                  </PageLink>
                  <PageLink href="/analyze/editor" onClick={() => { setActiveTab('analyze'); setAnalyzeSubTab('editor'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="editor" className="w-6 h-6" /> Board Editor
                  </PageLink>
                  <PageLink to="history" onClick={() => { setActiveTab('history'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="dailyPuzzle" className="w-6 h-6" /> Game History
                  </PageLink>
                  <PageLink to="stats" onClick={() => { setActiveTab('stats'); setDrawerOpen(false); }} className="w-full flex items-center gap-3 px-3 py-1.5 rounded-md text-[15px] font-semibold text-white/90 hover:bg-[#111928]">
                    <VeritasEmblem name="stats" className="w-6 h-6" /> Stats & Gauntlet
                  </PageLink>
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-2 space-y-0.5">
              <TapButton
                onClick={() => updateSetting('uiTheme', settings.uiTheme === 'light' ? 'dark' : 'light')}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-md text-[16px] font-semibold text-white/90 hover:bg-[#111928]"
              >
                <span className="flex items-center gap-3">
                  <Sliders className="w-[19px] h-[19px] text-white" />
                  {settings.uiTheme === 'light' ? 'Dark Slate UI' : 'Light Ivory UI'}
                </span>
                <span className="text-[12px] px-1.5 py-0.5 rounded bg-[#111928]/60 border border-white/[0.08] text-white font-medium">
                  {settings.uiTheme === 'light' ? 'Light' : 'Dark'}
                </span>
              </TapButton>
              {installPrompt && (
                <TapButton
                  onClick={() => { promptInstall(); setDrawerOpen(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-[16px] font-bold bg-white text-[#111928] mt-2"
                >
                  <Download className="w-[19px] h-[19px]" />
                  Install VERITAS App
                </TapButton>
              )}
              <div className="mt-3 px-3 py-2 rounded-md bg-[#111928]/60 border border-white/[0.08] flex items-center justify-between text-[13px]">
                <span className="text-[#8F9EB5]">Connection</span>
                <span className={isOnline ? 'text-white font-semibold' : 'text-white font-semibold'}>
                  {isOnline ? 'Online · Offline Ready' : 'Offline Mode'}
                </span>
              </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="relative mb-2.5">
                <Search className="w-[17px] h-[17px] text-[#8F9EB5] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={settingsQuery}
                  onChange={(e) => setSettingsQuery(e.target.value)}
                  placeholder="Search settings..."
                  className="w-full pl-8 pr-7 py-1.5 rounded-md bg-[#111928]/60 border border-white/[0.08] text-[14px] text-white placeholder-[#8F9EB5] focus:outline-none focus:border-white"
                />
                {settingsQuery && (
                  <button
                    type="button"
                    onClick={() => setSettingsQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8F9EB5] hover:text-white"
                    aria-label="Clear settings search"
                  >
                    <X className="w-[17px] h-[17px]" />
                  </button>
                )}
              </div>

              {matchesSetting('board pieces theme coordinates legal moves eval bar captured material blindfold highlight last move') && (
              <DrawerAccordion title="Board & Pieces" defaultOpen>
                <div className="space-y-3 pt-1">
                  {matchesSetting('board theme colors') && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {Object.values(BOARD_THEMES).map((th) => (
                        <TapButton
                          key={th.id}
                          onClick={() => updateSetting('boardThemeId', th.id)}
                          className={`flex items-center gap-2 p-1.5 rounded-md border text-[13px] font-semibold ${
                            settings.boardThemeId === th.id ? 'bg-[#26354F] border-white text-white' : 'bg-[#111928]/60 border-white/[0.06] text-[#8F9EB5]'
                          }`}
                        >
                          <span className="w-4 h-4 rounded-[2px] shrink-0 border border-black/30" style={{ background: `linear-gradient(135deg, ${th.light} 50%, ${th.dark} 50%)` }} />
                          <span className="truncate">{th.name}</span>
                        </TapButton>
                      ))}
                    </div>
                  )}
                  {matchesSetting('piece set neo classic minimal') && (
                    <div className="grid grid-cols-3 gap-1">
                      {['neo', 'classic', 'minimal'].map((ps) => (
                        <TapButton
                          key={ps}
                          onClick={() => updateSetting('pieceSetId', ps)}
                          className={`py-1.5 rounded text-[13px] font-semibold capitalize ${
                            settings.pieceSetId === ps ? 'bg-[#243452] text-white' : 'bg-[#111928]/60 text-[#8F9EB5]'
                          }`}
                        >
                          {ps}
                        </TapButton>
                      ))}
                    </div>
                  )}
                  {matchesSetting('coordinates inside outside off') && (
                    <div>
                      <div className="text-[13px] text-[#8F9EB5] font-semibold mb-1">Board Coordinates</div>
                      <div className="grid grid-cols-3 gap-1">
                        {[['inside', 'Inside'], ['outside', 'Outside'], ['off', 'Off']].map(([val, lbl]) => (
                          <TapButton
                            key={val}
                            onClick={() => {
                              updateSetting('coordPosition', val);
                              updateSetting('showCoordinates', val !== 'off');
                            }}
                            className={`py-1 rounded text-[13px] font-semibold ${
                              coordPos === val ? 'bg-[#243452] text-white' : 'bg-[#111928]/60 text-[#8F9EB5]'
                            }`}
                          >
                            {lbl}
                          </TapButton>
                        ))}
                      </div>
                    </div>
                  )}
                  {matchesSetting('highlight last move') && (
                    <MatteToggle label="Highlight Last Move" checked={settings.highlightLastMove !== false} onChange={(v) => updateSetting('highlightLastMove', v)} />
                  )}
                  {matchesSetting('legal move cues dots') && (
                    <MatteToggle label="Show Legal Move Cues" checked={settings.showLegalMoves} onChange={(v) => updateSetting('showLegalMoves', v)} />
                  )}
                  {matchesSetting('evaluation bar eval') && (
                    <MatteToggle label="Show Evaluation Bar" checked={settings.showEvalBar} onChange={(v) => updateSetting('showEvalBar', v)} />
                  )}
                  {matchesSetting('player flag country') && (
                    <div className="flex items-center justify-between gap-2 py-1.5 px-1">
                      <span className="text-[14px] text-[#E8ECF4]">Player Flag</span>
                      <div className="flex items-center gap-2">
                        <CountryFlag code={settings.playerFlag || 'BD'} />
                        <select
                          value={settings.playerFlag || 'BD'}
                          onChange={(e) => updateSetting('playerFlag', e.target.value)}
                          aria-label="Player country flag"
                          className="bg-[#111928] border border-white/[0.12] rounded px-2 py-1 text-[13px] text-white"
                        >
                          {FLAG_OPTIONS.map((f) => (
                            <option key={f.code} value={f.code}>{f.code} · {f.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                  {matchesSetting('stockfish engine') && (
                    <MatteToggle label="Use Stockfish Engine" checked={settings.useStockfish !== false} onChange={(v) => updateSetting('useStockfish', v)} />
                  )}
                  {matchesSetting('captured pieces material advantage') && (
                    <MatteToggle label="Captured Pieces & Material" checked={settings.showCapturedMaterial !== false} onChange={(v) => updateSetting('showCapturedMaterial', v)} />
                  )}
                  {matchesSetting('blindfold mode hide pieces') && (
                    <MatteToggle label="Blindfold Mode (Hide Pieces)" checked={settings.blindfoldMode} onChange={(v) => updateSetting('blindfoldMode', v)} />
                  )}
                </div>
              </DrawerAccordion>
              )}

              {matchesSetting('gameplay controls animation speed premove confirm move auto queen touch drag pass play') && (
              <DrawerAccordion title="Gameplay & Controls" defaultOpen={Boolean(q)}>
                <div className="space-y-2 pt-1">
                  {matchesSetting('animation speed') && (
                    <>
                      <div className="text-[13px] text-[#8F9EB5] font-semibold">Piece Animation Speed</div>
                      <div className="grid grid-cols-4 gap-1">
                        {Object.values(ANIM_SPEEDS).map((sp) => (
                          <TapButton
                            key={sp.id}
                            onClick={() => updateSetting('animSpeedId', sp.id)}
                            className={`py-1 rounded text-[13px] font-semibold ${
                              settings.animSpeedId === sp.id ? 'bg-[#243452] text-white' : 'bg-[#111928]/60 text-[#8F9EB5]'
                            }`}
                          >
                            {sp.label}
                          </TapButton>
                        ))}
                      </div>
                    </>
                  )}
                  {matchesSetting('premove allow premoves') && (
                    <MatteToggle label="Enable Premoves" checked={settings.allowPremoves !== false} onChange={(v) => updateSetting('allowPremoves', v)} />
                  )}
                  {matchesSetting('confirm each move') && (
                    <MatteToggle label="Confirm Each Move" checked={settings.confirmMoves} onChange={(v) => updateSetting('confirmMoves', v)} />
                  )}
                  {matchesSetting('auto queen promotion') && (
                    <MatteToggle label="Auto-Queen Promotions" checked={settings.autoQueen} onChange={(v) => updateSetting('autoQueen', v)} />
                  )}
                  {matchesSetting('touch drag offset mobile') && (
                    <MatteToggle label="Mobile Touch Drag-Offset" checked={settings.touchDragOffset} onChange={(v) => updateSetting('touchDragOffset', v)} />
                  )}
                  {matchesSetting('auto flip pass play') && (
                    <MatteToggle label="Auto-Flip in Pass & Play" checked={settings.autoFlipPassPlay} onChange={(v) => updateSetting('autoFlipPassPlay', v)} />
                  )}
                  {matchesSetting('coach mode assist blunder warning') && (
                    <MatteToggle label="Play Coach (Blunder Warnings)" checked={Boolean(settings.coachMode)} onChange={(v) => updateSetting('coachMode', v)} />
                  )}
                </div>
              </DrawerAccordion>
              )}

              {matchesSetting('in game display extras clean play opening strip hint takeback clock pause san input daily puzzle top bar draw zen export setup') && (
              <DrawerAccordion title="In-Game Display & Extras" defaultOpen={Boolean(q)}>
                <div className="space-y-2 pt-1">
                  {matchesSetting('play setup while playing') && (
                    <MatteToggle label="Keep Setup Open While Playing" checked={Boolean(settings.showPlaySetupDuringGame)} onChange={(v) => updateSetting('showPlaySetupDuringGame', v)} />
                  )}
                  {matchesSetting('hint takeback buttons') && (
                    <MatteToggle label="Hint & Takeback Buttons" checked={Boolean(settings.showCoachHelpers)} onChange={(v) => updateSetting('showCoachHelpers', v)} />
                  )}
                  {matchesSetting('clock pause 15s bonus controls') && (
                    <MatteToggle label="Clock Pause & +15s Controls" checked={Boolean(settings.showClockControls)} onChange={(v) => updateSetting('showClockControls', v)} />
                  )}
                  {matchesSetting('opening name strip') && (
                    <MatteToggle label="Opening Name Strip" checked={Boolean(settings.showOpeningStrip)} onChange={(v) => updateSetting('showOpeningStrip', v)} />
                  )}
                  {matchesSetting('keyboard san move input') && (
                    <MatteToggle label="Keyboard SAN Move Input" checked={Boolean(settings.showSanInput)} onChange={(v) => updateSetting('showSanInput', v)} />
                  )}
                  {matchesSetting('daily puzzle card play') && (
                    <MatteToggle label="Daily Puzzle Card in Play" checked={Boolean(settings.showDailyCardInPlay)} onChange={(v) => updateSetting('showDailyCardInPlay', v)} />
                  )}
                  {matchesSetting('top bar extras draw zen export') && (
                    <MatteToggle label="Top Bar Draw, Zen & Export" checked={Boolean(settings.showTopBarExtras)} onChange={(v) => updateSetting('showTopBarExtras', v)} />
                  )}
                </div>
              </DrawerAccordion>
              )}

              {matchesSetting('interface theme light dark ui low time clock alert') && (
              <DrawerAccordion title="Interface & Theme" defaultOpen={Boolean(q)}>
                <div className="space-y-2.5 pt-1">
                  {matchesSetting('interface theme light dark ui') && (
                    <div>
                      <div className="text-[13px] text-[#8F9EB5] font-semibold mb-1">App Appearance</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[['dark', 'Dark Slate'], ['light', 'Light Ivory']].map(([val, lbl]) => (
                          <TapButton
                            key={val}
                            onClick={() => updateSetting('uiTheme', val)}
                            className={`py-1.5 rounded text-[13px] font-semibold ${
                              (settings.uiTheme || 'dark') === val ? 'bg-[#243452] text-white border border-white' : 'bg-[#111928]/60 text-[#8F9EB5]'
                            }`}
                          >
                            {lbl}
                          </TapButton>
                        ))}
                      </div>
                    </div>
                  )}
                  {matchesSetting('low time clock alert') && (
                    <MatteToggle label="Low-Time Clock Alert (<20s)" checked={settings.lowTimeAlert !== false} onChange={(v) => updateSetting('lowTimeAlert', v)} />
                  )}
                </div>
              </DrawerAccordion>
              )}

              {matchesSetting('sound volume audio haptics vibration wake lock screen awake') && (
              <DrawerAccordion title="Sound & Touch Feedback" defaultOpen={Boolean(q)}>
                <div className="space-y-2.5 pt-1">
                  {matchesSetting('sound effects') && (
                    <MatteToggle label="Sound Effects" checked={settings.soundEnabled} onChange={(v) => updateSetting('soundEnabled', v)} />
                  )}
                  {matchesSetting('volume') && (
                    <div>
                      <div className="flex justify-between text-[13px] text-[#8F9EB5] mb-1">
                        <span>Volume</span>
                        <span>{Math.round(settings.soundVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={settings.soundVolume}
                        onChange={(e) => updateSetting('soundVolume', parseFloat(e.target.value))}
                        className="w-full accent-white"
                      />
                    </div>
                  )}
                  {matchesSetting('sound theme wood marble classic crisp') && (
                    <div className="grid grid-cols-4 gap-1">
                      {['wood', 'marble', 'classic', 'crisp'].map((st) => (
                        <TapButton
                          key={st}
                          onClick={() => { updateSetting('soundTheme', st); soundEngine.play('move'); }}
                          className={`py-1 rounded text-[13px] font-semibold capitalize ${
                            settings.soundTheme === st ? 'bg-[#243452] text-white' : 'bg-[#111928]/60 text-[#8F9EB5]'
                          }`}
                        >
                          {st}
                        </TapButton>
                      ))}
                    </div>
                  )}
                  {matchesSetting('ui tap click') && (
                    <MatteToggle label="Subtle UI Tap Click" checked={settings.uiTapSound} onChange={(v) => updateSetting('uiTapSound', v)} />
                  )}
                  {matchesSetting('haptic vibration mobile') && (
                    <MatteToggle
                      label="Haptic Vibration (Mobile)"
                      checked={settings.hapticsEnabled}
                      onChange={(v) => {
                        updateSetting('hapticsEnabled', v);
                        if (v && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                          try { navigator.vibrate(15); } catch {}
                        }
                      }}
                    />
                  )}
                  {matchesSetting('keep screen awake wake lock') && (
                    <MatteToggle label="Keep Screen Awake" checked={settings.wakeLockEnabled} onChange={(v) => updateSetting('wakeLockEnabled', v)} />
                  )}
                </div>
              </DrawerAccordion>
              )}

              <DrawerAccordion title="Keyboard Shortcuts">
                <div className="space-y-1.5 pt-1 text-[13px] text-white/90">
                  {[
                    ['F', 'Flip Board'],
                    ['Z', 'Toggle Zen Mode'],
                    ['H', 'Request Hint'],
                    ['← / →', 'Prev / Next Move'],
                    ['↑ / ↓', 'Start / End of Game'],
                    ['Enter / Esc', 'Confirm / Cancel Move'],
                    ['/', 'Focus SAN Move Input'],
                  ].map(([k, desc]) => (
                    <div key={k} className="flex items-center justify-between">
                      <span className="text-[#8F9EB5]">{desc}</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-[#111928]/60 border border-white/[0.08] font-mono text-[12px] text-white">{k}</kbd>
                    </div>
                  ))}
                </div>
              </DrawerAccordion>

              <DrawerAccordion title="Data & Reset">
                <div className="pt-1">
                  <TapButton onClick={resetAllData} className="w-full py-2 bg-[#8f2d26] hover:bg-[#a6342c] text-white rounded-md text-[14px] font-semibold">
                    Reset Settings, History & Ratings
                  </TapButton>
                </div>
              </DrawerAccordion>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function StatsPage() {
  const {
    ratings, savedGames, rushBests, coordBest, activityDays,
    lessonsDone, soloSolvedIds, tournamentTrophies,
    dailyPuzzle, dailyPuzzleState, dailySolvedToday, launchDailyPuzzle,
    setSelectedBot, setPlaySubTab, setActiveTab, startNewGame,
    setPuzzleSubTab, setAnalyzeSubTab, setLibraryMode, loadLessonStep, importPgnOrFen, runGameReview,
  } = useChess();

  const favoriteOpening = useMemo(() => {
    const counts = {};
    (savedGames || []).forEach((g) => {
      if (g.opening && g.opening !== 'Unclassified') {
        counts[g.opening] = (counts[g.opening] || 0) + 1;
      }
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return sorted[0]?.[0] || 'None yet';
  }, [savedGames]);

  const weekDays = useMemo(() => {
    const now = new Date();
    const dayOfWeek = (now.getDay() + 6) % 7;
    const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    return labels.map((lbl, idx) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (dayOfWeek - idx));
      const key = getLocalDateKey(d);
      return { lbl, key, active: (activityDays || []).includes(key), isToday: idx === dayOfWeek };
    });
  }, [activityDays]);

  const lastGame = savedGames?.[0] || null;
  const quickControls = TIME_CONTROLS.filter((t) => ['10+0', '15+10', '5+0', '3+0'].includes(t.id));

  const totalGames = savedGames.length;
  const wins = savedGames.filter((g) => g.userOutcome === 'win').length;
  const draws = savedGames.filter((g) => g.userOutcome === 'draw').length;
  const losses = savedGames.filter((g) => g.userOutcome === 'loss').length;
  const winPct = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

  const pools = [
    { key: 'rapid', label: 'Rapid', icon: Clock },
    { key: 'blitz', label: 'Blitz', icon: Flame },
    { key: 'bullet', label: 'Bullet', icon: Compass },
    { key: 'puzzle', label: 'Puzzles', icon: Target },
  ];

  const botsDefeated = BOTS.filter((b) =>
    savedGames.some((g) => g.opponent === `${b.name} (${b.elo})` && g.userOutcome === 'win')
  ).length;

  return (
    <div className="w-full max-w-[960px] mx-auto space-y-5 py-1 animate-subtab-fade">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-white/[0.1]">
        <div>
          <h1 className="font-display text-[22px] font-bold text-white tracking-tight">Performance & Gauntlet</h1>
          <p className="text-[13px] text-[#8F9EB5] mt-1 tabular-nums">
            {totalGames} saved {totalGames === 1 ? 'game' : 'games'}, {wins}W / {draws}D / {losses}L ({winPct}% win rate), {botsDefeated} of {BOTS.length} bots defeated
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <TapButton
            onClick={launchDailyPuzzle}
            className="px-3 py-1.5 rounded bg-[#172135] hover:bg-[#243452] border border-white/[0.1] text-white text-[13px] font-semibold flex items-center gap-1.5"
          >
            <Calendar className="w-4 h-4 text-white" />
            {dailySolvedToday ? 'Daily Solved' : 'Daily Puzzle'}
          </TapButton>
          <TapButton
            onClick={() => setActiveTab('play')}
            className="px-3.5 py-1.5 rounded bg-white hover:bg-[#E8ECF4] text-[#111928] text-[13px] font-bold flex items-center gap-1.5"
          >
            <Play className="w-4 h-4 fill-current" />
            Play Now
          </TapButton>
        </div>
      </div>

      {/* Unified Quick Launch & Weekly Activity Stage */}
      <div className="bg-[#172135] border border-white/[0.1] rounded-lg overflow-hidden grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
        <div className="md:col-span-8 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[14px] font-bold text-white">Quick Launch</span>
            {lastGame && (
              <button
                type="button"
                onClick={() => {
                  if (lastGame.pgn && importPgnOrFen(lastGame.pgn)) {
                    setActiveTab('analyze');
                    setAnalyzeSubTab('review');
                    setTimeout(() => runGameReview(), 120);
                  }
                }}
                className="text-[12px] font-medium text-[#8F9EB5] hover:text-white truncate max-w-[240px]"
              >
                Review vs {lastGame.opponent} ({lastGame.result})
              </button>
            )}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {quickControls.map((tc) => (
              <TapButton
                key={tc.id}
                onClick={() => {
                  setPlaySubTab('bot');
                  setActiveTab('play');
                  startNewGame({ mode: 'bot', tc });
                }}
                className="py-2 px-2 rounded bg-[#111928]/60 hover:bg-[#243452] border border-white/[0.08] text-center"
              >
                <div className="text-[15px] font-bold text-white tabular-nums">{tc.label}</div>
                <div className="text-[12px] text-[#8F9EB5] capitalize">{tc.category}</div>
              </TapButton>
            ))}
          </div>
        </div>

        <div className="md:col-span-4 p-4 flex flex-col justify-between gap-3 bg-[#111928]/30">
          <div className="flex items-center justify-between">
            <span className="font-display text-[14px] font-bold text-white">This Week</span>
            <span className="text-[12px] font-semibold text-[#8F9EB5] tabular-nums">
              {weekDays.filter((d) => d.active).length}/7 active
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {weekDays.map((d, idx) => (
              <div key={idx} className="flex flex-col items-center gap-1">
                <span className={`text-[11px] font-semibold ${d.isToday ? 'text-white' : 'text-[#8F9EB5]'}`}>{d.lbl}</span>
                <div
                  className={`w-6 h-6 rounded flex items-center justify-center border text-[12px] font-bold ${
                    d.active
                      ? 'bg-white border-white text-[#111928]'
                      : d.isToday
                      ? 'bg-[#111928]/60 border-white/50 text-[#8F9EB5]'
                      : 'bg-[#111928]/60 border-white/[0.08] text-[#8F9EB5]'
                  }`}
                >
                  {d.active ? '✓' : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Unified Rating Strip with Navy & White Sparklines */}
      <div className="bg-[#172135] border border-white/[0.08] rounded-lg grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        {pools.map(({ key, label, icon: Icon }) => {
          const data = ratings[key] || { rating: 1200, games: 0, history: [1200] };
          const hist = data.history && data.history.length > 0 ? data.history : [data.rating];
          const peak = Math.max(...hist);
          const prev = hist.length > 1 ? hist[hist.length - 2] : hist[0];
          const delta = data.rating - prev;
          const minV = Math.min(...hist) - 10;
          const maxV = Math.max(...hist) + 10;
          const span = Math.max(20, maxV - minV);
          const pts = hist.map((val, i) => {
            const x = hist.length === 1 ? 100 : (i / (hist.length - 1)) * 100;
            const y = 28 - ((val - minV) / span) * 22;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          });
          const linePts = hist.length === 1 ? `0,${pts[0].split(',')[1]} 100,${pts[0].split(',')[1]}` : pts.join(' ');
          return (
            <div key={key} className="p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#8F9EB5] flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-white" />
                  {label}
                </span>
                {hist.length > 1 && delta !== 0 && (
                  <span className="text-[12px] font-semibold text-white tabular-nums">
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                )}
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[22px] font-bold text-white tabular-nums leading-none">{data.rating}</span>
                <span className="text-[12px] text-[#8F9EB5] tabular-nums">Peak {peak}</span>
              </div>
              <svg viewBox="0 0 100 32" className="w-full h-7 overflow-visible">
                <polyline fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1.6" points={linePts} />
              </svg>
              <div className="text-[12px] text-[#8F9EB5]">{data.games || 0} rated {data.games === 1 ? 'session' : 'sessions'}</div>
            </div>
          );
        })}
      </div>

      {/* Hairline Training Milestones & Career Recap */}
      <div className="bg-[#172135] border border-white/[0.08] rounded-lg grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08]">
        <div className="p-3.5">
          <div className="text-[12px] text-[#8F9EB5]">Daily Streak</div>
          <div className="text-[20px] font-bold text-white tabular-nums mt-0.5">{dailyPuzzleState.streak}d</div>
          <div className="text-[12px] text-[#8F9EB5] mt-0.5">Best {dailyPuzzleState.bestStreak || dailyPuzzleState.streak}d</div>
        </div>
        <div className="p-3.5">
          <div className="text-[12px] text-[#8F9EB5]">3-Min Rush</div>
          <div className="text-[20px] font-bold text-white tabular-nums mt-0.5">{rushBests.timed || 0}</div>
          <button type="button" onClick={() => { setPuzzleSubTab('rush'); setActiveTab('puzzles'); }} className="text-[12px] text-white font-medium hover:underline mt-0.5">
            Play Rush
          </button>
        </div>
        <div className="p-3.5">
          <div className="text-[12px] text-[#8F9EB5]">Survival Rush</div>
          <div className="text-[20px] font-bold text-white tabular-nums mt-0.5">{rushBests.survival || 0}</div>
          <button type="button" onClick={() => { setPuzzleSubTab('rush'); setActiveTab('puzzles'); }} className="text-[12px] text-white font-medium hover:underline mt-0.5">
            Play Survival
          </button>
        </div>
        <div className="p-3.5">
          <div className="text-[12px] text-[#8F9EB5]">Coords 30s</div>
          <div className="text-[20px] font-bold text-white tabular-nums mt-0.5">{coordBest || 0}</div>
          <button type="button" onClick={() => { setPuzzleSubTab('coords'); setActiveTab('puzzles'); }} className="text-[12px] text-white font-medium hover:underline mt-0.5">
            Train Coords
          </button>
        </div>
      </div>

      {/* Career Summary Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-y border-white/[0.08]">
        <div>
          <div className="font-display text-[15px] font-bold text-white">
            Favorite Opening: {favoriteOpening}
          </div>
          <div className="text-[13px] text-[#8F9EB5] mt-0.5 tabular-nums">
            Lessons {lessonsDone.length}/{LESSONS.length}, Solo Chess {soloSolvedIds.length}/{SOLO_PUZZLES.length}, Trophies {tournamentTrophies.length}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <TapButton
            onClick={() => { setActiveTab('analyze'); setAnalyzeSubTab('openings'); setLibraryMode('lessons'); loadLessonStep(LESSONS[0].id, 0); }}
            className="px-3 py-1.5 rounded bg-[#172135] hover:bg-[#243452] border border-white/[0.08] text-white text-[13px] font-semibold"
          >
            Open Lessons
          </TapButton>
          <TapButton
            onClick={() => { setActiveTab('puzzles'); setPuzzleSubTab('solo'); }}
            className="px-3 py-1.5 rounded bg-[#172135] hover:bg-[#243452] border border-white/[0.08] text-white text-[13px] font-semibold"
          >
            Solo Chess
          </TapButton>
        </div>
      </div>

      {/* Bot Gauntlet Ladder */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-[16px] font-bold text-white">Bot Gauntlet</h2>
            <p className="text-[13px] text-[#8F9EB5]">Defeat each personality to complete the ladder</p>
          </div>
          <span className="text-[14px] font-bold text-white tabular-nums">
            {botsDefeated} / {BOTS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BOTS.map((bot) => {
            const botGames = savedGames.filter((g) => g.opponent === `${bot.name} (${bot.elo})`);
            const bw = botGames.filter((g) => g.userOutcome === 'win').length;
            const bd = botGames.filter((g) => g.userOutcome === 'draw').length;
            const bl = botGames.filter((g) => g.userOutcome === 'loss').length;
            const defeated = bw > 0;
            return (
              <div
                key={bot.id}
                className={`p-3.5 rounded-lg bg-[#172135] border flex flex-col justify-between gap-2.5 ${
                  defeated ? 'border-white/50' : 'border-white/[0.08]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img src={bot.avatar} alt={bot.name} className="w-10 h-10 rounded object-cover shrink-0 border border-white/[0.08]" />
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold text-white flex items-center gap-1.5">
                        <span>{bot.name}</span>
                        <CountryFlag code={bot.flag} className="w-[16px] h-[11px]" />
                        <span className="text-[13px] font-medium text-[#8F9EB5] tabular-nums">{bot.elo}</span>
                      </div>
                      <div className="text-[12px] text-[#8F9EB5]">{bot.style}</div>
                    </div>
                  </div>
                  {defeated && (
                    <span className="px-2 py-0.5 rounded bg-white text-[#111928] text-[11px] font-bold shrink-0">
                      Defeated
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-[#8F9EB5] leading-snug">{bot.description}</p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                  <span className="text-[12px] text-[#8F9EB5] tabular-nums">
                    {botGames.length > 0 ? `${bw}W – ${bd}D – ${bl}L` : 'No games yet'}
                  </span>
                  <TapButton
                    onClick={() => {
                      setSelectedBot(bot);
                      setPlaySubTab('bot');
                      setActiveTab('play');
                      startNewGame({ mode: 'bot', bot });
                    }}
                    className="px-2.5 py-1 rounded bg-[#243452] hover:bg-[#2D4063] text-white text-[13px] font-semibold"
                  >
                    Challenge
                  </TapButton>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TopNavbar() {
  const {
    drawerOpen, setDrawerOpen, setDrawerTab, activeTab, setActiveTab,
    flipBoard, zenMode, setZenMode, settings, updateSetting, setShowExportModal, drawMode, setDrawMode,
    startNewGame, loadPuzzle, filteredPuzzles, installPrompt, promptInstall, isOnline, unreadChatCount,
  } = useChess();

  const navItems = [
    { id: 'play', label: 'Play' },
    { id: 'puzzles', label: 'Puzzles' },
    { id: 'analyze', label: 'Analyze' },
    { id: 'history', label: 'History' },
    { id: 'stats', label: 'Stats' },
  ];

  return (
    <header className="sticky top-0 z-30 h-14 bg-[#111928] border-b border-white/[0.08] px-3 sm:px-5 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Morphing 3-Line Hamburger */}
        <TapButton
          onClick={() => { setDrawerTab('menu'); setDrawerOpen(!drawerOpen); }}
          ariaLabel="Open menu"
          className="w-8 h-8 sm:w-9 sm:h-9 rounded-md hover:bg-[#243452] flex flex-col items-center justify-center gap-[5px] shrink-0"
        >
          <span className={`w-5 h-[2px] bg-white transition-transform duration-200 ${drawerOpen ? 'translate-y-[7px] rotate-45' : ''}`} />
          <span className={`w-5 h-[2px] bg-white transition-opacity duration-200 ${drawerOpen ? 'opacity-0' : ''}`} />
          <span className={`w-5 h-[2px] bg-white transition-transform duration-200 ${drawerOpen ? '-translate-y-[7px] -rotate-45' : ''}`} />
        </TapButton>

        <PageLink
          to="home"
          onClick={() => setActiveTab('home')}
          ariaLabel="Go to VERITAS Home"
          className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 hover:opacity-85 transition-opacity text-left"
        >
          <img src="/icons/logo.svg" alt="VERITAS" className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg shrink-0" />
          <span className="font-display font-bold text-[18px] tracking-tight text-white truncate">VERITAS</span>
        </PageLink>

        {/* Desktop Tabs */}
        <nav className="hidden md:flex items-center h-14 ml-4 gap-1">
          {navItems.map((item) => (
            <PageLink
              key={item.id}
              to={item.id}
              onClick={() => {
                setActiveTab(item.id);
                if (item.id === 'puzzles') loadPuzzle(filteredPuzzles[0] || PUZZLES[0], false);
              }}
              className={`relative h-full px-3.5 flex items-center text-[16px] font-semibold transition-colors ${
                activeTab === item.id ? 'text-white' : 'text-[#8F9EB5] hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {item.label}
                {item.id === 'play' && unreadChatCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-white text-[#111928] text-[10px] font-bold leading-none tabular-nums">
                    {unreadChatCount > 9 ? '9+' : unreadChatCount}
                  </span>
                )}
              </span>
              {activeTab === item.id && <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-white" />}
            </PageLink>
          ))}
        </nav>
      </div>

      {/* Quick Actions */}
      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
        {!isOnline && (
          <span className="px-2 py-0.5 rounded bg-[#243452] text-white text-[12px] font-bold">
            Offline
          </span>
        )}
        {installPrompt && (
          <TapButton
            onClick={promptInstall}
            title="Install App"
            className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-white hover:bg-[#E8ECF4] text-[#111928] text-[13px] font-bold"
          >
            <Download className="w-[17px] h-[17px]" />
            <span className="hidden sm:inline">Install</span>
          </TapButton>
        )}
        <TapButton onClick={() => startNewGame()} title="New Game" className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1E2B44] hover:bg-[#243452] text-white text-[14px] font-semibold">
          <RotateCcw className="w-[17px] h-[17px]" /> New
        </TapButton>
        {settings.showTopBarExtras && (
          <>
            <TapButton
              onClick={() => setDrawMode((d) => !d)}
              title="Draw Arrows & Highlights"
              ariaLabel="Toggle board drawing"
              className={`p-1.5 sm:p-2 rounded-md transition-colors ${drawMode ? 'bg-white text-[#111928]' : 'hover:bg-[#243452] text-white/90'}`}
            >
              <PenTool className="w-[19px] h-[19px]" />
            </TapButton>
            <TapButton onClick={() => setZenMode((z) => !z)} title="Zen Mode (Z)" ariaLabel="Toggle Zen mode" className="p-1.5 sm:p-2 rounded-md hover:bg-[#243452] text-white/90">
              {zenMode ? <Minimize2 className="w-[19px] h-[19px] text-white" /> : <Maximize2 className="w-[19px] h-[19px]" />}
            </TapButton>
            <TapButton onClick={() => setShowExportModal(true)} title="Share & Export" ariaLabel="Share and export" className="p-1.5 sm:p-2 rounded-md hover:bg-[#243452] text-white/90">
              <Share2 className="w-[19px] h-[19px]" />
            </TapButton>
          </>
        )}
        <TapButton onClick={flipBoard} title="Flip Board (F)" ariaLabel="Flip board" className="p-1.5 sm:p-2 rounded-md hover:bg-[#243452] text-white/90">
          <FlipVertical2 className="w-[19px] h-[19px]" />
        </TapButton>
        <TapButton onClick={() => updateSetting('soundEnabled', !settings.soundEnabled)} title="Toggle Sound" ariaLabel="Toggle sound" className="p-1.5 sm:p-2 rounded-md hover:bg-[#243452] text-white/90">
          {settings.soundEnabled ? <Volume2 className="w-[19px] h-[19px]" /> : <VolumeX className="w-[19px] h-[19px] text-white" />}
        </TapButton>
        <TapButton
          onClick={() => { setDrawerTab('customize'); setDrawerOpen(true); }}
          title="Customize"
          ariaLabel="Customize settings"
          className="p-1.5 sm:p-2 rounded-md hover:bg-[#243452] text-white/90"
        >
          <Settings className="w-[19px] h-[19px]" />
        </TapButton>
      </div>
    </header>
  );
}

// ============================================================================
// GAME OVER MODAL & MAIN SHELL
// ============================================================================
function MobileBottomNav() {
  const { activeTab, setActiveTab, loadPuzzle, filteredPuzzles, zenMode, unreadChatCount } = useChess();
  if (zenMode) return null;
  const items = [
    { id: 'play', label: 'Play', icon: Play },
    { id: 'puzzles', label: 'Puzzles', icon: Target },
    { id: 'analyze', label: 'Analyze', icon: Search },
    { id: 'history', label: 'History', icon: History },
    { id: 'stats', label: 'Stats', icon: TrendingUp },
  ];
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#111928] border-t border-white/[0.08] grid grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <PageLink
            key={item.id}
            to={item.id}
            onClick={() => {
              setActiveTab(item.id);
              if (item.id === 'puzzles') loadPuzzle(filteredPuzzles[0] || PUZZLES[0], false);
            }}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[12px] font-semibold transition-colors ${
              active ? 'text-white' : 'text-[#8F9EB5]'
            }`}
          >
            {active && <span className="absolute top-0 inset-x-3 h-[2px] bg-white" />}
            <div className="relative">
              <Icon className="w-4 h-4" />
              {item.id === 'play' && unreadChatCount > 0 && (
                <span className="absolute -top-1 -right-2.5 px-1 rounded-full bg-white text-[#111928] text-[9px] font-bold leading-[14px] min-w-[14px] text-center tabular-nums">
                  {unreadChatCount > 9 ? '9+' : unreadChatCount}
                </span>
              )}
            </div>
            <span>{item.label}</span>
          </PageLink>
        );
      })}
    </nav>
  );
}

function GameOverModal() {
  const {
    showGameOverModal, setShowGameOverModal, gameResult, lastRatingDelta,
    startNewGame, runGameReview, matchSeries, selectedBot, gameMode,
    humanColor, history, openingInfo, ratings, timeControl, settings,
    lastTournamentNotice, setActiveTab, setPlaySubTab,
    onlineOpponent, onlinePlayerName, onlineRematchOffer, handleOnlineRematch,
  } = useChess();
  if (!showGameOverModal || !gameResult) return null;

  const isBot = gameMode === 'bot';
  const isOnlineGame = gameMode === 'online';
  const isCompetitive = isBot || isOnlineGame;
  const isDraw = gameResult.winner === 'draw';
  const userWon = !isDraw && (!isCompetitive || gameResult.winner === humanColor);
  const userLost = !isDraw && isCompetitive && gameResult.winner !== humanColor;

  const title = isDraw
    ? 'Game Drawn'
    : isCompetitive
    ? userWon ? 'Victory' : 'Defeat'
    : gameResult.winner === 'w' ? 'White Won' : 'Black Won';

  const scoreStr = isDraw ? '½ – ½' : gameResult.winner === 'w' ? '1 – 0' : '0 – 1';
  const accentColor = isDraw ? '#64748B' : userLost ? '#C94A4A' : '#FFFFFF';
  const botDisplayName = selectedBot?.name || 'Bot';
  const whiteName = isBot
    ? (humanColor === 'w' ? 'You' : botDisplayName)
    : isOnlineGame
    ? (humanColor === 'w' ? (onlinePlayerName || 'You') : (onlineOpponent?.name || 'Opponent'))
    : 'White';
  const blackName = isBot
    ? (humanColor === 'b' ? 'You' : botDisplayName)
    : isOnlineGame
    ? (humanColor === 'b' ? (onlinePlayerName || 'You') : (onlineOpponent?.name || 'Opponent'))
    : 'Black';
  const cat = timeControl?.category || 'rapid';
  const curRating = ratings?.[cat]?.rating;
  const moveCount = Math.ceil(history.length / 2);

  return (
    <div className="fixed inset-0 z-[70] bg-[#0B111C]/80 overflow-y-auto flex items-center justify-center p-4" onClick={() => setShowGameOverModal(false)}>
      <div className="w-full max-w-sm bg-[#172135] border border-white/[0.12] rounded-lg overflow-hidden relative" onClick={(e) => e.stopPropagation()}>
        <div className="h-[3px] w-full" style={{ backgroundColor: accentColor }} />
        <button
          type="button"
          onClick={() => setShowGameOverModal(false)}
          aria-label="Close"
          className="absolute top-3 right-3 p-1 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white"
        >
          <X className="w-[19px] h-[19px]" />
        </button>

        <div className="p-5 space-y-4 text-center">
          <div>
            <h2 className="font-display text-[22px] font-bold text-white tracking-tight">{title}</h2>
            <p className="text-[14px] text-[#8F9EB5] mt-0.5 tracking-normal font-semibold">{gameResult.reason}</p>
          </div>

          {/* Match Scoreboard */}
          <div className="bg-[#111928]/60 border border-white/[0.08] rounded-lg px-3 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 border ${gameResult.winner === 'w' ? 'bg-[#243452] border-white' : 'bg-[#172135] border-white/[0.08]'}`}>
                <ChessPieceSvg type="k" color="w" pieceSetId={settings.pieceSetId} className="w-6 h-6" />
              </div>
              <span className="text-[14px] font-bold text-white truncate">{whiteName}</span>
              {(isBot || isOnlineGame) && (
                <CountryFlag
                  code={humanColor === 'w' ? (settings?.playerFlag || 'BD') : isBot ? selectedBot?.flag : onlineOpponent?.flag}
                  className="w-[15px] h-[10px]"
                />
              )}
            </div>

            <div className="px-2.5 py-1 rounded bg-[#172135] border border-white/[0.08] text-[16px] font-extrabold text-white tabular-nums shrink-0">
              {scoreStr}
            </div>

            <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
              {(isBot || isOnlineGame) && (
                <CountryFlag
                  code={humanColor === 'b' ? (settings?.playerFlag || 'BD') : isBot ? selectedBot?.flag : onlineOpponent?.flag}
                  className="w-[15px] h-[10px]"
                />
              )}
              <span className="text-[14px] font-bold text-white truncate">{blackName}</span>
              <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 border ${gameResult.winner === 'b' ? 'bg-[#243452] border-white' : 'bg-[#172135] border-white/[0.08]'}`}>
                <ChessPieceSvg type="k" color="b" pieceSetId={settings.pieceSetId} className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Compact Match Facts */}
          <div className="bg-[#111928]/60 border border-white/[0.08] rounded-md grid grid-cols-3 divide-x divide-white/[0.08] text-center">
            <div className="py-2 px-1.5">
              <div className="text-[12px] text-[#8F9EB5] font-medium">Moves</div>
              <div className="text-[16px] font-bold text-white tabular-nums mt-0.5">{moveCount}</div>
            </div>
            <div className="py-2 px-1.5">
              <div className="text-[12px] text-[#8F9EB5] font-medium">Opening</div>
              <div className="text-[16px] font-bold text-white tabular-nums mt-0.5 truncate">{openingInfo?.eco || 'Std'}</div>
            </div>
            <div className="py-2 px-1.5">
              <div className="text-[12px] text-[#8F9EB5] font-medium capitalize">{cat}</div>
              <div className="text-[16px] font-bold tabular-nums mt-0.5 flex items-center justify-center gap-1">
                <span className="text-white">{curRating ?? '—'}</span>
                {lastRatingDelta != null && (
                  <span className="text-[13px] font-semibold text-[#8F9EB5]">
                    {lastRatingDelta >= 0 ? `+${lastRatingDelta}` : lastRatingDelta}
                  </span>
                )}
              </div>
            </div>
          </div>

          {lastTournamentNotice && (
            <div className="p-2.5 rounded-md bg-[#111928]/60 border border-white/60 text-[14px] space-y-1.5">
              <div className="text-white font-bold">{lastTournamentNotice}</div>
              <TapButton
                onClick={() => { setShowGameOverModal(false); setActiveTab('play'); setPlaySubTab('tournament'); }}
                className="w-full py-1.5 bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold rounded text-[13px]"
              >
                Open Tournament Bracket
              </TapButton>
            </div>
          )}

          {matchSeries.active && isBot && (
            <div className="p-2 rounded-md bg-[#111928]/60 border border-white/[0.08] text-[14px]">
              <div className="text-white font-bold">
                {matchSeries.userScore > matchSeries.length / 2
                  ? `Series Won (${matchSeries.userScore} – ${matchSeries.botScore})`
                  : matchSeries.botScore > matchSeries.length / 2
                  ? `${selectedBot.name} Won Series (${matchSeries.userScore} – ${matchSeries.botScore})`
                  : `Series Bo${matchSeries.length}: You ${matchSeries.userScore} – ${matchSeries.botScore} ${selectedBot.name}`}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <TapButton
              onClick={() => { setShowGameOverModal(false); runGameReview(); }}
              className="py-2.5 bg-[#243452] hover:bg-[#2D4063] text-white font-semibold rounded-md text-[15px]"
            >
              Game Review
            </TapButton>
            {matchSeries.active && isBot && matchSeries.userScore <= matchSeries.length / 2 && matchSeries.botScore <= matchSeries.length / 2 ? (
              <TapButton
                onClick={() => startNewGame({ keepSeries: true })}
                className="py-2.5 bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold rounded-md text-[15px]"
              >
                Next Match Game
              </TapButton>
            ) : (
              <TapButton
                onClick={() => (isOnlineGame && onlineOpponent ? handleOnlineRematch() : startNewGame())}
                className="py-2.5 bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold rounded-md text-[15px]"
              >
                {isOnlineGame && onlineRematchOffer === 'incoming'
                  ? 'Accept Rematch'
                  : isOnlineGame && onlineRematchOffer === 'outgoing'
                  ? 'Offer Sent...'
                  : 'Rematch'}
              </TapButton>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowGameOverModal(false)}
            className="text-[13px] font-semibold text-[#8F9EB5] hover:text-white"
          >
            View Final Board
          </button>
        </div>
      </div>
    </div>
  );
}

function PuzzleSolvedModal() {
  const {
    showPuzzleSolvedModal, setShowPuzzleSolvedModal,
    filteredPuzzles, puzzleIdx, setPuzzleIdx, loadPuzzle,
    puzzleDelta, ratings, dailyPuzzle, dailyPuzzleState,
    startNewGame, setActiveTab, setAnalyzeSubTab,
  } = useChess();
  if (!showPuzzleSolvedModal) return null;

  const safeList = filteredPuzzles?.length ? filteredPuzzles : PUZZLES;
  const curPuzzle = safeList[puzzleIdx % safeList.length] || PUZZLES[0];
  const isDaily = curPuzzle?.id === dailyPuzzle?.id;
  const moveCount = Math.ceil((curPuzzle?.moves?.length || 1) / 2);
  const puzzleRating = ratings?.puzzle?.rating ?? 1200;
  const motifLabel = (curPuzzle?.theme || 'Tactic').split(' ')[0];

  return (
    <div className="fixed inset-0 z-[70] bg-[#0B111C]/80 overflow-y-auto flex items-center justify-center p-4" onClick={() => setShowPuzzleSolvedModal(false)}>
      <div className="w-full max-w-sm bg-[#172135] border border-white/[0.12] rounded-lg overflow-hidden relative" onClick={(e) => e.stopPropagation()}>
        <div className="h-[3px] w-full bg-white" />
        <button
          type="button"
          onClick={() => setShowPuzzleSolvedModal(false)}
          aria-label="Close"
          className="absolute top-3 right-3 p-1 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white"
        >
          <X className="w-[19px] h-[19px]" />
        </button>

        <div className="p-5 space-y-4 text-center">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-white/10 border border-white/40 text-white text-[12px] font-bold tracking-normal mb-1.5">
              <Check className="w-4 h-4" />
              {isDaily ? 'Daily Puzzle Solved' : 'Tactic Solved'}
            </div>
            <h2 className="text-[20px] font-bold text-white tracking-tight">{curPuzzle.title}</h2>
            <p className="text-[14px] text-[#8F9EB5] mt-0.5">{curPuzzle.theme} · Rated {curPuzzle.rating}</p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-[#111928]/60 border border-white/[0.08] rounded-md py-2 px-1.5">
              <div className="text-[12px] text-[#8F9EB5] font-semibold">Rating</div>
              <div className="text-[16px] font-bold tabular-nums mt-0.5 flex items-center justify-center gap-1">
                <span className="text-white">{puzzleRating}</span>
                {puzzleDelta != null && (
                  <span className="text-[13px] font-semibold text-[#8F9EB5]">
                    {puzzleDelta >= 0 ? `+${puzzleDelta}` : puzzleDelta}
                  </span>
                )}
              </div>
            </div>
            <div className="bg-[#111928]/60 border border-white/[0.08] rounded-md py-2 px-1.5">
              <div className="text-[12px] text-[#8F9EB5] font-semibold">Moves</div>
              <div className="text-[16px] font-bold text-white tabular-nums mt-0.5">{moveCount}</div>
            </div>
            <div className="bg-[#111928]/60 border border-white/[0.08] rounded-md py-2 px-1.5">
              <div className="text-[12px] text-[#8F9EB5] font-semibold">{isDaily ? 'Streak' : 'Motif'}</div>
              <div className="text-[16px] font-bold text-white tabular-nums mt-0.5 truncate">
                {isDaily ? `${dailyPuzzleState?.streak ?? 0}d` : motifLabel}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <TapButton
              onClick={() => {
                setShowPuzzleSolvedModal(false);
                startNewGame({ mode: 'analysis', customFen: curPuzzle.fen });
                setActiveTab('analyze');
                setAnalyzeSubTab('analysis');
              }}
              className="py-2.5 bg-[#243452] hover:bg-[#2D4063] text-white font-semibold rounded-md text-[15px]"
            >
              Analyze
            </TapButton>
            <TapButton
              onClick={() => {
                const next = (puzzleIdx + 1) % filteredPuzzles.length;
                setPuzzleIdx(next);
                loadPuzzle(filteredPuzzles[next], false);
                setShowPuzzleSolvedModal(false);
              }}
              className="py-2.5 bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold rounded-md text-[15px]"
            >
              Next Puzzle
            </TapButton>
          </div>

          <button
            type="button"
            onClick={() => setShowPuzzleSolvedModal(false)}
            className="text-[13px] font-semibold text-[#8F9EB5] hover:text-white"
          >
            View Board
          </button>
        </div>
      </div>
    </div>
  );
}

function HomePage() {
  const {
    onlinePlayerName, settings, ratings, selectedBot, dailyPuzzle, dailySolvedToday, dailyPuzzleState,
    launchDailyPuzzle, savedGames, history, gameStatus, gameMode, onlineOpponent,
    setActiveTab, setPlaySubTab, setAnalyzeSubTab, setLibraryMode, loadLessonStep,
    loadPuzzle, filteredPuzzles, startNewGame, setTimeControl, timeControl,
    unreadChatCount,
  } = useChess();

  const quickTimePresets = [
    { id: 'blitz3', label: '3 min' },
    { id: 'blitz5', label: '5 min' },
    { id: 'rapid10', label: '10 min' },
    { id: 'rapid15', label: '15 | 10' },
  ];
  const [homeTcId, setHomeTcId] = useState(timeControl?.id || 'rapid10');

  const launchQuickPlay = () => {
    const tc = TIME_CONTROLS.find((t) => t.id === homeTcId) || TIME_CONTROLS[4];
    setTimeControl(tc);
    setActiveTab('play');
    setPlaySubTab('bot');
    startNewGame({ mode: 'bot', bot: selectedBot, tc, color: 'auto', variant: 'standard' });
  };

  const lastGame = savedGames?.[0] || null;
  const ratingRows = [
    { label: 'Bullet', val: ratings?.bullet?.rating || 1200 },
    { label: 'Blitz', val: ratings?.blitz?.rating || 1200 },
    { label: 'Rapid', val: ratings?.rapid?.rating || 1200 },
    { label: 'Puzzles', val: ratings?.puzzle?.rating || 1200 },
  ];

  const featuredIsGame = dailySolvedToday && Boolean(lastGame);
  const featuredFen = featuredIsGame
    ? (lastGame.finalFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR')
    : dailyPuzzle.fen;

  return (
    <div className="w-full max-w-[960px] mx-auto space-y-5 py-1">
      {/* Compact Player Header */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-3 min-w-0">
          <VeritasEmblem name="player" className="w-10 h-10" />
          <div className="min-w-0">
            <div className="font-display text-[16px] font-bold text-white flex items-center gap-1.5 truncate">
              <span className="truncate">{onlinePlayerName || 'Player'}</span>
              <CountryFlag code={settings?.playerFlag || 'BD'} className="w-[16px] h-[11px]" />
            </div>
            <div className="flex items-center gap-3 text-[12px] text-[#8F9EB5] tabular-nums">
              <span>Blitz {ratings?.blitz?.rating || 1200}</span>
              <span>Rapid {ratings?.rapid?.rating || 1200}</span>
            </div>
          </div>
        </div>
        {dailyPuzzleState.streak > 0 && (
          <div className="flex items-center gap-2 text-[13px] font-semibold text-white tabular-nums">
            <VeritasEmblem name="streak" className="w-6 h-6" />
            <span>{dailyPuzzleState.streak} day streak</span>
          </div>
        )}
      </div>

      {/* Unified Match & Position Stage */}
      <div className="bg-[#172135] border border-white/[0.1] rounded-lg overflow-hidden grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
        {/* Left: Quick Match Launcher (+ Active Game Resume if playing) */}
        <div className="md:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-4">
          {history.length > 0 && gameStatus === 'playing' && (
            <div className="bg-[#111928]/80 border border-white/20 rounded-md px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-white flex items-center gap-2">
                  <span>Active Game</span>
                  {unreadChatCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-white text-[#111928] text-[11px] font-bold tabular-nums">
                      {unreadChatCount} new
                    </span>
                  )}
                </div>
                <div className="text-[12px] text-[#8F9EB5] truncate">
                  {gameMode === 'bot'
                    ? `vs ${selectedBot.name} (${selectedBot.elo})`
                    : gameMode === 'online'
                    ? `Online vs ${onlineOpponent?.name || 'Opponent'}`
                    : 'Pass & Play'}{' '}
                  ({Math.ceil(history.length / 2)} moves)
                </div>
              </div>
              <PageLink
                to="play"
                onClick={() => setActiveTab('play')}
                className="px-3 py-1.5 rounded bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold text-[12px] shrink-0"
              >
                Resume
              </PageLink>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h1 className="font-display text-[20px] font-bold tracking-tight text-white">Play Chess</h1>
              <span className="text-[13px] text-[#8F9EB5] inline-flex items-center gap-1.5">
                <span>vs {selectedBot.name}</span>
                <CountryFlag code={selectedBot.flag} className="w-[15px] h-[10px]" />
                <span>({selectedBot.elo})</span>
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {quickTimePresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setHomeTcId(preset.id)}
                  className={`py-2 rounded text-[13px] font-semibold border transition-colors ${
                    homeTcId === preset.id
                      ? 'bg-[#243452] border-white/45 text-white'
                      : 'bg-[#111928]/60 border-white/[0.08] text-[#8F9EB5] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <TapButton
            onClick={launchQuickPlay}
            className="w-full py-2.5 rounded bg-white hover:bg-[#E8ECF4] text-[#111928] font-bold text-[15px]"
          >
            Start Game
          </TapButton>
        </div>

        {/* Right: Featured Live Board Spotlight */}
        <div className="md:col-span-5 p-4 sm:p-5 bg-[#111928]/35 flex items-center gap-4">
          <MiniBoardPreview fen={featuredFen} size={96} />
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#8F9EB5]">
                {featuredIsGame ? 'Last Game' : 'Daily Puzzle'}
              </span>
              <span className="text-[12px] font-semibold text-white tabular-nums">
                {featuredIsGame
                  ? (lastGame.userOutcome === 'win' ? 'Win' : lastGame.userOutcome === 'loss' ? 'Loss' : 'Draw')
                  : (ratings?.puzzle?.rating || 1200)}
              </span>
            </div>
            <div className="font-display text-[15px] font-bold text-white leading-snug truncate">
              {featuredIsGame ? `vs ${lastGame.opponent}` : dailyPuzzle.title}
            </div>
            {featuredIsGame ? (
              <PageLink
                to="history"
                onClick={() => setActiveTab('history')}
                className="w-full py-1.5 rounded bg-[#243452] hover:bg-[#2D4063] text-white font-semibold text-[13px] text-center block"
              >
                Review Game
              </PageLink>
            ) : (
              <PageLink
                to="puzzles"
                onClick={launchDailyPuzzle}
                className={`w-full py-1.5 rounded font-bold text-[13px] text-center block ${
                  dailySolvedToday
                    ? 'bg-[#243452] hover:bg-[#2D4063] text-white'
                    : 'bg-white hover:bg-[#E8ECF4] text-[#111928]'
                }`}
              >
                {dailySolvedToday ? 'View Puzzle' : 'Solve Puzzle'}
              </PageLink>
            )}
          </div>
        </div>
      </div>

      {/* Unified Mode Rail (No separate card boxes, no trailing arrows) */}
      <div className="bg-[#172135] border border-white/[0.08] rounded-lg grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
        {[
          { href: '/play/online', label: 'Play Online', sub: 'Quick match or friend link', emblem: 'playOnline', fn: () => { setActiveTab('play'); setPlaySubTab('online'); } },
          { href: '/play', label: 'Play Bots', sub: 'Six calibrated opponents', emblem: 'playBot', fn: () => { setActiveTab('play'); setPlaySubTab('bot'); } },
          { href: '/play/coach', label: 'Play Coach', sub: 'Live hints and move feedback', emblem: 'playCoach', fn: () => { setActiveTab('play'); setPlaySubTab('coach'); } },
          { href: '/puzzles', label: 'Puzzles', sub: 'Rated tactics and 3-min rush', emblem: 'puzzles', fn: () => { setActiveTab('puzzles'); loadPuzzle(filteredPuzzles[0] || PUZZLES[0], false); } },
        ].map((item) => (
          <PageLink
            key={item.label}
            href={item.href}
            onClick={item.fn}
            className="p-3.5 flex items-center gap-3 hover:bg-[#1E2B44]/60 transition-colors"
          >
            <VeritasEmblem name={item.emblem} className="w-10 h-10" />
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-white truncate">{item.label}</div>
              <div className="text-[12px] text-[#8F9EB5] leading-snug mt-0.5">{item.sub}</div>
            </div>
          </PageLink>
        ))}
      </div>

      {/* Editorial Bottom Ledger: Recent Games + Ratings Strip */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1">
        <div className="md:col-span-7">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.1]">
            <h2 className="font-display text-[14px] font-bold text-white">Recent Games</h2>
            <PageLink to="history" onClick={() => setActiveTab('history')} className="text-[12px] font-medium text-[#8F9EB5] hover:text-white">
              View All
            </PageLink>
          </div>
          {savedGames.length === 0 ? (
            <div className="py-4 text-[13px] text-[#8F9EB5]">
              No completed games yet. Start a match above to record your first game.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {savedGames.slice(0, 4).map((g) => (
                <div key={g.id} className="py-2.5 flex items-center justify-between gap-3 text-[13px]">
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span className="font-semibold text-white truncate">{g.opponent}</span>
                    <span className="text-[#8F9EB5] shrink-0">{g.timeControl}</span>
                  </div>
                  <span className={`w-6 h-6 rounded flex items-center justify-center text-[12px] font-bold tabular-nums shrink-0 ${
                    g.userOutcome === 'win' ? 'bg-white text-[#111928]' : 'bg-[#172135] text-[#8F9EB5] border border-white/[0.08]'
                  }`}>
                    {g.userOutcome === 'win' ? '+' : g.userOutcome === 'loss' ? '−' : '='}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="md:col-span-5">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.1]">
            <h2 className="font-display text-[14px] font-bold text-white">Ratings</h2>
            <PageLink to="stats" onClick={() => setActiveTab('stats')} className="text-[12px] font-medium text-[#8F9EB5] hover:text-white">
              Full Stats
            </PageLink>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-3">
            {ratingRows.map((r) => (
              <div key={r.label} className="border-l-2 border-white/[0.15] pl-3 py-0.5">
                <div className="text-[12px] text-[#8F9EB5]">{r.label}</div>
                <div className="text-[18px] font-bold text-white tabular-nums mt-0.5">{r.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChessPlatformShell() {
  const {
    activeTab, orientation, settings, zenMode, toastMsg, pendingMove, confirmPendingMove, cancelPendingMove,
    coachWarning, setCoachWarning, setHintArrow, handleTakeback, drawMode, setDrawMode, drawColor, setDrawColor,
    userArrows, userHighlights, clearAnnotations,
    viewPly, setViewPly, history, flipBoard, requestHint, gameMode, gameStatus,
    handleResign, confirmResign, setConfirmResign,
  } = useChess();
  const topSide = orientation === 'w' ? 'b' : 'w';
  const bottomSide = orientation === 'w' ? 'w' : 'b';

  return (
    <div className={`min-h-screen bg-[#111928] text-white flex flex-col overflow-x-hidden ${settings.uiTheme === 'light' ? 'veritas-light' : ''}`}>
      <TopNavbar />
      <SlideOutDrawer />

      <main key={activeTab} className="animate-page-enter flex-1 w-full max-w-[1120px] mx-auto px-3 sm:px-5 pt-4 pb-24 md:pb-6 flex flex-col lg:flex-row items-center lg:items-start justify-center gap-5 lg:gap-6">
        {activeTab === 'home' ? (
          <HomePage />
        ) : activeTab === 'stats' ? (
          <StatsPage />
        ) : (
          <>
        {/* Center Board Stage */}
        <section className={`w-full ${zenMode ? 'max-w-[680px]' : 'max-w-[600px]'} flex flex-col`}>
          <PlayerBar side={topSide} />
          <div className="flex items-stretch gap-2">
            {settings.showEvalBar && <EvalBar />}
            <div className="flex-1 min-w-0 rounded overflow-hidden ring-1 ring-white/[0.1]">
              <ChessBoard />
            </div>
          </div>
          <PlayerBar side={bottomSide} />
          {!zenMode && (activeTab === 'play' || activeTab === 'analyze') && (
            <div className="mt-1.5 px-2 py-1.5 rounded-md bg-[#172135] border border-white/[0.08] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <TapButton
                  onClick={flipBoard}
                  title="Flip Board"
                  ariaLabel="Flip board"
                  className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white transition-colors"
                >
                  <FlipVertical2 className="w-4 h-4" />
                </TapButton>
                {activeTab === 'play' && gameStatus === 'playing' && (
                  <>
                    <TapButton
                      onClick={requestHint}
                      title="Hint"
                      ariaLabel="Show hint"
                      className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white transition-colors"
                    >
                      <Lightbulb className="w-4 h-4" />
                    </TapButton>
                    {gameMode !== 'online' && (
                      <TapButton
                        onClick={handleTakeback}
                        title="Takeback"
                        ariaLabel="Takeback move"
                        className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white transition-colors"
                      >
                        <Undo2 className="w-4 h-4" />
                      </TapButton>
                    )}
                    {confirmResign ? (
                      <TapButton
                        onClick={() => { handleResign(); setConfirmResign(false); }}
                        className="px-2 py-1 rounded bg-[#8f2d26] text-white text-[12px] font-semibold"
                      >
                        Confirm Resign
                      </TapButton>
                    ) : (
                      <TapButton
                        onClick={() => setConfirmResign(true)}
                        title="Resign"
                        ariaLabel="Resign game"
                        className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white transition-colors"
                      >
                        <Flag className="w-4 h-4" />
                      </TapButton>
                    )}
                  </>
                )}
              </div>
              <div className="flex items-center gap-0.5">
                <TapButton
                  onClick={() => setViewPly(0)}
                  disabled={viewPly === 0}
                  ariaLabel="First move"
                  className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white disabled:opacity-30"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </TapButton>
                <TapButton
                  onClick={() => setViewPly((p) => Math.max(0, p - 1))}
                  disabled={viewPly === 0}
                  ariaLabel="Previous move"
                  className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4" />
                </TapButton>
                <span className="px-1.5 text-[12px] font-medium text-[#8F9EB5] tabular-nums min-w-[44px] text-center">
                  {viewPly}/{history.length}
                </span>
                <TapButton
                  onClick={() => setViewPly((p) => Math.min(history.length, p + 1))}
                  disabled={viewPly >= history.length}
                  ariaLabel="Next move"
                  className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
                </TapButton>
                <TapButton
                  onClick={() => setViewPly(history.length)}
                  disabled={viewPly >= history.length}
                  ariaLabel="Last move"
                  className="p-1.5 rounded hover:bg-[#243452] text-[#8F9EB5] hover:text-white disabled:opacity-30"
                >
                  <ChevronsRight className="w-4 h-4" />
                </TapButton>
              </div>
            </div>
          )}
          {(drawMode || userArrows.length > 0 || userHighlights.length > 0) && (
            <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-[#172135] border border-white/[0.08] flex items-center justify-between gap-2">
              {drawMode ? (
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-bold text-white flex items-center gap-1">
                    <PenTool className="w-4 h-4" /> Draw
                  </span>
                  <div className="flex items-center gap-1.5">
                    {DRAW_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-label={`Draw ${c.label}`}
                        onClick={() => setDrawColor(c.id)}
                        className={`w-4 h-4 rounded-full border-2 transition-transform ${
                          drawColor === c.id ? 'border-white scale-110' : 'border-transparent opacity-75'
                        }`}
                        style={{ backgroundColor: c.dot }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <span className="text-[13px] text-[#8F9EB5]">
                  {userArrows.length} arrow{userArrows.length === 1 ? '' : 's'}, {userHighlights.length} highlight{userHighlights.length === 1 ? '' : 's'}
                </span>
              )}
              <div className="flex items-center gap-1.5">
                {(userArrows.length > 0 || userHighlights.length > 0) && (
                  <TapButton
                    onClick={clearAnnotations}
                    className="px-2.5 py-1 rounded-md bg-[#243452] hover:bg-[#2D4063] text-white/90 text-[13px] font-semibold"
                  >
                    Clear
                  </TapButton>
                )}
                {drawMode && (
                  <TapButton
                    onClick={() => setDrawMode(false)}
                    className="px-2.5 py-1 rounded-md bg-white hover:bg-[#E8ECF4] text-[#111928] text-[13px] font-bold"
                  >
                    Done
                  </TapButton>
                )}
              </div>
            </div>
          )}
          {coachWarning && (
            <div className="mt-2 p-2 rounded-lg bg-[#172135] border border-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 pl-1">
                <Lightbulb className="w-[19px] h-[19px] text-white shrink-0" />
                <div className="text-[14px] text-white truncate">
                  <span className="font-bold text-white">Coach:</span>{' '}
                  <span className="font-mono font-bold">{coachWarning.playedSan}</span> drops{' '}
                  <span className="font-mono text-white">−{(coachWarning.swingCp / 100).toFixed(1)}</span> · Best:{' '}
                  <span className="font-mono font-bold text-white">{coachWarning.bestSan}</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <TapButton
                  onClick={() => setHintArrow({ from: coachWarning.bestFrom, to: coachWarning.bestTo, color: '#3b82f6' })}
                  className="px-2.5 py-1 rounded-md bg-[#243452] hover:bg-[#2D4063] text-white/90 text-[13px] font-semibold"
                >
                  Show
                </TapButton>
                <TapButton
                  onClick={() => {
                    handleTakeback();
                    setHintArrow({ from: coachWarning.bestFrom, to: coachWarning.bestTo, color: '#C8A96E' });
                  }}
                  className="px-2.5 py-1 rounded-md bg-white hover:bg-[#E8ECF4] text-[#111928] text-[13px] font-bold flex items-center gap-1"
                >
                  <Undo2 className="w-4 h-4" />
                  Takeback
                </TapButton>
                <button
                  type="button"
                  onClick={() => setCoachWarning(null)}
                  className="p-1 text-[#8F9EB5] hover:text-white"
                  aria-label="Dismiss coach warning"
                >
                  <X className="w-[17px] h-[17px]" />
                </button>
              </div>
            </div>
          )}
          {pendingMove && (
            <div className="mt-2 p-2 rounded-lg bg-[#172135] border border-white flex items-center justify-between gap-2">
              <div className="text-[14px] font-semibold text-white pl-1">
                Confirm move <span className="font-mono font-bold text-white">{pendingMove.san}</span>?
              </div>
              <div className="flex items-center gap-1.5">
                <TapButton
                  onClick={cancelPendingMove}
                  className="px-3 py-1.5 rounded-md bg-[#243452] hover:bg-[#2D4063] text-white/90 text-[14px] font-semibold flex items-center gap-1"
                >
                  <X className="w-[17px] h-[17px]" />
                  Cancel
                </TapButton>
                <TapButton
                  onClick={confirmPendingMove}
                  className="px-3.5 py-1.5 rounded-md bg-white hover:bg-[#E8ECF4] text-[#111928] text-[14px] font-bold flex items-center gap-1"
                >
                  <Check className="w-[17px] h-[17px]" />
                  Confirm
                </TapButton>
              </div>
            </div>
          )}
        </section>

        {/* Right Control Panel */}
        {!zenMode && (
          <section className="w-full max-w-[600px] lg:w-[410px] bg-[#172135] border border-white/[0.08] rounded-lg overflow-hidden flex flex-col lg:h-[692px]">
            <div
              key={activeTab}
              className={`flex flex-col h-full ${
                activeTab === 'play'
                  ? 'animate-tab-play'
                  : activeTab === 'puzzles'
                  ? 'animate-tab-puzzles'
                  : activeTab === 'analyze'
                  ? 'animate-tab-analyze'
                  : 'animate-tab-history'
              }`}
              style={{ willChange: 'transform, opacity', backfaceVisibility: 'hidden' }}
            >
              {activeTab === 'play' && <PlayPanel />}
              {activeTab === 'puzzles' && <PuzzlesPanel />}
              {activeTab === 'analyze' && <AnalyzePanel />}
              {activeTab === 'history' && <HistoryPanel />}
            </div>
          </section>
        )}
          </>
        )}
      </main>

      <MobileBottomNav />
      <GameOverModal />
      <PuzzleSolvedModal />
      <ExportShareModal />

      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#172135] border border-white/25 text-white px-4 py-2 rounded-md text-[14px] font-semibold">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

class VeritasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMsg: error?.message || 'Unexpected render error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#111928] text-white flex items-center justify-center p-6">
          <div className="max-w-sm w-full bg-[#172135] border border-white/[0.12] rounded-lg p-5 space-y-3 text-center">
            <h2 className="font-display text-[18px] font-bold text-white">Display Recovered</h2>
            <p className="text-[13px] text-[#8F9EB5]">{this.state.errorMsg}</p>
            <button
              type="button"
              onClick={() => { this.setState({ hasError: false, errorMsg: '' }); window.location.href = '/'; }}
              className="w-full py-2 rounded bg-white text-[#111928] font-bold text-[14px]"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <VeritasErrorBoundary>
      <ChessProvider>
      <style>{`
        html, body {
          overflow-x: hidden;
          background-color: #111928;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }
        button:focus-visible, [tabindex]:focus-visible, input:focus-visible {
          outline: 2px solid rgba(255, 255, 255, 0.85);
          outline-offset: 2px;
        }
        @keyframes tapRipple {
          0% { transform: scale(0.2); opacity: 0.45; }
          100% { transform: scale(3.2); opacity: 0; }
        }
        .animate-tap-ripple {
          animation: tapRipple 560ms ease-out forwards;
        }
        @keyframes captureFade {
          0% { opacity: 0.92; transform: scale3d(1, 1, 1); }
          100% { opacity: 0; transform: scale3d(0.72, 0.72, 1); }
        }
        .animate-capture-fade {
          animation: captureFade 200ms ease-out forwards;
        }
        @keyframes shake {
          0%, 100% { transform: translate3d(0, 0, 0); }
          25% { transform: translate3d(-4px, 0, 0); }
          75% { transform: translate3d(4px, 0, 0); }
        }
        .animate-shake {
          animation: shake 320ms ease-in-out;
        }
        @keyframes pieceLand {
          0% { transform: scale3d(1.07, 1.07, 1); }
          60% { transform: scale3d(0.985, 0.985, 1); }
          100% { transform: scale3d(1, 1, 1); }
        }
        .animate-piece-land {
          animation: pieceLand 480ms cubic-bezier(0.37, 0, 0.63, 1) forwards;
        }
        @keyframes tabPlay {
          0% { opacity: 0; transform: translate3d(0, 18px, 0) scale3d(0.982, 0.982, 1); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale3d(1, 1, 1); }
        }
        .animate-tab-play {
          animation: tabPlay 280ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }
        @keyframes tabPuzzles {
          0% { opacity: 0; transform: translate3d(16px, 0, 0) scale3d(0.96, 0.96, 1); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale3d(1, 1, 1); }
        }
        .animate-tab-puzzles {
          animation: tabPuzzles 300ms cubic-bezier(0.22, 1.2, 0.36, 1) forwards;
        }
        @keyframes tabAnalyze {
          0% { opacity: 0; transform: perspective(900px) rotateX(4.5deg) translate3d(0, -14px, 0); }
          100% { opacity: 1; transform: perspective(900px) rotateX(0deg) translate3d(0, 0, 0); }
        }
        .animate-tab-analyze {
          animation: tabAnalyze 280ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }
        @keyframes tabHistory {
          0% { opacity: 0; transform: translate3d(-18px, 0, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .animate-tab-history {
          animation: tabHistory 280ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }
        @keyframes subtabFade {
          0% { opacity: 0; transform: translate3d(0, 9px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .animate-subtab-fade {
          animation: subtabFade 220ms cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-piece-land, .animate-tab-play, .animate-tab-puzzles, .animate-tab-analyze, .animate-tab-history, .animate-subtab-fade {
            animation: none !important;
          }
        }
      `}</style>
      <ChessPlatformShell />
      </ChessProvider>
    </VeritasErrorBoundary>
  );
}
