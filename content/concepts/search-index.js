lesson({
  id: 'search-index', title: 'Search index', line: 'Find documents by the words inside them',
  idea: 'Turn the data around. Instead of "this page has these words", store "this word is on these pages".',
  stage: sketch({
    label: 'Documents flowing into an inverted index, and a search reading it',
    map: ['db queue indexer', 'user search red', '. . shoes'],
    tall: ['db queue indexer', 'user . search', 'red . shoes'],
    boxes: { db: ['store:Products in SQL', 'The truth. The search index can always be rebuilt from it.'], queue: 'queue:Changes', indexer: ['service:Indexer', 'Splits text into words, makes them lower case, removes endings, then updates the lists.'], user: 'client:Shopper', search: ['service:Search', 'Finds the list for each word, combines them and puts the best first.'], red: 'cells:red = 1 4 7', shoes: 'cells:shoe = 2 4 7' },
    wires: 'db-queue queue-indexer user-search search-red search-shoes ?indexer-red ?indexer-shoes',
    flows: [
      { name: 'Search', steps: [
        ['"Red shoes"', 'The same clean-up runs on the question: "red" and "shoe".', 'user>search=Red shoes', 'search wait red + shoe'],
        ['Open two lists', 'Each word points straight to the products that contain it.', 'search>red | search>shoes', 'red = 1 *4 *7; shoes = 2 *4 *7'],
        ['Keep what is in both', 'Products 4 and 7 match both words.', 'red>search=4, 7 | shoes>search=4, 7', 'search ok 4 and 7'],
        ['Put the best first', 'Rare words count more, and a match in the title beats one deep in the text. Then add sales and stock.', 'search>user=7, 4', 'user ok 7 then 4'],
      ] },
      { name: 'A new product', steps: [
        ['Save it in SQL', 'Product 9: "Red running shoe".', '', 'db ok product 9'],
        ['The change travels', 'Through a queue, so a slow index never slows down a sale.', 'db>queue>indexer=product 9', 'indexer wait 3 words'],
        ['Add it to each list', 'A second or so later it can be found. This gap is normal, so say it out loud.', 'indexer>red=9 | indexer>shoes=9', 'red = 1 4 7 *9; shoes = 2 4 7 *9; indexer ok'],
      ] },
    ],
  }),
  points: [
    ['Inverted index', 'A sorted list of words, each with the ids of the documents that contain it.'],
    ['Analysis', 'Lower case, split into words, remove endings, add synonyms. Do the same to the text and to the question.'],
    ['Ranking', 'BM25 scores a match by how rare the word is and how often it appears. Then mix in your own signals.'],
    ['Meaning search', 'Vectors find "sneakers" for "running shoes". Many systems use both and combine the results.'],
  ],
  use: ['Text search with ranking, typos and filters', 'Search as you type', 'Many filters combined, such as size, colour and price'],
  avoid: ['Using it as the main database', 'LIKE \'%word%\' on a large table', 'Adding it too early. Postgres full text search is enough for many products'],
  say: 'The truth stays in SQL. Changes flow through an outbox and a queue to Elasticsearch, usually about a second behind. If the index breaks I can rebuild it from SQL into a new index and switch over, with no downtime.',
  questions: [
    ['How do you rebuild an index safely?', 'Fill a new index next to the old one, send live changes to both, compare the counts, then move an alias to the new one.'],
    ['How is it sharded?', 'Usually by document. Each search asks every shard for its best results and merges them.'],
    ['How do you do autocomplete?', 'Index the starts of words, or keep a prefix tree of popular searches in memory with the best few answers stored at each prefix.'],
  ],
  more: ['indexing', 'outbox', 'cqrs', 'airbnb'],
});
