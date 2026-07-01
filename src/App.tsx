import { useState, useCallback, useEffect } from 'react';
import { BOARD_SIZE, createEmptyBoard } from './game/types';
import type { PieceType, Position, GameMode, AIDifficulty } from './game/types';
import { checkWin, checkDraw, getAIMove } from './game/gameLogic';
import './App.css';

function App() {
  const [board, setBoard] = useState<PieceType[][]>(createEmptyBoard);
  const [currentPlayer, setCurrentPlayer] = useState<'black' | 'white'>('black');
  const [winner, setWinner] = useState<PieceType | 'draw'>(null);
  const [winLine, setWinLine] = useState<Position[] | null>(null);
  const [moveHistory, setMoveHistory] = useState<{ pos: Position; player: 'black' | 'white' }[]>([]);
  const [gameMode, setGameMode] = useState<GameMode>('pve');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [hoverPos, setHoverPos] = useState<Position | null>(null);
  const [showSettings, setShowSettings] = useState(true);

  const isGameOver = winner !== null;
  const lastMove = moveHistory.length > 0 ? moveHistory[moveHistory.length - 1] : null;

  /** 重置游戏 */
  const resetGame = useCallback(() => {
    setBoard(createEmptyBoard());
    setCurrentPlayer('black');
    setWinner(null);
    setWinLine(null);
    setMoveHistory([]);
    setIsAiThinking(false);
    setHoverPos(null);
  }, []);

  /** 悔棋 */
  const undoMove = useCallback(() => {
    if (moveHistory.length === 0 || isAiThinking) return;

    const undoCount = gameMode === 'pve' ? 2 : 1; // 人机模式撤销两步（己方 + AI）
    const newHistory = moveHistory.slice(0, -undoCount);
    const newBoard = createEmptyBoard();

    for (const move of newHistory) {
      newBoard[move.pos.row][move.pos.col] = move.player;
    }

    setBoard(newBoard);
    setMoveHistory(newHistory);
    setCurrentPlayer(newHistory.length % 2 === 0 ? 'black' : 'white');
    setWinner(null);
    setWinLine(null);
  }, [moveHistory, gameMode, isAiThinking]);

  /** 落子 */
  const placePiece = useCallback((row: number, col: number) => {
    if (board[row][col] || winner || isAiThinking) return;

    const newBoard = board.map(r => [...r]);
    newBoard[row][col] = currentPlayer;

    const newHistory = [...moveHistory, { pos: { row, col }, player: currentPlayer }];

    // 检查胜负
    const win = checkWin(newBoard, row, col);
    if (win) {
      setBoard(newBoard);
      setMoveHistory(newHistory);
      setWinner(currentPlayer);
      setWinLine(win);
      return;
    }

    // 检查平局
    if (checkDraw(newBoard)) {
      setBoard(newBoard);
      setMoveHistory(newHistory);
      setWinner('draw');
      return;
    }

    setBoard(newBoard);
    setMoveHistory(newHistory);
    setCurrentPlayer(currentPlayer === 'black' ? 'white' : 'black');
  }, [board, currentPlayer, winner, isAiThinking, moveHistory]);

  /** AI 落子 */
  useEffect(() => {
    if (gameMode !== 'pve' || currentPlayer !== 'white' || winner || isAiThinking) return;

    setIsAiThinking(true);
    const timer = setTimeout(() => {
      const aiMove = getAIMove(board, 'white', aiDifficulty);
      if (aiMove) {
        placePiece(aiMove.row, aiMove.col);
      }
      setIsAiThinking(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [currentPlayer, gameMode, winner, board, aiDifficulty, placePiece]);

  /** 处理点击 */
  const handleClick = (row: number, col: number) => {
    if (gameMode === 'pve' && currentPlayer === 'white') return; // 轮到 AI
    placePiece(row, col);
  };

  /** 开始游戏 */
  const startGame = () => {
    resetGame();
    setShowSettings(false);
  };

  // =============== 设置界面 ===============
  if (showSettings) {
    return (
      <div className="app settings-mode">
        <div className="settings-card">
          <h1 className="game-title">♟ 五子棋</h1>
          <p className="game-subtitle">Gomoku</p>

          <div className="settings-section">
            <h3>游戏模式</h3>
            <div className="mode-buttons">
              <button
                className={`mode-btn ${gameMode === 'pve' ? 'active' : ''}`}
                onClick={() => setGameMode('pve')}
              >
                🤖 人机对战
              </button>
              <button
                className={`mode-btn ${gameMode === 'pvp' ? 'active' : ''}`}
                onClick={() => setGameMode('pvp')}
              >
                👥 双人对战
              </button>
            </div>
          </div>

          {gameMode === 'pve' && (
            <div className="settings-section">
              <h3>AI 难度</h3>
              <div className="difficulty-buttons">
                {(['easy', 'medium', 'hard'] as AIDifficulty[]).map((d) => (
                  <button
                    key={d}
                    className={`diff-btn ${aiDifficulty === d ? 'active' : ''}`}
                    onClick={() => setAiDifficulty(d)}
                  >
                    {d === 'easy' ? '🟢 简单' : d === 'medium' ? '🟡 中等' : '🔴 困难'}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button className="start-btn" onClick={startGame}>
            开始游戏
          </button>
        </div>
      </div>
    );
  }

  // =============== 游戏界面 ===============
  const cellSize = Math.min(
    (Math.min(window.innerWidth, 640) - 40) / BOARD_SIZE,
    36
  );
  const boardPixelSize = cellSize * BOARD_SIZE;

  return (
    <div className="app game-mode">
      {/* 顶部信息栏 */}
      <div className="game-header">
        <button className="header-btn" onClick={() => setShowSettings(true)} title="返回设置">
          ⚙️
        </button>

        <div className="status-area">
          {isGameOver ? (
            <div className={`game-over ${winner === 'draw' ? 'draw' : ''}`}>
              {winner === 'draw' ? '🤝 平局！' : (
                <>
                  <span className={`piece-icon ${winner}`} />
                  {winner === 'black' ? '黑棋' : '白棋'} 获胜！
                </>
              )}
            </div>
          ) : isAiThinking ? (
            <div className="thinking">
              <span className="spinner" />
              AI 思考中...
            </div>
          ) : (
            <div className="current-turn">
              <span className={`piece-icon ${currentPlayer}`} />
              {currentPlayer === 'black' ? '黑棋' : '白棋'}执手
            </div>
          )}
        </div>

        <div className="move-count">第 {moveHistory.length + 1} 手</div>
      </div>

      {/* 棋盘 */}
      <div className="board-container">
        <div
          className="board"
          style={{ width: boardPixelSize, height: boardPixelSize }}
        >
          {/* 网格线 */}
          {Array.from({ length: BOARD_SIZE }, (_, i) => (
            <div key={`h${i}`} className="grid-line-h" style={{ top: i * cellSize + cellSize / 2 }} />
          ))}
          {Array.from({ length: BOARD_SIZE }, (_, i) => (
            <div key={`v${i}`} className="grid-line-v" style={{ left: i * cellSize + cellSize / 2 }} />
          ))}

          {/* 星位点 */}
          {[3, 7, 11].map(r =>
            [3, 7, 11].map(c => (
              <div
                key={`star-${r}-${c}`}
                className="star-point"
                style={{
                  left: c * cellSize + cellSize / 2,
                  top: r * cellSize + cellSize / 2,
                }}
              />
            ))
          )}

          {/* 棋子 */}
          {board.map((row, r) =>
            row.map((piece, c) =>
              piece ? (
                <div
                  key={`p-${r}-${c}`}
                  className={`piece ${piece} ${lastMove?.pos.row === r && lastMove?.pos.col === c ? 'last-move' : ''} ${
                    winLine?.some(p => p.row === r && p.col === c) ? 'win-piece' : ''
                  }`}
                  style={{
                    left: c * cellSize + cellSize / 2,
                    top: r * cellSize + cellSize / 2,
                    width: cellSize * 0.85,
                    height: cellSize * 0.85,
                  }}
                />
              ) : null
            )
          )}

          {/* 悬停预览 */}
          {hoverPos && !board[hoverPos.row][hoverPos.col] && !isGameOver && !isAiThinking && (
            <div
              className={`piece hover ${currentPlayer}`}
              style={{
                left: hoverPos.col * cellSize + cellSize / 2,
                top: hoverPos.row * cellSize + cellSize / 2,
                width: cellSize * 0.85,
                height: cellSize * 0.85,
              }}
            />
          )}

          {/* 点击热区 */}
          {board.map((row, r) =>
            row.map((_, c) => (
              <div
                key={`c-${r}-${c}`}
                className="cell"
                style={{
                  left: c * cellSize,
                  top: r * cellSize,
                  width: cellSize,
                  height: cellSize,
                }}
                onClick={() => handleClick(r, c)}
                onMouseEnter={() => setHoverPos({ row: r, col: c })}
                onMouseLeave={() => setHoverPos(null)}
              />
            ))
          )}
        </div>
      </div>

      {/* 底部操作栏 */}
      <div className="game-footer">
        <button
          className="action-btn"
          onClick={undoMove}
          disabled={moveHistory.length === 0 || isGameOver || isAiThinking}
        >
          ↩ 悔棋
        </button>
        <button className="action-btn primary" onClick={resetGame}>
          🔄 重新开始
        </button>
        <button
          className="action-btn"
          onClick={() => setShowSettings(true)}
        >
          ⚙️ 设置
        </button>
      </div>
    </div>
  );
}

export default App;
