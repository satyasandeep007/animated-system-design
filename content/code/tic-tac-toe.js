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
    ['Game', 'class', ['size', 'cells', 'rows, cols, diag, anti', 'turn, moves, status'], ['play(row, col)'], 'The only class that may change the board.'],
    ['Mark', 'type', ['"X" | "O"'], [], 'X counts as +1 and O as -1.'],
  ],
  why: [
    ['Counts instead of scanning', 'A scan reads up to N cells for each of four lines on every move. The counts need four additions.'],
    ['The game owns the turn', 'Players do not decide whose turn it is, so nobody can play twice.'],
    ['No Player class yet', 'It would hold nothing. Add it when players have names, clocks or a strategy.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'Two players, a board, someone wins with a full line. I say aloud that the board can be n x n, because that is the usual next question.'],
      ['Plan with comments', 'The slow way is to check all lines after each move. I noticed that a move only touches one row, one column and maybe two diagonals. So I can count.'],
      ['What to remember', 'X counts as +1 and O as -1. A row that adds up to +3 is full of X. I need one number for each row, each column and each diagonal.'],
      ['Check the move first', 'Before I change anything I refuse bad moves. So a wrong move can never leave the board half changed.'],
      ['Add it to the counters', 'One move changes at most four numbers. No loop is needed.'],
      ['Did someone win?', 'If one of the four numbers reaches n, this player has won. If the board is full, it is a draw. Otherwise it is the other player\'s turn.'],
      ['Try it', 'X takes the diagonal. I also try a cell that is taken, because interviewers like to see that.'],
    ],
    text: `//@ 1
// Problem: tic-tac-toe
// Two players take turns on an n x n board. A full row, column or diagonal wins.

//@ 3
type Mark = "X" | "O";

//@ 2
// Idea: X is +1 and O is -1. A line that adds up to n or -n is full of one mark.
//@ 1
class Game {
//@ 1-1

//@ 3
  private size: number;
  private cells: (Mark | null)[][];
  private rows: number[];
  private cols: number[];
  private diag: number;
  private anti: number;
  private moves: number;
  private turn: Mark;
  private status: string;

  constructor(size = 3) {
    this.size = size;
    this.cells = Array.from({ length: size }, () => Array(size).fill(null));
    this.rows = Array(size).fill(0);
    this.cols = Array(size).fill(0);
    this.diag = 0; // from top left to bottom right
    this.anti = 0; // from top right to bottom left
    this.moves = 0;
    this.turn = "X";
    this.status = "PLAYING";
  }

//@ 2
  // Make a move and say how the game stands now.
//@ 4
  play(row: number, col: number) {
//@ 2-3
  // 1. refuse a wrong move   2. add it to the counters   3. did someone win?
//@ 4
    if (this.status !== "PLAYING") throw new Error("The game is over");
    if (this.cells[row]?.[col] !== null) throw new Error("Cell taken or outside the board");
//@ 5

    const mark = this.turn;
    this.cells[row][col] = mark;
    this.moves++;
    this.count(row, col, mark === "X" ? 1 : -1);
//@ 6

    if (this.hasWon(row, col)) {
      this.status = mark + " WINS";
    } else if (this.moves === this.size * this.size) {
      this.status = "DRAW";
    } else {
      this.turn = mark === "X" ? "O" : "X";
    }

    return this.status;
//@ 4
  }
//@ 5

  // One move touches one row, one column and maybe two diagonals.
  private count(row: number, col: number, value: number) {
    this.rows[row] += value;
    this.cols[col] += value;

    if (row === col) this.diag += value;
    if (row + col === this.size - 1) this.anti += value;
  }
//@ 6

  // Only these four lines can have changed.
  private hasWon(row: number, col: number) {
    const lines = [this.rows[row], this.cols[col], this.diag, this.anti];
    return lines.some(sum => Math.abs(sum) === this.size);
  }
//@ 1
}
//@ 7

const game = new Game();

game.play(0, 0); // X
game.play(0, 1); // O
game.play(1, 1); // X
game.play(1, 0); // O

try {
  game.play(1, 1); // already taken
} catch (err) {
  console.log((err as Error).message);
}

console.log(game.play(2, 2)); // X has the diagonal`, out: `Cell taken or outside the board
X WINS` },
  how: [
    ['Play it once on paper', 'X takes the middle, O a corner, X the top. Say aloud what the program must remember: the cells, whose turn it is, how many moves were made, who won.'],
    ['Underline the nouns and verbs', 'Game, board, player, mark, move. Verbs: play, check for a win. Most nouns are only data, so you do not need a class for each.'],
    ['Write the one method people call', 'play(row, col) returns the state of the game: going on, won or draw. Everything else can stay private.'],
    ['List what may go wrong', 'Outside the board, cell taken, game over. Check these first, before anything is changed.'],
    ['Simple first, then faster', 'Scan the row, the column and the diagonals after each move: up to 4N steps. Then improve: keep a count per line, +1 for X and -1 for O. A line with N or -N is won, in one step.'],
  ],
  oops: [
    ['Starting with Player, HumanPlayer, Board, Cell, Move and Referee', 'Start with one Game class. Add a class when it has a job of its own.'],
    ['Forgetting the draw', 'If the number of moves is N x N and nobody has won, it is a draw. Check for the win first, because the last move can win.'],
    ['Checking the diagonals on every move', 'Only cells with row = col are on one, and only cells with row + col = N - 1 are on the other.'],
  ],
  words: [
    ['Encapsulation', 'The board is private, so every move goes through play() and its checks.'],
    ['O(1)', 'The work stays the same, however big the board is.'],
    ['Time and space tradeoff', 'A few counters more, and no need to look through whole rows.'],
  ],
  quiz: [
    ['On a 3 x 3 board the count of row 1 is +3. What does it mean?', ['X has won', 'O has won', 'The row is empty'], 'Three times +1. For O it would be -3.'],
    ['Which cell lies on both diagonals of a 3 x 3 board?', ['The middle', 'Every corner', 'None'], 'Row 1, column 1: row = col, and 1 + 1 = 2 = N - 1.'],
    ['What does it cost to check for a win with counts?', ['The same small time for every board size', 'More on a bigger board', 'A scan of the full board'], 'Four numbers are changed and compared, whatever N is.'],
  ],
  remember: ['One class with one public method is a good start.', 'Check the rules before you change anything.', 'Counts per line replace scanning.'],
  questions: [
    ['How do you add undo?', 'Keep a list of moves. Undo removes the last one and subtracts the same value from the counts.'],
    ['What if you need 5 in a row on a 20 x 20 board?', 'Counts per line no longer work. After each move, walk outward from that cell in four directions and count equal marks.'],
    ['How do you add a computer player?', 'Give players a chooseMove(board) method. A person and a computer are then two strategies.'],
  ],
  more: ['snake-ladders', 'strategy', 'command'],
});
