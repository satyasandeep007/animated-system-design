lesson({
  id: 'netflix', title: 'Netflix', line: 'Everyone presses play at 9 pm. Where does all that video come from?',
  idea: 'The library is small and known in advance. So put the films next to the viewers during the night, before anyone asks.',
  problem: 'The evening rush for one new show',
  facts: [['A few thousand', 'titles, not billions. That changes everything'], ['3 am', 'is when films travel, while the network is empty'], ['Close by', 'is where nearly every byte should come from']],
  needs: [['Must have', 'Browse', 'Rows of titles chosen for you.'], ['Must have', 'Play', 'Starts quickly on every device.'], ['Must have', 'Continue', 'Stop on the TV, go on with the phone.'], ['Must have', 'Subscriptions', 'Only paying members, on a few screens at a time.'], ['Later', 'Downloads', 'For the flight.'], ['Not now', 'Uploads', 'Only studios deliver films.']],
  targets: [['Start', 'Under 2 seconds', 'Nobody wants to wait on the sofa'], ['Play', '99.99% of tries work', 'The one button that must never fail'], ['Continue', 'Right to within some seconds', 'Losing half an hour is annoying'], ['Home page', 'Works even if suggestions fail', 'Show popular titles instead']],
  size: { users: 100, writes: 100, reads: 1, size: 200, unit: 'bytes', write: 'Watch position saves', read: 'Position reads', writeSays: 'One small save every minute or so per viewer.', readSays: 'Only when someone opens a title.' },
  system: sketch({
    label: 'Architecture of a film service. Press a box to read what it does.',
    map: ['tv gateway home titles', 'box play rights suggest', 'plan films position .'],
    tall: ['tv gateway home', 'box play suggest', 'plan rights titles', 'films position .'],
    boxes: {
      tv: ['client:TV or phone', 'The player loads pieces and picks the quality.'], gateway: ['edge:Gateway', 'Login, limits, and one answer shaped for each kind of device.'], box: ['edge:Local video box', 'A machine full of disks inside or near the internet provider of the viewer.'],
      home: ['service:Home page', 'Builds the rows. Each row can be missing without breaking the page.'], titles: ['store:Titles', 'Names, pictures, ages. Cached everywhere.'], suggest: ['service:Suggestions', 'Worked out in advance for each profile.'],
      play: ['service:Play', 'Checks the right to watch and chooses the best boxes.'], rights: ['store:Rights', 'Which plan, which country, how many screens.'], position: ['store:Positions', 'Where each profile stopped in each title.'],
      films: ['store:Film pieces', 'Every title in every version, in the cloud.'], plan: ['service:Night plan', 'Guesses what each area will watch tomorrow and fills the boxes.'],
    },
    wires: 'tv-gateway gateway-home home-titles home-suggest gateway-play play-rights ?play-position tv-box films-plan plan-box ?box-films ?gateway-position ?play-films ?position-home',
    flows: [
      { name: 'Press play', steps: [
        ['Press play', 'A small question to the cloud.', 'tv>gateway>play=title 12', 'play wait may they?'],
        ['May this person watch it?', 'Paid, in this country, and not on too many screens.', 'play>rights>play=yes', 'rights ok'],
        ['Where are the pieces?', 'The answer is a list of three boxes, best first, and a key to unlock the video.', 'play>gateway>tv=3 boxes + key', 'tv wait loading; play ok'],
        ['The box next door answers', 'The film came here last night. The video never touches the cloud.', 'box>tv=pieces', 'box ok 20 km away; tv ok playing'],
      ] },
      { name: 'Continue on the phone', steps: [
        ['Save the place', 'About once a minute, and when you press pause.', 'tv>gateway>position=41 min', 'position ok 41 min'],
        ['Open the phone', 'The home page asks for titles in progress.', 'tv>gateway>home=home', 'home wait'],
        ['"Continue at 41 min"', 'If two devices saved, the later time wins.', 'position>home>gateway>tv=41 min', 'home ok; tv ok goes on'],
      ] },
      { name: 'Fill the boxes at night', steps: [
        ['What will people watch tomorrow?', 'By area, from what they watched this week and what is new.', '', 'plan ok list for each box'],
        ['Copy at 3 am', 'The network is quiet and cheap.', 'films>plan>box=new shows', 'box ok ready by evening'],
      ] },
    ],
    faults: [
      { name: 'A box breaks', steps: [
        ['Pieces stop coming', 'The player has some seconds saved.', '!box>tv=timeout', 'box down; tv wait 30 s saved'],
        ['Take the second on the list', 'The player already knows it, so it does not need to ask anyone.', 'films>box>tv=box 2', 'box ok 2nd box; tv ok playing'],
      ] },
      { name: 'Suggestions are down', steps: [
        ['No answer in 100 ms', 'Do not wait longer.', '!gateway>home>suggest=timeout', 'suggest down'],
        ['Show popular titles', 'The page looks normal. Few people will notice.', 'home>titles>home>gateway>tv=popular', 'home ok plan B; tv ok sees rows'],
      ] },
      { name: 'A whole region is down', steps: [
        ['One cloud region fails', 'People there cannot press play.', '!tv>gateway=no answer', 'gateway down'],
        ['Send them to another region', 'Their data is already copied there. This is practised often, so it is not scary.', 'tv>gateway=region 2', 'gateway ok region 2'],
        ['Films that were running went on', 'Video comes from the boxes, not from the cloud.', 'box>tv=pieces', 'tv ok never stopped'],
      ] },
    ],
  }),
  board: {
    load: '10 million people watching at 5 Mbit a second is 50 Tbit a second. The questions to our cloud are tiny beside that.',
    map: [
      'tv gate home titles note1',
      'note2 gate reco taste taste',
      'player play rights bill note3',
      'player pos posdb watched watched',
      'box box plan films studio',
    ],
    zones: { 'Choosing': ['blue', 'home titles reco taste note1'], 'Playing': ['rose', 'play rights'], 'At night': ['green', 'plan films studio'] },
    boxes: {
      tv: ['client:TV or phone', 'Home page', 'Hundreds of kinds of devices'], player: ['client:Player', 'Inside the app', 'Asks for the film, then takes pieces from the nearest box. If a box fails, it asks the next one.'],
      gate: ['edge:API gateway', 'Login, limits, routing', 'One answer for each kind of device. Runs in three regions. If one is lost, the others take over.'], home: ['service:Home page', 'Builds the rows', 'A row may be missing'], titles: ['cache:Titles', 'Memory in each region', 'Names, pictures, ages'],
      reco: ['service:Suggestions', 'Ready lists', 'Fallback: what is popular here'], taste: ['store:Taste data', 'Worked out every night for each profile', 'Rows for each person are ready before they open the app.'],
      play: ['service:Play', 'May I, and from where?', 'Gives 3 boxes and a key'], rights: ['store:Rights', 'Plan, country, screens', 'How many watch right now?'], bill: ['store:Accounts', 'PostgreSQL or MySQL', 'Plans and payments'],
      pos: ['service:Positions', 'A save every minute', 'Late or lost once is fine'], posdb: ['store:Position data', 'Cassandra, by profile', 'Copied to all regions'], watched: ['queue:Watch events', 'Kafka', 'What was watched, how long, how good the picture was.'],
      box: ['edge:Local video boxes', 'Full of disks, at the internet provider', 'Nearly every byte comes from here. Filled at night with what this town will watch.'], plan: ['service:Night plan', 'Guess for tomorrow', 'What goes into which box'], films: ['store:All pieces', 'Object storage', 'Every title in every version'], studio: ['service:Encoding', 'Once for each title', 'Better quality per scene'],
    },
    notes: { note1: ['A small library', 'A few thousand titles, not billions of videos. So we can copy ahead of time.'], note2: ['Rule', 'If anything but Play fails, the evening goes on.'], note3: ['The load', 'Bytes are the load, not requests. Keep them out of the long lines.'] },
    lines: ['~tv>gate=GET /home', '~gate>home=home', '~home>titles=names', '~home>reco=rows', '~reco>taste=my lists', 'player>gate=play title 12', 'gate>play=play', '~play>rights=allowed?', '~rights>bill=plan', '~player>box=pieces', 'player>pos=41 min', 'pos>posdb=save', '.posdb>watched=copy', '.watched>taste=learn', '.studio>films=versions', '.films>plan=sizes', '.plan>box=at 3 am'],
    draw: [
      ['The home page', 'Rows are worked out at night. If a row is missing, the page still opens.', 'tv gate home titles reco taste note2'],
      ['Press play', 'One small question to the cloud: may this person watch, and which boxes are close? The answer is three boxes and a key.', 'player play rights bill'],
      ['The bytes', 'The film itself comes from a box in the same town. That is the main idea of the design.', 'box note1 note3'],
      ['Fill the boxes at night', 'We know the library, so we guess what each town will watch and copy it when the lines are empty.', 'studio films plan'],
      ['Continue on the phone', 'The position is saved every minute. The same events teach the suggestions.', 'pos posdb watched'],
    ],
  },
  ideas: [['Two separate worlds', 'The cloud decides, the boxes deliver. If one has trouble, the other goes on.'], ['Known in advance', 'A user upload can go viral by surprise. A new season has a date, so copy it before.'], ['A plan B for every row', 'Old data, popular titles or nothing at all, but never an error page.'], ['Break things on purpose', 'Switch machines off during the day, when people are there to learn from it.']],
  hard: sketch({
    label: 'Viewers in one city loading a new show',
    map: ['v1 . .', 'v2 box cloud', 'v3 . .'],
    tall: ['v1 v2 v3', '. box .', '. cloud .'],
    boxes: { v1: 'client:Viewers 1', v2: 'client:Viewers 2', v3: 'client:Viewers 3', box: ['edge:Local box', 'Disks near the viewers.'], cloud: ['store:Cloud storage', 'Has everything, but far away.'] },
    wires: 'v1-box v2-box v3-box box-cloud ?v1-cloud ?v2-cloud ?v3-cloud',
    flows: [
      { name: 'From the cloud', steps: [
        ['9 pm, a new season', 'A million people, 5 megabits each. That is 5 terabits a second.', '!cloud>v1=5 Mb/s | !cloud>v2=5 Mb/s | !cloud>v3=5 Mb/s', 'cloud bad 5 Tb/s'],
        ['The lines are full', 'Not the servers but the connections between networks are the limit.', '!cloud>v1 | !cloud>v2 | !cloud>v3', 'v1 bad stops; v2 bad stops; v3 bad stops'],
      ] },
      { name: 'Copy when asked', steps: [
        ['The first viewer waits', 'The box does not have it yet.', '~v1>box>cloud>box=episode 1', 'box wait loading; v1 wait'],
        ['All others are fast', 'This is how a normal CDN works.', 'box>v2=near | box>v3=near', 'box ok has it; v2 ok; v3 ok'],
        ['But everyone comes at 9 pm', 'Thousands of pieces are missing in thousands of boxes, all in the same minute.', '!box>cloud=all at once', 'cloud bad rush'],
      ] },
      { name: 'Copy the night before', steps: [
        ['3 am: fill the boxes', 'The release date is known. So is what this city likes.', 'cloud>box=whole season', 'box ok filled at 3 am; cloud ok calm'],
        ['9 pm: press play', 'Everything comes from 20 km away.', 'box>v1=near | box>v2=near | box>v3=near', 'v1 ok; v2 ok; v3 ok'],
        ['An old film nobody expected', 'Not in the box. A larger one in the region has it, so only this one viewer takes the longer way.', '~cloud>box>v3=rare film', 'v3 ok a bit further'],
      ] },
    ],
  }),
  options: [['Copy the night before', 'The evening is calm and cheap', 'Disks near viewers, and a good guess', 'A known library and a very large audience'], ['Copy when asked', 'Nothing to plan', 'The first viewers wait, and a rush hurts', 'User uploads, or a normal CDN contract'], ['From the cloud', 'Nothing to build', 'Slow far away and very expensive', 'A small audience in one country']],
  apis: [
    { verb: 'GET', path: '/v1/home', title: 'Home page', why: 'One call, shaped for the device.', via: ['Gateway', 'Home page', 'Suggestions'], ask: 'GET /v1/home?profile=p_2&device=tv', get: `200 OK
{
  "rows": [
    { "name": "Continue watching",
      "titles": [{ "id": "t_12", "position": 2460 }] },
    { "name": "Popular in India", "titles": [ ... ] }
  ]
}`, rules: ['A row that fails is left out.', 'Rows are worked out in advance and cached per profile.'] },
    { verb: 'POST', path: '/v1/play', title: 'Press play', why: 'Checks rights and says where the video is.', via: ['Gateway', 'Play', 'Rights'], ask: `{
  "title_id": "t_12",
  "device": "tv_4",
  "formats": ["av1", "h264"]
}`, get: `200 OK
{
  "session": "s_77",
  "boxes": ["https://box-1.example", "https://box-2.example"],
  "playlist": "/t_12/list.mpd",
  "license_url": "https://keys.example/s_77"
}

403 Forbidden
{ "error": "too_many_screens" }`, rules: ['Several boxes, so the player can switch by itself.', 'The key ends after the session.'] },
    { verb: 'PUT', path: '/v1/positions/{title_id}', title: 'Save the place', why: 'Small, frequent, and fine to lose now and then.', via: ['Gateway', 'Positions'], ask: `{
  "profile": "p_2",
  "seconds": 2460,
  "at": "2027-01-04T21:04:00Z"
}`, get: '204 No Content', rules: ['An older "at" never replaces a newer one.', 'If saving fails, the film goes on and the app tries later.'] },
  ],
  tables: [
    { name: 'titles', cols: [['id', 'bigint', 'PK'], ['name', 'text'], ['kind', 'text'], ['age', 'int'], ['countries', 'text[]']], note: 'Small. Every service keeps a copy in memory.' },
    { name: 'positions', cols: [['profile_id', 'bigint', 'profiles'], ['title_id', 'bigint', 'titles'], ['seconds', 'int'], ['saved_at', 'timestamp']], note: 'Key is (profile_id, title_id).' },
    { name: 'profiles', cols: [['id', 'bigint', 'PK'], ['account_id', 'bigint', 'accounts'], ['name', 'text'], ['child', 'bool']] },
    { name: 'accounts', cols: [['id', 'bigint', 'PK'], ['plan', 'text'], ['paid_until', 'date'], ['screens', 'int']] },
    { name: 'sessions', cols: [['id', 'text', 'PK'], ['account_id', 'bigint', 'accounts'], ['device', 'text'], ['last_seen', 'timestamp']], note: 'Counts screens. A session with no sign of life for some minutes ends.' },
  ],
  stores: [['Object storage', 'Every version of every title', 'The source for all boxes'], ['Local boxes', 'What this area will watch', 'Short way, low cost'], ['Cassandra', 'Positions and history', 'Many small writes, in several regions'], ['Postgres or MySQL', 'Accounts and payments', 'Must be exact'], ['Memory caches', 'Titles and rows', 'Read on every page']],
  pitch: 'I split it in two. The cloud handles login, rights, the home page and positions. The video comes from boxes placed near viewers, filled at night with what each area will probably watch. Pressing play returns several boxes and a key, so the player can switch alone. Every part of the home page has a plan B, so a failure means fewer rows, not an error.',
  tradeoffs: [['Own boxes near viewers', 'Only a CDN contract', 'It pays off only at a very large size'], ['Copy in advance', 'Copy when asked', 'Some films travel for nothing'], ['Always show something', 'Always show the newest', 'Suggestions may be a day old'], ['Several active regions', 'One region', 'Data is copied everywhere, and two regions may briefly disagree']],
  how: [
    ['Start from YouTube', 'Converting and pieces are the same. What is different: a small, known library, and huge numbers of people at 8 in the evening.'],
    ['Count the evening', '10 million viewers at 5 Mbit a second are 50 Tbit a second. No single data centre can send that.'],
    ['Put the films near the viewers', 'Boxes full of disks stand inside the networks of internet providers. The film travels only the last few kilometres.'],
    ['Fill them at night', 'You know which new season comes tomorrow. Copy it while lines are empty, so the evening is calm.'],
    ['Split the work', 'The cloud handles login, rights, the home page and "continue watching". The boxes only send bytes.'],
    ['Expect failure', 'The player gets a list of several boxes and changes by itself. Each row of the home page has a plan B.'],
  ],
  oops: [
    ['Designing YouTube again', 'Talk about the differences: a known library, copying ahead, and staying up.'],
    ['One service calling ten others with no plan B', 'If suggestions are down, show popular titles. The page must always load.'],
    ['Saving the position on every second', 'Once a minute and on pause is enough. Losing a few seconds hurts nobody.'],
  ],
  words: [
    ['Open Connect', 'The name of Netflix\'s own CDN. Its boxes stand at internet providers.'],
    ['Adaptive bitrate streaming', 'The player goes to a lower or higher quality while the film runs.'],
    ['Control plane and data plane', 'Login, search and choosing a server are one side. Sending the video bytes is the other.'],
    ['Pre-positioning', 'Copying films to a place before people ask for them.'],
    ['Bitrate ladder', 'The list of qualities in which a title is offered.'],
  ],
  quiz: [
    ['Why can Netflix copy films in advance and YouTube cannot?', ['It knows what will be watched tomorrow', 'Its films are shorter', 'It has no CDN'], 'A user upload can go viral without warning. A new season has a date.'],
    ['A box near you breaks during a film. What happens?', ['The player takes the next box on its list', 'The film stops', 'You must log in again'], 'It got several addresses at the start.'],
    ['The service for suggestions is down. What does the home page show?', ['Popular titles instead', 'An error', 'A white page'], 'Something slightly worse is far better than nothing.'],
  ],
  remember: ['The cloud decides, the boxes deliver.', 'Copy at night what will be watched tomorrow.', 'Everything has a plan B.'],
  questions: [
    ['How is this different from YouTube?', 'There, anybody uploads and nobody knows what will be popular, so copies are made when asked. Here the library is small and planned, so copies are made before.'],
    ['How do you stop password sharing?', 'Count running sessions for each account, and look at devices and home networks. Be careful: a wrong "no" on the sofa costs a customer.'],
    ['How do suggestions work?', 'Slow jobs learn overnight what each profile likes and save rows of titles. While you browse, small signals change the order. The page never waits for a model.'],
    ['How do you release a new version of a service safely?', 'Give it to 1% of the traffic, compare errors and how many plays start, and go back by itself if they get worse.'],
    ['What is chaos testing?', 'Switching off machines or whole regions on purpose, first small and during the day, to prove that plan B works.'],
  ],
  pushback: [
    ['A whole cloud region goes down on a Friday night. What happens?', 'Users are moved to another region by DNS. That region must already have the spare room, so each region runs with enough space for the load of a lost one. Test it on purpose by switching a region off now and then.'],
    ['A new show starts and 10 times more people press play in the same minute. What breaks?', 'The start of playback: login, the licence check and the first request for the video. Load the show onto the CDN boxes the day before, scale the licence service up for the launch, and let the home page fall back to a stored list if ranking is slow.'],
    ['Which number tells you something is wrong?', 'Plays started per second, compared with the same time last week. A drop means something is broken even when no service shows an error. Then time to start and rebuffering.'],
    ['How do you release changes to hundreds of services safely?', 'An automatic canary: send a small share of traffic to the new version, compare its numbers with the old one, and roll back by itself if they are worse. Set timeouts and retries so a slow service does not drag the others down.'],
  ],
  more: ['cdn', 'youtube', 'circuit-breaker', 'replication'],
});
