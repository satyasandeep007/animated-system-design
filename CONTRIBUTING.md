# Add or improve a lesson

Every lesson is one file in `content/<track>/`. There is nothing to install. You need Node 24 or newer.

| Track | Folder | What a lesson has |
| --- | --- | --- |
| Guides | `content/guides` | Any blocks you like |
| HLD concepts | `content/concepts` | Story, diagram, how it works, an example with numbers, when to use it, what to say, quiz |
| HLD problems | `content/design` | One big whiteboard, scope, size, how it grows, architecture, hard part, APIs, data, failures, interview, quiz |
| LLD concepts | `content/lld` | The same as a concept, plus code that runs |
| LLD problems | `content/code` | Requirements, the thinking, classes, a full solution, follow-up questions, quiz |

## Steps

1. Copy a lesson from the same track that is close to yours.
2. Add its name to `course.mjs`, in the place where it should appear. Add it to `study` there too, so Puff can plan it: 1 is a must, 2 is good to know, 3 is for when there is time.
3. Write it, then run:

   ```bash
   node check.mjs
   node build.mjs
   ```

4. Look at it in a browser:

   ```bash
   python3 -m http.server
   ```

5. Commit your lesson together with the pages that `build.mjs` made. Keep commits small: one lesson or one fix each.

To fix a typo, edit the file in `content/`, run `node build.mjs` and commit. Do not edit the `index.html` files, `content/catalog.js` or `content/questions.js`.

## The teaching parts

A reader who has never heard of the topic should understand it from your page alone. The checker tells you if one of these is missing.

| Field | What to write | Used in |
| --- | --- | --- |
| `story` | Three pictures from everyday life: `[emoji, title, text]` | Concepts |
| `link` | One sentence that connects the story to the topic | Concepts |
| `why` | A few sentences: what goes wrong without it | Concepts |
| `how` | The steps, in order: `[title, text]` | All but guides |
| `example` | A small calculation or case with real values: `[title, [line, line, line]]` | Concepts |
| `real` | Where people meet it | Concepts |
| `words` | The usual names for the ideas, each explained in one line. They also go into the dictionary | All but guides |
| `oops` | What people often say, and what is better | All but guides |
| `quiz` | `[question, [right answer, wrong, wrong], why]`. The right one comes first, the page mixes them | All but guides |
| `remember` | Three short lines to take away | All but guides |

## How to describe a diagram

```js
stage: sketch({
  label: 'What the picture shows, for people who cannot see it',
  // Where each box goes. A dot is an empty place.
  map: ['user app cache', '. . db'],
  // For phones, at most 3 boxes next to each other. Leave it out and the map is turned by itself.
  tall: ['user . .', 'app . cache', '. db .'],
  // kind:Name, or [kind:Name, text shown when someone presses the box]
  boxes: { user: 'client:User', app: 'service:App', cache: 'cache:Redis', db: ['store:Database', 'The truth.'] },
  // Lines that are always visible. Start with ? for one that only shows when used.
  wires: 'user-app app-cache app-db',
  flows: [
    { name: 'A miss', steps: [
      // title, explanation, what moves, what changes
      ['Look in the cache', 'It is not there yet.', 'user>app>cache=product 7?', 'cache wait not found'],
      ['Ask the database', 'This is the slow trip.', 'app>db>app=20 ms', 'db ok found; cache -'],
    ] },
  ],
})
```

- **Kinds:** `client`, `edge`, `service`, `store`, `cache`, `queue`, `state`, `cells`.
- **What moves:** `a>b>c=label`. Use `|` for several at once, `!` in front for something wrong and `~` for something slow.
- **What changes:** `box ok a note`. The moods are `ok`, `wait`, `bad`, `down` (broken), `off` (not in use) and `-` for normal.
- **Tiles:** a `cells` box shows a row of values: `'cells:Queue = 1 2 3'`. Change them with `queue = 2 3`. In front of a value, `*` is lit, `!` is wrong, `~` is waiting and `_` is empty.

### Live traffic

"Follow a request" on every HLD problem is a live simulation. It uses the `flows` of the `system` diagram, so you write the steps as usual and get the traffic for free: each flow is one kind of request, and its dots never stop coming. The steps can still be read below the picture. Everywhere else, such as the hard part and the failures, the diagram plays step by step, because there the order is the lesson.

A flow can have three more fields:

