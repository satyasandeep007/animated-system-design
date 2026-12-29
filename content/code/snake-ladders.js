lesson({
  id: 'snake-ladders', title: 'Snake and ladder', line: 'Snakes and ladders are the same thing: a jump',
  idea: 'Look for the simplest model. Both only move you from one cell to another, so one map covers them.',
  stage: sketch({
    label: 'Two players, a dice and jumps on a board',
    map: ['asha game dice', 'ben jumps board'],
    boxes: { asha: 'client:Asha', ben: 'client:Ben', game: ['service:Game', 'Knows the turn order and the rules.'], dice: ['state:Dice', 'Passed in, so a test can decide what it shows.'], jumps: ['cells:Jumps = 3>22 17>4', '3 to 22 is a ladder, 17 to 4 is a snake.'], board: ['cells:Positions = A:0 B:0', 'Where everybody is.'] },
    wires: 'asha-game ben-game game-dice game-jumps game-board',
    flows: [{ name: 'Play', steps: [
      ['Asha rolls 3', 'From 0 to 3.', 'asha>game>dice=roll', 'dice ok 3; board = *A:3 B:0'],
      ['Is there a jump at 3?', 'Yes, to 22. It is a ladder, but the code does not need to know that.', 'game>jumps=3?', 'jumps = *3>22 17>4; board = *A:22 B:0'],
      ['Ben rolls 5', 'No jump at 5.', 'ben>game>dice=roll', 'dice ok 5; jumps = 3>22 17>4; board = A:22 *B:5'],
      ['Much later, Asha is at 97', 'She needs exactly 3 to finish on 100.', '', 'board = A:97 B:60; dice -'],
      ['She rolls 5', 'Too much, so she stays. Ask about this rule before you code it.', '~asha>game>dice=roll', 'dice wait 5; board = ~A:97 B:60'],
      ['Later she rolls 3', '100. She wins.', 'asha>game>dice=roll', 'dice ok 3; board = *A:100 B:60; asha ok winner'],
    ] }],
  }),
  needs: ['A board of 100 cells with snakes and ladders', 'Two or more players take turns', 'The first to reach exactly 100 wins', 'The setup is checked before the game starts'],
  ask: ['Must the last roll be exact?', 'Does a six give another turn?', 'Can two players share a cell?', 'One dice or two?'],
  classes: [
    ['Board', 'class', ['size', 'jumps: Map<from, to>'], ['land(cell)'], 'Checks at creation that no jump starts at the end or where another one ends.'],
    ['Dice', 'type', [], ['() => number'], 'A function. The real one is random, the one in a test is not.'],
    ['Game', 'class', ['board, players, dice', 'positions: Map', 'turn, winner'], ['playTurn()'], ''],
  ],
  why: [
    ['One Jump, not two classes', 'A Snake class and a Ladder class would have the same field and the same behaviour.'],
    ['Dice from outside', 'Random things are hard to test. Injected, a whole game can be played in a test with known rolls.'],
    ['The board checks itself', 'A wrong setup fails at the start with a clear message, not in the middle of a game.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'I write the rules I know and ask about the open one: what happens if the dice takes you past the end? We agree that you stay.'],
      ['Two classes', 'The board knows the cells. The game knows the players. I keep them apart, so I can test each one alone.'],
      ['Snakes are ladders', 'A snake and a ladder do the same thing: you land here, you go there. So one map from cell to cell is enough for both.'],
      ['A dice I can control', 'If the game rolls by itself, I cannot test it. So the dice is a function that comes from outside.'],
      ['Players and turns', 'Every player starts at 0. A number says whose turn it is.'],
      ['One turn', 'Roll, move, maybe jump, maybe win, next player. I write it in that order.'],
      ['Try it', 'I give the dice a fixed list of rolls. So I know the result before I run it.'],
    ],
    text: `//@ 1
// Problem: snake and ladder
// Players take turns with a dice. Ladders take you up, snakes take you down.
// The first one exactly on the last cell wins. A roll that goes too far does not count.

//@ 2
// The cells. Snakes and ladders are the same thing: land here, go there.
class Board {
//@ 3
  size: number;
  private jumps: Map<number, number>;

  constructor(size: number, jumps: Map<number, number>) {
    this.size = size;
    this.jumps = jumps;
    this.checkJumps();
  }

  // Where you really end up after landing on a cell.
  land(cell: number) {
    return this.jumps.get(cell) ?? cell;
  }

  // Check the jumps once, at the start, so that the game can trust them.
  private checkJumps() {
    for (const [from, to] of this.jumps) {
      if (from <= 0 || from >= this.size || to <= 0 || to > this.size) {
        throw new Error("Jump outside the board");
      }
      if (this.jumps.has(to)) {
        throw new Error(\`Jump \${from} ends where another starts\`);
      }
    }
  }
//@ 2
}

//@ 4 ts
// The dice comes from outside, so a test can decide the rolls.
type Dice = () => number;

//@ 4 js
// The dice is a function that returns a number. It comes from outside,
// so a test can decide the rolls: const dice = () => 6;

//@ 1-1
class Game {

}
//@ 2
// The players, whose turn it is, and who has won.
class Game {
//@ 5
  private board: Board;
  private players: string[];
  private dice: Dice;
  private positions: Map<string, number>;
  private turn: number;
  winner: string | null;

  constructor(board: Board, players: string[], dice: Dice) {
    this.board = board;
    this.players = players;
    this.dice = dice;
    this.positions = new Map();
    this.turn = 0;
    this.winner = null;

    // Everyone starts in front of the first cell
    for (const player of players) {
      this.positions.set(player, 0);
    }
  }

//@ 2
  // One player rolls, moves, and maybe jumps or wins.
//@ 6
  playTurn() {
    if (this.winner) throw new Error("The game is over");

    const player = this.players[this.turn];
    const from = this.positions.get(player)!;
    const roll = this.dice();
    const to = this.move(from, roll);

    this.positions.set(player, to);
    if (to === this.board.size) this.winner = player;
    this.nextPlayer();

    return \`\${player} rolls \${roll}: \${from} to \${to}\`;
  }

  // Too far: stay where you are.
  private move(from: number, roll: number) {
    const target = from + roll;
    if (target > this.board.size) return from;
    return this.board.land(target);
  }

  // After the last player comes the first one again.
  private nextPlayer() {
    this.turn = (this.turn + 1) % this.players.length;
  }
//@ 2
}
//@ 7

const jumps = new Map([[3, 22], [17, 4], [11, 26]]);
const board = new Board(30, jumps);

const rolls = [3, 5, 6, 1, 2];
const game = new Game(board, ["Asha", "Ben"], () => rolls.shift()!);

while (!game.winner && rolls.length) {
  console.log(game.playTurn());
}

console.log("winner:", game.winner ?? "nobody yet");`, out: `Asha rolls 3: 0 to 22
Ben rolls 5: 0 to 5
Asha rolls 6: 22 to 28
Ben rolls 1: 5 to 6
Asha rolls 2: 28 to 30
winner: Asha` },
  how: [
    ['Say the rules in short sentences', 'Roll, move, follow a snake or a ladder, next player. Ask about 100: must the roll be exact?'],
    ['Find what is the same', 'A snake takes you from 62 to 19. A ladder takes you from 4 to 14. Both are "from, to". So one Jump is enough.'],
    ['Split board, dice and game', 'The board knows the cells. The dice gives a number. The game knows the players and the turn.'],
    ['Write one turn', 'roll, new = old + roll, too far? stay. Otherwise land(new), save it, won? If not, next player.'],
    ['Make it testable', 'Hand in the dice as a function. A test uses the rolls 4, 6, 1 and knows exactly what must happen.'],
  ],
  oops: [
    ['class Snake and class Ladder', 'They would have the same field and the same behaviour. Use one Jump and look at which number is larger.'],
    ['Math.random() inside the game', 'Then you cannot test it. Hand the dice in from outside.'],
    ['No check of the board', 'A jump from 10 to 20 and one from 20 to 10 would go round for ever. Check at the start.'],
  ],
  words: [
    ['Dependency injection', 'The dice is handed in from outside, so a test can choose the numbers.'],
    ['Single responsibility', 'The board knows the jumps, the dice the numbers, the game the turns.'],
    ['Entity', 'A thing from the problem that becomes a class, such as player or board.'],
  ],
  quiz: [
    ['A player is on 97 and rolls a 5. The roll must be exact. What happens?', ['They stay on 97', 'They win', 'They go to 98'], '97 + 5 = 102 is beyond 100.'],
    ['Why hand in the dice?', ['So a test can choose the rolls', 'To save memory', 'To make it more random'], 'The same reason as with clocks: control what is random.'],
    ['When should a wrong board be found?', ['When it is created', 'When a player lands there', 'At the end of the game'], 'Early and with a clear message.'],
  ],
  remember: ['Same data and same behaviour means one class.', 'Hand in everything random.', 'Check the setup before the game starts.'],
  questions: [
    ['How do you add "a six gives another turn"?', 'The rule for who is next becomes its own small function. If you expect many such rules, make it a strategy.'],
    ['Can the board loop for ever?', 'Not here. A jump may not end where another one starts, so there is at most one jump per turn.'],
  ],
  more: ['tic-tac-toe', 'dependency-inversion', 'lld-interview'],
});
