lesson({
  id: 'composite', title: 'Composite', line: 'A box full of things is also a thing',
  idea: 'One thing and a group of things have the same interface. So you can treat a whole tree like a single item.',
  stage: sketch({
    label: 'A folder with files and another folder in it',
    map: ['. root .', 'notes photos .', '. sun sea'],
    tall: ['. root .', 'notes . photos', '. sun sea'],
    boxes: { root: ['service:Folder home', 'Holds files and other folders.'], notes: ['store:notes.txt', 'A file of 2 KB. It holds nothing.'], photos: ['service:Folder photos', 'A folder in a folder.'], sun: ['store:sun.jpg', 'A file of 30 KB.'], sea: ['store:sea.jpg', 'A file of 50 KB.'] },
    wires: 'root-notes root-photos photos-sun photos-sea',
    flows: [
      { name: 'How big is it?', steps: [
        ['Ask the top folder: size()', 'It does not know, so it asks what is inside.', 'root>notes=size()? | root>photos=size()?', 'root wait adding'],
        ['A file knows it', 'It simply answers.', 'notes>root=2', 'notes ok 2'],
        ['A folder asks again', 'It does the same as the folder above.', 'photos>sun=size()? | photos>sea=size()?', 'photos wait adding'],
        ['Two files answer', '30 and 50.', 'sun>photos=30 | sea>photos=50', 'sun ok 30; sea ok 50; photos ok 80'],
        ['Add it up', '2 + 80. Nobody asked "are you a file or a folder?"', 'photos>root=80', 'root ok 82'],
      ] },
      { name: 'Delete a folder', steps: [
        ['Call delete() on photos', 'The caller makes one call.', '!root>photos=delete()', 'photos wait deleting'],
        ['It passes the call on', 'Every child does the same.', '!photos>sun=delete() | !photos>sea=delete()', 'sun - gone; sea - gone'],
        ['Then it goes itself', 'A tree of a thousand files works in just the same way.', '', 'photos - gone; root ok 2 left'],
      ] },
    ],
  }),
  points: [
    ['Leaf and group', 'A leaf does the work itself. A group asks its children and joins the answers.'],
    ['Same interface', 'The caller never needs instanceof.'],
    ['A tree by nature', 'Folders, menus, companies, screens, shapes in a drawing.'],
    ['Watch for circles', 'A folder inside itself would go on for ever. Check when you add.'],
  ],
  use: ['Things that contain things of the same kind', 'Prices of bundles that contain bundles', 'Rules such as "all of" and "any of"'],
  avoid: ['Data without a real tree', 'Putting add() on leaves, where it can only fail'],
  say: 'File and Folder both have size(). A folder adds up the sizes of its children and does not care what they are. So the code for one file also works for a whole tree. add() exists only on Folder, because a file cannot hold anything.',
  code: { title: 'Files and folders', text: `//@ ts
// A file and a folder can do the same things.
interface Entry {
  name: string;
  size(): number;
  print(level?: number): void;
}

//@ js
// A file and a folder can do the same things: both have name, size() and print().

//@ all
// A leaf: it has no children.
class FileEntry implements Entry {
  name: string;
  private kb: number;

  constructor(name: string, kb: number) {
    this.name = name;
    this.kb = kb;
  }

  // A file knows its own size.
  size() {
    return this.kb;
  }

  // One line, moved to the right by its depth.
  print(level = 0) {
    console.log(\`\${"  ".repeat(level)}\${this.name} \${this.kb}\`);
  }
}

// A branch: it holds files and other folders.
class Folder implements Entry {
  name: string;
  private children: Entry[];

  constructor(name: string) {
    this.name = name;
    this.children = [];
  }

  // Put a file or a folder in here.
  add(entry: Entry) {
    this.children.push(entry);
  }

  // Add up the children. A folder asks its own children.
  size() {
    let total = 0;
    for (const child of this.children) {
      total += child.size();
    }
    return total;
  }

  // Print this folder, then everything in it one step deeper.
  print(level = 0) {
    console.log(\`\${"  ".repeat(level)}\${this.name}/ \${this.size()}\`);

    for (const child of this.children) {
      child.print(level + 1);
    }
  }
}

const photos = new Folder("photos");
photos.add(new FileEntry("sun.jpg", 30));
photos.add(new FileEntry("sea.jpg", 50));

const home = new Folder("home");
home.add(new FileEntry("notes.txt", 2));
home.add(photos);

home.print();`, out: `home/ 82
  notes.txt 2
  photos/ 80
    sun.jpg 30
    sea.jpg 50` },
  story: [
    ['📦', 'Moving house', 'You want to know how heavy a box is. In it are books and another box.'],
    ['📦📦', 'The inner box', 'How heavy is that one? Open it and add up what is inside. The same question again.'],
    ['⚖️', 'Until only things are left', 'A book has a weight, and that is the end. Then the numbers come back up.'],
  ],
  link: 'Books are leaves, boxes are composites, and "how heavy?" is the shared method.',
  why: 'Many things in life are trees. Without this pattern your code asks everywhere "is it a file or a folder?" and has two ways to handle it. Each new kind means more ifs. If both answer the same questions, the code that uses them gets very short.',
  how: [
    ['Write the shared questions', 'interface Entry { size(), print() }. Only what makes sense for both.'],
    ['The leaf answers', 'size() returns its own number.'],
    ['The group asks its children', 'size() adds up child.size(). The children may be groups again.'],
    ['add() only for groups', 'So nobody can put something into a file.'],
    ['Think about large trees', 'Computing the size of a million files each time is slow. Remember it and update the parents on a change.'],
  ],
  example: ['A gift basket', ['Basket: tea 300, cup 900, and a sweets box.', 'Sweets box: chocolate 250, biscuits 150, minus 10%: 360.', 'Basket: 300 + 900 + 360 = 1,560.', 'price() was called on one object. The caller does not know that there was a box in the box.']],
  real: [
    ['The web page itself', 'Each element holds elements. Remove one and all inside goes too.'],
    ['Drawing programs', 'Group shapes, then move the group like one shape.'],
    ['Search filters', 'AND and OR are groups, and a single condition is a leaf.'],
  ],
  words: [
    ['Leaf', 'An item without children.'],
    ['Composite', 'An item with children that are treated in the same way.'],
    ['Recursion', 'Something that uses itself for a smaller part of the same question.'],
  ],
  oops: [
    ['if (x instanceof Folder) in the caller', 'Then the pattern is lost. Move the difference into the classes.'],
    ['Forgetting circles', 'Before add() check that the folder is not inside the one you add.'],
  ],
  quiz: [
    ['What does size() of a folder do?', ['It adds up size() of its children', 'It returns a saved 0', 'It asks the disk'], 'And children that are folders do the same.'],
    ['Why should add() not be in the shared interface?', ['A file cannot hold anything', 'It would be slow', 'Interfaces cannot have it'], 'It would be a promise that a leaf cannot keep. That is Liskov again.'],
    ['Which of these is a good fit?', ['Menus with sub-menus', 'A list of numbers', 'One login form'], 'Things that contain things of their own kind.'],
  ],
  remember: ['One and many share an interface.', 'Leaves answer, groups ask their children.', 'The caller never asks which it is.'],
  questions: [
    ['How is it different from decorator?', 'Both hold objects with the same interface. A decorator has exactly one inside and adds something. A composite has many and joins their answers.'],
    ['How do you walk through the tree without recursion?', 'With your own stack: take one, handle it, push its children. That also avoids a stack overflow in very deep trees.'],
    ['How do you make size() fast?', 'Keep the sum in each folder. When a file changes by some amount, add that amount to all folders above it. Reading is then one step.'],
  ],
  more: ['file-system', 'decorator', 'iterator', 'liskov'],
});