- `often: 3` sends three times as many of these requests when everything is shown together.
- `skip: [[2, 5, .6, 'found']]` means: after step 2, 60% of the requests go straight to step 5, and the box says "found". Use it for a cache.
- `colour: 'green'` picks one of `blue`, `wait` (amber), `violet`, `green` or `rose`.

A step that ends in a database sends its answer back by itself when the next step starts at the service that asked.

## The big whiteboard

Every HLD problem has one. Scope, APIs, tables and the rest come from the lesson, so you only describe the picture in the middle and one line about the load.

```js
board: {
  load: 'About 35 new links and 3,500 redirects a second at the busiest time.',
  // 5 places in each row. Repeat an id to make its box wider or taller. A dot is an empty place.
  map: ['people gate links links note', '. gate cache clicks .'],
  // Coloured areas: [green, blue, amber, violet or rose, the boxes inside]
  zones: { 'Finding a link': ['green', 'links cache'] },
  // [kind:Name, technology, why it is there]
  boxes: { people: ['client:People', 'Browser', 'Click on a link'], gate: ['edge:Gateway', 'Login, limits', 'One way in'] },
  // Yellow notes: [title, text]
  notes: { note: ['302, not 301', 'So we can still count clicks.'] },
  // a>b=label. Nothing in front: a write. ~ is a read. . happens later and nobody waits.
  lines: ['people>gate=click', '~gate>links=code', '.links>clicks=count'],
  // The order in which you draw it, what you say, and the boxes that appear
  draw: [['The main path', 'I start with the click.', 'people gate links note']],
}
```

Keep it short: names up to 21 letters, technology up to 26, two lines of text in a normal box, and about 11 letters on a line between two neighbours. `node check.mjs` tells you what does not fit.

## Code samples

If a sample has an `out`, the checker runs it and compares what it prints. Please add one whenever the code can run by itself.

Every class and function needs a one-line comment that says what it is for or why it is there. Short ones right below each other can share one.

### Live coding

An LLD problem also shows how its solution is written, step by step. You write the finished code once and mark when each part appears:

```js
code: {
  // [title, what you think at this moment]
  steps: [
    ['Write the problem down', 'I repeat the question in my own words and start with an empty class.'],
    ['Save a value', 'A map finds a key at once, so I start with that.'],
  ],
  text: `//@ 1
// Problem: a small cache
class Cache {
//@ 1-1

//@ 2
  private map = new Map<string, string>();

  // Save a value.
  put(key: string, value: string) {
    this.map.set(key, value);
  }
//@ 1
}`,
  out: 'What the last step prints',
}
```

- `//@ 2` means: the lines below are written in step 2 and stay.
- `//@ 1-1` means: the lines below are only there in step 1. Use it for an empty class or a plan that is replaced later.
- Start with the problem as a comment, then the plan, then one piece at a time. The last step tries it out.
- The checker reads the code after every step, so each one must be valid in both languages.

## Code samples: JavaScript and TypeScript

Every runnable sample has a JS and TS switch, and it opens on JavaScript. You write only the TypeScript. `javascript.mjs` takes the types out and `build.mjs` saves the result as `js.js` next to the page. Do not edit that file.

- `//@ ts` means: the lines below are only there in TypeScript. `//@ js` means: only in JavaScript. `//@ all` ends it. With a step it is `//@ 2 js`.
- Use them where the types carry the idea. An interface has no JavaScript version, so add a `//@ js` comment that says the same in words.
- `also: { title, lead, name, text, out }` adds a second solution to the Code tab of an LLD problem, for example a linked list written by hand.
- `check.mjs` runs both versions. Both must print exactly what `out` says.

All samples share one style:

- One class with one job. Every field is set in the constructor. No shortcuts such as `constructor(private size: number)`, and no enums.
- Leave early when something is wrong: `if (!this.cache.has(key)) return undefined;`
- Small helper methods with a clear name, such as `deleteOldest`. One statement per line, and an empty line between thoughts.
- Full names and not single letters. States are words in capitals, such as `"PENDING"`, with a table of allowed transitions.
- Double quotes, semicolons and template strings. A short comment above each class and method.
- A small example with `console.log` at the end.

## Before you open a pull request

- `node check.mjs` and `node build.mjs --check` pass. They also run on every pull request.
- Play every flow on a wide screen and on a phone-sized one.
- Say which numbers are assumptions. Do not present them as a company's real figures.
- Do not use company logos or copy text from books and paid courses.
- Use plain words and short sentences, and no long dashes.
