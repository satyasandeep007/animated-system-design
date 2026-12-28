lesson({
  id: 'estimation', title: 'Rough numbers', line: 'Enough arithmetic to choose a design, and no more',
  idea: 'You only want to know the size: one machine, ten, or a thousand. Round hard and move on.',
  blocks: [
    { type: 'calc', title: 'Try it', lead: 'Move the sliders and watch which number becomes a problem first.', inputs: [
      { id: 'users', name: 'People per day', min: 1, max: 500, step: 1, value: 50, show: v => v + ' million' },
      { id: 'writes', name: 'Writes per person per day', min: 1, max: 50, step: 1, value: 2, show: v => String(v) },
      { id: 'reads', name: 'Reads per person per day', min: 1, max: 500, step: 1, value: 100, show: v => String(v) },
      { id: 'kb', name: 'Size of one record', min: 1, max: 100, step: 1, value: 1, show: v => v + ' KB' },
      { id: 'peak', name: 'Busiest time compared to average', min: 1, max: 10, step: 1, value: 3, show: v => v + 'x' },
    ], work: v => {
      const w = v.users * 1e6 * v.writes / 86400 * v.peak, r = v.users * 1e6 * v.reads / 86400 * v.peak, tb = v.users * 1e6 * v.writes * v.kb * 365 / 1e9;
      const n = x => x >= 1e6 ? (x / 1e6).toFixed(1) + ' million' : Math.round(x).toLocaleString('en-US');
      return { ratio: v.reads / v.writes, caption: 'The gold dot is one write. The others are the reads that come with it.', facts: [
        [n(w) + ' / s', w < 5000 ? 'writes at the busiest time. One strong SQL server may do' : 'writes at the busiest time. Think of sharding'],
        [n(r) + ' / s', r < 20000 ? 'reads at the busiest time. A few read copies may do' : 'reads at the busiest time. You want a cache'],
        [tb >= 1000 ? (tb / 1000).toFixed(1) + ' PB' : tb.toFixed(1) + ' TB', 'new data in a year, before copies'],
        [n(r * v.kb / 1000) + ' MB / s', 'going out at the busiest time'],
      ] };
    } },
    { type: 'cards', title: 'Three short cuts', items: [['A day is 100,000 seconds', 'It is 86,400, but nobody minds. 1 million a day is about 12 a second.'], ['The peak is 2 to 5 times the average', 'More for sport, sales and food at lunch time.'], ['Copies count', 'Three copies and indexes make 1 TB of facts into 4 TB or more on disk.']] },
    { type: 'table', title: 'How long things take, roughly', head: ['What', 'Time', 'Feels like'], rows: [['Read from memory', '100 ns', 'Nothing'], ['Read from a fast disk (SSD)', '100 µs', '1,000 times slower than memory'], ['Trip inside a data centre', '0.5 ms', 'Fine once, not 200 times'], ['Redis answer over the network', '1 ms', 'The usual cache hit'], ['Simple SQL query with an index', '1 to 5 ms', 'Good'], ['Seek on an old spinning disk', '10 ms', 'Avoid'], ['Trip between continents', '150 ms', 'You can see it. Use a CDN or a region nearby']] },
    { type: 'table', title: 'What one machine can do, roughly', head: ['What', 'About', 'It depends on'], rows: [['Web server', '1,000 to 10,000 requests / s', 'How much work each one is'], ['Postgres or MySQL', 'Thousands of writes / s, tens of thousands of reads / s', 'Indexes, memory, size of the rows'], ['Redis', '100,000 operations / s', 'Size of the values'], ['Kafka broker', '100 MB / s and more', 'Copies and disks'], ['Open connections', '100,000 and more', 'Memory for each']] },
    { type: 'pitch', title: 'Say it like this', text: '50 million people read about 100 posts a day. That is 5 billion reads over 100,000 seconds, so 50,000 a second and maybe 150,000 at the peak. One database cannot do that, so I need a cache in front. Writes are only a few thousand a second, so I do not need to shard yet.' },
  ],
  questions: [
    ['How much storage do 10 million photos of 2 MB a day need in a year?', '20 TB a day, so about 7 PB a year, before copies and smaller sizes.'],
    ['How many servers for 50,000 requests a second?', 'With 2,000 each, that is 25. Add spare for a failed zone, so about 40.'],
    ['When should you skip the numbers?', 'When they do not change a decision. Say so: "This is small enough for one database, so I will go on."'],
  ],
  more: ['hld-interview', 'scaling', 'caching', 'sharding'],
});
