lesson({
  id: 'mediator', title: 'Mediator', line: 'Let parts talk through one middle object instead of to each other',
  idea: 'When many objects react to each other, put the rules in one mediator. Each part only tells the mediator what happened.',
  stage: sketch({
    label: 'A checkout form where every field reports to one form object',
    map: ['method . coupon', '. form .', 'terms . pay'],
    tall: ['method coupon', 'form', 'terms pay'],
    boxes: { form: ['service:Checkout form', 'Holds every rule about who reacts to what.'], method: ['state:Pay method', 'Card, UPI or cash.'], coupon: ['state:Coupon box', 'Hidden for cash.'], terms: ['state:Terms box', 'Must be ticked.'], pay: ['state:Pay button', 'Off until ready.'] },
    wires: 'method-form coupon-form terms-form pay-form',
    flows: [
      { name: 'Through the form', steps: [
        ['Cash is chosen', 'The method field only tells the form.', 'method>form=changed: cash', 'method ok cash'],
        ['The form applies the rules', 'Cash means no coupon, so it hides the box.', 'form>coupon=hide', 'coupon off hidden'],
        ['Terms are ticked', 'Again, only the form hears it.', 'terms>form=ticked', 'terms ok ticked'],
        ['Now the button can work', 'The form checks all fields and turns Pay on.', 'form>pay=enable', 'pay ok enabled'],
      ] },
      { name: 'Without it', steps: [
        ['Every field knows every other', 'Method changes coupon and pay, terms changes pay, coupon changes pay.', '~method>form=calls 3 fields', 'form wait 12 links'],
        ['Add a gift card field', 'Four classes must learn about it.', '!form>pay=edit 4 classes', 'pay bad wrong state'],
      ] },
    ],
  }),
  points: [
    ['Parts know only the mediator', 'They say "I changed", not "you, hide yourself".'],
    ['Rules in one place', 'Who reacts to what is readable in one class.'],
    ['Fewer links', 'n parts need n links, not n x n.'],
    ['Watch its size', 'A mediator that knows everything can turn into a god object.'],
  ],
  use: ['Forms and screens where fields depend on each other', 'Chat rooms, auctions and games where many players react to each other', 'Workflows where several services must be coordinated'],
  avoid: ['Two parts that talk directly, where a mediator adds nothing', 'Putting business logic of every part into the mediator'],
  say: 'The checkout fields do not call each other. Each one reports to the form, and the form holds the rules: cash hides the coupon, and Pay is on only when a method is chosen and the terms are ticked.',
  code: { title: 'The form holds the rules', text: `// Holds every rule about how the fields affect each other.
class CheckoutForm {
  method = "";
  terms = false;
  couponShown = true;
  payEnabled = false;

  // Every field calls this, and nothing else.
  changed(field: string, value: string | boolean) {
    if (field === "method") {
      this.method = String(value);
      this.couponShown = this.method !== "cash";
    }
    if (field === "terms") this.terms = Boolean(value);
    this.payEnabled = this.method !== "" && this.terms;
  }

  // What the screen should show now.
  view() {
    return \`coupon \${this.couponShown ? "shown" : "hidden"}, pay \${this.payEnabled ? "on" : "off"}\`;
  }
}

const form = new CheckoutForm();
form.changed("method", "cash");
console.log(form.view());
form.changed("terms", true);
console.log(form.view());
form.changed("method", "upi");
console.log(form.view());`, out: `coupon hidden, pay off
coupon hidden, pay on
coupon shown, pay on` },
  story: [
    ['🛫', 'Planes at an airport', 'Pilots do not call each other to decide who lands first.'],
    ['🗼', 'They talk to the tower', 'Each pilot tells the tower where it is, and the tower gives orders.'],
    ['✈️', 'A new plane arrives', 'It needs one radio channel, not a line to every other plane.'],
  ],
  link: 'The tower is the mediator and the planes are the parts. Each plane talks to one place, and the rules about landing live there.',
  why: 'When objects react to each other directly, every new one must learn about all the old ones. The links grow as a square, and nobody can read the rules any more because they are spread across every class. A mediator puts the rules in one place and keeps each part simple and reusable.',
  how: [
    ['Find the chatty group', 'Fields, players or services that change each other.'],
    ['Make one mediator', 'A class with changed(part, value).'],
    ['Parts report, they do not command', 'The coupon box never hides the pay button itself.'],
    ['Write the rules in the mediator', 'Each rule reads the state and updates the parts.'],
    ['Split it if it grows', 'One mediator per screen or per workflow, not one for the whole app.'],
  ],
  example: ['Counting links', ['5 fields that all affect each other.', 'Direct links: 5 x 4 = 20 calls to keep right.', 'With a mediator: 5 links, one per field.', 'A sixth field: 10 new links without it, 1 with it.', 'And the rules are on one screen of code.']],
  real: [
    ['UI frameworks', 'A form or a page component that coordinates its inputs.'],
    ['Chat rooms', 'Users send to the room, and the room delivers to the others.'],
    ['Saga orchestrator', 'One service tells the others what to do next, instead of them calling each other.'],
  ],
  words: [
    ['Mediator', 'The middle object that holds the rules.'],
    ['Colleague', 'A part that talks only through the mediator.'],
    ['God object', 'A class that knows and does too much.'],
  ],
  oops: [
    ['The mediator does the work of each part', 'It should coordinate, not validate cards or format coupons.'],
    ['Parts still call each other "just this once"', 'Then the rules are in two places again.'],
  ],
  quiz: [
    ['What do parts know about?', ['Only the mediator', 'Every other part', 'Nothing at all'], 'That is what keeps each part simple.'],
    ['Mediator or observer?', ['Mediator decides what happens next, observer only broadcasts', 'They are the same', 'Observer has a central rule book'], 'A mediator holds the rules. Observers just get told.'],
    ['What is the main risk?', ['The mediator becomes a god object', 'Too many threads', 'Slow network calls'], 'Keep one mediator per screen or workflow.'],
  ],
  remember: ['Parts report, the mediator decides.', 'n links instead of n x n.', 'Keep the mediator small.'],
  questions: [
    ['Mediator or facade?', 'A facade gives outsiders a simple door into a group, and the parts do not know it. With a mediator, the parts themselves talk through it.'],
    ['Where is it in a backend?', 'A saga orchestrator is a mediator between services. Choreography, where each service listens to events, is the version without one.'],
  ],
  more: ['observer', 'facade', 'saga', 'command'],
});
