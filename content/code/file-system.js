lesson({
  id: 'file-system', title: 'File system', line: 'Folders in folders, found by a path',
  idea: 'A tree of folders and files. A path is a list of names, and every command begins by walking down that list.',
  stage: sketch({
    label: 'A path being followed through a tree of folders',
    map: ['user fs path', '. root .', 'docs . pics', 'plan . cat'],
    tall: ['user . fs', '. path .', '. root .', 'docs . pics', 'plan . cat'],
    boxes: { user: 'client:You', fs: ['service:FileSystem', 'Takes a path, walks to the right place and does the work.'], path: ['cells:Path =', 'The names, cut at each slash.'], root: ['state:/', 'The root. Every path starts here.'], docs: ['state:docs/', 'A folder: a map from names to entries.'], pics: ['state:pics/', 'Another folder.'], plan: ['store:plan.txt', 'A file with text.'], cat: ['store:cat.jpg', 'A file with 20 bytes.'] },
    wires: 'user-fs fs-path fs-root root-docs root-pics docs-plan pics-cat',
    flows: [
      { name: 'Read a file', steps: [
        ['read("/docs/plan.txt")', 'Cut the path at the slashes.', 'user>fs>path=read', 'path = docs plan.txt'],
        ['Start at the root', 'Is there something called "docs"?', 'fs>root>docs=docs?', 'path = *docs plan.txt; docs ok found'],
        ['One level down', 'Is there something called "plan.txt"?', 'docs>plan=plan.txt?', 'path = docs *plan.txt; plan ok found'],
        ['Return the text', 'Two steps, however many files there are.', '', 'user ok has the text'],
      ] },
      { name: 'A wrong path', steps: [
        ['read("/docs/cat.jpg")', 'The cat is in another folder.', 'user>fs>path=read', 'path = docs cat.jpg'],
        ['docs is found', 'So far so good.', 'fs>root>docs=docs?', 'path = *docs cat.jpg; docs ok'],
        ['There is no cat in here', 'Say exactly which part was not found.', '!docs>plan=cat.jpg?', 'path = docs !cat.jpg; user bad not found'],
      ] },
      { name: 'Size of all', steps: [
        ['size("/")', 'The root asks its children, and they ask theirs.', 'fs>root>docs=size? | root>pics=size?', 'root wait adding'],
        ['Files know their size', 'This is the composite pattern.', 'docs>plan=size? | pics>cat=size?', 'plan ok 5; cat ok 20'],
        ['The numbers come back up', '5 + 20.', '', 'docs ok 5; pics ok 20; root ok 25'],
      ] },
    ],
  }),
  needs: ['Make folders, write and read files by path', 'List a folder in order of names', 'Size of a file or of a whole folder', 'Clear errors: not found, not a folder', 'Find files by a rule'],
  ask: ['Only absolute paths, or also ".." ?', 'Should missing folders be made on the way?', 'Do we need users and rights?', 'Is it all in memory, or on a disk?'],
  classes: [
    ['Entry', 'interface', ['name'], ['size()'], 'What files and folders have in common.'],
    ['FileNode', 'class', ['text'], ['size()'], 'A leaf.'],
    ['Directory', 'class', ['children: Map<name, Entry>'], ['size()'], 'A map, so finding a name takes one step.'],
    ['FileSystem', 'class', ['root'], ['mkdir, write, read', 'list, size, find'], 'The only class that knows about paths.'],
  ],
  why: [
    ['Composite', 'A folder and a file both answer size(), so adding up a tree needs no special cases.'],
    ['A map and not a list', 'A folder with 10,000 files still finds a name at once.'],
    ['One walk() for all', 'Cutting the path and going down is written once. mkdir, read and list all use it.'],
    ['Search takes a function', 'By name, by size, by both: find() gets a rule. That is a strategy.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'Folders hold files and other folders. That is a tree. I write down the calls I need before I think about classes.'],
      ['Files and folders', 'Both have a name and a size, so both follow one interface. The size of a folder is the sum of what is in it, however deep that goes.'],
      ['Plan the calls', 'Every call starts with a path. So the hard part is one thing only: walk along a path. I write that helper first.'],
      ['Walk along a path', 'Go down one folder at a time. If it is missing, make it or say so. If there is a file in the way, say that too.'],
      ['The parent folder', 'write and read need the folder and the last name. I put that into a second small helper.'],
      ['Folders and files', 'With the helpers, each call is only a few lines. The errors are clear, because they say which part was wrong.'],
      ['list and size', 'Folders get a slash at the end, so you can see what they are.'],
      ['find', 'The rule comes from outside, so I can search by name or by size. It hands out results one by one, so I can stop early.'],
      ['Try it', 'I also read a file that is not there and list a file as if it were a folder. Both must give a clear message.'],
    ],
    text: `//@ 1
// Problem: a file system in memory
// Make folders, write and read files, list a folder, get its size, and search.
// A path looks like /docs/old/plan.txt

//@ 2
// Files and folders look the same from outside.
interface Entry {
  name: string;
  size(): number;
}

// A file has text.
class FileNode implements Entry {
  name: string;
  text: string;

  constructor(name: string, text = "") {
    this.name = name;
    this.text = text;
  }

  // One letter counts as one byte.
  size() {
    return this.text.length;
  }
}

// A folder has entries, and those can be folders again.
class Directory implements Entry {
  name: string;
  children: Map<string, Entry>;

  constructor(name: string) {
    this.name = name;
    this.children = new Map();
  }

  // Ask each child. A folder asks its own children in turn.
  size() {
    let total = 0;
    for (const child of this.children.values()) {
      total += child.size();
    }
    return total;
  }
}

//@ 1
// The only class that people use.
class FileSystem {
//@ 1-2

//@ 3
  private root: Directory;

  constructor() {
    this.root = new Directory("");
  }

  // Make a folder, and the folders above it if they are missing.
//@ 6
  mkdir(path: string) {
    this.walk(this.split(path), true);
  }

//@ 3
  // Write a file. An old one with this name is replaced.
//@ 6
  write(path: string, text: string) {
    const { folder, name } = this.parent(path);

    if (folder.children.get(name) instanceof Directory) {
      throw new Error(\`\${path} is a folder\`);
    }

    folder.children.set(name, new FileNode(name, text));
  }

//@ 3
  // Read a file, or say that it is not there.
//@ 6
  read(path: string) {
    const { folder, name } = this.parent(path);
    const file = folder.children.get(name);

    if (!(file instanceof FileNode)) throw new Error(\`no such file: \${name}\`);
    return file.text;
  }

//@ 3
  // The names in a folder, in order. Folders end with a slash.
//@ 7
  list(path: string) {
    const folder = this.walk(this.split(path));
    const names: string[] = [];

    for (const child of folder.children.values()) {
      names.push(child instanceof Directory ? \`\${child.name}/\` : child.name);
    }

    return names.sort();
  }

  // The size of a folder with everything in it.
  size(path: string) {
    return this.walk(this.split(path)).size();
  }

//@ 3
  // Search the whole tree. The rule says which files we want.
//@ 8
  *find(rule: (file: FileNode) => boolean, folder = this.root, path = ""): Generator<string> {
    for (const child of folder.children.values()) {
      const childPath = \`\${path}/\${child.name}\`;

      if (child instanceof Directory) {
        yield* this.find(rule, child, childPath);
      } else if (rule(child as FileNode)) {
        yield childPath;
      }
    }
  }

//@ 5
  // Split a path into its folder and its last name.
  private parent(path: string) {
    const parts = this.split(path);
    const name = parts.pop();

    if (!name) throw new Error("a name is needed");
    return { folder: this.walk(parts), name };
  }

//@ 4
  // "/docs/old/" becomes ["docs", "old"]
  private split(path: string) {
    return path.split("/").filter(Boolean);
  }

  // Go down one folder at a time, from the root.
  private walk(parts: string[], create = false) {
    let current = this.root;

    for (const part of parts) {
      if (create && !current.children.has(part)) {
        current.children.set(part, new Directory(part));
      }

      const next = current.children.get(part);
      if (!next) throw new Error(\`not found: \${part}\`);
      if (!(next instanceof Directory)) throw new Error(\`not a folder: \${part}\`);

      current = next;
    }

    return current;
  }
//@ 1
}
//@ 9

const files = new FileSystem();

files.mkdir("/docs/old");
files.mkdir("/pics");
files.write("/docs/plan.txt", "hello");
files.write("/docs/old/plan.txt", "hi");
files.write("/pics/cat.jpg", "x".repeat(20));

console.log(files.list("/docs").join(" "), "|", files.read("/docs/plan.txt"));
console.log(files.size("/docs"), files.size("/"));

// Our rule: the name ends with .txt
const isText = (file: FileNode) => file.name.endsWith(".txt");
console.log([...files.find(isText)].join(" "));

try {
  files.read("/docs/cat.jpg");
} catch (err) {
  console.log((err as Error).message);
}

try {
  files.list("/docs/plan.txt");
} catch (err) {
  console.log((err as Error).message);
}`, out: `old/ plan.txt | hello
7 27
/docs/old/plan.txt /docs/plan.txt
no such file: cat.jpg
not a folder: plan.txt` },
  how: [
    ['Draw a small tree', 'Root, two folders, two files. Then follow /docs/plan.txt with your finger. You have just found the main method.'],
    ['See what is the same', 'Files and folders have a name and a size. Only folders have children. That is the composite pattern.'],
    ['Choose how to keep the children', 'A list means searching. A map from name to entry finds it at once and also stops two equal names.'],
    ['Write walk() first', 'Cut the path, start at the root, go down name by name. Every other method is short after that.'],
    ['Do the errors properly', 'Name not found, or a file in the middle of a path. Say which part was wrong.'],
    ['Extend it', 'Search by name or size: pass in a rule. Rights: check them in walk(), because everyone goes through it.'],
  ],
  oops: [
    ['Storing the full path in each file', 'Then renaming a folder means changing everything under it. Keep only the name, and the place gives the path.'],
    ['Cutting the path again in each method', 'One walk() for all. Otherwise "//" or a slash at the end works in one place and not in another.'],
    ['Moving a folder into itself', 'Before a move, check that the target is not inside the folder. Else that part of the tree is lost.'],
  ],
  words: [
    ['Composite pattern', 'A file and a directory can be used in the same way.'],
    ['Path traversal', 'Walking down the path part by part.'],
    ['Recursion', 'A method that calls itself, here for each directory inside.'],
    ['Generator', 'A function that gives out results one by one.'],
  ],
  quiz: [
    ['A folder is renamed. How many files must be changed?', ['None', 'All in it', 'Only the large ones'], 'Files know only their own name.'],
    ['Why a map for the children?', ['A name is found in one step', 'It is always sorted', 'It takes no memory'], 'With a list you would search through all names.'],
    ['Which pattern lets size() work on both files and folders?', ['Composite', 'Singleton', 'Observer'], 'A leaf answers itself, and a group asks its children.'],
  ],
  remember: ['A tree of maps.', 'One walk() that all commands use.', 'Files know their name and not their path.'],
  questions: [
    ['How do you make size() fast for huge folders?', 'Keep a sum in each folder and update all parents when a file changes. Reading is then one step, and writing costs as many steps as the folder is deep.'],
    ['How would you add ".." and relative paths?', 'Keep a current folder. While cutting the path, ".." removes the last name and "." does nothing. Then walk the clean list from the root.'],
    ['How would you add links?', 'A Link entry holds a path. walk() follows it, but counts how many it has followed and stops after about 40, or a circle would never end.'],
    ['How do several threads use it safely?', 'One read-write lock for the tree is a good start. For more speed lock per folder, always from the top down, so there is no deadlock.'],
  ],
  more: ['composite', 'iterator', 'strategy', 'object-storage'],
});
