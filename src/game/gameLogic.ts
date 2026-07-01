import { BOARD_SIZE } from './types';
import type { PieceType, Position } from './types';

/** 方向向量：横、竖、左斜、右斜 */
const DIRECTIONS: [number, number][] = [
  [0, 1],  // 横
  [1, 0],  // 竖
  [1, 1],  // 右斜 ↘
  [1, -1], // 左斜 ↙
];

/**
 * 检查在 (row, col) 落子后是否形成五连
 * 如果是，返回五连的 5 个坐标；否则返回 null
 */
export const checkWin = (
  board: PieceType[][],
  row: number,
  col: number
): Position[] | null => {
  const piece = board[row][col];
  if (!piece) return null;

  for (const [dr, dc] of DIRECTIONS) {
    const line: Position[] = [{ row, col }];

    // 正方向
    for (let i = 1; i < 5; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break;
      if (board[r][c] !== piece) break;
      line.push({ row: r, col: c });
    }

    // 反方向
    for (let i = 1; i < 5; i++) {
      const r = row - dr * i;
      const c = col - dc * i;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break;
      if (board[r][c] !== piece) break;
      line.push({ row: r, col: c });
    }

    if (line.length >= 5) return line;
  }

  return null;
};

/** 检查是否平局（棋盘已满） */
export const checkDraw = (board: PieceType[][]): boolean => {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!board[r][c]) return false;
    }
  }
  return true;
};

/** 判断坐标是否在棋盘内 */
const inBounds = (r: number, c: number): boolean =>
  r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;

/**
 * 在指定方向上计算连子数和开放端数
 */
const countLine = (
  board: PieceType[][],
  row: number,
  col: number,
  dr: number,
  dc: number,
  piece: PieceType
): { count: number; openEnds: number } => {
  let count = 1;
  let openEnds = 0;

  // 正方向
  let r = row + dr;
  let c = col + dc;
  while (inBounds(r, c) && board[r][c] === piece) {
    count++;
    r += dr;
    c += dc;
  }
  if (inBounds(r, c) && board[r][c] === null) openEnds++;

  // 反方向
  r = row - dr;
  c = col - dc;
  while (inBounds(r, c) && board[r][c] === piece) {
    count++;
    r -= dr;
    c -= dc;
  }
  if (inBounds(r, c) && board[r][c] === null) openEnds++;

  return { count, openEnds };
};

/**
 * 评估某个位置的分数（用于 AI）
 */
export const evaluatePosition = (
  board: PieceType[][],
  row: number,
  col: number,
  piece: PieceType
): number => {
  const opponent: PieceType = piece === 'black' ? 'white' : 'black';
  let score = 0;

  for (const [dr, dc] of DIRECTIONS) {
    // 己方评分
    const myLine = countLine(board, row, col, dr, dc, piece);
    score += getLineScore(myLine.count, myLine.openEnds);

    // 对方评分（防守）
    // 临时放对方棋子评估
    board[row][col] = opponent;
    const oppLine = countLine(board, row, col, dr, dc, opponent);
    score += getLineScore(oppLine.count, oppLine.openEnds) * 0.9;
    board[row][col] = null;
  }

  return score;
};

/** 根据连子数和开放端数计算分数 */
const getLineScore = (count: number, openEnds: number): number => {
  if (count >= 5) return 1000000;
  if (openEnds === 0) return 0; // 两端都封死，无意义

  const scores: Record<number, number[]> = {
    4: [0, 10000, 100000],   // 活四/冲四
    3: [0, 500, 5000],       // 活三/眠三
    2: [0, 50, 200],         // 活二/眠二
    1: [0, 5, 10],           // 活一/眠一
  };

  const key = Math.min(count, 4);
  return (scores[key]?.[openEnds] ?? 0);
};

/**
 * AI 选择最佳落子位置
 */
export const getAIMove = (
  board: PieceType[][],
  aiPiece: PieceType,
  difficulty: 'easy' | 'medium' | 'hard'
): Position | null => {
  const emptyPositions: Position[] = [];
  const candidatePositions: Position[] = [];

  // 收集所有空位
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (!board[r][c]) {
        emptyPositions.push({ row: r, col: c });
        // 只考虑附近有棋子的位置（距离2以内）
        if (hasNeighbor(board, r, c, 2)) {
          candidatePositions.push({ row: r, col: c });
        }
      }
    }
  }

  if (emptyPositions.length === 0) return null;

  // 棋盘为空，下天元
  if (emptyPositions.length === BOARD_SIZE * BOARD_SIZE) {
    return { row: 7, col: 7 };
  }

  const searchPositions = candidatePositions.length > 0 ? candidatePositions : emptyPositions;

  // 简单难度：随机性更大
  if (difficulty === 'easy') {
    // 30% 概率随机落子
    if (Math.random() < 0.3) {
      return searchPositions[Math.floor(Math.random() * searchPositions.length)];
    }
  }

  // 评估每个位置
  let bestScore = -Infinity;
  let bestMoves: Position[] = [];

  for (const pos of searchPositions) {
    const score = evaluatePosition(board, pos.row, pos.col, aiPiece);

    // 中等难度加入随机扰动
    const noise = difficulty === 'medium' ? Math.random() * 100 : 0;
    const finalScore = score + noise;

    if (finalScore > bestScore) {
      bestScore = finalScore;
      bestMoves = [pos];
    } else if (Math.abs(finalScore - bestScore) < 1) {
      bestMoves.push(pos);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
};

/** 检查某位置附近是否有棋子 */
const hasNeighbor = (
  board: PieceType[][],
  row: number,
  col: number,
  distance: number
): boolean => {
  for (let dr = -distance; dr <= distance; dr++) {
    for (let dc = -distance; dc <= distance; dc++) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (inBounds(r, c) && board[r][c]) return true;
    }
  }
  return false;
};
