lesson({
  id: 'liskov', title: 'Liskov substitution', line: 'The L in SOLID: a child must keep the promises of its parent',
  idea: 'If code works with the parent, it must work with every child, without knowing which one it got.',
  stage: sketch({
    label: 'A program that lets every bird fly',
    map: ['. . sparrow', 'app bird .', '. . penguin'],
    boxes: { app: ['client:Bird show', 'Calls fly() on every bird.'], bird: ['state:Bird', 'What does this type promise?'], sparrow: 'service:Sparrow', penguin: 'service:Penguin' },
    wires: 'app-bird bird-sparrow bird-penguin',
    flows: [
      { name: 'A broken promise', steps: [
        ['Bird promises fly()', 'The show trusts that.', 'app>bird=fly()', 'bird wait can fly'],
        ['A sparrow flies', 'Fine.', 'app>bird>sparrow=fly()', 'sparrow ok flies'],
        ['A penguin throws an error', 'It is a bird in real life, but it cannot keep this promise.', '!app>bird>penguin=fly()', 'penguin bad cannot fly; app down crashed'],
        ['"if penguin" is not a fix', 'Now every caller must know every child.', '!app>bird=which one?', 'app bad ifs everywhere'],
      ] },
      { name: 'An honest type', steps: [
        ['Promise less', 'Every bird can move. How is up to the bird.', 'app>bird=move()', 'bird ok can move'],
        ['The sparrow flies', 'It keeps the promise.', 'app>bird>sparrow=move()', 'sparrow ok flies'],
        ['The penguin swims', 'So does this one. The show needs no special case.', 'app>bird>penguin=move()', 'penguin ok swims; app ok'],
      ] },
    ],
  }),
  points: [
    ['Do not ask for more', 'A child must accept everything the parent accepts.'],
    ['Do not give less', 'A child must deliver at least what the parent promised.'],
    ['Keep the rules', 'If the parent says "the balance is never negative", so must the child.'],
    ['Warning signs', 'A method that throws "not supported", an empty override, or a caller that checks the type.'],
  ],
  use: ['Before you write "extends"', 'When you design an interface that others will implement', 'When tests for the parent should also run on each child'],
  avoid: ['Copying families from biology or geometry. Only behaviour matters', 'Overriding a method to do nothing'],
  say: 'I check that every subtype can stand in for its parent. If one of them would have to throw "not supported", the interface promises too much, and I split it.',
  code: { title: 'The square problem', text: `// Its promise: width and height can be changed one by one.
class Rectangle {
  protected width: number;
  protected height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  // Changes only the width.
  setWidth(width: number) {
    this.width = width;
  }

  // Changes only the height.
  setHeight(height: number) {
    this.height = height;
  }

  // Width times height.
  area() {
    return this.width * this.height;
  }
}

// In maths a square is a rectangle. In code it breaks the promise.
class Square extends Rectangle {
  // Changes the height too. Nobody expects that.
  setWidth(width: number) {
    this.width = width;
    this.height = width;
  }

  // Changes the width too.
  setHeight(height: number) {
    this.width = height;
    this.height = height;
  }
}

// This works with every rectangle, but not with a square.
const stretch = (shape: Rectangle) => {
  shape.setWidth(5);
  shape.setHeight(4);
  return shape.area();
};

console.log("rectangle", stretch(new Rectangle(1, 1)));
console.log("square", stretch(new Square(1, 1)), "but 20 was promised");`, out: `rectangle 20
square 16 but 20 was promised` },
  story: [
    ['☕🤖', 'The replacement', 'Your coffee machine breaks. The shop sends another: "It works just the same".'],
    ['😡', 'It does not', 'You press the button and it says "I only make tea". Same button, broken promise.'],
    ['✅', 'A real replacement', 'A good one makes coffee when you press coffee. It may be faster or quieter, but never less.'],
  ],
  link: 'The old machine is the parent class and the new one is the child. If code works with the parent, it must work with every child.',
  why: 'The whole point of a parent type is that you can use any child without thinking about it. If one child throws "not supported" or behaves in an unexpected way, callers begin to ask which one they have. Then the ifs are back, and nothing is safe any more.',
  how: [
    ['Look at the promise', 'Bird has fly(). So everybody who has a Bird may call fly().'],
    ['Check every child', 'A penguin is a bird, but it cannot fly. fly() would have to throw an error, so the promise is broken.'],
    ['Three rules for a child', 'Do not ask for more than the parent did. Do not give less. Keep what was always true.'],
    ['Fix the types, not the child', 'Bird has eat(). FlyingBird adds fly(). Now the penguin never promises to fly.'],
  ],
  example: ['The square that breaks a rectangle', ['Rectangle promises: setting the width does not change the height.', 'Square extends Rectangle and sets both, because it must stay square.', 'Code: r.width = 5; r.height = 4; expects an area of 20.', 'With a Square it gets 16.', 'Fix: both are shapes with area(), and neither is the parent of the other.']],
  real: [
    ['Read-only lists in Java', 'add() throws UnsupportedOperationException. A famous broken promise.'],
    ['Test doubles', 'A fake database must behave like the real one, or your tests lie.'],
    ['Payment providers', 'If one cannot refund, refund() should not be in the shared interface.'],
  ],
  words: [
    ['Subtype', 'A type that can stand in for another.'],
    ['Precondition', 'What must be true before a call. A child may not ask for more.'],
    ['Postcondition', 'What is true after a call. A child may not give less.'],
  ],
  oops: [
    ['"It compiles, so it is fine"', 'The compiler checks names and types, not promises. Behaviour counts.'],
    ['Overriding a method with nothing in it', 'If a child has nothing to do there, it probably has the wrong parent.'],
  ],
  quiz: [
    ['A child class throws "not supported" for save(). What is the best fix?', ['Move save() out into its own interface', 'Catch the error everywhere', 'Leave save() empty'], 'Types that cannot save should not promise it.'],
    ['The parent accepts any amount. The child refuses amounts below 100. Allowed?', ['No, it asks for more than the parent', 'Yes, it is stricter and so safer', 'Yes, if it is documented'], 'Code that sends 50 worked before and now fails.'],
    ['Why is a square a bad child of a changeable rectangle?', ['Setting one side changes the other', 'It has the wrong name', 'It has no area'], 'If both could not be changed after creation, there would be no problem.'],
  ],
  remember: ['A child must keep all promises of its parent.', '"Not supported" is a warning sign.', 'Fix the family tree, not the caller.'],
  questions: [
    ['How would you fix the square?', 'Do not let it extend Rectangle. Give both a Shape interface with area(), and make them immutable.'],
    ['How do you test for this?', 'Write one set of tests for the parent type and run it against every child.'],
  ],
  more: ['interface-segregation', 'composition', 'oop'],
});
