lesson({
  id: 'transactions', title: 'Transactions and locks', line: 'All of it happens, or none of it',
  idea: 'A transaction protects you from crashes. The isolation level decides how well it protects you from other people working at the same time.',
  stage: sketch({
    label: 'Two people changing bank balances at the same time',
    map: ['asha alice', 'ben bob'],
    boxes: { asha: 'client:Transfer 1', ben: 'client:Transfer 2', alice: ['store:Alice', 'One row with one balance.'], bob: 'store:Bob' },
    wires: 'asha-alice ben-alice ?asha-bob ?ben-bob',
    flows: [
      { name: 'A crash halfway', steps: [
        ['Move 100 from Alice to Bob', 'Two changes that belong together.', '', 'alice - 500; bob - 200'],
        ['Take from Alice', 'This is written.', 'asha>alice=-100', 'alice wait 400'],
        ['The server dies', 'Without a transaction, 100 has disappeared.', '!asha>bob=+100', 'asha down crashed; bob - 200'],
        ['With a transaction', 'There was no COMMIT, so the database puts everything back.', '', 'alice ok 500; bob ok 200'],
      ] },
      { name: 'A lost update', steps: [
        ['Both read 500', 'Two transfers start in the same moment.', 'alice>asha=500 | alice>ben=500', 'alice - 500; asha wait has 500; ben wait has 500'],
        ['Transfer 1 writes 400', '500 minus 100.', 'asha>alice=400', 'alice ok 400'],
        ['Transfer 2 writes 450', '500 minus 50. It never saw the first change.', '!ben>alice=450', 'alice bad 450, not 350'],
      ] },
      { name: 'Lock the row', steps: [
        ['Transfer 1 reads and locks', 'SELECT ... FOR UPDATE.', 'asha>alice=lock', 'alice wait locked; asha ok has 500'],
        ['Transfer 2 waits', 'It cannot read this row for update until the lock is free.', '~ben>alice=lock?', 'ben wait waiting'],
        ['Transfer 1 commits', 'The lock is released.', 'asha>alice=400', 'alice ok 400; asha ok done'],
        ['Transfer 2 sees the truth', 'It reads 400 and writes 350.', 'ben>alice=350', 'alice ok 350; ben ok done'],
      ] },
      { name: 'Deadlock', steps: [
        ['1 locks Alice, 2 locks Bob', 'They move money in opposite directions.', 'asha>alice=lock | ben>bob=lock', 'alice wait held by 1; bob wait held by 2'],
        ['Each wants the other row', 'Both will wait for ever.', '!asha>bob=lock? | !ben>alice=lock?', 'asha bad waiting; ben bad waiting'],
        ['The database ends one of them', 'It notices the circle and cancels one, which must try again.', '', 'ben down cancelled; asha ok done; bob ok; alice ok'],
        ['Avoid it', 'Always lock in the same order, for example the smaller account id first.', '', 'ben ok retried'],
      ] },
    ],
  }),
  points: [
    ['ACID', 'Atomic: all or nothing. Consistent: rules hold. Isolated: others do not get in the way. Durable: it survives a crash.'],
    ['Read committed', 'You only see finished work, but the same query can give two answers in one transaction.'],
    ['Repeatable read', 'You see one snapshot for the whole transaction. In Postgres, a clashing update fails and you retry.'],
    ['Serializable', 'The result is the same as running one after another. Safest, and some transactions must be retried.'],
  ],
  use: ['Two or more changes that must succeed together', 'A lock when many people fight over the same row', 'A version check when clashes are rare'],
  avoid: ['Calling another service while a transaction is open', 'Long transactions that hold locks', 'Reading a value, changing it in code and writing it back with no lock'],
  say: 'Both account rows change in one transaction. I lock them in id order with SELECT FOR UPDATE, check the balance, write two ledger rows and commit. Nothing slow happens inside, and the client sends an idempotency key so a retry is safe.',
  code: { title: 'A safe transfer', text: `BEGIN;
-- same order every time, so two transfers can never wait for each other
SELECT id, balance FROM accounts WHERE id IN (1, 2) ORDER BY id FOR UPDATE;

UPDATE accounts SET balance = balance - 100 WHERE id = 1 AND balance >= 100;
-- 0 rows changed means not enough money: ROLLBACK
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;` },
  story: [
    ['💸', 'Lending money', 'You hand 500 to Ben. Your pocket has 500 less, his has 500 more. Both must happen.'],
    ['⚡', 'The light goes out', 'In the middle the lights fail. If your money is gone and Ben has nothing, someone will be angry.'],
    ['↩️', 'All or nothing', 'So you agree: if anything goes wrong, we go back to how it was before.'],
    ['🚪', 'Two at once', 'And if two people take money from the same drawer, only one may open it at a time.'],
  ],
  link: 'All or nothing is atomicity. One at a time at the drawer is isolation. Both are parts of ACID.',
  why: 'Real changes touch several rows. A crash in the middle would leave half of a change behind. And while you work, others change the same rows. A transaction makes a group of changes look like one single step, both for crashes and for other people.',
  how: [
    ['BEGIN, change, COMMIT', 'Everything between BEGIN and COMMIT is one unit. If something fails, ROLLBACK removes all of it.'],
    ['It survives a crash', 'Before the database says "done", it writes the change to a log on disk. After a crash it reads the log and finishes or removes what was open.'],
    ['Isolation is a dial', 'Read committed: you only see saved data. Repeatable read: what you read stays the same during your transaction. Serializable: as if everyone went one after the other. More safety means more waiting or more retries.'],
    ['Lock when you read to change', 'SELECT ... FOR UPDATE takes the row. Others who want it wait until you commit.'],
    ['Or check a version', 'UPDATE ... WHERE id = 7 AND version = 3. If no row was changed, someone was faster, so read again and retry.'],
  ],
  example: ['Two people take 400 from 500', ['Both read the balance: 500. Both think "enough".', 'Both write 100. The bank paid out 800 and the account says 100.', 'With a lock: Ben waits until Asha is done and then reads 100. He gets "not enough".', 'Shorter still: UPDATE accounts SET balance = balance - 400 WHERE id = 1 AND balance >= 400.', 'Changed one row? Paid. Changed none? Not enough money.']],
  real: [
    ['Money and stock', 'Anything where a half change or a double sale is a real loss.'],
    ['Order plus items', 'An order without its items makes no sense, so save them together.'],
    ['PostgreSQL and SQL Server', 'Start at read committed by default. MySQL starts at repeatable read.'],
  ],
  words: [
    ['ACID', 'Atomic, consistent, isolated, durable. The four promises of a transaction.'],
    ['Lost update', 'Two people change the same value and one change disappears.'],
    ['Deadlock', 'Two transactions each wait for a row the other one holds. The database stops one of them.'],
    ['Optimistic locking', 'Do not lock. Check at the end if someone else changed it.'],
  ],
  oops: [
    ['"I use a transaction, so there is no race"', 'At read committed, read then write can still lose updates. Lock the row, or put the check in the UPDATE.'],
    ['Calling a payment company inside a transaction', 'The rows stay locked while you wait for the network. Keep transactions short.'],
  ],
  quiz: [
    ['The power fails after the first of two updates in a transaction. What is there after the restart?', ['Neither of the two', 'Only the first', 'Both'], 'It was never committed, so the database removes it.'],
    ['Many people rarely edit the same record. Which fits better?', ['Optimistic locking with a version', 'A lock for every reader', 'No protection'], 'Clashes are rare, so do not make everybody wait. Retry when one happens.'],
    ['How do you avoid deadlocks?', ['Always lock rows in the same order', 'Use longer transactions', 'Lock the whole database'], 'If all take the lower id first, no circle of waiting can form.'],
  ],
  remember: ['All or nothing, and safe after COMMIT.', 'A transaction alone does not stop lost updates.', 'Put the check into the UPDATE when you can.'],
  questions: [
    ['Pessimistic or optimistic?', 'Pessimistic locks first, good when clashes are common. Optimistic checks a version number at the end and retries, good when they are rare.'],
    ['What is a write skew?', 'Two transactions read the same facts and change different rows, breaking a rule together. For example two doctors both go off duty. Serializable prevents it, or lock the rows you read.'],
    ['How do you do this across two services?', 'You cannot with one database transaction. Use a saga with undo steps, and an outbox for the events.'],
  ],
  more: ['idempotency', 'saga', 'distributed-locks', 'payments'],
});
