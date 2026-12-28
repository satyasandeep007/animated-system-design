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
  questions: [
    ['How is a user sent to the nearest edge?', 'Either DNS answers with a nearby address, or all edges share one address and the network routes to the closest one. The second is called anycast.'],
    ['Can you cache an API?', 'Yes, if the reply is the same for everybody. Even 5 seconds helps a lot when thousands ask at once.'],
    ['How do you protect paid videos?', 'Signed links or cookies that expire. The edge checks the signature without asking the origin.'],
  ],
  more: ['caching', 'object-storage', 'youtube', 'netflix'],
});
