/** 棋子类型 */
export type PieceType = 'black' | 'white' | null;

/** 棋盘坐标 */
export interface Position {
  row: number;
  col: number;
}

/** 游戏模式 */
export type GameMode = 'pvp' | 'pve';

/** AI 难度 */
export type AIDifficulty = 'easy' | 'medium' | 'hard';

/** 游戏状态 */
export interface GameState {
  board: PieceType[][];
  currentPlayer: 'black' | 'white';
  winner: PieceType | 'draw';
  winLine: Position[] | null;
  moveHistory: { pos: Position; player: 'black' | 'white' }[];
  gameMode: GameMode;
  aiDifficulty: AIDifficulty;
  isAiThinking: boolean;
}

/** 棋盘尺寸 */
export const BOARD_SIZE = 15;

/** 创建空棋盘 */
export const createEmptyBoard = (): PieceType[][] =>
  Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
