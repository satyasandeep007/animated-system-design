lesson({
  id: 'strategy', title: 'Strategy', line: 'Swap the way something is done',
  idea: 'Put each way of doing it in its own object, and let the caller plug in the one it wants.',
  stage: sketch({
    label: 'A route planner using different strategies',
    map: ['. . car', 'user planner bike', '. . bus'],
    boxes: { user: 'client:Traveller', planner: ['service:RoutePlanner', 'Holds one strategy and asks it for the route.'], car: ['state:Fastest', 'Main roads.'], bike: ['state:Quiet roads', 'Avoids traffic.'], bus: ['state:Cheapest', 'Public transport.'] },
    wires: 'user-planner planner-car planner-bike planner-bus',
    flows: [
      { name: 'Plug one in', steps: [
        ['Plan with "fastest"', 'The planner asks the strategy it has.', 'user>planner>car=home to work', 'car ok 20 min'],
        ['Switch to "cheapest"', 'The planner is the same object. Only the part inside is new.', 'user>planner=use cheapest', 'planner wait new part; car -'],
        ['Plan again', 'The same call and a different answer.', 'user>planner>bus=home to work', 'bus ok 45 min, 20; planner ok'],
        ['Add "scenic" later', 'A new class. No branch in the planner.', 'user>planner>bike=home to work', 'bike ok 35 min, nice'],
      ] },
    ],
  }),
  points: [
    ['The caller chooses', 'By a setting, a button, or the kind of customer.'],
    ['Each one alone', 'Every strategy can be tested without the others.'],
    ['Often just a function', 'If a strategy has one method and no state, pass a function.'],
    ['Seen everywhere', 'The compare function of sort() is a strategy.'],
  ],
  use: ['Prices, discounts, routes, sorting, splitting a bill', 'A long if/else that picks an algorithm', 'You want to compare two ways in production'],
  avoid: ['Strategies that need to know about each other', 'Classes for two lines that will never change'],
  say: 'Splitting a bill equally, by share or by exact amount are three strategies behind one interface. The expense service asks the chosen one for the parts and does not care how they were made.',
  code: { title: 'Strategies as functions', text: `type Trip = { km: number };
type Route = (t: Trip) => { minutes: number; cost: number };

const fastest: Route = t => ({ minutes: t.km * 2, cost: t.km * 12 });
const cheapest: Route = t => ({ minutes: t.km * 4.5, cost: 20 });

class RoutePlanner {
  constructor(private route: Route) {}
  use(route: Route) { this.route = route; }
  plan(t: Trip) { const r = this.route(t); return r.minutes + ' min for ' + r.cost; }
}

const planner = new RoutePlanner(fastest);
console.log(planner.plan({ km: 10 }));
planner.use(cheapest);
console.log(planner.plan({ km: 10 }));`, out: `20 min for 120
45 min for 20` },
  questions: [
    ['Strategy or state?', 'With strategy, the caller picks, and it rarely changes by itself. With state, the object moves from one to the next as things happen.'],
    ['Who picks the strategy?', 'Often a factory, from a name in the request or the settings.'],
  ],
  more: ['state', 'factory', 'open-closed', 'splitwise'],
});
