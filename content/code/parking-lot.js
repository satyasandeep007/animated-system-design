lesson({
  id: 'parking-lot', title: 'Parking lot', line: 'Park, take a ticket, pay, leave',
  idea: 'Two decisions change from one car park to another: which spot to give and what to charge. Make both of them replaceable.',
  stage: sketch({
    label: 'Cars entering a car park with small, medium and large spots',
    map: ['bike lot small', 'car ticket medium', 'truck fees large'],
    boxes: { bike: 'client:Bike', car: 'client:Car', truck: 'client:Truck', lot: ['service:ParkingLot', 'Gives out spots and tickets.'], ticket: ['cells:Tickets =', 'Which vehicle, which spot, since when.'], fees: ['state:Fee rule', 'A strategy: by the hour, by the day, free at night.'], small: 'cells:Small = 1 2', medium: 'cells:Medium = 3 4', large: 'cells:Large = 5' },
    wires: 'bike-lot car-lot truck-lot lot-ticket lot-small lot-medium lot-large ?lot-fees',
    flows: [
      { name: 'Park and leave', steps: [
        ['A car arrives', 'It fits medium or large. Take the smallest that fits, so large ones stay free for trucks.', 'car>lot>medium=park', 'medium = *3 4'],
        ['It gets a ticket', 'Spot 3, 10:00.', 'lot>ticket>lot>car=ticket', 'ticket = T1; car ok T1, spot 3'],
        ['Three hours later', 'The fee rule works out the price.', 'car>lot>fees=T1', 'fees ok 3 h = 60'],
        ['Pay and free the spot', 'Only after paying.', 'car>lot>medium=paid', 'medium = 3 4; ticket =; car - gone'],
      ] },
      { name: 'Nearly full', steps: [
        ['Both medium spots are taken', 'It is a busy Saturday.', '', 'medium = !3 !4'],
        ['Another car', 'Medium is full, so it gets the large spot.', 'car>lot>large=park', 'large = *5; car ok spot 5'],
        ['A truck', 'Only large would fit, and it is taken.', '!truck>lot>large=park', 'large = !5; truck bad full'],
        ['A bike still fits', 'Being full is a question per size, not for the whole car park.', 'bike>lot>small=park', 'small = *1 2; bike ok spot 1'],
      ] },
    ],
  }),
  needs: ['Spots of several sizes on several floors', 'Give a fitting spot and a ticket', 'Work out the fee when leaving', 'Never give one spot to two vehicles'],
  ask: ['May a car use a large spot?', 'How is the price worked out, and does it change?', 'How many entrances work at the same time?', 'Are there reserved or charging spots?'],
  classes: [
    ['ParkingLot', 'class', ['free: Map<Size, ParkingSpot[]>', 'tickets', 'fees: FeeStrategy'], ['park(plate, size, now)', 'unpark(ticketId, now)'], ''],
    ['ParkingSpot', 'type', ['id', 'size'], [], 'Only facts. Whether it is free is known in one place, the lot.'],
    ['Ticket', 'type', ['id', 'plate', 'spot', 'from'], [], 'Cannot change after it is given out.'],
    ['FeeStrategy', 'interface', [], ['fee(hours, size)'], 'The part that business people will change.'],
  ],
  why: [
    ['A list of free spots per size', 'Finding a spot takes one step. No search through every floor.'],
    ['No class per vehicle', 'Bike, Car and Truck only differ in size. A field is enough until they behave differently.'],
    ['Fee rule from outside', 'Prices change often. The lot does not.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'I write the three things that happen: drive in, park, pay and leave. Sizes and prices come up at once, so I note them too.'],
      ['Name the things', 'Size, spot and ticket are only data, so types are enough. No class without behaviour.'],
      ['The price can change', 'Today it is by the hour, tomorrow the first hour is free. So the price is its own small class behind an interface.'],
      ['Plan the lot', 'Two questions must be fast: which spot is free, and which ticket is this? So one list of free spots for each size, and a map of open tickets.'],
      ['Drive in', 'Take the smallest spot that fits. If there is none, try the next bigger size. If nothing is free, say it.'],
      ['Drive out', 'The ticket is removed first, so it can only be used once. Then the spot is free again and the price is worked out.'],
      ['Try it', 'Two medium cars, but only one medium spot. The second one must get the large spot, and then a truck finds nothing.'],
    ],
    text: `//@ 1
// Problem: a parking lot
// Cars of three sizes come in, get a ticket and a spot, and pay when they leave.

//@ 2
// From small to large. The order matters: a bigger spot fits a smaller car.
const SIZES = ["SMALL", "MEDIUM", "LARGE"] as const;
//@ 2 ts
type Size = (typeof SIZES)[number];
type ParkingSpot = { id: number; size: Size };
type Ticket = { id: number; plate: string; spot: ParkingSpot; from: number };
//@ 2 js

// A spot is { id, size }. A ticket is { id, plate, spot, from }.

//@ 3 ts
// How much does it cost? The rule can change without changing the lot.
interface FeeStrategy {
  fee(hours: number, size: Size): number;
}

//@ 3 all
// A price for each hour. Another rule only needs its own fee() method.
class HourlyFeeStrategy implements FeeStrategy {
  private rates: Record<Size, number>;

  constructor() {
    this.rates = { SMALL: 10, MEDIUM: 20, LARGE: 40 };
  }

  // An hour that has started counts as a full one. You pay for at least one.
  fee(hours: number, size: Size) {
    const startedHours = Math.max(1, Math.ceil(hours));
    return startedHours * this.rates[size];
  }
}

//@ 1
// Knows which spots are free and who is inside.
class ParkingLot {
//@ 1-3

//@ 4
  private fees: FeeStrategy;
  private free: Map<Size, ParkingSpot[]>;
  private tickets: Map<number, Ticket>;
  private nextId: number;

  constructor(spots: ParkingSpot[], fees: FeeStrategy) {
    this.fees = fees;
    this.free = new Map();
    this.tickets = new Map();
    this.nextId = 1;

    // One list of free spots for each size, so finding one needs no search
    for (const size of SIZES) {
      this.free.set(size, spots.filter(spot => spot.size === size));
    }
  }

  // A car comes in: give it the smallest spot that fits, and a ticket.
//@ 5
  park(plate: string, size: Size, now: number) {
    const spot = this.takeSpot(size);
    if (!spot) throw new Error(\`No spot for \${plate}\`);

    const ticket = { id: this.nextId++, plate, spot, from: now };
    this.tickets.set(ticket.id, ticket);
    return ticket;
  }
//@ 4

  // A car leaves: the spot is free again. Returns what to pay.
//@ 6
  unpark(ticketId: number, now: number) {
    const ticket = this.tickets.get(ticketId);
    if (!ticket) throw new Error("Unknown or used ticket");

    this.tickets.delete(ticketId); // a ticket works only once
    this.free.get(ticket.spot.size)!.push(ticket.spot);

    return this.fees.fee(now - ticket.from, ticket.spot.size);
  }
//@ 5

  // Start with the size of the car, then try the bigger ones.
  private takeSpot(size: Size) {
    const fitting = SIZES.slice(SIZES.indexOf(size));

    for (const option of fitting) {
      const spot = this.free.get(option)!.shift();
      if (spot) return spot;
    }

    return null;
  }
//@ 1
}
//@ 7

const spots: ParkingSpot[] = [
  { id: 1, size: "SMALL" },
  { id: 3, size: "MEDIUM" },
  { id: 5, size: "LARGE" },
];
const lot = new ParkingLot(spots, new HourlyFeeStrategy());

const first = lot.park("CAR-1", "MEDIUM", 10);
const second = lot.park("CAR-2", "MEDIUM", 10); // no medium left, so it gets the large one
console.log("spots", first.spot.id, second.spot.id);

try {
  lot.park("TRUCK-1", "LARGE", 11);
} catch (err) {
  console.log((err as Error).message);
}

console.log("fee", lot.unpark(first.id, 12.5)); // 2.5 hours count as 3
console.log("spot", lot.park("CAR-3", "MEDIUM", 13).spot.id);`, out: `spots 3 5
No spot for TRUCK-1
fee 60
spot 3` },
  how: [
    ['Tell the story of one car', 'It comes, gets a ticket, parks, leaves, pays. From this you get park(vehicle) and leave(ticket).'],
    ['Find the things', 'Lot, spot, ticket, vehicle, price. Floors only matter for showing the way, so a field on the spot is enough.'],
    ['Ask how to find a free spot fast', 'Not by walking through all of them. Keep a list of free spots for each size, take the last one and put it back later.'],
    ['See what will change', 'Prices: per hour, per day, weekends. So the price is a strategy that is handed in.'],
    ['Think of two cars at one moment', 'Two entrances must not take the same spot. Taking it from the list must be one step: a lock here, or a conditional UPDATE in a database.'],
  ],
  oops: [
    ['Car, Bike and Truck as child classes', 'They differ only in size. Use a field until they really behave differently.'],
    ['Saving "is free" in the spot and also in a list', 'Two places can disagree. Keep the truth in one.'],
    ['Forgetting the price of a started hour', 'Ask how it is rounded. 61 minutes usually means 2 hours.'],
  ],
  words: [
    ['Strategy pattern', 'The way to work out the fee can be exchanged.'],
    ['Enum', 'A fixed list of values, such as the sizes.'],
    ['Nearest or best fit', 'Two rules for choosing a spot. Here we take the smallest that fits.'],
    ['Extensibility', 'How little has to change when a new wish comes. Interviewers often ask for this.'],
  ],
  quiz: [
    ['How do you find a free medium spot in one step?', ['Take one from the list of free medium spots', 'Look at every spot on each floor', 'Ask the ticket machine'], 'The list is updated on every arrival and departure.'],
    ['Which part do you expect to change most?', ['The price rule', 'The ticket id', 'The number of wheels'], 'So it gets its own interface.'],
    ['Two cars come at once and one spot is left. What must be true?', ['Only one gets it, the other hears "full"', 'Both get a ticket', 'Both are refused'], 'Checking and taking must be one step.'],
  ],
  remember: ['Free spots in a list per size.', 'Prices are a strategy.', 'Give each fact exactly one home.'],
  questions: [
    ['Two gates give out the same spot. How do you prevent it?', 'In one process, taking a spot from the list is one step, so protect it with a lock if there are threads. With a database, update the spot WHERE status = free, and try another one if no row changed.'],
    ['How do you find the spot nearest to the gate?', 'Keep the free spots of each size in a heap ordered by distance. Which spot to take becomes a strategy.'],
    ['Should a car in a large spot pay for large?', 'Ask. This code charges for the spot. To charge for the vehicle, keep its size on the ticket.'],
    ['How do you add charging spots?', 'Give spots a set of features and let a vehicle ask for some of them. A subclass for each feature would grow too fast.'],
  ],
  more: ['strategy', 'factory', 'movie-tickets', 'elevator'],
});
