lesson({
  id: 'composition', title: 'Composition over inheritance', line: 'Build from parts instead of family trees',
  idea: 'Inheritance fixes what an object is. Composition lets you choose what it has, and change it later.',
  stage: sketch({
    label: 'Robots built by inheritance and by plugging in parts',
    map: ['robot walks speaks', 'walker talker both'],
    tall: ['robot walks', 'walker speaks', 'talker both'],
    boxes: { robot: ['service:Robot', 'Holds a list of abilities. It does not care which ones.'], walks: 'state:Walk', speaks: 'state:Talk', walker: 'service:WalkingRobot', talker: 'service:TalkingRobot', both: 'service:WalkTalkRobot' },
    wires: 'robot-walks robot-speaks ?walker-both ?talker-both',
    flows: [
      { name: 'Family tree', steps: [
        ['A walking robot', 'Robot gets a subclass.', 'robot>walker=extends', 'walker ok'],
        ['A talking robot', 'Another subclass.', 'robot>talker=extends', 'talker ok'],
        ['One that does both', 'Which parent? Most languages allow only one, so code gets copied.', '!walker>both=copy | !talker>both=copy', 'both bad copied code'],
        ['Add flying and swimming', 'Four abilities make up to 15 combinations. That is a class for each.', '', 'both bad 15 classes'],
      ] },
      { name: 'Parts', steps: [
        ['Abilities are small objects', 'Each does one thing.', '', 'walks ok; speaks ok'],
        ['Plug in what you need', 'One Robot class covers every combination.', 'walks>robot=has | speaks>robot=has', 'robot ok walks, talks'],
        ['Change it while it runs', 'The leg is broken? Take the part out. You cannot change a parent class at run time.', '!robot>walks=remove', 'robot ok talks; walks down'],
      ] },
    ],
  }),
  points: [
    ['Is a or has a', 'A savings account is an account. A car has an engine. Most relations are "has a".'],
    ['Loose coupling', 'A part is used through its interface, so it can be replaced or faked in a test.'],
    ['Fragile base class', 'A small change in a parent can break children that nobody remembered.'],
    ['Seen everywhere', 'Strategy, decorator and dependency injection are all composition.'],
  ],
  use: ['Behaviour that mixes in many ways', 'Behaviour that changes at run time', 'Code you want to test in small pieces'],
  avoid: ['Inheriting only to reuse a few lines', 'More than two levels of inheritance', 'Wrapping everything in tiny objects when one class is clear'],
  say: 'I use inheritance only when the child can really stand in for the parent. Otherwise I pass the behaviour in as a part behind an interface, so I can mix, replace and test it.',
  code: { title: 'One robot, any abilities', text: `interface Ability { act(): string; }
const walk: Ability = { act: () => 'walks' };
const talk: Ability = { act: () => 'talks' };
const fly: Ability = { act: () => 'flies' };

class Robot {
  constructor(private name: string, private abilities: Ability[]) {}
  learn(a: Ability) { this.abilities.push(a); }
  show() { return this.name + ' ' + this.abilities.map(a => a.act()).join(' and '); }
}

const bolt = new Robot('Bolt', [walk, talk]);
console.log(bolt.show());
bolt.learn(fly);
console.log(bolt.show());`, out: `Bolt walks and talks
Bolt walks and talks and flies` },
  questions: [
    ['When is inheritance the right choice?', 'When there is a true and stable "is a", the parent is made to be extended, and every child keeps all its promises.'],
    ['What is the diamond problem?', 'A class has two parents that both define the same method. Which one counts? Composition avoids the question.'],
  ],
  more: ['strategy', 'decorator', 'liskov'],
});
