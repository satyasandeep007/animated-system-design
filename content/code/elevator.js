lesson({
  id: 'elevator', title: 'Elevator', line: 'Keep going the same way until nobody is left there',
  idea: 'Do not run to the newest call. Serve every stop on the way up, then every stop on the way down.',
  stage: sketch({
    label: 'A lift with a list of stops above and below',
    map: ['p2 car up', 'p9 door down'],
    boxes: { p2: 'client:Meera, floor 2', p9: 'client:Ravi, floor 9', car: ['service:Elevator', 'Knows its floor, its direction and its stops.'], up: ['cells:Stops above =', 'Sorted, the nearest first.'], down: ['cells:Stops below =', 'Sorted, the nearest first.'], door: ['state:Door closed', 'It may only move when the door is closed.'] },
    wires: 'p2-car p9-car car-up car-down car-door',
    flows: [{ name: 'Three calls', steps: [
      ['It is on floor 5, going up to 7', 'Someone inside pressed 7.', '', 'car ok 5, up; up = 7'],
      ['Meera calls from floor 2', 'That is below. It is remembered for the way down.', 'p2>car>down=2', 'down = 2'],
      ['Ravi calls from floor 9', 'That is on the way.', 'p9>car>up=9', 'up = 7 9'],
      ['Stop at 7', 'The nearest stop in this direction.', 'car>up=arrive 7 | car>door=open', 'car ok 7, up; up = *7 9; door ok open'],
      ['Then 9', 'Not back to 2, even though Meera called first. Otherwise it would run up and down all day.', 'car>up=arrive 9', 'car ok 9, up; up = *9; door ok open'],
      ['Nothing above, so turn', 'Now it goes down to Meera.', 'car>down=turn', 'car wait 9, down; up =; door -'],
      ['Stop at 2', 'Everybody was served in two passes.', 'car>down=arrive 2', 'car ok 2; down = *2; door ok open; p2 ok picked up'],
    ] }],
  }),
  needs: ['Calls from floors and buttons inside', 'Serve stops in a sensible order', 'Never move with an open door', 'Several lifts: choose the best one for a call'],
  ask: ['How many floors and lifts?', 'Do people on a floor press up and down, or only "call"?', 'What should be best: waiting time, or energy?', 'Is there a weight limit?'],
  classes: [
    ['Elevator', 'class', ['floor', 'direction', 'stops: Set'], ['call(floor)', 'step()', 'costFor(floor)'], 'step() moves one floor. A real one is driven by a timer.'],
    ['Dispatcher', 'class', ['elevators'], ['call(floor)'], 'Picks a lift. The rule for picking is the part that will change.'],
    ['Direction', 'type', ['"UP" | "DOWN" | "IDLE"'], [], ''],
  ],
  why: [
    ['Direction plus a set of stops', 'That is all the state this order needs. It is called SCAN, or the elevator algorithm. Disks used it too.'],
    ['step() instead of a loop', 'One small step at a time is easy to test and can take new calls in between.'],
    ['Dispatcher is separate', 'One lift does not need to know about the others.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'I ask how many lifts there are and what "good" means. We agree: do not turn around while someone ahead still waits.'],
      ['One lift', 'A lift knows its floor, its direction and where it must stop. The stops are a set, because pressing a button twice means the same.'],
      ['Plan one step', 'I do not write a loop that runs for ever. One call moves one floor. So a test can go step by step.'],
      ['Open the door', 'If this floor is a stop, open here and do not move.'],
      ['Which way?', 'Keep going the same way while there is a stop ahead. Turn only when there is none. This is the main idea.'],
      ['Move', 'One floor up or down. If there is nothing to do, stay.'],
      ['How good is this lift?', 'For more than one lift I need a number to compare. A lift that comes towards you is good. One that is leaving gets 20 extra.'],
      ['Choose a lift', 'The dispatcher asks all lifts for their number and takes the smallest.'],
      ['Try it', 'Going up to 7, someone presses 2 and 9. It must stop at 9 before it turns around.'],
    ],
    text: `//@ 1
// Problem: elevators
// People press buttons on floors. Lifts pick them up without turning around too often.

//@ 2
type Direction = "UP" | "DOWN" | "IDLE";

//@ 1
// One lift: where it is, where it goes, and where it must stop.
class Elevator {
//@ 1-1

//@ 2
  name: string;
  private floor: number;
  private direction: Direction;
  private stops: Set<number>;

  constructor(name: string, floor: number) {
    this.name = name;
    this.floor = floor;
    this.direction = "IDLE";
    this.stops = new Set(); // a Set: pressing twice changes nothing
  }

  // Someone wants to go to this floor, or waits there.
  call(floor: number) {
    this.stops.add(floor);
  }

//@ 3
  // One step of time: open the door here, or move one floor. Returns the floor if
  // it stopped.
//@ 4
  step() {
    if (this.stops.has(this.floor)) {
      this.stops.delete(this.floor);
      return this.floor; // open the door
    }
//@ 5

    this.direction = this.nextDirection();
//@ 6

    if (this.direction === "UP") this.floor++;
    if (this.direction === "DOWN") this.floor--;
//@ 4
    return null;
  }
//@ 5

  // Keep the direction while there is a stop ahead. Turn only when there is none.
  private nextDirection(): Direction {
    const stops = [...this.stops];
    const above = stops.some(stop => stop > this.floor);
    const below = stops.some(stop => stop < this.floor);

    if (this.direction === "DOWN" && below) return "DOWN";
    if (above) return "UP";
    if (below) return "DOWN";
    return "IDLE";
  }
//@ 7

  // How good is this lift for that floor? A small number is better.
  costFor(floor: number) {
    const distance = Math.abs(floor - this.floor);
    if (this.isLeaving(floor)) return distance + 20; // it would have to come back
    return distance;
  }

  // Is it driving away from this floor?
  private isLeaving(floor: number) {
    if (this.direction === "UP") return floor < this.floor;
    if (this.direction === "DOWN") return floor > this.floor;
    return false;
  }
//@ 1
}
//@ 8

// Sends the best lift when someone presses a button.
class Dispatcher {
  private elevators: Elevator[];

  constructor(elevators: Elevator[]) {
    this.elevators = elevators;
  }

  // Compare all lifts and call the one with the smallest cost.
  call(floor: number) {
    let best = this.elevators[0];

    for (const elevator of this.elevators) {
      if (elevator.costFor(floor) < best.costFor(floor)) best = elevator;
    }

    best.call(floor);
    return best.name;
  }
}
//@ 9

const elevator = new Elevator("L1", 5);
elevator.call(7);
elevator.step(); // it is on its way up now
elevator.call(2);
elevator.call(9);

const visited: number[] = [];
for (let i = 0; i < 20; i++) {
  const floor = elevator.step();
  if (floor !== null) visited.push(floor);
}
console.log("stops at", visited.join(", "));

const goingUp = new Elevator("L1", 4); // close, but it is leaving
goingUp.call(10);
goingUp.step();

const dispatcher = new Dispatcher([goingUp, new Elevator("L2", 9)]);
console.log("floor 3 gets", dispatcher.call(3));`, out: `stops at 7, 9, 2
floor 3 gets L2` },
  how: [
    ['Begin with one lift', 'It has a floor, a direction and the stops people asked for. Do not start with a building of ten.'],
    ['Find a fair order', 'Going to the nearest stop sounds clever, but people far away may wait for ever. So keep going in one direction while there are stops, then turn.'],
    ['Make one small step', 'step(): here is a stop? Open the door. More stops ahead? Move one floor. Only behind? Turn. None? Rest.'],
    ['Now several lifts', 'A dispatcher asks each lift "how far are you from this call, on your present way?" and picks the smallest.'],
    ['What can change', 'The rule for picking: at 9 in the morning all want to go up. So make it a strategy.'],
  ],
  oops: [
    ['One loop that runs until all stops are done', 'New calls could not come in. Use small steps that a timer calls.'],
    ['Forgetting the direction of a call', 'Someone who wants to go down should not be picked up on the way up. Ask if the floor buttons have two directions.'],
    ['The lift chooses for the building', 'A lift knows only itself. The dispatcher sees all.'],
  ],
  words: [
    ['SCAN', 'Go on in one direction and serve all stops, then turn round. Also called the elevator algorithm.'],
    ['LOOK', 'Like SCAN, but turn at the last wanted floor and not at the end of the building.'],
    ['Hall call and car call', 'A button on the floor, and a button inside the elevator.'],
    ['Dispatching', 'Choosing which elevator goes to a call.'],
    ['Starvation', 'Someone waits for ever because others are always served first.'],
  ],
  quiz: [
    ['The lift is at 3, going up, with stops at 5, 1 and 8. In which order?', ['5, 8, 1', '1, 5, 8', '5, 1, 8'], 'First everything on the way up, then turn.'],
    ['What is wrong with always choosing the nearest stop?', ['Some people may wait for ever', 'It needs too much memory', 'It breaks the motor'], 'New calls close by keep coming in between.'],
    ['Why step() instead of a loop to the end?', ['New calls can come in, and it is easy to test', 'It is faster', 'It needs no state'], 'In a test you call step() five times and look.'],
  ],
  remember: ['One direction until nothing is left, then turn.', 'Small steps instead of one long loop.', 'The lift moves, the dispatcher picks.'],
  questions: [
    ['What if someone on floor 6 wants to go down while the lift goes up?', 'Store the direction with the call, and only stop for it on the way down. Otherwise they get in and ride up first.'],
    ['Can someone wait for ever?', 'Not with this order. Every stop is served within one trip up and one trip down.'],
    ['How do you avoid twenty lifts all choosing the same call?', 'The dispatcher assigns each call to exactly one lift. It can move the call later if another lift becomes much better.'],
    ['How do you handle a lift that breaks down?', 'Take it out of the list and give its waiting floor calls to the others. The people inside need a different procedure.'],
  ],
  more: ['state', 'strategy', 'parking-lot'],
});
