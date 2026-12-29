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
    ['Slider, Stepper, Pawn', 'classes', ['directions'], ['targets(...)'], 'Rook, bishop and queen slide. King and knight take one step. The pawn is special.'],
    ['Board', 'class', ['squares: Map'], ['at(square)', 'move(from, to)', 'attacked(square, byWhite)'], 'move() returns a way to undo it.'],
    ['Game', 'class', ['board', 'whiteTurn', 'undo stack'], ['play(from, to)', 'undo()', 'inCheck()'], 'The rules that need the whole picture.'],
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
      ['Pieces that step', 'King and knight have a fixed list of steps. So six kinds of pieces become two classes and some lists.'],
      ['The board', 'It moves a piece and gives back a function that takes the move back. I need that to try a move.'],
      ['Is the king in check?', 'Find the king, then ask all pieces of the other side: can you reach this square?'],
      ['The rules of a turn', 'Your piece? A possible move? Then do it. If your own king is in check now, take it back. This way needs no special rules.'],
      ['Try it', 'The rook may not leave, because it protects the king. Then black takes a piece and says check, and we undo it.'],
    ],
    text: `//@ 1
// Problem: chess for two players
// Allow only legal moves, say when there is check, and take moves back.

//@ 2
type Square = [number, number]; // column and row, both from 0 to 7

// Is this square on the board?
const inside = ([c, r]: Square) => c >= 0 && c < 8 && r >= 0 && r < 8;
// [4, 1] becomes e2
const name = ([c, r]: Square) => 'abcdefgh'[c] + (r + 1);
// e2 becomes [4, 1]
const parse = (s: string): Square => ['abcdefgh'.indexOf(s[0]), Number(s[1]) - 1];

//@ 3
// Every piece can say which squares it could go to.
interface Piece { white: boolean; letter: string; targets(b: Board, from: Square): Square[] }

//@ 4
// Rook, bishop and queen: they go on until something is in the way.
class Slider implements Piece {
  constructor(public white: boolean, public letter: string, private dirs: Square[]) {}

  // Walk in each direction, square by square.
  targets(b: Board, [c, r]: Square) {
    const out: Square[] = [];
    for (const [dc, dr] of this.dirs) {
      for (let s: Square = [c + dc, r + dr]; inside(s); s = [s[0] + dc, s[1] + dr]) {
        const there = b.at(s);
        if (!there || there.white !== this.white) out.push(s); // empty, or a piece to take
        if (there) break;
      }
    }
    return out;
  }
}

//@ 5
// King and knight: a fixed list of steps, and nothing can be in the way.
class Stepper implements Piece {
  constructor(public white: boolean, public letter: string, private steps: Square[]) {}

  // Keep the steps that stay on the board and do not hit an own piece.
  targets(b: Board, [c, r]: Square) {
    return this.steps
      .map(([dc, dr]): Square => [c + dc, r + dr])
      .filter(s => inside(s) && b.at(s)?.white !== this.white);
  }
}

// The pieces are only different lists of directions.
const straight: Square[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const diagonal: Square[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const jumps: Square[] = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
// Make one piece. A bishop would be a Slider with diagonal.
const rook = (w: boolean) => new Slider(w, 'R', straight);
const queen = (w: boolean) => new Slider(w, 'Q', [...straight, ...diagonal]);
const king = (w: boolean) => new Stepper(w, 'K', [...straight, ...diagonal]);
const knight = (w: boolean) => new Stepper(w, 'N', jumps);

//@ 6
// Which piece stands where.
class Board {
  private squares = new Map<string, Piece>();

  // Place a piece. Returns the board, so calls can be put in a row.
  put(s: string, p: Piece) {
    this.squares.set(s, p);
    return this;
  }

  // The piece on a square, if there is one.
  at(s: Square) {
    return this.squares.get(name(s));
  }

  // Move a piece. Returns a function that takes the move back.
  move(from: Square, to: Square) {
    const piece = this.at(from)!, taken = this.at(to);
    this.squares.delete(name(from));
    this.squares.set(name(to), piece);
    return () => {
      this.squares.set(name(from), piece);
      if (taken) this.squares.set(name(to), taken);
      else this.squares.delete(name(to));
    };
  }
//@ 7

  // Can any piece of the other side reach the king?
  isInCheck(white: boolean) {
    const king = [...this.squares].find(([, p]) => p.letter === 'K' && p.white === white)![0];
    return [...this.squares].some(([s, p]) =>
      p.white !== white && p.targets(this, parse(s)).some(t => name(t) === king));
  }
//@ 6
}

//@ 1
// The rules: whose turn it is, and what is allowed.
class Game {
//@ 1-7

//@ 8
  private undos: (() => void)[] = [];
  whiteTurn = true;
  constructor(private board: Board) {}

  // Try the move. If the own king is in check afterwards, take it back.
  play(from: string, to: string) {
    const piece = this.board.at(parse(from));
    if (!piece || piece.white !== this.whiteTurn) return 'not your piece';
    if (!piece.targets(this.board, parse(from)).some(t => name(t) === to)) return 'not possible';
    const undo = this.board.move(parse(from), parse(to));
    if (this.board.isInCheck(this.whiteTurn)) {
      undo();
      return 'your king would be in check';
    }
    this.undos.push(undo);
    this.whiteTurn = !this.whiteTurn;
    return this.board.isInCheck(this.whiteTurn) ? 'check' : 'ok';
  }

  // Take back the last move.
  undo() {
    const u = this.undos.pop();
    if (!u) return;
    u();
    this.whiteTurn = !this.whiteTurn;
  }
//@ 1
}
//@ 9

const board = new Board()
  .put('e1', king(true)).put('e2', rook(true)).put('a1', queen(true))
  .put('e8', rook(false)).put('h8', king(false)).put('g8', knight(false));
const game = new Game(board);
console.log(game.play('e2', 'd2')); // the rook protects the king from e8
console.log(game.play('a1', 'f1')); // the own king is in the way
console.log(game.play('a1', 'a8')); // a free way up the side
console.log(game.play('e8', 'e2')); // black takes and says check
game.undo();
console.log(game.play('e8', 'a8'));`, out: `your king would be in check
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
