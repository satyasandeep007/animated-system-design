lesson({
  id: 'cap', title: 'CAP theorem', line: 'When the network splits, answer or stay correct?',
  idea: 'Networks break. While two halves cannot talk, each request must either risk an old answer or refuse to answer.',
  stage: sketch({
    label: 'Two database copies with a broken link between them',
    map: ['asha east', '. link', 'ben west'],
    tall: ['asha . ben', 'east link west'],
    boxes: { asha: 'client:Asha', ben: 'client:Ben', east: ['store:East copy', 'Has one copy of the seat count.'], west: ['store:West copy', 'Has the other copy.'], link: ['state:Network', 'The connection between the two places.'] },
    wires: 'asha-east ben-west east-link link-west',
    flows: [
      { name: 'Healthy', steps: [
        ['One seat left', 'Both copies agree.', '', 'east ok 1 seat; west ok 1 seat; link ok'],
        ['Asha books it', 'The change crosses the network before she gets her answer.', 'asha>east>link>west=booked', 'east ok 0 seats; west ok 0 seats'],
        ['Ben gets the right answer', 'With a working network you can have both.', 'ben>west=seats?', 'ben ok sold out'],
      ] },
      { name: 'Choose correct (CP)', steps: [
        ['The network breaks', 'East and West cannot reach each other.', '!east>link=lost', 'link down broken; east - 1 seat; west - 1 seat'],
        ['Asha tries to book', 'East cannot tell West, so it cannot be sure.', '~asha>east=book', 'east wait not sure'],
        ['It refuses', 'She sees an error. Nobody will ever be promised the same seat twice.', '!east>asha=try later', 'asha bad error; east ok still correct'],
      ] },
      { name: 'Choose available (AP)', steps: [
        ['The network breaks', 'The same split, a different choice.', '!east>link=lost', 'link down broken; east - 1 seat; west - 1 seat'],
        ['East says yes to Asha', 'It uses what it knows.', 'asha>east>asha=booked', 'asha ok booked; east wait 0 seats'],
        ['West says yes to Ben', 'It also uses what it knows.', 'ben>west>ben=booked', 'ben ok booked; west wait 0 seats'],
        ['The network heals', 'Two bookings, one seat. Someone must fix it, and someone gets an apology.', '!east>link>west=compare', 'link ok; east bad conflict; west bad conflict'],
      ] },
    ],
  }),
  points: [
    ['C: consistency', 'Every read sees the latest write, as if there were only one copy.'],
    ['A: availability', 'Every working machine gives a real answer, not an error.'],
    ['P: partition tolerance', 'The system keeps going when messages between machines are lost. You cannot opt out of this one.'],
    ['PACELC', 'The fuller rule: during a Partition choose A or C. Else, choose between Latency and Consistency. The second half matters every day.'],
  ],
  use: ['Correct first for money, stock, seats and unique names', 'Available first for likes, feeds, carts and view counts', 'Decide for each action, not once for the whole system'],
  avoid: ['Saying "we pick two of three". The network will split, so the choice is C or A', 'Calling a database CP or AP without its settings. Many can do either', 'Mixing this C with the C in ACID. They mean different things'],
  say: 'I choose per operation. A booking must be correct, so it goes to one leader and fails if there is no majority. The feed should always load, so it reads the nearest copy and may be a few seconds old.',
  questions: [
    ['Is a system on one machine CA?', 'There is no network between copies, so CAP does not say anything useful. If the machine dies, it is simply down.'],
    ['How often do partitions happen?', 'Rarely for long, but short ones and very slow links happen often. A slow reply looks the same as a lost one.'],
    ['Can you be available and still avoid a conflict?', 'Sometimes. Give each side its own share of the stock, or use data that merges safely, such as a set that only grows.'],
  ],
  more: ['consistency', 'replication', 'leader-election'],
});
