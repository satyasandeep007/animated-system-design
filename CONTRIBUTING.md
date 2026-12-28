# Add or fix a case study

Plain HTML, CSS and JavaScript. No libraries and no build step.

```
index.html       the home page
shared/
  player.js      the animated diagram: boxes, wires, moving dots, steps
  page.js        tabs and every kind of block, built from the case data
  style.css
airbnb/
  index.html     loads the files, nothing else
  case.js        all the content
  hero.svg       the opening picture
check.mjs        finds broken diagrams before they are published
```

## Steps

1. Copy `airbnb/` to a new folder. Change the title, descriptions and links in `index.html`.
2. In `case.js`, start with the hard part. Finish this sentence first: "The one thing this system must never get wrong is ...".
3. Describe the diagram. `at` is the position on a wide screen and `tall` is the position on a phone.

   ```js
   nodes: {
     search: { name: 'Search', kind: 'service', at: [425, 232], tall: [330, 212], about: 'What it does and why.' },
   },
   edges: [{ a: 'gateway', b: 'search' }],
   ```

   `kind` is one of `client`, `edgebox`, `service`, `store`, `cache`, `queue`, `state`.
4. Write the flows. Each step moves a dot along `path`, and `set` changes boxes when it arrives.

   ```js
   { title: 'Try the cache first', say: 'One or two short sentences.',
     path: ['search', 'redis'], label: 'same search?',
     set: { redis: { note: 'not found' } } }
   ```

   `tone` can be `ok`, `wait`, `bad` or `down`. Use `moves` instead of `path` when several dots move together.
5. Fill the other tabs. The block types are listed at the top of `shared/page.js`.
6. Draw a `hero.svg` that tells the hard part as a small story without needing words.
7. Add a card for it on the home page and a row in the README table.

## Before you open a pull request

- Run `node check.mjs`. It also runs on every pull request.
- Play every flow to the end on a wide screen and on a phone-sized one.
- Turn on "reduce motion" in your system settings. Every step must still make sense.
- Say which numbers are assumptions. Do not present them as a company's real figures.
- Do not use company logos.
- Keep the words plain and the sentences short.
