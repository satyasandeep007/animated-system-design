lesson({
  id: 'cdn', title: 'CDN', line: 'Serve files from a city near the user',
  idea: 'Distance costs time and nobody can make light faster. So keep copies all over the world.',
  stage: sketch({
    label: 'Users in two cities, CDN locations near them, and one origin far away',
    map: ['asha mumbai .', '. . origin', 'ben london .'],
    boxes: { asha: 'client:Asha, Mumbai', ben: 'client:Ben, London', mumbai: ['cache:Mumbai edge', 'A CDN location near Asha. Keeps copies of popular files.'], london: 'cache:London edge', origin: ['store:Origin, USA', 'Your own storage or servers. The one place where files are created.'] },
    wires: 'asha-mumbai ben-london mumbai-origin london-origin',
    flows: [
      { name: 'First and second visit', steps: [
        ['Asha opens a photo', 'The name lookup sends her to the nearest edge, a few milliseconds away.', 'asha>mumbai=photo.jpg', 'mumbai wait not here'],
        ['The first request goes the long way', 'About 200 ms to the origin and back.', 'mumbai>origin>mumbai=200 ms', 'mumbai ok saved; origin ok 1 request'],
        ['Everyone else in Mumbai', 'The next million views never leave the city.', 'mumbai>asha=10 ms', 'asha ok fast; origin - resting'],
        ['London fills on its own', 'Each edge keeps what its own users ask for.', 'ben>london>origin>london=photo.jpg', 'london ok saved'],
      ] },
      { name: 'A new version', steps: [
        ['You fix app.js', 'But the edges were told to keep it for a year.', '!asha>mumbai=app.js', 'mumbai bad old app.js; origin ok new app.js'],
        ['Give the file a new name', 'app.9f3c.js has never been cached, so nobody can get the old one.', 'asha>mumbai>origin=app.9f3c.js', 'mumbai ok app.9f3c.js'],
        ['Purge only when you must', 'For a page whose address cannot change, ask the CDN to drop it. That takes a few seconds.', '!origin>mumbai=purge | !origin>london=purge', 'mumbai - empty; london - empty'],
      ] },
    ],
  }),
  points: [
    ['Pull', 'The edge fetches a file the first time someone asks. Little to manage, so it is the usual choice.'],
    ['Push', 'You upload files to the edges ahead of time. Good for a big launch or large videos.'],
    ['Cache rules', 'Cache-Control tells the edge and the browser how long to keep a file.'],
    ['More than files', 'A CDN can also absorb attacks, end TLS near the user and cache public API replies for a few seconds.'],
  ],
  use: ['Images, video, scripts and styles', 'Users in many places', 'Public pages that many people see at once'],
  avoid: ['Caching private replies. One wrong header can show a user the account of someone else', 'Long expiry on names that never change', 'Forgetting the cost. You pay for every byte that leaves'],
  say: 'All images and scripts come from a CDN with the content hash in the file name, so I can cache them for a year and never purge. Private files use short-lived signed links. That removes most of the bytes from our servers.',
  story: [
    ['🍕', 'One pizza shop', 'The best pizza is made in Rome. If you live in Sydney, delivery takes a day.'],
    ['🏪🌍', 'Shops everywhere', 'So the shop opens small stores in every city. Each keeps the popular pizzas ready.'],
    ['📦', 'Only the first one waits', 'If your store does not have it, it orders from Rome once and keeps some for your neighbours.'],
  ],
  link: 'Rome is your origin server and the small stores are edge locations. Keeping some for the neighbours is caching at the edge.',
  why: 'Light in a glass fibre needs about 100 ms from Europe to Australia and back, on a perfect line. Real trips take more, and a page needs several. No faster server can fix distance. A CDN keeps copies close to people. It also takes most of the traffic away from your own servers.',
  how: [
    ['Find the nearest edge', 'The name cdn.example leads each user to a location nearby, by DNS or by one address that is announced from many places (anycast).'],
    ['Look for a copy', 'The edge has the picture? It answers in a few milliseconds. That is a hit.'],
    ['Fetch it once', 'If not, the edge asks your origin, passes the picture on and keeps a copy for the next person.'],
    ['Obey the rules', 'Your server decides how long a copy may live with the header Cache-Control: max-age=31536000 for a year, or no-store for never.'],
    ['Change the name, not the file', 'For a new version use a new name such as app.9f3c.js. Old copies do no harm, because nobody asks for them any more.'],
  ],
  example: ['A page in Sydney, server in Frankfurt', ['One trip there and back takes about 280 ms.', 'Opening a secure connection and asking for the page takes about 3 trips: 840 ms.', 'With an edge in Sydney one trip takes 10 ms, so 30 ms.', 'The site sends 100 TB a month and 95% comes from the edge.', 'Your own servers send only 5 TB.']],
  real: [
    ['Images, scripts, fonts', 'The first thing to put on a CDN on any site.'],
    ['Video', 'Films are cut into small files, and the CDN serves them.'],
    ['Protection', 'Cloudflare, Akamai and CloudFront also stop floods of fake traffic at the edge.'],
  ],
  words: [
    ['Origin', 'Your own server, where the real file lives.'],
    ['Edge location', 'A small data centre near users that keeps copies.'],
    ['Purge', 'Telling the CDN to throw away a copy now.'],
  ],
  oops: [
    ['Caching pages that belong to one person', 'Someone else could get your account page. Mark those answers as private or no-store.'],
    ['Purging everything on each release', 'Then all edges miss together and rush to the origin. Use names with a version.'],
  ],
  quiz: [
    ['You release a new app.js and want everyone to get it now. What is best?', ['Give the file a new name with its version', 'Wait until the old copy ends', 'Buy a faster server'], 'The page points to the new name, so old copies in browsers and edges do not matter.'],
    ['Why is a CDN faster even if your server is very fast?', ['The distance is shorter', 'It has better pictures', 'It skips HTTPS'], 'Most of the waiting is travel time, and only being closer fixes that.'],
    ['Which answer must never be kept for everybody?', ['GET /my/account', 'GET /logo.png', 'GET /fonts/main.woff2'], 'It is different for each user.'],
  ],
  remember: ['Distance costs time, so keep copies close.', 'Your headers decide what is kept and for how long.', 'New version, new file name.'],
  questions: [
    ['How is a user sent to the nearest edge?', 'Either DNS answers with a nearby address, or all edges share one address and the network routes to the closest one. The second is called anycast.'],
    ['Can you cache an API?', 'Yes, if the reply is the same for everybody. Even 5 seconds helps a lot when thousands ask at once.'],
    ['How do you protect paid videos?', 'Signed links or cookies that expire. The edge checks the signature without asking the origin.'],
  ],
  more: ['caching', 'object-storage', 'youtube', 'netflix'],
});
