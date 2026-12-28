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
  code: { title: 'The square problem', text: `class Rectangle {
  constructor(protected w: number, protected h: number) {}
  setWidth(w: number) { this.w = w; }
  setHeight(h: number) { this.h = h; }
  area() { return this.w * this.h; }
}
class Square extends Rectangle {
  setWidth(w: number) { this.w = this.h = w; }   // breaks the promise that
  setHeight(h: number) { this.w = this.h = h; }  // width and height are separate
}

const stretch = (r: Rectangle) => { r.setWidth(5); r.setHeight(4); return r.area(); };
console.log('rectangle', stretch(new Rectangle(1, 1)));
console.log('square', stretch(new Square(1, 1)), 'but 20 was promised');`, out: `rectangle 20
square 16 but 20 was promised` },
  questions: [
    ['How would you fix the square?', 'Do not let it extend Rectangle. Give both a Shape interface with area(), and make them immutable.'],
    ['How do you test for this?', 'Write one set of tests for the parent type and run it against every child.'],
  ],
  more: ['interface-segregation', 'composition', 'oop'],
});
