lesson({
  id: 'instagram', title: 'Instagram', line: 'A photo goes viral and a million people press like in a minute',
  idea: 'Photos are heavy and rarely change. Likes are tiny and never stop. Treat them as two different problems.',
  problem: 'A million likes on one photo',
  facts: [['4 sizes', 'of each photo, made after the upload'], ['1 row', 'is all a like count needs, and that is the trouble'], ['Seconds', 'of delay in a like count hurt nobody']],
  needs: [['Must have', 'Post a photo', 'With a caption. It appears within seconds.'], ['Must have', 'Feed', 'Newest and best posts of people you follow.'], ['Must have', 'Like and comment', 'Your own like shows at once.'], ['Must have', 'Follow', 'And unfollow.'], ['Later', 'Stories', 'Gone after 24 hours.'], ['Not now', 'Messages', 'That is a chat system of its own.']],
  targets: [['Feed', 'p99 under 200 ms', 'It is the first thing people see'], ['Photos', 'Never lost once posted', 'People do not keep the original'], ['Likes', 'One per person, count within seconds', 'The exact count now is not worth waiting for'], ['Availability', 'Scrolling must always work', 'An older feed is better than none']],
  size: { users: 100, writes: 0.2, reads: 100, size: 2, unit: 'MB', write: 'Photos posted', read: 'Photo views', writeSays: 'Few, but heavy.', readSays: 'Nearly all of these end at the CDN.' },
  system: sketch({
    label: 'Architecture of a photo app. Press a box to read what it does.',
    map: ['cdn files worker .', 'user gateway post posts', '. feed events counter', '. feeds likes counts'],
    tall: ['cdn user .', 'files gateway feeds', 'worker post feed', 'posts events likes', '. counter counts'],
    boxes: {
      user: ['client:Phone', 'Makes the photo smaller before it uploads.'], cdn: ['edge:CDN', 'Serves nearly every photo from near the viewer.'], gateway: ['edge:Gateway', 'Login, limits and routing.'],
      files: ['store:Photos', 'Object storage. The phone uploads straight to it.'], worker: ['service:Photo worker', 'Makes sizes, removes the location, checks for bad content.'], post: ['service:Posts', 'Captions, comments and who posted what.'], posts: ['store:Post data', 'Split by author.'],
      feed: ['service:Feed', 'Puts the list together: ids first, then details, then ranking.'], feeds: ['cache:Ready feeds', 'A list of post ids for each active person.'], events: ['queue:Events', 'Posted, liked, followed.'],
      likes: ['store:Likes', 'One row per person and post. The pair is unique.'], counter: ['service:Counter', 'Adds likes up in memory and saves the sum every second.'], counts: ['cache:Like counts', 'Ready numbers to show.'],
    },
    wires: 'user-cdn cdn-files user-gateway gateway-post gateway-feed feed-feeds post-posts post-events files-worker events-counter counter-counts ?worker-posts ?gateway-likes ?likes-events ?events-feed ?feed-posts ?feed-counts ?user-files ?worker-post',
    flows: [
      { name: 'Post a photo', steps: [
        ['Ask for an upload link', 'The post is saved as "uploading".', 'user>gateway>post>posts=new post', 'posts wait uploading'],
        ['Upload straight to storage', 'The heavy bytes never touch our servers.', 'user>files=2 MB', 'files ok original'],
        ['Make four sizes', 'And remove the place where it was taken.', 'files>worker>files=4 sizes', 'worker ok; files ok 5 files'],
        ['Now it is visible', 'The state changes to "ready" and an event goes out.', 'worker>post>posts=ready | post>events=posted', 'posts ok ready; events ok'],
        ['Add it to feeds', 'The id goes into the ready feed of active followers.', 'events>feed>feeds=+ post id', 'feeds ok updated; user ok posted'],
      ] },
      { name: 'Open the feed', steps: [
        ['Open the app', '"My feed, please."', 'user>gateway>feed=feed', 'feed wait'],
        ['Get the ready list', 'Only ids. Very popular authors are added now, not in advance.', 'feed>feeds>feed=300 ids', 'feeds ok 300 ids'],
        ['Fill in the details', 'Captions and counts in one group, mostly from cache.', 'feed>posts>feed=details | feed>counts>feed=likes', 'posts ok; counts ok'],
        ['Rank and answer', 'Ten posts with links to photos.', 'feed>gateway>user=10 posts', 'user ok text first'],
        ['Load the photos', 'In the size that fits this screen.', 'user>cdn=10 photos', 'cdn ok near you'],
      ] },
      { name: 'Like', steps: [
        ['Press the heart', 'It turns red at once. The app does not wait.', 'user>gateway>likes=like', 'likes ok one row; user ok red'],
        ['Tell the counter', 'It collects likes for one second.', 'likes>events>counter=+1', 'counter wait adding up'],
        ['Save the sum', 'One write for thousands of likes.', 'counter>counts=+4,812', 'counts ok updated'],
      ] },
    ],
    faults: [
      { name: 'Ready feeds are gone', steps: [
        ['The cache is empty', 'A restart lost the lists.', '!user>gateway>feed>feeds=empty', 'feeds down'],
        ['Build one now', 'Ask for the newest posts of the people this person follows.', 'feed>posts>feed=slower', 'posts wait busier; feed ok'],
        ['Keep it for next time', 'Only for people who really open the app.', 'feed>feeds=save', 'feeds ok filling; user ok a bit late'],
      ] },
      { name: 'Photo worker is behind', steps: [
        ['Uploads come faster than sizes', 'The line gets longer.', 'user>files | files>worker=waiting', 'worker bad 2 min behind'],
        ['The author sees the original', 'Others see the post when it is ready. Start more workers.', '', 'user ok sees own photo; worker ok + 20 workers'],
      ] },
      { name: 'Counter crashes', steps: [
        ['One second of likes is lost from the count', 'But not the likes. Those rows are saved.', '!events>counter=crash', 'counter down; likes ok all there'],
        ['Count again', 'Read the events from the last saved place. A nightly job compares counts with the rows.', 'events>counter>counts=replay', 'counter ok; counts ok right again'],
      ] },
    ],
  }),
  board: {
    load: 'About 700 photos posted and 70,000 viewed a second at the busiest time. 15 PB of new photos a year.',
    map: [
      'phone cdn files files worker',
      'note1 gate post postdb worker',
      'note2 feed feeds fan events',
      'follow feed rank fan events',
      'likeapi likes counter counts note3',
    ],
    zones: { 'Photos': ['green', 'cdn files'], 'Posts': ['blue', 'post postdb'], 'Feed': ['rose', 'feed feeds rank'], 'Likes': ['amber', 'likeapi likes counter counts'] },
    boxes: {
      phone: ['client:Phone', 'Makes the photo smaller', 'Posts, scrolls, likes'], cdn: ['edge:CDN', '95 of 100 photos', 'Close to the viewer. The name never changes.'], files: ['store:Photo storage', 'Object storage', 'The original and 4 sizes'], worker: ['service:Photo workers', 'As many as needed', '4 sizes, no location data, a check for bad content. Can run twice without harm.'],
      gate: ['edge:API gateway', 'Login, limits', 'Sends each call to its service'], post: ['service:Post service', 'Gives the upload link', 'Visible only when the photo is ready'], postdb: ['store:Post data', 'PostgreSQL, by author', 'Caption, state, time'],
      feed: ['service:Feed service', 'Ids, details, ranking', 'Takes the ready list, adds the few authors with millions of followers, fills in the details and sorts.'], feeds: ['cache:Ready feeds', 'Redis, 500 ids', 'Only for active people'], rank: ['service:Ranking', 'A quick score', 'If it fails, newest first'], fan: ['service:Fan-out', 'Copies one id', 'Puts the new post id into the feeds of all followers. Skips authors with millions of followers.'],
      events: ['queue:Events', 'Kafka, by post', 'posted, liked, followed. Many can listen, and nobody has to wait.'], follow: ['store:Follows', 'Both directions', 'Who follows whom'],
      likeapi: ['service:Like service', 'Same like twice is one', 'Answers at once'], likes: ['store:Likes', 'Cassandra, by post', 'One row for each person and post'], counter: ['service:Counter', 'Adds up in memory', 'One write a second'], counts: ['cache:Like counts', 'Redis', 'A few seconds behind'],
    },
    notes: { note1: ['Heavy and light', 'Photos are heavy and never change. Likes are tiny and never stop.'], note2: ['Two ways to a feed', 'Few followers: copy when posting. Millions: read when opening.'], note3: ['The hot row', '10,000 likes a second on one number. Do not lock it, add them up first.'] },
    lines: ['phone>gate=new post', 'gate>post=caption', 'post>postdb=save', 'phone>files=upload directly', '.files>worker=new photo', '~phone>cdn=GET photo', '~cdn>files=if missing', '.worker>postdb=ready', '.postdb>events=posted', '.events>fan=posted', '.fan>feeds=+ post id', '~gate>feed=my feed', '~feed>feeds=500 ids', '~feed>rank=sort', '~fan>follow=followers', 'gate>likeapi=like', 'likeapi>likes=one row', '.likes>counter=+1', '.counter>counts=+4,812'],
    draw: [
      ['Post a photo', 'The app asks for a link and uploads straight to storage. Workers make four sizes. Only then the post is visible.', 'phone gate post postdb files worker note1'],
      ['Show photos', 'Nearly all bytes come from the CDN. Our servers never touch them.', 'cdn'],
      ['Build the feed', 'When someone posts, the id is copied into the feeds of the followers. Opening the app is then one quick read.', 'events fan follow feed feeds rank note2'],
      ['Likes', 'A like is one row, so it cannot count twice. The number is added up in memory and saved once a second.', 'likeapi likes counter counts note3'],
    ],
  },
  ideas: [['Bytes and facts apart', 'Photos live in object storage and a CDN. The database only knows where they are.'], ['Ids first', 'A feed is a list of ids. Details come later, so an edited caption is right everywhere.'], ['The like is the truth, the count is a copy', 'Save who liked. The number can always be worked out again.'], ['Show it at once', 'The app turns the heart red and corrects itself only if the server says no.']],
  hard: sketch({
    label: 'Many likes reaching one like count',
    map: ['a c1 count', 'b c2 sum', 'c c3 .'],
    tall: ['a b c', 'c1 c2 c3', 'count . sum'],
    boxes: { a: 'client:Fans 1', b: 'client:Fans 2', c: 'client:Fans 3', c1: 'service:Counter 1', c2: 'service:Counter 2', c3: 'service:Counter 3', count: ['store:One row', 'likes = likes + 1'], sum: ['cells:Parts = 0 0 0', 'One number per counter. The total is their sum.'] },
    wires: '?a-count ?b-count ?c-count a-c1 b-c2 c-c3 ?c1-sum ?c2-sum ?c3-sum ?c1-count ?c2-count ?c3-count',
    flows: [
      { name: 'One row', steps: [
        ['Every like updates one row', 'Correct, and fine for a normal photo.', 'a>count=+1', 'count ok 101'],
        ['Now 20,000 a second', 'The row is locked for each one, so they all wait in line.', '!a>count=+1 | !b>count=+1 | !c>count=+1', 'count bad long line'],
        ['It takes others down too', 'Waiting likes use up all connections, and even other photos stop working.', '!a>count | !b>count | !c>count', 'count down no connections'],
      ] },
      { name: 'Several parts', steps: [
        ['Split the count into parts', 'Each like goes to a part chosen by chance.', 'a>c1>sum=+1 | b>c2>sum=+1 | c>c3>sum=+1', 'sum = *7k *6k *7k; c1 ok; c2 ok; c3 ok'],
        ['Reading adds them up', '7k + 6k + 7k. More parts mean faster writes and slower reads.', '', 'sum = 7k 6k 7k; count - not used'],
      ] },
      { name: 'Collect, then save', steps: [
        ['Save who liked', 'Each like is its own row, so nobody waits for anybody.', 'a>c1=likes | b>c2=likes | c>c3=likes', 'c1 wait 7,000; c2 wait 6,000; c3 wait 7,000'],
        ['After one second, save one sum each', '20,000 likes became 3 writes.', 'c1>count=+7,000 | c2>count=+6,000 | c3>count=+7,000', 'count ok + 20,000; c1 ok; c2 ok; c3 ok'],
        ['The number is a second old', 'Nobody can tell. Show "1.2M" and it is even less visible.', '', 'count ok 3 writes / s'],
      ] },
    ],
  }),
  options: [['One row', 'Always exact, very simple', 'Breaks on a viral photo', 'Small apps, or stock that must be exact'], ['Several parts', 'Every like is counted at once', 'Reading has to add up', 'You need the number right after writing'], ['Collect, then save', 'Very few writes', 'About a second late', 'Likes, views and other busy counts']],
  pick: 2,
  apis: [
    { verb: 'POST', path: '/v1/posts', title: 'Start a post', why: 'Returns upload links. The post is not visible yet.', via: ['Gateway', 'Posts', 'Post data'], ask: `Idempotency-Key: 71fe...

{ "caption": "Sunrise in Hampi", "photos": 1 }`, get: `201 Created
{
  "post_id": "p_501",
  "status": "uploading",
  "upload_urls": ["https://files.example/..."]
}`, rules: ['Upload links end after a few minutes and allow one size and type.', 'Posts that never finish are removed after a day.'] },
    { verb: 'GET', path: '/v1/feed', title: 'Read the feed', why: 'The call that must be fast.', via: ['Gateway', 'Feed', 'Ready feeds'], ask: 'GET /v1/feed?cursor=eyJ0...&limit=10', get: `200 OK
{
  "posts": [{
    "id": "p_501",
    "author": { "id": "u_7", "name": "asha" },
    "photo": "https://cdn.example/p_501_640.webp",
    "likes": 1204331,
    "liked_by_me": true
  }],
  "next_cursor": "eyJ0..."
}`, rules: ['A cursor, so new posts do not cause repeats.', 'liked_by_me comes from the like rows and is always right for you.'] },
    { verb: 'PUT', path: '/v1/posts/{id}/like', title: 'Like', why: 'PUT, because liking twice is still one like.', via: ['Gateway', 'Likes', 'Events'], ask: 'PUT /v1/posts/p_501/like', get: '204 No Content', rules: ['DELETE on the same address takes it back.', 'The pair (post, user) is unique, so a double tap changes nothing.'] },
    { verb: 'GET', path: '/v1/posts/{id}/comments', title: 'Read comments', why: 'Loaded only when someone opens them.', via: ['Gateway', 'Posts'], ask: 'GET /v1/posts/p_501/comments?limit=20', get: `200 OK
{
  "comments": [{ "id": "c_9", "author": "ben", "text": "Wow" }],
  "next_cursor": null
}`, rules: ['Your own comment appears at once, because the app adds it itself.'] },
  ],
  tables: [
    { name: 'posts', cols: [['id', 'bigint', 'PK'], ['author_id', 'bigint', 'users'], ['caption', 'text'], ['photo_keys', 'text[]'], ['status', 'text'], ['created_at', 'timestamp']], note: 'Split by author_id, so the profile page reads one place.' },
    { name: 'users', cols: [['id', 'bigint', 'PK'], ['name', 'text'], ['followers', 'bigint']] },
    { name: 'follows', cols: [['follower_id', 'bigint', 'users'], ['followee_id', 'bigint', 'users'], ['since', 'timestamp']], note: 'Kept in both directions: whom I follow, and who follows me.' },
    { name: 'likes', cols: [['post_id', 'bigint', 'posts'], ['user_id', 'bigint', 'users'], ['at', 'timestamp']], note: 'Key is (post_id, user_id).' },
    { name: 'like_counts', cols: [['post_id', 'bigint', 'posts'], ['likes', 'bigint']], note: 'A copy that can be rebuilt from likes.' },
  ],
  stores: [['Object storage and CDN', 'Photos', 'Heavy, never edited, read everywhere'], ['Postgres, split by author', 'Users, posts, follows', 'Clear relations and rules'], ['Cassandra', 'Likes', 'Very many small rows with a known key'], ['Redis', 'Feeds and counts', 'Read on every screen and easy to rebuild'], ['Kafka', 'Posted, liked, followed', 'One event, several readers']],
  pitch: 'Photos go straight to object storage and come back through a CDN, so our servers only handle facts. Active people have a ready list of post ids, and very popular authors are mixed in when the feed is read. A like is its own row, so nobody waits, and counters add likes up for a second before they save one sum.',
  tradeoffs: [['Counts a second late', 'Exact counts', 'Two people may see slightly different numbers'], ['Ready feeds', 'Building on each read', 'More memory, and work for people who may not come'], ['Upload straight to storage', 'Through our servers', 'We check the photo after it has arrived'], ['Four stored sizes', 'Resizing on request', 'More storage, faster first view']],
  how: [
    ['Start with one server and one database', 'Tables for users, posts, follows and likes. Photos in a folder. The feed is one query with a join.'],
    ['Photos eat all the bandwidth', 'Move them to object storage and a CDN. The phone uploads directly with a signed link.'],
    ['Large photos on small screens', 'A worker makes four sizes after the upload. The phone loads the one that fits.'],
    ['The feed query gets slow', 'Prepare it: when someone posts, add the post id to the ready lists of their followers in Redis.'],
    ['Someone has 50 million followers', 'Do not copy for them. Mix in their newest posts when the feed is read.'],
    ['A photo gets a million likes', 'Changing one counter row a million times makes everyone wait. Save each like as its own row and add up the count in groups.'],
  ],
  oops: [
    ['Keeping photos in the database', 'Only the key and the facts. The bytes live in object storage.'],
    ['UPDATE posts SET likes = likes + 1 for each like', 'One row takes one change at a time. On a viral photo a long queue forms.'],
    ['Full posts inside each ready feed', 'Keep only ids. An edited caption is then right everywhere at once.'],
  ],
  words: [
    ['News feed', 'The list of posts from the people you follow.'],
    ['Fan-out', 'Copying one new post to the feeds of many followers.'],
    ['Presigned URL', 'A link that lets the phone upload a photo straight to storage for a short time.'],
    ['CDN', 'Servers near the users that keep copies of the photos.'],
    ['Denormalised counter', 'The number of likes, saved next to the post so nobody has to count each time.'],
  ],
  quiz: [
    ['Why can the count be one second late, but not your own heart?', ['You notice your own action at once, but not 10,482 instead of 10,480', 'The heart is stored in the CDN', 'Counts are private'], 'The app turns the heart red itself.'],
    ['What stops someone from liking twice?', ['A unique key on post and user', 'The counter', 'The CDN'], 'The second insert fails, so nothing is counted twice.'],
    ['What is stored in a ready feed?', ['Post ids', 'Photos', 'Captions and names'], 'Ids are small and never get old.'],
  ],
  remember: ['Bytes go to storage and CDN, facts to the database.', 'Ready lists for most, mixing in for the stars.', 'The like is the truth, the count is a copy.'],
  questions: [
    ['How do you rank the feed?', 'Take a few hundred candidates from the ready list, score them by how likely this person is to care, then mix, so one author does not fill the screen. All of it needs a time limit, with "newest first" as the fallback.'],
    ['What happens when someone deletes a post?', 'Mark it as deleted at once. The feed skips ids that no longer exist when it fills in details. Files and rows are cleaned up later, and the CDN is told to drop the photo.'],
    ['How do stories disappear after 24 hours?', 'Save the end time and check it on every read. The store removes old rows by itself later.'],
    ['How do you stop fake likes?', 'Rate limits, patterns across accounts and devices, and a slow job that removes them. The count follows, because it comes from the rows.'],
  ],
  pushback: [
    ['Uploads grow 10 times. What costs the most money?', 'Storage and network for photos, not servers. Keep only the sizes you need, move old photos to cheaper storage classes, and serve almost everything from the CDN. One percent more CDN hits saves more than any database tuning.'],
    ['A bad release makes the feed empty for 5% of users. How do you notice and stop it?', 'Watch the share of feeds that come back empty, not only errors, because an empty feed is still a 200. Release to 1% first, compare it with the rest, and turn it off with a flag. Alert on the difference between the groups.'],
    ['How do you delete a user and all their photos, as the law asks?', 'Hide the account at once. Then a job removes their photos from storage and the CDN, their rows, and their ids from other feeds and caches. Keep a record that the deletion happened, without the data. Backups expire on their own schedule, and you say how long that is.'],
    ['How would you split this into teams?', 'Upload and media, feed, social graph, and ranking. Each owns its data and talks through events such as "photo posted" and "user followed". The feed team does not read the graph database directly. It listens to events and keeps its own copy.'],
  ],
  more: ['object-storage', 'twitter', 'caching', 'cache-writes'],
});
