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
  code: { title: 'Strategies as functions', text: `//@ ts
type Trip = { km: number };
type RouteStrategy = (trip: Trip) => { minutes: number; cost: number };

//@ all
// By car: quick, but you pay for each kilometre.
const fastest: RouteStrategy = (trip) => {
  return { minutes: trip.km * 2, cost: trip.km * 12 };
};

// By bus: slow, but always the same price.
const cheapest: RouteStrategy = (trip) => {
  return { minutes: trip.km * 4.5, cost: 20 };
};

// It does not know how the route is found.
class RoutePlanner {
  private strategy: RouteStrategy;

  constructor(strategy: RouteStrategy) {
    this.strategy = strategy;
  }

  // Change the way while the program runs.
  setStrategy(strategy: RouteStrategy) {
    this.strategy = strategy;
  }

  // Ask the chosen strategy and show the answer.
  plan(trip: Trip) {
    const route = this.strategy(trip);
    return \`\${route.minutes} min for \${route.cost}\`;
  }
}

const planner = new RoutePlanner(fastest);
console.log(planner.plan({ km: 10 }));

planner.setStrategy(cheapest);
console.log(planner.plan({ km: 10 }));`, out: `20 min for 120
45 min for 20` },
  story: [
    ['🗺️', 'Going to the airport', 'You can take the car, the train or a bike. The goal is the same, the way is different.'],
    ['🌧️', 'You choose on the day', 'Rain? Train. No traffic? Car. You do not become another person for it.'],
    ['🆕', 'A new way opens', 'A metro line is built. One more choice, and nothing about the airport changes.'],
  ],
  link: 'Each way of travelling is a strategy, and you are the context that picks one. The goal, "get there", is the interface.',
  why: 'Prices, routes, sorting, discounts: the same job is often done in several ways, and new ways are added. If all of them live in one method with if and else, that method grows for ever and every change is risky. Strategy gives each way its own small home.',
  how: [
    ['Name the job', 'interface Fare { price(km): number }.'],
    ['One class or function for each way', 'NormalFare, NightFare, AirportFare.'],
    ['The context holds one', 'class Ride { constructor(private fare: Fare) } and calls fare.price(km).'],
    ['Choose outside', 'The code that starts the ride looks at the clock and picks one.'],
    ['In many languages a function is enough', 'const night = km => 80 + 18 * km. No class needed.'],
  ],
  example: ['Price of a 10 km ride', ['Normal: 50 + 12 x 10 = 170.', 'Night: 80 + 18 x 10 = 260.', 'Airport: fixed 600.', 'Ride has one line: this.fare.price(this.km).', 'Festival price next week? One new line, and Ride and its tests stay as they are.']],
  real: [
    ['sort(compare)', 'You hand in how to compare.'],
    ['Payment methods', 'Card, UPI and wallet behind one pay().'],
    ['Login', 'Libraries such as Passport call each way to log in a strategy.'],
  ],
  words: [
    ['Strategy', 'One way to do the job, as an object or a function.'],
    ['Context', 'The object that uses a strategy.'],
    ['Algorithm family', 'All ways that solve the same job.'],
  ],
  oops: [
    ['The context checks which strategy it has', 'Then the ifs are back. It should only call the method.'],
    ['Classes for two fixed cases', 'A small if is easier to read. Use a strategy when the ways grow or are chosen while running.'],
  ],
  quiz: [
    ['Who picks the strategy?', ['The code outside, and the context only uses it', 'The strategy itself', 'The database'], 'So the context works with ways that do not exist yet.'],
    ['How is state different from strategy?', ['A state switches to the next one by itself', 'State is faster', 'State has no interface'], 'A strategy is chosen from outside and does not know the others.'],
    ['What is the shortest form of a strategy?', ['A function you pass in', 'A singleton', 'A global variable'], 'array.sort((a, b) => a - b) is exactly that.'],
  ],
  remember: ['Same job, many ways, freely swapped.', 'The choice is made outside.', 'A function is often enough.'],
  questions: [
    ['Strategy or state?', 'With strategy, the caller picks, and it rarely changes by itself. With state, the object moves from one to the next as things happen.'],
    ['Who picks the strategy?', 'Often a factory, from a name in the request or the settings.'],
  ],
  more: ['state', 'factory', 'open-closed', 'splitwise'],
});
