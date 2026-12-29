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
  story: [
    ['🗺️', 'A map of the whole country', 'You want the nearest taxi. Measuring the distance to all 500,000 taxis takes far too long.'],
    ['🟦', 'Fold it into squares', 'Every square has a name. Your square is "tepg5". Now you only look there.'],
    ['👀', 'Look next door as well', 'The nearest taxi may be 20 metres away but just over the line. So check the 8 squares around you too.'],
  ],
  link: 'The squares are cells of a geohash or H3, and their names are keys you can look up like any other key.',
  why: 'A normal index sorts by one value. A place has two, latitude and longitude, and being near in one says nothing about the other. If you turn a place into the name of a small area, "near me" becomes a simple lookup of a few names.',
  how: [
    ['Cut the world into cells', 'Geohash halves the map again and again and writes the choices as letters. More letters mean a smaller cell. 5 letters are about 5 km wide, 6 letters about 1.2 by 0.6 km.'],
    ['Store things by cell', 'cell:tepg5m holds the ids of the drivers there now. Redis can do this in memory with GEOADD and GEOSEARCH.'],
    ['Ask your cell and its neighbours', 'That is 9 cells. You get perhaps 50 drivers instead of 500,000.'],
    ['Measure exactly at the end', 'Work out the true distance for those 50, drop those too far away and sort.'],
    ['Move', 'When a driver crosses a border, take the id out of the old cell and put it in the new one.'],
  ],
  example: ['Find a driver in a city', ['20,000 drivers in a city of 1,200 square km. About 17 per square km.', 'One 6-letter cell covers 0.7 square km, so about 12 drivers.', '9 cells hold about 110 drivers.', 'Computing 110 distances takes far less than a millisecond.', 'Without cells it would be 20,000 for every single request.']],
  real: [
    ['Uber', 'Made H3, which uses hexagons. All neighbours of a hexagon are equally far away.'],
    ['PostGIS', 'Adds real shapes to PostgreSQL: "is this point inside the delivery area?"'],
    ['Google S2', 'Cells on a sphere, with good handling near the poles.'],
  ],
  words: [
    ['Geohash', 'A short text that names a rectangle on the map. Places that share a long start are close.'],
    ['Quadtree', 'A square that is split in four again and again where many things are.'],
    ['Geofence', 'A line around an area. Something happens when you cross it.'],
  ],
  oops: [
    ['Searching only your own cell', 'You may stand right at its edge. Always add the neighbours.'],
    ['Saving every movement in the SQL database', 'Positions change every few seconds. Keep the latest one in memory and send the history elsewhere.'],
  ],
  quiz: [
    ['Why not one index on latitude and one on longitude?', ['Each alone still leaves a long strip around the world', 'Databases cannot store decimals', 'It would be too exact'], 'All places with your latitude form a strip, and most of them are far away.'],
    ['You find too few drivers in 9 cells. What next?', ['Use larger cells or one more ring', 'Give up', 'Measure all drivers'], 'Shorten the geohash by one letter, or widen the ring.'],
    ['Why does H3 use hexagons?', ['All six neighbours are at the same distance', 'They are easier to draw', 'They need no computer'], 'With squares, the corner neighbours are further away than the side ones.'],
  ],
  remember: ['Turn a place into a cell name.', 'Look in your cell and around it, then measure.', 'Keep live positions in memory.'],
  questions: [
    ['What size should a square be?', 'Close to the usual search distance, so one square and its neighbours are enough. Start small and widen the ring if too few are found.'],
    ['What about a crowded place like a stadium?', 'Its square is a hot spot. Use smaller squares there, and split that area over more machines.'],
    ['Do you store the history?', 'Yes, but elsewhere. Send positions to a stream and save them in cheap storage for receipts and maps.'],
  ],
  more: ['uber', 'indexing', 'sharding'],
});
