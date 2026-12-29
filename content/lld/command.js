lesson({
  id: 'command', title: 'Command', line: 'Turn an action into an object, so you can undo it',
  idea: 'An action that is an object can be stored, repeated, queued, sent and undone.',
  stage: sketch({
    label: 'A text editor with undo and redo lists',
    map: ['user editor done', '. text undone'],
    boxes: { user: 'client:Writer', editor: ['service:Editor', 'Runs commands and remembers them.'], done: ['cells:Done =', 'What has been done, newest at the end.'], undone: ['cells:Undone =', 'What was undone and can be done again.'], text: ['cells:Text =', 'The document.'] },
    wires: 'user-editor editor-done editor-undone editor-text',
    flows: [
      { name: 'Undo and redo', steps: [
        ['Type A', 'The command is run and then remembered.', 'user>editor>text=type A | user>editor>done=type A', 'text = A; done = +A'],
        ['Type B', 'Each command knows how to take itself back.', 'user>editor>text=type B | user>editor>done=type B', 'text = A B; done = +A +B'],
        ['Undo', 'Take the last command and call undo() on it.', '~user>editor>text=undo B', 'text = A; done = +A; undone = +B'],
        ['Redo', 'Run it again.', 'user>editor>text=redo B', 'text = A B; done = +A +B; undone ='],
        ['Undo, then type C', 'A new action clears the redo list, because that future no longer exists.', 'user>editor>text=undo, type C', 'text = A *C; done = +A +C; undone ='],
      ] },
    ],
  }),
  points: [
    ['execute() and undo()', 'The command saves what it needs to go back, such as the deleted text.'],
    ['Who, what, when', 'The button does not know the work. The command does not know the button.'],
    ['Queues', 'A job in a queue is a command that will run somewhere else later.'],
    ['Macros', 'A list of commands is also a command.'],
  ],
  use: ['Undo and redo', 'Jobs that run later or are retried', 'A log of everything that was done', 'Buttons and shortcuts that share one action'],
  avoid: ['Undo by copying the whole document each time, if it is large', 'Commands for simple calls that nobody stores'],
  say: 'Each edit is a command with execute and undo. The editor has two stacks: undo moves a command from one to the other, and any new command clears the redo stack.',
  code: { title: 'An editor with undo', text: `//@ ts
// Every action knows how to do itself and how to undo itself.
interface Command {
  execute(): void;
  undo(): void;
}

//@ js
// Every command has execute() and undo(): it can do itself and take itself back.

//@ all
// The text we work on.
class TextDocument {
  text: string;

  constructor() {
    this.text = "";
  }
}

// Typing some letters, as an object we can keep.
class InsertText implements Command {
  private doc: TextDocument;
  private letters: string;

  constructor(doc: TextDocument, letters: string) {
    this.doc = doc;
    this.letters = letters;
  }

  // Add the letters.
  execute() {
    this.doc.text += this.letters;
  }

  // Take exactly these letters away again.
  undo() {
    this.doc.text = this.doc.text.slice(0, -this.letters.length);
  }
}

// Remembers what was done, so it can go back and forward.
class Editor {
  private undoStack: Command[];
  private redoStack: Command[];

  constructor() {
    this.undoStack = [];
    this.redoStack = [];
  }

  // A new action makes the old redo list useless.
  execute(command: Command) {
    command.execute();
    this.undoStack.push(command);
    this.redoStack = [];
  }

  // Take back the last action and keep it for redo.
  undo() {
    const command = this.undoStack.pop();
    if (!command) return;

    command.undo();
    this.redoStack.push(command);
  }

  // Do the last undone action again.
  redo() {
    const command = this.redoStack.pop();
    if (!command) return;

    command.execute();
    this.undoStack.push(command);
  }
}

const doc = new TextDocument();
const editor = new Editor();

editor.execute(new InsertText(doc, "Hello"));
editor.execute(new InsertText(doc, " world"));

editor.undo();
console.log(doc.text);

editor.redo();
console.log(doc.text);`, out: `Hello
Hello world` },
  story: [
    ['📝', 'A note for the kitchen', 'The waiter does not cook. He writes "two soups, table 4" and puts the note on the rail.'],
    ['📌📌📌', 'Notes can wait', 'They hang in a row, are done one by one, and can be counted in the evening.'],
    ['↩️', 'Take it back', '"Table 4 changed their mind." The note says what was ordered, so it can be undone.'],
  ],
  link: 'The note is a command object, the waiter is the invoker and the cook is the receiver.',
  why: 'A normal method call happens and is gone. You cannot store it, put it in a queue or take it back. If you turn "do this" into an object, you can keep it, send it, repeat it and undo it. That is how the undo button in every editor works.',
  how: [
    ['One interface', 'Command { do(), undo() }.'],
    ['Each action is a class', 'AddText knows the text and the place. do() inserts it, undo() removes it.'],
    ['A history keeps them', 'run(cmd): do it and put it on the "done" stack.'],
    ['Undo', 'Take the last from "done", call undo(), put it on the "undone" stack.'],
    ['Redo', 'Take the last from "undone", do it again and put it back on "done". A new action empties "undone".'],
  ],
  example: ['Typing with undo', ['Type "Hi": done = [Hi]. Type " Bob": done = [Hi, Bob]. Text: "Hi Bob".', 'Undo: done = [Hi], undone = [Bob]. Text: "Hi".', 'Redo: "Hi Bob" again.', 'Undo, then type " Asha": undone is emptied.', 'Redo now does nothing, because the old future is gone.']],
  real: [
    ['Editors', 'Undo and redo in text, pictures and drawings.'],
    ['Job queues', 'A message such as "resize picture 7" is a command that travels.'],
    ['Database migrations', 'Each has an up and a down.'],
  ],
  words: [
    ['Invoker', 'The one who starts the command, such as a button.'],
    ['Receiver', 'The one who does the real work.'],
    ['Macro', 'Several commands packed into one.'],
  ],
  oops: [
    ['Undo that computes instead of remembering', 'After "delete", the old text must be kept in the command, or it cannot come back.'],
    ['Undo for things outside your program', 'A sent mail cannot be undone. Many apps wait a few seconds before they really send.'],
  ],
  quiz: [
    ['What must DeleteText remember for its undo?', ['The deleted text and its place', 'Only the length', 'Nothing'], 'Otherwise the text is lost.'],
    ['You undo twice and then type something new. What happens to redo?', ['It is emptied', 'It still works', 'It undoes the new text'], 'The old steps no longer fit the new text.'],
    ['Why can a command be put into a queue?', ['It is an object with all the data it needs', 'It is a very fast call', 'It has no data'], 'It can be saved, sent and done later by someone else.'],
  ],
  remember: ['Turn an action into an object.', 'Then you can store, queue, repeat and undo it.', 'Two stacks make undo and redo.'],
  questions: [
    ['What if an action cannot be undone?', 'Save a copy of the old state before it (the memento pattern), do an opposite action, or ask for confirmation first.'],
    ['How do you limit the memory?', 'Keep the last 100 commands, or join small ones, such as single letters typed quickly.'],
  ],
  more: ['state', 'queues', 'chain'],
});
