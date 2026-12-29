lesson({
  id: 'chess', title: 'Chess', line: 'Six pieces, six ways to move, one board',
  idea: 'Each piece knows how it moves. The board knows what is in the way. The game knows whose turn it is.',
  stage: sketch({
    label: 'A move being checked step by step',
    map: ['player game moves', '. board piece', '. row .'],
    boxes: { player: 'client:White', game: ['service:Game', 'Whose turn is it? Is the king safe afterwards?'], moves: ['store:Moves so far', 'Needed for undo, castling and draws.'], board: ['service:Board', '64 squares. Knows who stands where.'], piece: ['state:Rook', 'Only knows its directions: straight lines.'], row: ['cells:Row a1 to h1 =', 'One row of the board. R is our rook, K our king, n a black knight.'] },
    wires: 'player-game game-moves game-board board-piece board-row',
    flows: [
      { name: 'A good move', steps: [
        ['Rook a1 to d1', 'The row is free up to there.', 'player>game=a1 to d1', 'row = *R _ _ _ K _ _ n; game wait checking'],
        ['Is it your piece and your turn?', 'The game checks this first.', '', 'game ok white, yes'],
        ['Where can the rook go?', 'It goes step by step until something is in the way.', 'game>board>piece>board=squares?', 'row = R ~_ ~_ ~_ K _ _ n; piece ok b1, c1, d1'],
        ['d1 is in the list', 'Move it, and look if our own king is under attack now.', 'game>board>row=move', 'row = _ _ _ *R K _ _ n; board ok king safe'],
        ['Write it down', 'Next player.', 'game>moves=Ra1-d1', 'moves ok 1 move; player ok done'],
      ] },
      { name: 'A blocked move', steps: [
        ['Rook a1 to h1', 'To take the knight at the end.', 'player>game=a1 to h1', 'row = *R _ _ _ K _ _ n'],
        ['The way ends at the king', 'It is our own piece, so the rook must stop before it.', 'game>board>piece>board=squares?', 'row = R ~_ ~_ ~_ !K _ _ n; piece wait b1, c1, d1'],
        ['h1 is not in the list', 'Nothing was changed.', '!game>player=not possible', 'player bad try again; row = R _ _ _ K _ _ n'],
      ] },
    ],
  }),
  needs: ['Two players take turns on an 8 x 8 board', 'Every piece moves by its own rules', 'Nobody may leave their own king under attack', 'Find out check, checkmate and draw', 'Take back a move'],
  ask: ['All rules, or first without castling and en passant?', 'Two people, or also a computer player?', 'Is there a clock?', 'Do we need to save games?'],
  classes: [
    ['Piece', 'interface', ['white', 'letter'], ['targets(board, from)'], 'All squares this piece could go to. It knows nothing about turns or check.'],
    ['PieceFactory', 'class', [], ['create(letter, white)'], 'Turns a letter into a piece, so nobody else needs to know the directions.'],
    ['Slider, Stepper, Pawn', 'classes', ['directions'], ['targets(...)'], 'Rook, bishop and queen slide. King and knight take one step. The pawn is special.'],
    ['Board', 'class', ['squares: Map'], ['at(square)', 'move(from, to)', 'isInCheck(white)'], 'move() returns a way to undo it.'],
    ['Game', 'class', ['board', 'whiteTurn', 'undo stack'], ['play(from, to)', 'undo()'], 'The rules that need the whole picture.'],
  ],
  why: [
    ['Two kinds instead of six classes', 'Rook, bishop and queen only differ in their directions. So they are one class with other data.'],
    ['Try the move, then look', 'Is my king safe after it? The simplest way is to make the move, check, and take it back if not.'],
    ['Undo as a function', 'move() returns what is needed to go back. That is the command pattern in its smallest form.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'Chess is big. So I ask what we need today: moves, check and undo. Castling and the other special rules come later.'],
      ['Squares', 'Inside I count columns and rows from 0 to 7. For people I use names such as e2. Two small helpers translate.'],
      ['One question for each piece', '"Where could you go?" Each piece answers in its own way, so the game never asks what kind of piece it is.'],
      ['Pieces that slide', 'Rook, bishop and queen do the same: go on until something is in the way. Only the directions are different.'],
      ['Pieces that step', 'King and knight have a fixed list of steps. So two classes and some lists are enough, and a small factory picks the right one for a letter.'],
      ['The board', 'It moves a piece and gives back a function that takes the move back. I need that to try a move.'],
      ['Is the king in check?', 'Find the king, then ask all pieces of the other side: can you reach this square?'],
      ['The rules of a turn', 'Your piece? A possible move? Then do it. If your own king is in check now, take it back. This way needs no special rules.'],
      ['Try it', 'The rook may not leave, because it protects the king. Then black takes a piece and says check, and we undo it.'],
    ],
    text: `//@ 1
// Problem: chess for two players
// Allow only legal moves, say when there is check, and take moves back.

//@ 2
type Square = number[]; // column and row, both from 0 to 7

// Is this square on the board?
const isInside = ([col, row]: Square) => {
  return col >= 0 && col < 8 && row >= 0 && row < 8;
};

// [4, 1] becomes "e2"
const toName = ([col, row]: Square) => "abcdefgh"[col] + (row + 1);

// "e2" becomes [4, 1]
const toSquare = (name: string) => ["abcdefgh".indexOf(name[0]), Number(name[1]) - 1];

//@ 3 ts
// Every piece can say which squares it could go to.
interface Piece {
  white: boolean;
  letter: string;
  targets(board: Board, from: Square): Square[];
}

//@ 3 js
// Every piece has: white (true or false), letter, and targets(board, from).
// targets() returns all squares this piece could go to.

//@ 4 all
// Rook, bishop and queen: they go on until something is in the way.
class Slider implements Piece {
  white: boolean;
  letter: string;
  private directions: Square[];

  constructor(white: boolean, letter: string, directions: Square[]) {
    this.white = white;
    this.letter = letter;
    this.directions = directions;
  }

  // Walk in each direction, square by square.
  targets(board: Board, [col, row]: Square) {
    const result: Square[] = [];

    for (const [dc, dr] of this.directions) {
      let next = [col + dc, row + dr];

      while (isInside(next)) {
        const other = board.at(next);
        if (other && other.white === this.white) break; // an own piece is in the way

        result.push(next);
        if (other) break; // take this piece, but go no further
        next = [next[0] + dc, next[1] + dr];
      }
    }

    return result;
  }
}

//@ 5
// King and knight: a fixed list of steps, and nothing can be in the way.
class Stepper implements Piece {
  white: boolean;
  letter: string;
  private directions: Square[];

  constructor(white: boolean, letter: string, directions: Square[]) {
    this.white = white;
    this.letter = letter;
    this.directions = directions;
  }

  // Keep the steps that stay on the board and do not hit an own piece.
  targets(board: Board, [col, row]: Square) {
    const result: Square[] = [];

    for (const [dc, dr] of this.directions) {
      const next = [col + dc, row + dr];
      if (!isInside(next)) continue;

      const other = board.at(next);
      if (!other || other.white !== this.white) result.push(next);
    }

    return result;
  }
}

// The pieces are only different lists of directions.
const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const JUMPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

// Makes a piece from its letter, so nobody else needs to know the lists.
class PieceFactory {
  // A bishop would be a Slider with DIAGONAL.
  static create(letter: string, white: boolean): Piece {
    switch (letter) {
      case "R":
        return new Slider(white, letter, STRAIGHT);
      case "Q":
        return new Slider(white, letter, [...STRAIGHT, ...DIAGONAL]);
      case "K":
        return new Stepper(white, letter, [...STRAIGHT, ...DIAGONAL]);
      case "N":
        return new Stepper(white, letter, JUMPS);
      default:
        throw new Error(\`Unknown piece \${letter}\`);
    }
  }
}

//@ 6
// Which piece stands where.
class Board {
  private squares: Map<string, Piece>;

  constructor() {
    this.squares = new Map(); // "e2" to piece
  }

  // Place a piece.
  put(name: string, piece: Piece) {
    this.squares.set(name, piece);
  }

  // The piece on a square, if there is one.
  at(square: Square) {
    return this.squares.get(toName(square));
  }

  // Move a piece. Returns a function that takes the move back.
  move(from: string, to: string) {
    const piece = this.squares.get(from)!;
    const taken = this.squares.get(to);

    this.squares.delete(from);
    this.squares.set(to, piece);

    return () => {
      this.squares.set(from, piece);
      this.squares.delete(to);
      if (taken) this.squares.set(to, taken);
    };
  }
//@ 7

  // Can any piece of the other side reach the king?
  isInCheck(white: boolean) {
    const kingName = this.findKing(white);

    for (const [name, piece] of this.squares) {
      if (piece.white === white) continue;

      const targets = piece.targets(this, toSquare(name)).map(toName);
      if (targets.includes(kingName)) return true;
    }

    return false;
  }

  // Where does the king of this side stand?
  private findKing(white: boolean) {
    for (const [name, piece] of this.squares) {
      if (piece.letter === "K" && piece.white === white) return name;
    }
    throw new Error("There is no king");
  }
//@ 6
}

//@ 1
// The rules: whose turn it is, and what is allowed.
class Game {
//@ 1-7

//@ 8
  private board: Board;
  private whiteTurn: boolean;
  private undoStack: (() => void)[];

  constructor(board: Board) {
    this.board = board;
    this.whiteTurn = true;
    this.undoStack = [];
  }

  // Try the move. If the own king is in check afterwards, take it back.
  play(from: string, to: string) {
    const piece = this.board.at(toSquare(from));
    if (!piece || piece.white !== this.whiteTurn) return "not your piece";

    const targets = piece.targets(this.board, toSquare(from)).map(toName);
    if (!targets.includes(to)) return "not possible";

    const undoMove = this.board.move(from, to);
    if (this.board.isInCheck(this.whiteTurn)) {
      undoMove();
      return "your king would be in check";
    }

    this.undoStack.push(undoMove);
    this.whiteTurn = !this.whiteTurn;
    return this.board.isInCheck(this.whiteTurn) ? "check" : "ok";
  }

  // Take back the last move.
  undo() {
    const undoMove = this.undoStack.pop();
    if (!undoMove) return;

    undoMove();
    this.whiteTurn = !this.whiteTurn;
  }
//@ 1
}
//@ 9

const board = new Board();
board.put("e1", PieceFactory.create("K", true));
board.put("e2", PieceFactory.create("R", true));
board.put("a1", PieceFactory.create("Q", true));
board.put("h8", PieceFactory.create("K", false));
board.put("e8", PieceFactory.create("R", false));
board.put("g8", PieceFactory.create("N", false));

const game = new Game(board);
console.log(game.play("e2", "d2")); // the rook protects the king from e8
console.log(game.play("a1", "f1")); // the own king is in the way
console.log(game.play("a1", "a8")); // a free way up the side
console.log(game.play("e8", "e2")); // black takes and says check
game.undo();
console.log(game.play("e8", "a8"));`, out: `your king would be in check
not possible
ok
check
ok` },
  how: [
    ['Ask how much is wanted', 'All of chess does not fit into 45 minutes. Offer: moves, turns and check first, and castling, en passant and draws if there is time.'],
    ['Who knows what?', 'The piece knows directions. The board knows who stands where. The game knows turns and history. If you keep these three apart, the rest is easy.'],
    ['Do not write six classes yet', 'Rook, bishop and queen slide until something is in the way. King and knight take one step. Only the pawn needs its own rules.'],
    ['Write targets()', 'It returns the squares a piece could reach. It ignores turns and check, because those are not its business.'],
    ['Check the king', 'Make the move, ask "can anyone of the other side reach my king?", and take it back if yes.'],
    ['Checkmate comes for free', 'If the player is in check and none of all their possible moves helps, it is mate. Not in check and no move: a draw.'],
  ],
  oops: [
    ['Piece.canMove() that also checks turns and check', 'Then each piece needs the whole game. Let it return its squares, and let the game decide.'],
    ['A class for each square with colour and position', 'A square is two numbers. The colour is only for drawing.'],
    ['Forgetting that a move can expose your own king', 'That is the test interviewers like most. Try the move and look.'],
  ],
  words: [
    ['Polymorphism', 'One call, targets(), and each kind of piece answers in its own way.'],
    ['Command pattern', 'A move saved so that it can be taken back.'],
    ['Checkmate', 'The king is in check and no move helps.'],
    ['Stalemate', 'No legal move, but also no check. The game is a draw.'],
    ['Castling, en passant, promotion', 'The three special rules that are left out at first.'],
  ],
  quiz: [
    ['Which three pieces can share one class?', ['Rook, bishop and queen', 'King, queen and pawn', 'Pawn, knight and rook'], 'They all slide. Only the directions differ.'],
    ['Who checks whose turn it is?', ['The game', 'The piece', 'The board'], 'It needs the whole picture, and only the game has it.'],
    ['How do you find checkmate?', ['In check, and no possible move ends it', 'The king has not moved for ten turns', 'The queen is lost'], 'Try all moves of this player. If one leaves the king safe, it is not mate.'],
  ],
  remember: ['Piece: directions. Board: places. Game: rules.', 'Same behaviour with other data is one class.', 'Try the move, look, take it back.'],
  questions: [
    ['How would you add castling?', 'As a special move in the game: king and rook have not moved, the squares between them are free, and the king is not attacked on the way. For "has not moved" look at the list of moves.'],
    ['How would you add a computer player?', 'A Player interface with choose(game). The person clicks, and the computer tries moves with undo and looks a few moves ahead. The game does not change.'],
    ['How do two people play over the internet?', 'The server holds the game and checks every move. Clients only send "e2 to e4" with the number of the move, so a repeated message does no harm. Never trust the client.'],
    ['How do you save a game?', 'Save the list of moves. From it you can build every position again, and it takes only some bytes.'],
  ],
  more: ['tic-tac-toe', 'strategy', 'command', 'clean-code'],
});
