import { useEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { Chess } from 'chess.js';
import type { PieceSymbol, Square } from 'chess.js';

const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

interface ChessBoardProps {
  fen?: string | null;
  moves?: string[];
  interactive?: boolean;
  allowFreePlay?: boolean;
  onMove?: (uci: string, san: string) => void;
  onExportMoves?: (moves: string[], openingName: string) => void;
}

interface PendingPromotion {
  from: Square;
  to: Square;
  color: 'w' | 'b';
}

interface DragState {
  pieceKey: string;
  x: number;
  y: number;
  active: boolean;
}

const OPENING_CATALOG: Array<{ prefix: string[]; name: string }> = [
  { prefix: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], name: 'Apertura Italiana' },
  { prefix: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], name: 'Apertura Española (Ruy López)' },
  { prefix: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'], name: 'Apertura Escocesa' },
  { prefix: ['e4', 'e5', 'Nc3'], name: 'Apertura Vienesa' },
  { prefix: ['e4', 'e5', 'f4'], name: 'Gambito de Rey' },
  { prefix: ['e4', 'c5'], name: 'Defensa Siciliana' },
  { prefix: ['e4', 'e6'], name: 'Defensa Francesa' },
  { prefix: ['e4', 'c6'], name: 'Defensa Caro-Kann' },
  { prefix: ['e4', 'd5'], name: 'Defensa Escandinava' },
  { prefix: ['e4', 'g6'], name: 'Defensa Moderna' },
  { prefix: ['d4', 'd5', 'c4'], name: 'Gambito de Dama' },
  { prefix: ['d4', 'Nf6', 'c4', 'g6'], name: 'Defensa India de Rey' },
  { prefix: ['c4'], name: 'Apertura Inglesa' },
  { prefix: ['Nf3'], name: 'Apertura Reti' },
  { prefix: ['e4', 'e5'], name: 'Apertura Abierta (Peón de Rey)' },
  { prefix: ['e4'], name: 'Apertura de Peón de Rey' },
  { prefix: ['d4'], name: 'Apertura de Peón de Dama' },
];

function resolveValidFen(rawFen?: string | null): string {
  if (!rawFen || typeof rawFen !== 'string' || rawFen.trim() === '') {
    return DEFAULT_FEN;
  }
  const checker = new Chess();
  try {
    checker.load(rawFen.trim());
    return checker.fen();
  } catch {
    return DEFAULT_FEN;
  }
}

