lesson({
  id: 'mock-interview', title: 'A sample interview', line: 'A ticket shop designed in 45 minutes, sentence by sentence',
  idea: 'Read what a good candidate says, and why it works. Then try the same with another system.',
  blocks: [
    { type: 'plain', text: 'The task: "Design a website that sells concert tickets." You hear only this one sentence. Below is what the candidate says at each point, with a short remark on why it helps. The conversation is made up.' },
    { type: 'table', title: 'Minute 0 to 5: agree on the task', head: ['The candidate says', 'Why it works'], rows: [
      ['"I would focus on three things: see free seats, hold them, and pay. I would leave out resale and suggestions. Is that fine?"', 'Makes the task small, and asks'],
      ['"Is it a small theatre or a stadium that is sold out in minutes?"', 'This one answer changes the whole design'],
      ['"So the worst moment is the start of the sale. Let me assume 2 million visitors and 50,000 seats."', 'Finds the hard part and says the assumption aloud'],
      ['"Selling a seat twice must never happen. The seat map may be a second old. Do you agree?"', 'Says what must be exact and what need not be']] },
    { type: 'table', title: 'Minute 5 to 9: numbers that matter', head: ['The candidate says', 'Why it works'], rows: [
      ['"2 million in the first minute are over 30,000 a second. But only 50,000 seats can be sold."', 'Shows that more servers do not help'],
      ['"If I let in 500 people a second, that is maybe 1,000 writes a second. One SQL database can do that."', 'A number that leads to a decision'],
      ['"Storage is tiny here, so I will skip it."', 'Does not calculate for show']] },
    { type: 'table', title: 'Minute 9 to 15: API and tables', head: ['The candidate says', 'Why it works'], rows: [
      ['"POST /holds with the seats and an idempotency key. The answer is a hold with an end time."', 'Thinks of retries without being asked'],
      ['"One row for each seat of each show, with state, hold and held_until."', 'The table makes the rule possible'],
      ['"The key is show and seat, so a seat cannot exist twice."', 'Lets the database protect the data']] },
    { type: 'table', title: 'Minute 15 to 25: the big picture', head: ['The candidate says', 'Why it works'], rows: [
      ['"I will follow one fan from start to end."', 'The interviewer can follow, and no box stands there without a reason'],
      ['"The page comes from the CDN. Then there is a waiting room that lets in 500 a second."', 'Solves the peak before it reaches the servers'],
      ['"The map comes from a copy in Redis. The hold goes to SQL."', 'Repeats the difference between showing and deciding'],
      ['"Should I go deeper into the hold or into the waiting room?"', 'Leaves the choice to the interviewer']] },
    { type: 'table', title: 'Minute 25 to 38: the hard part', head: ['The candidate says', 'Why it works'], rows: [
      ['"The simple way is to look and then save. With two people at once both see free, so that is wrong."', 'Shows the bug first'],
      ['"I could lock the row. That is right, but 300 people who wait keep 300 connections busy."', 'Names a second way and its price'],
      ['"I take one conditional update: set held if it is free. One row changed means yes, none means no."', 'Decides, and gives the reason'],
      ['"If the payment comes after the hold has ended, I check again and give the money back."', 'Thinks of the ugly case alone'],
      ['Interviewer: "And if the server crashes after the hold?" "The end time is in the row, so the seat gets free by itself."', 'Calm, short, and correct']] },
    { type: 'table', title: 'Minute 38 to 45: failure and the end', head: ['The candidate says', 'Why it works'], rows: [
      ['"If Redis is lost, the map is built again from SQL in a second. Nothing is sold wrongly."', 'Knows which parts may fail'],
      ['"I would watch holds per second, failed payments, and seats sold twice, which must be zero."', 'Thinks about the day after the launch'],
      ['"To sum up: the crowd is slowed down, one update decides, and holds end by themselves. With more time I would look at bots."', 'Three sentences that stay in the mind']] },
    { type: 'oops', title: 'The same interview, done badly', items: [
      ['"I would use Kubernetes, Kafka, Cassandra and Redis."', 'First the problem, then the tools. Each box needs a reason.'],
      ['Ten minutes of storage calculations', 'Only numbers that change a decision.'],
      ['Silence for four minutes while drawing', 'Think aloud. They cannot judge what they do not hear.'],
      ['"That cannot happen."', '"Good point. Then this would happen, and I would handle it like this."']] },
  ],
  questions: [
    ['What if the interviewer disagrees with me?', 'Take it as a hint and not as an attack. "That is a good point. If that is so, I would change this part." Changing your mind for a reason is a strength.'],
    ['How do I practise alone?', 'Set a clock to 45 minutes, record yourself on the phone, and draw on paper. Listen to it afterwards. It is not pleasant, but nothing helps more.'],
    ['How is an LLD interview different?', 'The scope is smaller and you write code. The rhythm is the same: ask, name the classes, write the main case, then the ugly cases, then what could change.'],
  ],
  more: ['ticket-sale', 'hld-interview', 'study-plan', 'cheat-sheet'],
});
