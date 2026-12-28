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
    ['Elevator', 'class', ['floor', 'direction', 'stops: Set'], ['call(floor)', 'step()', 'distanceTo(floor)'], 'step() moves one floor. A real one is driven by a timer.'],
    ['Dispatcher', 'class', ['elevators'], ['call(floor)'], 'Picks a lift. The rule for picking is the part that will change.'],
    ['Direction', 'type', ['up | down | idle'], [], ''],
  ],
  why: [
    ['Direction plus a set of stops', 'That is all the state this order needs. It is called SCAN, or the elevator algorithm. Disks used it too.'],
    ['step() instead of a loop', 'One small step at a time is easy to test and can take new calls in between.'],
    ['Dispatcher is separate', 'One lift does not need to know about the others.'],
  ],
  code: { text: `type Direction = 'up' | 'down' | 'idle';

class Elevator {
  private stops = new Set<number>();
  direction: Direction = 'idle';
  constructor(readonly name: string, public floor: number) {}

  call(floor: number) { this.stops.add(floor); }

  // Move one floor, or open the door. Returns the floor if it stopped.
  step(): number | null {
    if (this.stops.delete(this.floor)) return this.floor;
    const above = [...this.stops].some(f => f > this.floor), below = [...this.stops].some(f => f < this.floor);
    if (this.direction === 'down') this.direction = below ? 'down' : above ? 'up' : 'idle';
    else this.direction = above ? 'up' : below ? 'down' : 'idle'; // keep going up while there is a reason
    if (this.direction === 'up') this.floor++;
    if (this.direction === 'down') this.floor--;
    return null;
  }
  // A lift that is coming towards you is better than one going away
  costFor(floor: number) {
    const gap = Math.abs(floor - this.floor);
    const towards = this.direction === 'idle' || (this.direction === 'up') === (floor >= this.floor);
    return towards ? gap : gap + 20;
  }
}

class Dispatcher {
  constructor(private lifts: Elevator[]) {}
  call(floor: number) {
    const best = this.lifts.reduce((a, b) => b.costFor(floor) < a.costFor(floor) ? b : a);
    best.call(floor);
    return best.name;
  }
}

const lift = new Elevator('L1', 5);
lift.call(7); lift.step();
lift.call(2); lift.call(9);
const order: number[] = [];
for (let i = 0; i < 20; i++) { const f = lift.step(); if (f !== null) order.push(f); }
console.log('stops at', order.join(', '));

const goingUp = new Elevator('L1', 4); goingUp.call(10); goingUp.step();
console.log('floor 3 gets', new Dispatcher([goingUp, new Elevator('L2', 9)]).call(3));`, out: `stops at 7, 9, 2
floor 3 gets L2` },
  questions: [
    ['What if someone on floor 6 wants to go down while the lift goes up?', 'Store the direction with the call, and only stop for it on the way down. Otherwise they get in and ride up first.'],
    ['Can someone wait for ever?', 'Not with this order. Every stop is served within one trip up and one trip down.'],
    ['How do you avoid twenty lifts all choosing the same call?', 'The dispatcher assigns each call to exactly one lift. It can move the call later if another lift becomes much better.'],
    ['How do you handle a lift that breaks down?', 'Take it out of the list and give its waiting floor calls to the others. The people inside need a different procedure.'],
  ],
  more: ['state', 'strategy', 'parking-lot'],
});
