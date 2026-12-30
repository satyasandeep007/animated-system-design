lesson({
  id: 'strangler-fig', title: 'Strangler fig and anti-corruption layer', line: 'Replace an old system piece by piece, without a big rewrite',
  idea: 'Put a router in front of the old system and move one route at a time to the new one. A translation layer keeps the old model from leaking into the new code.',
  stage: sketch({
    label: 'A router sending some routes to the new service and the rest to the old system',
    map: ['user router old', '. . new', '. . acl'],
    tall: ['user router', 'old new', '. acl'],
    boxes: { user: 'client:Users', router: ['edgebox:Router', 'Decides per route: old or new.'], old: ['service:Old system', 'Still serves most routes.'], new: ['service:New payouts', 'The first piece moved out.'], acl: ['service:Translator', 'Turns old shapes into new ones, both ways.'] },
    wires: 'user-router router-old router-new new-acl acl-old',
    flows: [
      { name: 'Move one piece', steps: [
        ['Everything goes to the old system', 'The router is added first and changes nothing.', 'user>router>old=all routes', 'old ok 100%'],
        ['Build payouts in the new service', 'It still needs old customer data, so it asks through the translator.', 'new>acl>old=customer 42', 'acl ok new shape'],
        ['Send 5% of payouts to new', 'Compare results. Roll back with one switch.', 'user>router>new=5% payouts', 'new ok 5%'],
        ['All payouts on new', 'The old payout code is deleted. Next route.', 'user>router>new=100% payouts', 'old ok less code; new ok owns payouts'],
      ] },
    ],
  }),
  points: [
    ['Router first', 'A gateway or proxy in front of the old system, so routes can move.'],
    ['One slice at a time', 'Move a route or a feature, run it, then remove the old code.'],
    ['Anti-corruption layer', 'A translator so the new code speaks its own model, not the old one.'],
    ['Always shippable', 'Every step is live and can be rolled back.'],
  ],
  use: ['Leaving a monolith or an old vendor system', 'A rewrite too big to do in one go', 'New code that must talk to an old model it should not copy'],
  avoid: ['A small system that can be rewritten in weeks', 'Old code with no clean seam to cut at'],
  say: 'We put a gateway in front of the monolith, then moved payouts first, behind a percentage switch. New services talk to the old data through a translator, so the old field names never enter the new code.',
  story: [
    ['🌳', 'A strangler fig tree', 'It starts as a vine on an old tree and grows around it.'],
    ['🌿', 'Slowly, branch by branch', 'Years later the fig stands alone where the old tree was.'],
    ['🗣️', 'An interpreter at the border', 'Two countries trade through an interpreter, so neither has to learn the other language.'],
  ],
  link: 'The old tree is the old system and the fig is the new one, taking over one branch at a time. The interpreter is the anti-corruption layer.',
  why: 'Big rewrites often fail: the old system keeps changing, the new one never catches up, and nothing ships for a year. Moving one slice at a time keeps value flowing and makes every step small enough to undo. Without a translation layer, the new code copies old names and quirks and becomes the next legacy system.',
  how: [
    ['Put a router in front', 'All traffic still goes to the old system.'],
    ['Pick a slice with a clear edge', 'A route or a feature with few links to the rest.'],
    ['Build it new, behind the translator', 'The translator maps old data to the new model.'],
    ['Shift traffic slowly', '1%, 10%, 100%, comparing results as you go.'],
    ['Delete the old slice', 'Only then is the move finished. Repeat.'],
  ],
  example: ['How data moves with a slice', ['The new payout service needs its own table.', 'Copy old rows once, then keep both in sync by events for a while.', 'Reads switch first, then writes.', 'When the old table has no readers, drop it.', 'Each step is checked by comparing counts and totals.']],
  real: [
    ['Monolith to services', 'The usual way teams split a large old app.'],
    ['Payment platform moves', 'New provider integrations built beside the old ones and switched per country.'],
    ['Domain driven design', 'The anti-corruption layer comes from this way of modelling.'],
  ],
  words: [
    ['Strangler fig', 'Replacing a system piece by piece behind a router.'],
    ['Anti-corruption layer', 'A translator that protects a new model from an old one.'],
    ['Seam', 'A place where the old system can be cut cleanly.'],
  ],
  oops: [
    ['Never deleting the old code', 'Then you run two systems for ever. Removing it is part of the step.'],
    ['Sharing the old database', 'The new service is still tied to old tables. Give it its own data.'],
  ],
  quiz: [
    ['What goes in first?', ['A router in front of the old system', 'The new database', 'A full rewrite'], 'It lets you move routes one by one.'],
    ['What does the anti-corruption layer do?', ['Translates between old and new models', 'Blocks attackers', 'Compresses data'], 'It keeps old quirks out of new code.'],
    ['When is a slice finished?', ['When the old code for it is deleted', 'When the new code is written', 'When tests pass once'], 'Until then you run both.'],
  ],
  remember: ['Router first, then slice by slice.', 'Translate at the border.', 'Delete the old slice to finish.'],
  questions: [
    ['How do you pick the first slice?', 'Something valuable with few links to the rest, and easy to compare old and new results for.'],
    ['How do you keep data in sync during the move?', 'Copy once, then send changes as events from the side that owns writes, and compare counts until you switch.'],
  ],
  more: ['microservices', 'api-gateway', 'deployments', 'outbox'],
});
