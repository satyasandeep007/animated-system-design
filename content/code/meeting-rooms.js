lesson({
  id: 'meeting-rooms', title: 'Meeting room scheduler', line: 'Two meetings overlap when each starts before the other ends',
  idea: 'One line of logic does most of the work: a.start < b.end and b.start < a.end.',
  stage: sketch({
    label: 'Meetings placed into two rooms',
    map: ['asha sched red', 'ben . blue'],
    boxes: { asha: 'client:Asha', ben: 'client:Ben', sched: ['service:Scheduler', 'Tries the smallest room that is big enough and free.'], red: ['cells:Red room, 4 = 9 10 11 12', 'Each tile is one hour that starts at that time.'], blue: 'cells:Blue room, 10 = 9 10 11 12' },
    wires: 'asha-sched ben-sched sched-red sched-blue',
    flows: [{ name: 'Book rooms', steps: [
      ['Asha: 9 to 11, 3 people', 'The red room has 4 chairs and is free.', 'asha>sched>red=9 to 11', 'red = *9 *10 11 12; asha ok red room'],
      ['Ben: 10 to 12, 3 people', 'Red clashes: 9 is before 12, and 10 is before 11.', '!ben>sched>red=10 to 12', 'red = 9 !10 !11 12'],
      ['Try the next room', 'The blue room is bigger than he needs, but free.', 'ben>sched>blue=10 to 12', 'red = *9 *10 11 12; blue = 9 *10 *11 12; ben ok blue room'],
      ['Asha: 11 to 12', 'One ends at 11 and the next starts at 11. That is not a clash, because the end is not included.', 'asha>sched>red=11 to 12', 'red = *9 *10 *11 12'],
    ] }],
  }),
  needs: ['Book a room for a time and a number of people', 'Never book a room twice at the same time', 'Pick a room for the user', 'Cancel a meeting'],
  ask: ['Do meetings repeat every week?', 'Do rooms need extras, such as a screen?', 'Are there different time zones?', 'Time to clean between meetings?'],
  classes: [
    ['MeetingScheduler', 'class', ['rooms'], ['book(who, slot, people)'], ''],
    ['Room', 'class', ['name, seats', 'meetings, sorted by start'], ['isFree(slot)', 'add(meeting)', 'remove(meeting)'], ''],
    ['TimeSlot', 'type', ['start', 'end (not included)'], [], 'Saying that the end is not included removes a whole group of bugs.'],
  ],
  why: [
    ['Sorted meetings', 'With binary search you only need to compare with the neighbours. The code below checks them all, which is fine for one room and one day.'],
    ['The smallest room that fits', 'Keeps the large rooms free. Make it a strategy if the rule may change.'],
    ['The room protects itself', 'add() checks again, so no caller can create a clash.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'I ask: may one meeting end at 11 and the next start at 11? Yes. So the end does not belong to the meeting.'],
      ['When do two meetings overlap?', 'I draw two bars. They touch if each one starts before the other one ends. It is one line, and everything else needs it.'],
      ['A room', 'A room has its own list of meetings and answers one question: are you free then?'],
      ['Book', 'I sort the rooms from small to large. So the first one that fits and is free is also the smallest. Two people do not get the big hall.'],
      ['How many rooms do we need?', 'This is the usual next question. I walk through the day: a start is +1, an end is -1. The highest number is the answer.'],
      ['Try it', 'Asha gets the small room, Ben the big one, and Chen finds nothing. At 11 a room is free again.'],
    ],
    text: `//@ 1
// Problem: book meeting rooms
// Give each meeting the smallest free room that is big enough. No room is used
// twice at the same time.

//@ 2
type TimeSlot = { start: number; end: number }; // the end does not belong to it
type Meeting = { who: string; start: number; end: number };

// Two slots clash if each one starts before the other one ends.
const overlaps = (a: TimeSlot, b: TimeSlot) => {
  return a.start < b.end && b.start < a.end;
};

//@ 3
// One room with its meetings.
class Room {
  name: string;
  seats: number;
  private meetings: Meeting[];

  constructor(name: string, seats: number) {
    this.name = name;
    this.seats = seats;
    this.meetings = [];
  }

  // Free means: no meeting clashes with this slot.
  isFree(slot: TimeSlot) {
    for (const meeting of this.meetings) {
      if (overlaps(meeting, slot)) return false;
    }
    return true;
  }

  // Check again here, so a room can never be booked twice.
  add(meeting: Meeting) {
    if (!this.isFree(meeting)) throw new Error(\`\${this.name} is taken\`);

    this.meetings.push(meeting);
    this.meetings.sort((a, b) => a.start - b.start);
  }

  // Someone cancelled.
  remove(meeting: Meeting) {
    this.meetings = this.meetings.filter(other => other !== meeting);
  }
}

//@ 1
// Finds a room for you.
class MeetingScheduler {
//@ 1-3

//@ 4
  private rooms: Room[];

  constructor(rooms: Room[]) {
    // Small rooms first, so the first one that fits is the best one
    this.rooms = [...rooms].sort((a, b) => a.seats - b.seats);
  }

  // Take the first room that is big enough and free.
  book(who: string, slot: TimeSlot, people: number) {
    if (slot.start >= slot.end) throw new Error("It must end after it starts");

    const room = this.findRoom(slot, people);
    if (!room) return \`\${who}: no room\`;

    room.add({ who, start: slot.start, end: slot.end });
    return \`\${who}: \${room.name}\`;
  }

  // The rooms are sorted, so the first match is the smallest.
  private findRoom(slot: TimeSlot, people: number) {
    for (const room of this.rooms) {
      if (room.seats >= people && room.isFree(slot)) return room;
    }
    return null;
  }
//@ 1
}
//@ 5

// How many rooms are needed at the busiest moment? A start is +1, an end is -1.
const minMeetingRooms = (slots: TimeSlot[]) => {
  const events: { time: number; change: number }[] = [];

  for (const slot of slots) {
    events.push({ time: slot.start, change: 1 });
    events.push({ time: slot.end, change: -1 });
  }

  // At the same time, ends come first
  events.sort((a, b) => a.time - b.time || a.change - b.change);

  let current = 0;
  let most = 0;

  for (const event of events) {
    current += event.change;
    most = Math.max(most, current);
  }

  return most;
};
//@ 6

const scheduler = new MeetingScheduler([
  new Room("Blue", 10),
  new Room("Red", 4),
]);

console.log(scheduler.book("Asha", { start: 9, end: 11 }, 3));
console.log(scheduler.book("Ben", { start: 10, end: 12 }, 3));  // Red is taken, so Blue
console.log(scheduler.book("Chen", { start: 10, end: 11 }, 2)); // both are taken
console.log(scheduler.book("Asha", { start: 11, end: 12 }, 2)); // Red is free again at 11

const day = [
  { start: 9, end: 11 },
  { start: 10, end: 12 },
  { start: 11, end: 13 },
];
console.log("rooms needed:", minMeetingRooms(day));`, out: `Asha: Red
Ben: Blue
Chen: no room
Asha: Red
rooms needed: 2` },
  how: [
    ['When do two meetings overlap?', 'A starts before B ends, and B starts before A ends. Draw it once and you will never forget it.'],
    ['Leave out the end', '10 to 11 and 11 to 12 do not clash. So the end is not part of the meeting: start < end of the other, with < and not <=.'],
    ['Let the room answer', 'room.isFree(slot) looks at its own meetings. Nobody else needs to know how they are stored.'],
    ['Choose a room', 'Of all that are free and big enough, take the smallest. The large ones stay free for large groups.'],
    ['Make it fast and safe', 'Sorted by start, you only compare with the one before and the one after. With many servers let the database refuse clashes, for example with an exclusion rule in Postgres.'],
  ],
  oops: [
    ['Listing every way to clash', 'Starts inside, ends inside, covers all, ... You will forget one. The short rule covers them all.'],
    ['Saving local time', 'Save the moment in UTC, plus the time zone of the meeting for those that repeat.'],
    ['Checking and saving in two steps', 'Two people both see "free". Do both under one lock or in one database step.'],
  ],
  words: [
    ['Interval overlap', 'Two times that share at least one moment.'],
    ['Half-open interval', 'The start belongs to it, the end does not. Written as [9, 11).'],
    ['Sweep line', 'Going through all starts and ends in order and counting.'],
    ['Best fit', 'The smallest room that is big enough.'],
  ],
  quiz: [
    ['One meeting is 10 to 11. Which one clashes?', ['10:30 to 11:30', '11 to 12', '9 to 10'], '10:30 is before 11, and 10 is before 11:30.'],
    ['4 people need a room. Free rooms have 4, 8 and 20 seats. Which one?', ['4', '8', '20'], 'The smallest that fits.'],
    ['Meetings are sorted. How many must you compare with?', ['Two neighbours', 'All', 'None'], 'If the one before and the one after are fine, so are all others.'],
  ],
  remember: ['Clash: A starts before B ends and B starts before A ends.', 'The end is not included.', 'The room protects itself.'],
  questions: [
    ['How do you handle weekly meetings?', 'Store the rule and create the single dates for the next few months. Moving one week is then an exception to the rule.'],
    ['How do you stop double booking in a database?', 'Postgres can do it for you: an exclusion constraint on (room, time range) refuses two ranges that overlap. Otherwise lock the row of the room first.'],
    ['Why do ends come before starts in minMeetingRooms?', 'At 11 one meeting leaves and another enters. Counting the leaving one first avoids asking for a room too many.'],
  ],
  more: ['movie-tickets', 'transactions', 'airbnb'],
});
