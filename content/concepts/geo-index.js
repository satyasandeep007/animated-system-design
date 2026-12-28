lesson({
  id: 'geo-index', title: 'Geospatial index', line: 'Who is near me right now?',
  idea: 'Cut the map into named squares. "Near me" becomes "in my square or the ones next to it".',
  stage: sketch({
    label: 'Drivers grouped by map squares around a rider',
    map: ['nw n ne', 'w me e', 'rider index driver'],
    boxes: { nw: 'cells:Square a1 =', n: 'cells:Square a2 = D7', ne: 'cells:Square a3 =', w: 'cells:Square b1 = D2', me: 'cells:Square b2 =', e: 'cells:Square b3 = D4 D9', rider: 'client:Rider', index: ['cache:Geo index', 'Square name to the drivers in it. Kept in memory, because positions change every few seconds.'], driver: 'client:Driver D4' },
    wires: 'rider-index driver-index',
    flows: [
      { name: 'Find a driver', steps: [
        ['Where is the rider?', 'Latitude and longitude turn into one square name: b2.', 'rider>index=17.44, 78.35', 'index wait b2'],
        ['Look in that square', 'Nobody is here.', 'index>me', 'me = _'],
        ['Look in the squares around it', 'A driver 50 metres away may be just over a line, so always check the neighbours.', 'index>n | index>w | index>e', 'n = *D7; w = *D2; e = *D4 *D9'],
        ['Measure the few that are left', 'Four real distances instead of ten thousand. Then ask the road map for travel time.', 'index>rider=D4, 2 min', 'rider ok D4; index ok'],
      ] },
      { name: 'A driver moves', steps: [
        ['A new position every few seconds', 'D4 drives west and is now in b2.', 'driver>index=17.44, 78.36', 'index wait D4 is in b2'],
        ['Leave one square, enter another', 'Two small changes in memory. The database is not involved.', 'index>e | index>me', 'e = D9; me = *D4; index ok'],
        ['Silence means gone', 'If a driver sends nothing for 30 seconds, remove them. The phone may be off.', '', 'driver wait must keep sending'],
      ] },
    ],
  }),
  points: [
    ['Geohash', 'Turns a place into text. Places with the same start are near each other, so a normal index works.'],
    ['Quadtree', 'Splits a square into four when it gets crowded. Small squares in cities, big ones at sea.'],
    ['H3', 'Hexagons. All six neighbours are equally far away, which suits movement and prices by area.'],
    ['R-tree', 'Boxes inside boxes. This is what PostGIS uses, and it also handles shapes such as delivery zones.'],
  ],
  use: ['Nearby drivers, shops, friends or homes', 'PostGIS when places rarely move', 'Redis or an in-memory grid when things move every few seconds'],
  avoid: ['Computing the distance to every row', 'Forgetting the neighbour squares', 'One square size for city and desert'],
  say: 'Drivers send their position every few seconds. I map it to a grid cell and keep cell-to-drivers in memory, sharded by city. A search reads the cell of the rider and its neighbours, then ranks a handful by real travel time.',
  questions: [
    ['What size should a square be?', 'Close to the usual search distance, so one square and its neighbours are enough. Start small and widen the ring if too few are found.'],
    ['What about a crowded place like a stadium?', 'Its square is a hot spot. Use smaller squares there, and split that area over more machines.'],
    ['Do you store the history?', 'Yes, but elsewhere. Send positions to a stream and save them in cheap storage for receipts and maps.'],
  ],
  more: ['uber', 'indexing', 'sharding'],
});
