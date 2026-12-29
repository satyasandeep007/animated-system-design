lesson({
  id: 'movie-tickets', title: 'Movie ticket booking', line: 'Hold the seats while the customer pays',
  idea: 'A seat is free, held or booked. A hold has an owner and an end time, so a customer who walks away does not block it for ever.',
  stage: sketch({
    label: 'Two customers wanting the same seats',
    map: ['asha show clock', 'ben seats .'],
    tall: ['asha ben', 'show clock', 'seats .'],
    boxes: { asha: 'client:Asha', ben: 'client:Ben', show: ['service:Show, 7 pm', 'Seats belong to a show, not to a hall. The same chair is free again at 10 pm.'], seats: ['cells:Row A = 1 2 3 4 5', ''], clock: ['state:Clock', 'Passed in, so tests can jump ahead.'] },
    wires: 'asha-show ben-show show-seats show-clock',
    flows: [
      { name: 'Book', steps: [
        ['Asha picks 2 and 3', 'Both or none. The seats are held for 5 minutes.', 'asha>show>seats=hold 2, 3', 'seats = 1 ~2 ~3 4 5; asha wait 5 min to pay'],
        ['Ben picks 3 and 4', '3 is held, so he gets nothing. Not even 4, because he wanted both.', '!ben>show>seats=hold 3, 4', 'ben bad 3 is taken'],
        ['Asha pays in time', 'The hold becomes a booking.', 'asha>show>seats=confirm', 'seats = 1 *2 *3 4 5; asha ok booked'],
      ] },
      { name: 'Walk away', steps: [
        ['Asha holds 2 and 3', 'Then her phone dies.', 'asha>show>seats=hold 2, 3', 'seats = 1 ~2 ~3 4 5; asha down'],
        ['Six minutes pass', 'Nobody has to clean up. A hold that has run out simply does not count any more.', 'show>clock=time?', 'clock ok + 6 min; seats = 1 2 3 4 5'],
        ['Ben gets them', 'The seats are free again.', 'ben>show>seats=hold 2, 3', 'seats = 1 ~2 ~3 4 5; ben ok held'],
        ['Asha pays too late', 'Her hold has ended. Refuse, and give the money back.', '!asha>show=confirm', 'asha bad too late'],
      ] },
    ],
  }),
  needs: ['Show the free seats of a show', 'Hold several seats at once, all or none', 'Confirm after payment, release after a timeout', 'Never sell a seat twice'],
  ask: ['How long is a hold?', 'How many seats per person?', 'Do prices depend on the seat or the day?', 'One cinema or many?'],
  classes: [
    ['Show', 'class', ['seats: Map<id, Seat>', 'clock'], ['free()', 'hold(user, seats)', 'confirm(holdId)'], ''],
    ['Seat', 'type', ['hold?', 'bookedBy?'], [], ''],
    ['Hold', 'type', ['id', 'user', 'seats', 'until'], [], 'Ends by itself when the time is up.'],
  ],
  why: [
    ['Seats per show', 'A chair in a hall is furniture. A seat in a show is what you sell.'],
    ['End time instead of a timer', 'Comparing with the clock always works, also after a restart. A timer in memory would be lost.'],
    ['Check all, then change all', 'If one seat is taken, nothing has changed yet.'],
  ],
  code: { text: `type Hold = { id: number; user: string; seats: string[]; until: number };
type Seat = { hold?: Hold; bookedBy?: string };

class Show {
  private seats = new Map<string, Seat>();
  private holds = new Map<number, Hold>();
  private nextId = 1;

  constructor(ids: string[], private now: () => number, private holdFor = 5) {
    ids.forEach(id => this.seats.set(id, {}));
  }
  private isFree(id: string) {
    const s = this.seats.get(id);
    if (!s) throw new Error('No seat ' + id);
    return !s.bookedBy && !(s.hold && s.hold.until > this.now()); // an old hold does not count
  }
  free() { return [...this.seats.keys()].filter(id => this.isFree(id)); }

  hold(user: string, ids: string[]) {
    const taken = ids.filter(id => !this.isFree(id));
    if (taken.length) throw new Error(taken.join(', ') + ' taken');
    const hold = { id: this.nextId++, user, seats: ids, until: this.now() + this.holdFor };
    this.holds.set(hold.id, hold);
    ids.forEach(id => { this.seats.get(id)!.hold = hold; });
    return hold;
  }
  confirm(holdId: number) {
    const hold = this.holds.get(holdId);
    if (!hold || hold.until <= this.now()) throw new Error('The hold has ended');
    hold.seats.forEach(id => this.seats.set(id, { bookedBy: hold.user }));
    this.holds.delete(holdId);
    return hold.user + ' has ' + hold.seats.join(', ');
  }
}

let minute = 0;
const show = new Show(['A1', 'A2', 'A3', 'A4'], () => minute);
const asha = show.hold('Asha', ['A2', 'A3']);
try { show.hold('Ben', ['A3', 'A4']); } catch (e) { console.log((e as Error).message); }
console.log('free:', show.free().join(' '));

minute = 6;
console.log(show.confirm(show.hold('Ben', ['A3', 'A4']).id));
try { show.confirm(asha.id); } catch (e) { console.log((e as Error).message); }`, out: `A3 taken
free: A1 A4
Ben has A3, A4
The hold has ended` },
  how: [
    ['Find the hard part', 'Showing films is easy. Two people wanting the same seat is the hard part, so spend your time there.'],
    ['Give a seat three states', 'Free, held until 10:05, sold. The hold gives people time to pay without blocking the seat for ever.'],
    ['Hold all or none', 'Four friends want four seats. If one is gone, take none. Check all first, then change all.'],
    ['Let the hold end by itself', 'Do not run a timer. Save an end time. A hold whose time has passed counts as free.'],
    ['Move it to a real database', 'UPDATE seats SET held_by = me, until = now + 5 min WHERE id IN (...) AND free or run out. Changed fewer rows than wanted? Roll back.'],
  ],
  oops: [
    ['Selling right away and undoing if payment fails', 'Then others see "sold out" for seats that are free. Hold first, sell after the payment.'],
    ['Seats as part of the hall', 'The chair F7 exists once. But F7 on Friday at 8 pm is sold separately from F7 on Saturday.'],
    ['Payment comes after the hold has ended', 'Check the hold again when confirming. If the seat is gone, give the money back.'],
  ],
  quiz: [
    ['Three seats are wanted and one was just taken. What do you do?', ['Hold none and say so', 'Hold the two that are free', 'Wait for the third'], 'People want to sit together. All or none.'],
    ['Why an end time and not a timer?', ['It still works after a restart', 'It is more exact', 'It uses more memory'], 'Timers live in memory and die with the program.'],
    ['When does a seat become sold?', ['After the payment, if the hold is still valid', 'When it is clicked', 'When the page is opened'], 'The hold is only a short promise.'],
  ],
  remember: ['Free, held, sold.', 'Check all, then change all.', 'End times instead of timers.'],
  questions: [
    ['How does this work with many servers?', 'Move the check into the database. Lock the seat rows of that show in id order, check, then update them in one transaction. Or put a unique key on (show, seat) in the bookings table.'],
    ['The payment succeeds just after the hold ends. What now?', 'Give the payment page less time than the hold. If it still happens, try to book the seats again, and refund when they are gone.'],
    ['How do you stop single empty seats between groups?', 'That is a rule about a choice of seats. Put it in its own check, so a cinema can switch it off.'],
  ],
  more: ['airbnb', 'transactions', 'state', 'meeting-rooms'],
});
