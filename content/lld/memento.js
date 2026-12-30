lesson({
  id: 'memento', title: 'Memento', line: 'Save a snapshot so you can go back to it',
  idea: 'The object packs its own state into a sealed snapshot. Others can keep the snapshot, but only the object can read it and restore it.',
  stage: sketch({
    label: 'An editor saving snapshots that a history keeps for undo',
    map: ['user editor history'],
    boxes: { user: 'client:User', editor: ['state:Editor', 'Makes and reads its own snapshots.'], history: ['store:History', 'Keeps snapshots. Never looks inside.'] },
    wires: 'user-editor editor-history',
    flows: [
      { name: 'Undo', steps: [
        ['Type "Hello"', 'Before each change the editor saves a snapshot.', 'user>editor>history=snapshot 1', 'history ok 1 saved'],
        ['Type " world"', 'Another snapshot first, then the change.', 'user>editor>history=snapshot 2', 'editor ok Hello world'],
        ['Press undo', 'The history hands back the last snapshot.', 'history>editor=snapshot 2', 'editor ok Hello'],
        ['History stays blind', 'It only stores and returns. It cannot change the text.', 'editor>history=fine', 'history ok sealed'],
      ] },
    ],
  }),
  points: [
    ['Originator', 'The object whose state is saved. Only it builds and reads snapshots.'],
    ['Memento', 'The snapshot. Read only, and opaque to everyone else.'],
    ['Caretaker', 'Keeps snapshots, such as an undo stack, but never looks inside.'],
    ['Encapsulation kept', 'Undo works without making private fields public.'],
  ],
  use: ['Undo and redo', 'Rolling back a draft or a form to a saved point', 'Checkpoints in a long job or a game'],
  avoid: ['Huge state saved on every keypress, which eats memory', 'State with outside effects, such as a sent email, which a snapshot cannot undo'],
  say: 'Before each edit the editor gives the history a snapshot. Undo pops one and hands it back. The history can hold snapshots but cannot read or change them, so the editor keeps its fields private.',
  code: { title: 'Undo with sealed snapshots', text: `// A snapshot. Nobody but the editor reads it.
class Snapshot {
  readonly text: string;

  constructor(text: string) {
    this.text = text;
  }
}

// The object whose state we save.
class Editor {
  private text = "";

  // Type more text.
  type(more: string) {
    this.text += more;
  }

  // Pack the state.
  save() {
    return new Snapshot(this.text);
  }

  // Go back to a packed state.
  restore(s: Snapshot) {
    this.text = s.text;
  }

  // What the user sees.
  show() {
    return this.text;
  }
}

const editor = new Editor();
const history: Snapshot[] = [];

history.push(editor.save());
editor.type("Hello");
history.push(editor.save());
editor.type(" world");
console.log(editor.show());

editor.restore(history.pop()!);
console.log(editor.show());
editor.restore(history.pop()!);
console.log(JSON.stringify(editor.show()));`, out: `Hello world
Hello
""` },
  story: [
    ['🎮', 'A save point in a game', 'Before the boss fight you save.'],
    ['💀', 'You lose', 'You load the save and you are back at the door with full health.'],
    ['🔒', 'You cannot edit the file', 'The save is just a file you keep. Only the game knows what is inside.'],
  ],
  link: 'The game is the originator, the save file is the memento, and the menu that lists your saves is the caretaker.',
  why: 'Undo needs the old state. The easy way is to make every field public so another class can copy it, which breaks encapsulation and ties the history to the inner shape of the object. Memento lets the object pack its own state, so outsiders can hold it without knowing it.',
  how: [
    ['Add save()', 'The object returns a snapshot of its state.'],
    ['Add restore(snapshot)', 'The object sets its state from the snapshot.'],
    ['Keep snapshots outside', 'An undo stack, a list of drafts, a checkpoint table.'],
    ['Make snapshots read only', 'Nobody may change a saved past.'],
    ['Limit the history', 'Keep the last 50, or save only what changed.'],
  ],
  example: ['How much memory undo costs', ['A document of 200 KB.', 'A full snapshot on every save: 100 undo steps = 20 MB.', 'Saving only the change: 100 steps of about 50 bytes = 5 KB.', 'Large states often store the change, which is the command pattern.', 'Small states can just save the whole thing.']],
  real: [
    ['Editors', 'Undo history in text editors and design tools.'],
    ['Databases', 'Savepoints let a transaction roll back to a point in the middle.'],
    ['Long jobs', 'Checkpoints let a stream job restart from its last saved place.'],
  ],
  words: [
    ['Memento', 'A sealed snapshot of state.'],
    ['Originator', 'The object that makes and reads the snapshot.'],
    ['Caretaker', 'The object that keeps snapshots without opening them.'],
  ],
  oops: [
    ['The caretaker edits a snapshot', 'Then the past can change. Keep snapshots read only.'],
    ['Saving everything on every keypress', 'Memory grows fast. Limit the history or save changes.'],
  ],
  quiz: [
    ['Who can read a snapshot?', ['Only the object that made it', 'Anyone who holds it', 'The database'], 'That keeps the fields private.'],
    ['What is the history in this pattern?', ['The caretaker', 'The originator', 'The memento'], 'It keeps snapshots and never opens them.'],
    ['When does memento not help?', ['When the change has outside effects, like a sent email', 'When the state is small', 'When there is one user'], 'You cannot unsend with a snapshot.'],
  ],
  remember: ['The object packs its own state.', 'Others keep it but cannot read it.', 'Limit how much you keep.'],
  questions: [
    ['Memento or command for undo?', 'Memento saves the whole state before a change. Command saves the change and how to reverse it. Command uses less memory, memento is simpler.'],
    ['How do you keep undo memory small?', 'Cap the number of steps, save only changes, or save a full snapshot every few steps and changes in between.'],
  ],
  more: ['command', 'prototype', 'state', 'transactions'],
});
