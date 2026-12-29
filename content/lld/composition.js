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
  code: { title: 'One robot, any abilities', text: `//@ ts
// Something a robot can do.
interface Ability {
  act(): string;
}

//@ all
// Three abilities. Each one is a small object with act().
const walk: Ability = { act: () => "walks" };
const talk: Ability = { act: () => "talks" };
const fly: Ability = { act: () => "flies" };

// A robot has abilities. It is not a kind of ability.
class Robot {
  private name: string;
  private abilities: Ability[];

  constructor(name: string, abilities: Ability[]) {
    this.name = name;
    this.abilities = abilities;
  }

  // New abilities can come while the program runs.
  learn(ability: Ability) {
    this.abilities.push(ability);
  }

  // Ask each ability in turn.
  show() {
    const actions = this.abilities.map(ability => ability.act());
    return \`\${this.name} \${actions.join(" and ")}\`;
  }
}

const bolt = new Robot("Bolt", [walk, talk]);
console.log(bolt.show());

bolt.learn(fly);
console.log(bolt.show());`, out: `Bolt walks and talks
Bolt walks and talks and flies` },
  story: [
    ['🧸', 'Toys from one mould', 'A factory has a mould for a dog. For a flying dog it needs a new mould, and for a flying, singing dog another.'],
    ['🧱', 'Building blocks', 'With blocks you take a body and add wings, wheels or a speaker. Any mix works.'],
    ['🔁', 'Change it later', 'No longer want wings? Take them off and put on wheels. With a mould you would have to start again.'],
  ],
  link: 'Moulds are inheritance: you decide once and for all. Blocks are composition: an object has parts, and parts can be changed.',
  why: 'Inheritance looks like the easy way to reuse code. But a class has one place in the family tree, and real things do not fit in one tree. Add "can fly" and "can swim" and you soon need a class for every mix. And a small change in the parent can break all its children.',
  how: [
    ['Find what differs', 'Robots differ in how they move and how they talk.'],
    ['Make a small interface for each', 'Mover with move(), Speaker with speak().'],
    ['Write the parts', 'Walks, Rolls, Flies. Beeps, Talks. Each is small and can be tested alone.'],
    ['Put parts into the object', 'new Robot(new Flies(), new Talks()). The robot passes the work on: move() calls mover.move().'],
    ['Change parts when needed', 'Wing broken? robot.mover = new Walks(). An inherited method cannot be changed while the program runs.'],
  ],
  example: ['Count the classes', ['3 ways to move, 3 ways to talk, 2 kinds of power.', 'With inheritance: one class for each mix, 3 x 3 x 2 = 18.', 'With composition: 3 + 3 + 2 = 8 parts and one Robot.', 'A fourth way to talk: 6 more classes, or 1 more part.']],
  real: [
    ['React', 'Components are put into components. Nobody inherits from Button.'],
    ['Game engines', 'A game object has parts: position, picture, sound, body.'],
    ['Go and Rust', 'Have no class inheritance at all, and people build large systems in them.'],
  ],
  words: [
    ['Is a', 'A van is a car. This may be inheritance.'],
    ['Has a', 'A car has an engine. This is composition.'],
    ['Delegation', 'Passing the work on to a part you hold.'],
  ],
  oops: [
    ['"Never use inheritance"', 'It is fine for a real and stable "is a", such as your own error types. Prefer composition for the rest.'],
    ['class Stack extends ArrayList', 'Then a stack also has insert in the middle. A stack should have a list, not be one.'],
  ],
  quiz: [
    ['A car and an engine. What is the relation?', ['The car has an engine', 'The car is an engine', 'The engine is a car'], 'So the engine is a field of the car.'],
    ['What is the problem of a deep family tree?', ['A change at the top can break everything below', 'It uses a lot of disk space', 'It cannot be drawn'], 'This is called the fragile base class problem.'],
    ['What can composition do that inheritance cannot?', ['Change behaviour while the program runs', 'Reuse code', 'Have methods'], 'You just put in another part.'],
  ],
  remember: ['Ask: is a, or has a?', 'Small parts, freely mixed.', 'Prefer composition, and use inheritance with care.'],
  questions: [
    ['When is inheritance the right choice?', 'When there is a true and stable "is a", the parent is made to be extended, and every child keeps all its promises.'],
    ['What is the diamond problem?', 'A class has two parents that both define the same method. Which one counts? Composition avoids the question.'],
  ],
  more: ['strategy', 'decorator', 'liskov'],
});
