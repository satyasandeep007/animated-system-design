lesson({
  id: 'splitwise', title: 'Splitwise', line: 'Who owes whom, with as few payments as possible',
  idea: 'Keep one number per person: what they paid minus what they used. The numbers always add up to zero, and settling up is matching minus with plus.',
  stage: sketch({
    label: 'Three friends, their expenses and their balances',
    map: ['asha app ledger', 'ben . balance', 'chen . settle'],
    tall: ['asha ben chen', '. app .', 'ledger balance settle'],
    boxes: { asha: 'client:Asha', ben: 'client:Ben', chen: 'client:Chen', app: 'service:Expenses', ledger: ['cells:Paid =', 'Every expense is kept. Balances can always be worked out again from this.'], balance: ['cells:A, B, C = 0 0 0', 'Plus means others owe you. The sum is always zero.'], settle: ['cells:Payments =', 'Who should pay whom.'] },
    wires: 'asha-app ben-app chen-app app-ledger app-balance ?balance-settle',
    flows: [{ name: 'A weekend trip', steps: [
      ['Asha pays 90 for dinner', 'Split equally: 30 each. She paid 90 and used 30, so she is at +60.', 'asha>app>ledger=dinner 90', 'ledger = A:90; balance = *60 -30 -30'],
      ['Ben pays 60 for a taxi', '20 each. Ben goes up by 40.', 'ben>app>ledger=taxi 60', 'ledger = A:90 B:60; balance = 40 *10 -50'],
      ['The sum is zero', '40 + 10 - 50. If it is not, there is a bug.', '', 'app ok adds up'],
      ['Settle up', 'Take the one who owes most and the one who is owed most.', 'balance>settle=match', 'settle = C>A:40; balance = *0 10 -10'],
      ['And again', 'Until everybody is at zero.', 'balance>settle=match', 'settle = C>A:40 C>B:10; balance = *0 *0 *0'],
      ['Two payments', 'Not one for each expense.', '', 'chen ok pays 40 + 10; asha ok; ben ok'],
    ] }],
  }),
  needs: ['Add an expense with a payer and the people who share it', 'Split equally, by exact amounts or by percent', 'Show what everybody owes', 'Suggest a short list of payments'],
  ask: ['Are there groups?', 'More than one currency?', 'What happens to the last cent when 100 is split by 3?', 'Can an expense be edited later?'],
  classes: [
    ['Expense', 'type', ['paidBy', 'amount (cents)', 'shares: Map<person, cents>'], [], 'The shares always add up to the amount.'],
    ['SplitStrategy', 'type', [], ['(amount) => shares'], 'Equal, exact, percent. A strategy.'],
    ['Group', 'class', ['expenses'], ['add(paidBy, amount, split)', 'balances()', 'settle()'], 'Balances are worked out from the expenses.'],
  ],
  why: [
    ['Whole cents', 'Decimals such as 0.1 + 0.2 are not exact in a computer. Count in cents and round only while splitting.'],
    ['Balances from expenses', 'The list of expenses is the truth, so an edit or a delete can never leave a wrong balance.'],
    ['Split as a strategy', 'New ways to split do not touch the group.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'Friends share costs and want to know who pays whom. I ask at once: which currency, and are all parts equal?'],
      ['Money in cents', 'I use whole cents, never 33.33. The numbers with a point are not exact, and three times 33.33 is not 100.'],
      ['Split equally', '100 for three people does not work out. The first ones take one cent more, so the parts always add up to the total.'],
      ['Split exactly', 'Here someone types in the parts. I check the sum at once, because a wrong expense is hard to find later.'],
      ['Save the expenses', 'I keep the expenses and not the debts. The debts can always be worked out from them.'],
      ['Who is up, who is down?', 'You paid: plus. Your part: minus. All balances together are always zero.'],
      ['Settle up', 'The one who owes the most pays the one who gets the most. After each payment at least one person is done, so it ends quickly.'],
      ['Try it', 'Two dinners for three people, a split that does not divide, and a wrong one.'],
    ],
    text: `//@ 1
// Problem: share costs in a group
// Add expenses, see who owes how much, and settle with few payments.

//@ 2 ts
// All money is in whole cents, so nothing is lost by rounding.
type Shares = Map<string, number>; // person to cents
type SplitStrategy = (amount: number) => Shares;
type Expense = { paidBy: string; amount: number; shares: Shares };

//@ 2 js
// All money is in whole cents, so nothing is lost by rounding.
// Shares are a Map from person to cents. A split is a function: amount => shares.

//@ 3 all
// Everyone pays the same. The first few take the spare cents.
const splitEqually = (people: string[]): SplitStrategy => {
  return (amount) => {
    const base = Math.floor(amount / people.length);
    const spare = amount % people.length;
    const shares: Shares = new Map();

    people.forEach((person, index) => {
      shares.set(person, index < spare ? base + 1 : base);
    });

    return shares;
  };
};

//@ 4
// Someone typed in the shares, so check that they add up.
const splitExactly = (parts: Record<string, number>): SplitStrategy => {
  return (amount) => {
    const shares: Shares = new Map(Object.entries(parts));

    let sum = 0;
    for (const share of shares.values()) sum += share;

    if (sum !== amount) throw new Error(\`Shares add up to \${sum}, not \${amount}\`);
    return shares;
  };
};

//@ 1
// Friends who share costs.
class Group {
//@ 1-4

//@ 5
  private expenses: Expense[];

  constructor() {
    this.expenses = [];
  }

  // Save one expense with the part of each person.
  add(paidBy: string, amount: number, split: SplitStrategy) {
    this.expenses.push({ paidBy, amount, shares: split(amount) });
  }

  // Plus means you get money back, minus means you owe.
//@ 6
  balances() {
    const balances = new Map<string, number>();

    const change = (person: string, amount: number) => {
      balances.set(person, (balances.get(person) || 0) + amount);
    };

    for (const expense of this.expenses) {
      change(expense.paidBy, expense.amount);

      for (const [person, share] of expense.shares) {
        change(person, -share);
      }
    }

    return balances;
  }

//@ 5
  // Who pays whom, with few payments.
//@ 7
  settle() {
    const payments: string[] = [];
    let open = this.openBalances();

    while (open.length) {
      const debtor = open[0];               // owes the most
      const creditor = open[open.length - 1]; // gets the most
      const amount = Math.min(-debtor.amount, creditor.amount);

      debtor.amount += amount;
      creditor.amount -= amount;
      payments.push(\`\${debtor.person} pays \${creditor.person} \${amount}\`);

      open = this.sortOpen(open);
    }

    return payments;
  }

  // Everyone who still owes or gets something.
  private openBalances() {
    const list = [...this.balances()].map(([person, amount]) => ({ person, amount }));
    return this.sortOpen(list);
  }

  // Drop the people who are done. Who owes the most comes first.
  private sortOpen(list: { person: string; amount: number }[]) {
    return list
      .filter(entry => entry.amount !== 0)
      .sort((a, b) => a.amount - b.amount);
  }
//@ 1
}
//@ 8

const trip = new Group();
const people = ["Asha", "Ben", "Chen"];

trip.add("Asha", 9000, splitEqually(people));
trip.add("Ben", 6000, splitEqually(people));

for (const [person, amount] of trip.balances()) {
  console.log(person, amount);
}
for (const payment of trip.settle()) {
  console.log(payment);
}

const parts = splitEqually(people)(10000);
console.log([...parts.values()].join(" + ")); // no cent is lost

try {
  trip.add("Chen", 500, splitExactly({ Asha: 100, Ben: 300 })); // 100 is missing
} catch (err) {
  console.log((err as Error).message);
}`, out: `Asha 4000
Ben 1000
Chen -5000
Chen pays Asha 4000
Chen pays Ben 1000
3334 + 3333 + 3333
Shares add up to 400, not 500` },
  how: [
    ['Take a real evening', 'Asha pays 900 for three. Ben pays 300 for himself and Asha. Work it out by hand first.'],
    ['See what is the truth', 'The list of expenses. Balances can always be worked out from it, so do not save them as a second truth.'],
    ['One number per person', 'Paid minus own share. Asha: 900 - 300 - 150 = +450. Ben: 300 - 300 - 150 = -150. Chen: -300. The sum is always 0.'],
    ['Ways to split are strategies', 'Equal, exact, percent. Each takes the amount and returns the shares, which must add up exactly.'],
    ['Settle with few payments', 'The one who owes most pays the one who gets most. One of them is then at zero. Repeat. That needs at most N - 1 payments.'],
  ],
  oops: [
    ['Saving who owes whom for each pair', 'With 10 people that is 45 pairs to keep right. One balance per person is enough.'],
    ['Losing a cent', '100.00 split by 3 is 33.34, 33.33 and 33.33. Someone gets the extra cent, and the sum stays right.'],
    ['"My way always gives the fewest payments"', 'It gives few. Finding the true minimum is a hard problem. Say that honestly.'],
  ],
  words: [
    ['Simplify debts', 'Fewer payments that end in the same balances. This is how the Splitwise app calls it.'],
    ['Greedy algorithm', 'Always take the best next step. Here: the biggest debt and the biggest credit.'],
    ['Net balance', 'What you paid minus your share.'],
    ['Minor units', 'Cents or paise as whole numbers, so nothing is lost by rounding.'],
  ],
  quiz: [
    ['What is the sum of all balances in a group?', ['0', 'The total spent', 'The number of people'], 'What one person gets back, others owe.'],
    ['10,000 paise split by 3. Which result is right?', ['3334, 3333, 3333', '3333, 3333, 3333', '3333.33 three times'], 'The shares must add up to 10,000.'],
    ['How many payments does the simple method need for 5 people at most?', ['4', '10', '5'], 'Each payment brings at least one person to zero, and the last one does it for two.'],
  ],
  remember: ['Expenses are the truth, balances are worked out.', 'Whole cents, and the shares add up exactly.', 'Biggest debt to biggest credit, again and again.'],
  questions: [
    ['Is this the smallest number of payments?', 'Not always. The greedy way needs at most N - 1 payments. Finding the true minimum is NP-hard, because you must find groups that add up to zero. For a few friends, greedy is fine.'],
    ['How do you add currencies?', 'Keep one balance per currency. Convert only when settling, and save the rate that was used.'],
    ['Two people add an expense at the same time?', 'Each is a new row, so nothing is overwritten. For edits, check a version number.'],
  ],
  more: ['strategy', 'cqrs', 'payments'],
});
