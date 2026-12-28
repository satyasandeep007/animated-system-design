lesson({
  id: 'tic-tac-toe', title: 'Tic-tac-toe', line: 'Find the winner without scanning the board',
  idea: 'Keep a running count for each row, column and diagonal. Then each move checks at most four numbers.',
  stage: sketch({
    label: 'A 3 by 3 board and the counts for its rows',
    map: ['x r0 c0', 'game r1 c1', 'o r2 diag'],
    boxes: { x: 'client:Player X', o: 'client:Player O', game: ['service:Game', 'Checks whose turn it is, places the mark and updates the counts.'], r0: 'cells:Row 1 = _ _ _', r1: 'cells:Row 2 = _ _ _', r2: 'cells:Row 3 = _ _ _', c0: ['cells:Column 1 = 0', 'X adds 1, O takes 1 away. At 3 or -3 someone has won.'], c1: 'cells:Column 2 = 0', diag: 'cells:Diagonal = 0' },
    wires: 'x-game o-game ?game-r0 ?game-r1 ?game-r2 ?game-c0 ?game-c1 ?game-diag',
    flows: [{ name: 'Play', steps: [
      ['X takes the top left', 'Row 1, column 1 and the diagonal each go up by one.', 'x>game>r0=0,0', 'r0 = *X _ _; c0 = 1; diag = 1'],
      ['O takes the top middle', 'O counts down.', 'o>game>r0=0,1', 'r0 = X ~O _; c1 = -1'],
      ['X takes the centre', 'The diagonal is now 2.', 'x>game>r1=1,1', 'r1 = _ *X _; c1 = 0; diag = 2'],
      ['O plays in the wrong place', 'That cell is taken. The game refuses, and it is still the turn of O.', '!o>game=1,1', 'game bad taken'],
      ['O takes the left middle', 'A valid move this time.', 'o>game>r1=1,0', 'game -; r1 = ~O X _; c0 = 0'],
      ['X takes the bottom right', 'The diagonal reaches 3. X wins, and no line was scanned.', 'x>game>r2=2,2', 'r2 = _ _ *X; diag = *3; game ok X wins; x ok winner'],
    ] }],
  }),
  needs: ['Two players take turns on an N x N board', 'Refuse a taken cell or a move out of turn', 'Say who won or that it is a draw', 'Checking for a winner should be fast on a big board'],
  ask: ['Is the board always 3 x 3?', 'Is it N in a row to win, or fewer?', 'Do we need undo, or a computer player?'],
  classes: [
    ['Game', 'class', ['size', 'cells', 'rows, cols, diag, anti', 'turn, moves, winner'], ['play(row, col)'], 'The only class that may change the board.'],
    ['Mark', 'type', ["'X' | 'O'"], [], 'X counts as +1 and O as -1.'],
  ],
  why: [
    ['Counts instead of scanning', 'A scan reads up to N cells for each of four lines on every move. The counts need four additions.'],
    ['The game owns the turn', 'Players do not decide whose turn it is, so nobody can play twice.'],
    ['No Player class yet', 'It would hold nothing. Add it when players have names, clocks or a strategy.'],
  ],
  code: { text: `type Mark = 'X' | 'O';

class Game {
  private cells: (Mark | null)[][];
  private rows: number[];
  private cols: number[];
  private diag = 0;
  private anti = 0;
  private moves = 0;
  turn: Mark = 'X';
  status: 'playing' | 'draw' | Mark = 'playing';

  constructor(private n = 3) {
    this.cells = Array.from({ length: n }, () => Array(n).fill(null));
    this.rows = Array(n).fill(0);
    this.cols = Array(n).fill(0);
  }

  play(row: number, col: number) {
    if (this.status !== 'playing') throw new Error('The game is over');
    if (this.cells[row]?.[col] !== null) throw new Error('Cell taken or outside the board');

    const mark = this.turn, v = mark === 'X' ? 1 : -1;
    this.cells[row][col] = mark;
    this.moves++;
    this.rows[row] += v;
    this.cols[col] += v;
    if (row === col) this.diag += v;
    if (row + col === this.n - 1) this.anti += v;

    const lines = [this.rows[row], this.cols[col], this.diag, this.anti];
    if (lines.some(x => Math.abs(x) === this.n)) this.status = mark;
    else if (this.moves === this.n * this.n) this.status = 'draw';
    else this.turn = mark === 'X' ? 'O' : 'X';
    return this.status;
  }
}

const game = new Game();
for (const [r, c] of [[0, 0], [0, 1], [1, 1], [1, 0]]) game.play(r, c);
try { game.play(1, 1); } catch (e) { console.log((e as Error).message); }
console.log('winner:', game.play(2, 2));`, out: `Cell taken or outside the board
winner: X` },
  questions: [
    ['How do you add undo?', 'Keep a list of moves. Undo removes the last one and subtracts the same value from the counts.'],
    ['What if you need 5 in a row on a 20 x 20 board?', 'Counts per line no longer work. After each move, walk outward from that cell in four directions and count equal marks.'],
    ['How do you add a computer player?', 'Give players a chooseMove(board) method. A person and a computer are then two strategies.'],
  ],
  more: ['snake-ladders', 'strategy', 'command'],
});