function buildPieceDataUri(color: 'w' | 'b', type: PieceSymbol): string {
  const isWhite = color === 'w';
  const fill = isWhite ? '#ffffff' : '#111827';
  const outer = '#000000';
  const inner = isWhite ? '#1e293b' : '#ffffff';

  let shapes = '';
  if (type === 'p') {
    shapes = `
      <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${fill}" stroke="${outer}" stroke-width="2"/>
      <path d="M13.5 36.5h18M17.5 26.5h10" fill="none" stroke="${inner}" stroke-width="1.5"/>
    `;
  } else if (type === 'r') {
    shapes = `
      <g fill="${fill}" stroke="${outer}" stroke-width="1.9" stroke-linejoin="round">
        <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/>
        <path d="M34 14l-3 3H14l-3-3"/>
        <path d="M31 17v12.5H14V17"/>
        <path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/>
      </g>
      <path d="M11 14h23M14 17h17M14 29.5h17M12 36h21" fill="none" stroke="${inner}" stroke-width="1.5"/>
    `;
  } else if (type === 'n') {
    shapes = `
      <g fill="${fill}" stroke="${outer}" stroke-width="1.9" stroke-linejoin="round">
        <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/>
        <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/>
      </g>
      <circle cx="9.5" cy="25.5" r="0.9" fill="${inner}" stroke="${inner}"/>
      <circle cx="15" cy="15.5" r="1.2" fill="${inner}" stroke="${inner}"/>
      <path d="M24.5 10.4c4.5 1.8 10.5 8 10.2 26.6M15 36.5h23" fill="none" stroke="${inner}" stroke-width="1.5"/>
    `;
  } else if (type === 'b') {
    shapes = `
      <g fill="${fill}" stroke="${outer}" stroke-width="1.9" stroke-linejoin="round">
        <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/>
        <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/>
        <circle cx="22.5" cy="8" r="2.5"/>
      </g>
      <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none" stroke="${inner}" stroke-width="1.6" stroke-linecap="round"/>
    `;
  } else if (type === 'q') {
    shapes = `
      <g fill="${fill}" stroke="${outer}" stroke-width="1.9" stroke-linejoin="round">
        <circle cx="6" cy="12" r="2.3"/>
        <circle cx="14" cy="9" r="2.3"/>
        <circle cx="22.5" cy="8" r="2.3"/>
        <circle cx="31" cy="9" r="2.3"/>
        <circle cx="39" cy="12" r="2.3"/>
        <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/>
        <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/>
      </g>
      <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="${inner}" stroke-width="1.6"/>
    `;
  } else if (type === 'k') {
    shapes = `
      <g fill="${fill}" stroke="${outer}" stroke-width="1.9" stroke-linejoin="round">
        <path d="M22.5 11.63V6M20 8h5" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/>
        <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/>
      </g>
      <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke="${inner}" stroke-width="1.6"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45">${shapes}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PIECE_URIS: Record<string, string> = {
  wp: buildPieceDataUri('w', 'p'),
  wr: buildPieceDataUri('w', 'r'),
  wn: buildPieceDataUri('w', 'n'),
  wb: buildPieceDataUri('w', 'b'),
  wq: buildPieceDataUri('w', 'q'),
  wk: buildPieceDataUri('w', 'k'),
  bp: buildPieceDataUri('b', 'p'),
  br: buildPieceDataUri('b', 'r'),
  bn: buildPieceDataUri('b', 'n'),
  bb: buildPieceDataUri('b', 'b'),
  bq: buildPieceDataUri('b', 'q'),
  bk: buildPieceDataUri('b', 'k'),
};

function detectOpening(sanHistory: string[]): string {
  if (sanHistory.length === 0) return 'Posición inicial';
  let bestMatch = 'Variante personalizada';
  let bestLen = 0;

  for (const entry of OPENING_CATALOG) {
    if (entry.prefix.length <= sanHistory.length && entry.prefix.length > bestLen) {
      const matches = entry.prefix.every((mv, idx) => sanHistory[idx] === mv);
      if (matches) {
        bestMatch = entry.name;
        bestLen = entry.prefix.length;
      }
    }
  }
  return bestMatch;
}

function normalizeSanMove(move: string): string {
  const trimmed = move.trim();
  if (!trimmed || trimmed.startsWith('O-O')) return trimmed;
  const mapEsToEn: Record<string, string> = {
    C: 'N',
    A: 'B',
    T: 'R',
    D: 'Q',
    R: 'K',
  };
  const first = trimmed[0];
  if (mapEsToEn[first]) {
    return mapEsToEn[first] + trimmed.slice(1);
  }
  return trimmed;
}

function formatMoveSpanish(san: string): string {
  if (!san) return '';
  let clean = san.replace(/x/g, ' ').replace(/[+#]/g, '');
  if (clean === 'O-O') return 'Enroque corto';
  if (clean === 'O-O-O') return 'Enroque largo';

  const promoMap: Record<string, string> = {
    '=Q': ' a Dama',
    '=R': ' a Torre',
    '=B': ' a Alfil',
    '=N': ' a Caballo',
  };
  for (const [code, label] of Object.entries(promoMap)) {
    if (clean.includes(code)) {
      clean = clean.replace(code, label);
    }
  }

  const pieceMap: Record<string, string> = {
    N: 'caballo ',
    B: 'alfil ',
    R: 'torre ',
    Q: 'dama ',
    K: 'rey ',
  };
  const first = clean[0];
  if (pieceMap[first]) {
    clean = pieceMap[first] + clean.slice(1);
  }

  if (san.endsWith('#')) return `${clean} (mate)`;
  if (san.endsWith('+')) return `${clean} (jaque)`;
  return clean;
}

export function ChessBoard({
  fen,
  moves = [],
  interactive = false,
  allowFreePlay = false,
  onMove,
  onExportMoves,
}: ChessBoardProps) {
  const safeFen = useMemo(() => resolveValidFen(fen), [fen]);
  const movesKey = useMemo(() => moves.join('|'), [moves]);
  const canInteract = interactive || allowFreePlay;

  const [stepIndex, setStepIndex] = useState(0);
  const [freePlayMode, setFreePlayMode] = useState(interactive);
  const [playFen, setPlayFen] = useState(safeFen);
  const [recordedMoves, setRecordedMoves] = useState<string[]>([]);
  const [lastMoveSquares, setLastMoveSquares] = useState<{ from: Square; to: Square } | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [vsComputer, setVsComputer] = useState(true);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [ruleMessage, setRuleMessage] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const dragOriginRef = useRef<Square | null>(null);
  const dragStartPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const lessonStateAtStep = useMemo(() => {
    const game = new Chess(safeFen);
    const history: string[] = [];
    let lastSq: { from: Square; to: Square } | null = null;
    const limit = Math.min(stepIndex, moves.length);

    for (let i = 0; i < limit; i++) {
      try {
        const res = game.move(normalizeSanMove(moves[i]));
        if (res) {
          history.push(res.san);
          lastSq = { from: res.from, to: res.to };
        }
      } catch {
        break;
      }
    }
    return { fen: game.fen(), history, lastSq };
  }, [safeFen, moves, stepIndex]);

  useEffect(() => {
    setStepIndex(0);
    setFreePlayMode(interactive);
    setPlayFen(safeFen);
    setRecordedMoves([]);
    setLastMoveSquares(null);
    setSelectedSquare(null);
    dragOriginRef.current = null;
    setDragState(null);
    setPendingPromotion(null);
    setRuleMessage('');
  }, [safeFen, movesKey, interactive]);

  const isBoardInteractive = interactive || freePlayMode;
  const activeFen = isBoardInteractive ? playFen : lessonStateAtStep.fen;
  const displayedHistory = isBoardInteractive ? recordedMoves : lessonStateAtStep.history;
  const activeLastMove = isBoardInteractive ? lastMoveSquares : lessonStateAtStep.lastSq;

  const gameInstance = useMemo(() => {
    return new Chess(resolveValidFen(activeFen));
  }, [activeFen]);

  // Respuesta automática de la página con piezas negras cuando juega el usuario
  useEffect(() => {
    if (!vsComputer || interactive || !freePlayMode || pendingPromotion) return;
    if (gameInstance.isGameOver() || gameInstance.turn() !== 'b') return;

    const timer = window.setTimeout(() => {
      const botGame = new Chess(resolveValidFen(playFen));
      const candidates = botGame.moves({ verbose: true });
      if (candidates.length === 0) return;

      const tactical = candidates.filter((m) => Boolean(m.captured) || m.san.includes('+'));
      const pool = tactical.length > 0 ? tactical : candidates;
      const chosen = pool[Math.floor(Math.random() * pool.length)];

      const moved = botGame.move({
        from: chosen.from,
        to: chosen.to,
        promotion: chosen.promotion || 'q',
      });
      if (moved) {
        setPlayFen(botGame.fen());
        setRecordedMoves((prev) => [...prev, moved.san]);
        setLastMoveSquares({ from: moved.from, to: moved.to });
        setSelectedSquare(null);
      }
    }, 380);

    return () => window.clearTimeout(timer);
  }, [vsComputer, interactive, freePlayMode, pendingPromotion, gameInstance, playFen]);

  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      if (!dragOriginRef.current) return;
      const dist = Math.hypot(
        e.clientX - dragStartPosRef.current.x,
        e.clientY - dragStartPosRef.current.y
      );
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              x: e.clientX,
              y: e.clientY,
              active: prev.active || dist > 4,
            }
          : null
      );
    };

    const handleWindowMouseUp = () => {
      dragOriginRef.current = null;
      setDragState(null);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, []);

  const legalMovesMap = useMemo(() => {
    const map = new Map<Square, { isCapture: boolean }>();
    if (!canInteract || !selectedSquare) return map;
    const verboseMoves = gameInstance.moves({ square: selectedSquare, verbose: true });
    for (const m of verboseMoves) {
      map.set(m.to, { isCapture: Boolean(m.captured) });
    }
    return map;
  }, [canInteract, selectedSquare, gameInstance]);

  const kingInCheckSquare = useMemo(() => {
    if (!gameInstance.inCheck()) return null;
    const turn = gameInstance.turn();
    const board = gameInstance.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = board[r][c];
        if (cell && cell.type === 'k' && cell.color === turn) {
          return cell.square;
        }
      }
    }
    return null;
  }, [gameInstance]);

  const executeValidatedMove = (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => {
    const baseFen = isBoardInteractive ? playFen : lessonStateAtStep.fen;
    const baseHistory = isBoardInteractive ? recordedMoves : lessonStateAtStep.history;

    try {
      const nextGame = new Chess(resolveValidFen(baseFen));
      const movePayload = promotion ? { from, to, promotion } : { from, to };
      const result = nextGame.move(movePayload);
      if (!result) return false;

      if (!isBoardInteractive) {
        setFreePlayMode(true);
      }
      setPlayFen(nextGame.fen());
      setRecordedMoves([...baseHistory, result.san]);
      setLastMoveSquares({ from: result.from, to: result.to });
      setSelectedSquare(null);
      setPendingPromotion(null);
      setRuleMessage('');
      if (onMove) {
        onMove(`${result.from}${result.to}${promotion || ''}`, result.san);
      }
      return true;
    } catch {
      return false;
    }
  };

  const attemptMove = (from: Square, to: Square) => {
    if (!canInteract || from === to) return;

    const movingPiece = gameInstance.get(from);
    if (!movingPiece) return;

    if (movingPiece.color !== gameInstance.turn()) {
      setRuleMessage(
        gameInstance.turn() === 'w'
          ? 'Turno de las Blancas: mueve primero una pieza blanca.'
          : 'Turno de las Negras: mueve ahora una pieza negra.'
      );
      return;
    }

    const legalMoves = gameInstance.moves({ square: from, verbose: true });
    const matchingMove = legalMoves.find((m) => m.to === to);

    if (!matchingMove) {
      if (movingPiece.type === 'k') {
        setRuleMessage(
          'Regla oficial: el Rey no puede capturar una pieza defendida ni desplazarse a una casilla atacada.'
        );
      } else if (gameInstance.inCheck()) {
        setRuleMessage('Tu Rey está en jaque: cubre el jaque, captura la pieza atacante o mueve el Rey.');
      } else {
        setRuleMessage('Movimiento no válido para esa pieza.');
      }
      return;
    }

    const isPromotionRank =
      movingPiece.type === 'p' &&
      ((movingPiece.color === 'w' && to[1] === '8') ||
        (movingPiece.color === 'b' && to[1] === '1'));

    if (isPromotionRank && matchingMove.promotion) {
      if (!isBoardInteractive) {
        setPlayFen(lessonStateAtStep.fen);
        setRecordedMoves(lessonStateAtStep.history);
        setFreePlayMode(true);
      }
      setPendingPromotion({ from, to, color: movingPiece.color });
      setRuleMessage('');
      return;
    }

    executeValidatedMove(from, to);
  };

  const handleSquareMouseDown = (e: ReactMouseEvent<HTMLDivElement>, sq: Square) => {
    if (!canInteract || pendingPromotion || e.button !== 0) return;
    e.preventDefault();

    const piece = gameInstance.get(sq);
    if (piece && piece.color === gameInstance.turn()) {
      dragOriginRef.current = sq;
      dragStartPosRef.current = { x: e.clientX, y: e.clientY };
      setSelectedSquare(sq);
      setRuleMessage('');
      setDragState({
        pieceKey: `${piece.color}${piece.type}`,
        x: e.clientX,
        y: e.clientY,
        active: false,
      });
    } else if (!selectedSquare && piece) {
      setRuleMessage(
        gameInstance.turn() === 'w'
          ? 'Turno de las Blancas: mueve primero una pieza blanca.'
          : 'Turno de las Negras: mueve ahora una pieza negra.'
      );
    }
  };

  const handleSquareMouseUp = (sq: Square) => {
    if (!canInteract || pendingPromotion) return;

    const dragOrigin = dragOriginRef.current;
    dragOriginRef.current = null;
    setDragState(null);

    if (dragOrigin) {
      if (dragOrigin !== sq) {
        attemptMove(dragOrigin, sq);
      }
      return;
    }

    if (selectedSquare && selectedSquare !== sq) {
      attemptMove(selectedSquare, sq);
    } else if (!selectedSquare) {
      setSelectedSquare(null);
    }
  };

  const handleStepNavigation = (nextStep: number) => {
    setFreePlayMode(false);
    setSelectedSquare(null);
    dragOriginRef.current = null;
    setDragState(null);
    setPendingPromotion(null);
    setRuleMessage('');
    setStepIndex(nextStep);
  };

  const handleUndoLastMove = () => {
    if (!isBoardInteractive || recordedMoves.length === 0) return;
    const baseGame = new Chess(safeFen);
    const trimmedHistory = recordedMoves.slice(0, -1);
    let prevLast: { from: Square; to: Square } | null = null;
    for (const mv of trimmedHistory) {
      const res = baseGame.move(mv);
      if (res) prevLast = { from: res.from, to: res.to };
    }
    setPlayFen(baseGame.fen());
    setRecordedMoves(trimmedHistory);
    setLastMoveSquares(prevLast);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setRuleMessage('');
  };

  const openingTitle = useMemo(() => detectOpening(displayedHistory), [displayedHistory]);

  const movePairs = useMemo(() => {
    const pairs: Array<{ num: number; white: string; black?: string }> = [];
    for (let i = 0; i < displayedHistory.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: formatMoveSpanish(displayedHistory[i]),
        black: displayedHistory[i + 1] ? formatMoveSpanish(displayedHistory[i + 1]) : undefined,
      });
    }
    return pairs;
  }, [displayedHistory]);

  const boardMatrix = gameInstance.board();
  const rowIndices = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const colIndices = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const rankLabels = flipped
    ? ['1', '2', '3', '4', '5', '6', '7', '8']
    : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const fileLabels = flipped
    ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
    : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  return (
    <div className="board-studio">
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
        <span
          className="badge badge-green"
          style={{ fontSize: '0.82rem', padding: '5px 12px' }}
        >
          {gameInstance.isCheckmate()
            ? 'Jaque mate'
            : gameInstance.isDraw()
            ? 'Tablas'
            : selectedSquare
            ? `Seleccionada: ${selectedSquare} · Elige destino`
            : gameInstance.turn() === 'w'
            ? 'Turno: Blancas'
            : 'Turno: Negras'}
        </span>

        {!interactive && (
          <button
            type="button"
            className={vsComputer ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setVsComputer((v) => !v)}
          >
            {vsComputer ? 'Vs Página (IA): Activo' : 'Dos Jugadores'}
          </button>
        )}

        {allowFreePlay && !interactive && freePlayMode && moves.length > 0 && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleStepNavigation(stepIndex)}
          >
            Volver a lección
          </button>
        )}

        <button type="button" className="btn-secondary" onClick={() => setFlipped((f) => !f)}>
          {flipped ? 'Negras desde 8' : 'Blancas desde 1'} · Girar
        </button>
      </div>

      {ruleMessage && <div className="rule-alert">{ruleMessage}</div>}

      <div className="board-outer-shell">
        <div className="board-files-row">
          <span />
          {fileLabels.map((f) => (
            <span key={`top-${f}`} className="board-file-label">
              {f}
            </span>
          ))}
          <span />
        </div>

        <div className="board-middle-band">
          <div className="board-ranks-col">
            {rankLabels.map((r) => (
              <span key={`left-${r}`} className="board-rank-label">
                {r}
              </span>
            ))}
          </div>

          <div className="chess-grid">
            {rowIndices.map((rIdx) =>
              colIndices.map((cIdx) => {
                const file = String.fromCharCode(97 + cIdx);
                const rank = String(8 - rIdx);
                const sq = `${file}${rank}` as Square;
                const isLight = (rIdx + cIdx) % 2 === 0;
                const isSelected = selectedSquare === sq;
                const isLastMove =
                  activeLastMove?.from === sq || activeLastMove?.to === sq;
                const isCheckSq = kingInCheckSquare === sq;
                const legalInfo = legalMovesMap.get(sq);
                const cell = boardMatrix[rIdx][cIdx];
                const canGrab =
                  canInteract && Boolean(cell && cell.color === gameInstance.turn());
                const isOriginBeingDragged = dragState?.active && selectedSquare === sq;

                return (
                  <div
                    key={sq}
                    onMouseDown={(e) => handleSquareMouseDown(e, sq)}
                    onMouseUp={() => handleSquareMouseUp(sq)}
                    className={`chess-square ${isLight ? 'light' : 'dark'} ${
                      isLastMove ? 'last-move' : ''
                    } ${isSelected ? 'selected' : ''} ${isCheckSq ? 'in-check' : ''}`}
                    style={{ cursor: canGrab ? 'grab' : legalInfo ? 'pointer' : 'default' }}
                    title={sq}
                  >
                    {cell && (
                      <img
                        src={PIECE_URIS[`${cell.color}${cell.type}`]}
                        alt={`${cell.color}${cell.type}`}
                        className={`piece-img ${canGrab ? 'draggable' : ''}`}
                        draggable={false}
                        style={{
                          pointerEvents: 'none',
                          opacity: isOriginBeingDragged ? 0.25 : 1,
                        }}
                      />
                    )}

                    {legalInfo && !legalInfo.isCapture && (
                      <span
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: '50%',
                          backgroundColor: '#10b981',
                          border: '2px solid #ffffff',
                          boxShadow: '0 1px 4px rgba(0,0,0,0.55)',
                          zIndex: 4,
                          pointerEvents: 'none',
                        }}
                      />
                    )}
                    {legalInfo && legalInfo.isCapture && (
                      <span
                        style={{
                          position: 'absolute',
                          width: 56,
                          height: 56,
                          borderRadius: '50%',
                          border: '5px solid #facc15',
                          boxShadow: '0 0 6px rgba(0,0,0,0.65)',
                          zIndex: 4,
                          pointerEvents: 'none',
                        }}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="board-ranks-col">
            {rankLabels.map((r) => (
              <span key={`right-${r}`} className="board-rank-label">
                {r}
              </span>
            ))}
          </div>
        </div>

        <div className="board-files-row">
          <span />
          {fileLabels.map((f) => (
            <span key={`bottom-${f}`} className="board-file-label">
              {f}
            </span>
          ))}
          <span />
        </div>

        {pendingPromotion && (
          <div className="promotion-overlay">
            <strong style={{ fontSize: '0.98rem' }}>Elige pieza de promoción:</strong>
            <div className="promotion-grid">
              {(
                [
                  { symbol: 'q', label: 'Dama' },
                  { symbol: 'r', label: 'Torre' },
                  { symbol: 'b', label: 'Alfil' },
                  { symbol: 'n', label: 'Caballo' },
                ] as const
              ).map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  className="promotion-btn"
                  onClick={() =>
                    executeValidatedMove(pendingPromotion.from, pendingPromotion.to, item.symbol)
                  }
                >
                  <img
                    src={PIECE_URIS[`${pendingPromotion.color}${item.symbol}`]}
                    alt={item.label}
                    style={{ width: 48, height: 48 }}
                  />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setPendingPromotion(null)}
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      {dragState && dragState.active && (
        <img
          src={PIECE_URIS[dragState.pieceKey]}
          alt="dragging-piece"
          style={{
            position: 'fixed',
            left: dragState.x - 30,
            top: dragState.y - 30,
            width: 60,
            height: 60,
            pointerEvents: 'none',
            zIndex: 9999,
            filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.65))',
          }}
        />
      )}

      {!interactive && moves.length > 0 && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn-secondary" onClick={() => handleStepNavigation(0)}>
            |&lt;
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleStepNavigation(Math.max(0, stepIndex - 1))}
          >
            &lt; Anterior
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => handleStepNavigation(Math.min(moves.length, stepIndex + 1))}
          >
            Siguiente &gt;
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => handleStepNavigation(moves.length)}
          >
            &gt;|
          </button>
        </div>
      )}

      {isBoardInteractive && (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleUndoLastMove}
            disabled={recordedMoves.length === 0}
          >
            Deshacer jugada
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setPlayFen(safeFen);
              setRecordedMoves([]);
              setLastMoveSquares(null);
              setSelectedSquare(null);
              setPendingPromotion(null);
              setRuleMessage('');
            }}
          >
            Reiniciar posición
          </button>
        </div>
      )}

      <div className="opening-register">
        <div className="opening-banner">
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
              Registro de Apertura
            </div>
            <strong style={{ color: 'var(--accent-primary)', fontSize: '0.94rem' }}>
              {openingTitle}
            </strong>
          </div>

          {displayedHistory.length > 0 && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                onClick={() => {
                  navigator.clipboard?.writeText(displayedHistory.join(', '));
                  setCopiedNotice(true);
                  setTimeout(() => setCopiedNotice(false), 1800);
                }}
              >
                {copiedNotice ? 'Copiado' : 'Copiar'}
              </button>
              {onExportMoves && isBoardInteractive && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '4px 9px', fontSize: '0.76rem' }}
                  onClick={() => onExportMoves(displayedHistory, openingTitle)}
                >
                  Guardar como lección
                </button>
              )}
            </div>
          )}
        </div>

        {movePairs.length === 0 ? (
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Arrastra una pieza con el mouse o haz clic en origen y destino para registrar las jugadas.
          </div>
        ) : (
          <div className="moves-table-scroll">
            {movePairs.map((pair) => (
              <div key={pair.num} className="move-row">
                <span style={{ color: 'var(--text-secondary)', fontWeight: 700 }}>{pair.num}.</span>
                <span>{pair.white}</span>
                <span>{pair.black || '...'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}