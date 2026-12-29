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
    ['ParkingLot', 'class', ['free: Map<Size, Spot[]>', 'tickets', 'fee: FeeRule'], ['park(vehicle)', 'leave(ticketId)', 'freeSpots(size)'], ''],
    ['Spot', 'type', ['id', 'size', 'floor'], [], 'Only facts. Whether it is free is known in one place, the lot.'],
    ['Ticket', 'type', ['id', 'plate', 'spot', 'from'], [], 'Cannot change after it is given out.'],
    ['FeeRule', 'interface', [], ['fee(from, to, size)'], 'The part that business people will change.'],
  ],
  why: [
    ['A list of free spots per size', 'Finding a spot takes one step. No search through every floor.'],
    ['No class per vehicle', 'Bike, Car and Truck only differ in size. A field is enough until they behave differently.'],
    ['Fee rule from outside', 'Prices change often. The lot does not.'],
  ],
  code: { text: `enum Size { Small, Medium, Large }
type Spot = { id: number; size: Size };
type Ticket = { id: number; plate: string; spot: Spot; from: number };

interface FeeRule { fee(hours: number, size: Size): number; }
class HourlyFee implements FeeRule {
  private rate = { [Size.Small]: 10, [Size.Medium]: 20, [Size.Large]: 40 };
  fee(hours: number, size: Size) { return Math.max(1, Math.ceil(hours)) * this.rate[size]; }
}

class ParkingLot {
  private free = new Map<Size, Spot[]>([[Size.Small, []], [Size.Medium, []], [Size.Large, []]]);
  private tickets = new Map<number, Ticket>();
  private nextId = 1;

  constructor(spots: Spot[], private fees: FeeRule) {
    for (const s of spots) this.free.get(s.size)!.push(s);
  }
  park(plate: string, needs: Size, now: number): Ticket {
    for (let size = needs; size <= Size.Large; size++) {  // the smallest that fits comes first
      const spot = this.free.get(size)!.shift();
      if (!spot) continue;
      const ticket = { id: this.nextId++, plate, spot, from: now };
      this.tickets.set(ticket.id, ticket);
      return ticket;
    }
    throw new Error('No spot for ' + plate);
  }
  leave(ticketId: number, now: number) {
    const t = this.tickets.get(ticketId);
    if (!t) throw new Error('Unknown or used ticket');
    this.tickets.delete(ticketId);                        // a ticket works only once
    this.free.get(t.spot.size)!.push(t.spot);
    return this.fees.fee(now - t.from, t.spot.size);
  }
}

const lot = new ParkingLot([{ id: 1, size: Size.Small }, { id: 3, size: Size.Medium }, { id: 5, size: Size.Large }], new HourlyFee());
const a = lot.park('CAR-1', Size.Medium, 10);
const b = lot.park('CAR-2', Size.Medium, 10);
console.log('spots', a.spot.id, b.spot.id);
try { lot.park('TRUCK-1', Size.Large, 11); } catch (e) { console.log((e as Error).message); }
console.log('fee', lot.leave(a.id, 12.5));
console.log('spot', lot.park('CAR-3', Size.Medium, 13).spot.id);`, out: `spots 3 5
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
