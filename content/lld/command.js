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
    ['run() and undo()', 'The command saves what it needs to go back, such as the deleted text.'],
    ['Who, what, when', 'The button does not know the work. The command does not know the button.'],
    ['Queues', 'A job in a queue is a command that will run somewhere else later.'],
    ['Macros', 'A list of commands is also a command.'],
  ],
  use: ['Undo and redo', 'Jobs that run later or are retried', 'A log of everything that was done', 'Buttons and shortcuts that share one action'],
  avoid: ['Undo by copying the whole document each time, if it is large', 'Commands for simple calls that nobody stores'],
  say: 'Each edit is a command with run and undo. The editor has two stacks: undo moves a command from one to the other, and any new command clears the redo stack.',
  code: { title: 'An editor with undo', text: `interface Command { run(): void; undo(): void; }

class Doc { text = ''; }
class Type implements Command {
  constructor(private doc: Doc, private s: string) {}
  run() { this.doc.text += this.s; }
  undo() { this.doc.text = this.doc.text.slice(0, -this.s.length); }
}
class Editor {
  private done: Command[] = [];
  private undone: Command[] = [];
  do(c: Command) { c.run(); this.done.push(c); this.undone = []; }
  undo() { const c = this.done.pop(); if (c) { c.undo(); this.undone.push(c); } }
  redo() { const c = this.undone.pop(); if (c) { c.run(); this.done.push(c); } }
}

const doc = new Doc(), editor = new Editor();
editor.do(new Type(doc, 'Hello'));
editor.do(new Type(doc, ' world'));
editor.undo(); console.log(doc.text);
editor.redo(); console.log(doc.text);`, out: `Hello
Hello world` },
  questions: [
    ['What if an action cannot be undone?', 'Save a copy of the old state before it (the memento pattern), do an opposite action, or ask for confirmation first.'],
    ['How do you limit the memory?', 'Keep the last 100 commands, or join small ones, such as single letters typed quickly.'],
  ],
  more: ['state', 'queues', 'chain'],
});
