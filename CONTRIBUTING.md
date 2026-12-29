# Add or improve a lesson

Every lesson is one file in `content/<track>/`. There is nothing to install. You need Node 24 or newer.

| Track | Folder | What a lesson has |
| --- | --- | --- |
| Guides | `content/guides` | Any blocks you like |
| HLD concepts | `content/concepts` | Story, diagram, how it works, an example with numbers, when to use it, what to say, quiz |
| HLD problems | `content/design` | Scope, size, how it grows, architecture, hard part, APIs, data, failures, interview, quiz |
| LLD concepts | `content/lld` | The same as a concept, plus code that runs |
| LLD problems | `content/code` | Requirements, the thinking, classes, a full solution, follow-up questions, quiz |

## Steps

1. Copy a lesson from the same track that is close to yours.
2. Add its name to `course.mjs`, in the place where it should appear.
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
| `words` | New words, each explained in one line. They also go into the dictionary | Concepts |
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

## Code samples

If a sample has an `out`, the checker runs it and compares what it prints. Please add one whenever the code can run by itself.

## Before you open a pull request

- `node check.mjs` and `node build.mjs --check` pass. They also run on every pull request.
- Play every flow on a wide screen and on a phone-sized one.
- Say which numbers are assumptions. Do not present them as a company's real figures.
- Do not use company logos or copy text from books and paid courses.
- Use plain words and short sentences, and no long dashes.
