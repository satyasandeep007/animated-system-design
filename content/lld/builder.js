lesson({
  id: 'builder', title: 'Builder', line: 'Make a complicated object step by step',
  idea: 'When a constructor has eight arguments and half are optional, name each one and check the whole at the end.',
  stage: sketch({
    label: 'A builder collecting parts and producing a request',
    map: ['code builder request'],
    tall: ['code .', 'builder request'],
    boxes: { code: 'client:Your code', builder: ['cells:RequestBuilder =', 'Collects the parts. Each method returns the builder, so calls can be chained.'], request: ['service:Request', 'The finished object. It cannot be changed any more.'] },
    wires: 'code-builder builder-request',
    flows: [
      { name: 'Build it', steps: [
        ['Start with the address', 'The one thing that is always needed.', 'code>builder=url', 'builder = *url'],
        ['Add a header', 'Skip what you do not need.', 'code>builder=header', 'builder = url *head'],
        ['Add a body and a timeout', 'In any order. Each call says what it sets.', 'code>builder=body, timeout', 'builder = url head *body *time'],
        ['build() checks everything', 'A body with a GET? It refuses here, not deep inside the network code.', 'builder>request=build()', 'request ok valid, frozen'],
      ] },
      { name: 'Without it', steps: [
        ['new Request(url, null, null, 3000, true)', 'What is true? What was the second null?', '!code>request=5 mystery values', 'request bad swapped two'],
      ] },
    ],
  }),
  points: [
    ['Readable', 'Every value has a name at the place where it is set.'],
    ['Checked once', 'build() is the one place that says if the parts fit together.'],
    ['Immutable result', 'The builder changes, the finished object does not.'],
    ['Named options', 'In TypeScript, Python or Kotlin, an options object or named arguments often do the same with less code.'],
  ],
  use: ['Many optional parts', 'Rules between the parts', 'Test data: aUser().withAge(17).build()'],
  avoid: ['A builder for an object with three fields', 'Reusing one builder for two objects without a reset'],
  say: 'The query has many optional filters and some do not fit together. A builder names each one and checks the combination in build(), so an invalid query cannot exist.',
  code: { title: 'A request builder', text: `// The finished request. Nobody can change it any more.
class HttpRequest {
  method: string;
  url: string;
  body: string | null;

  constructor(method: string, url: string, body: string | null) {
    this.method = method;
    this.url = url;
    this.body = body;
    Object.freeze(this); // from now on it cannot change
  }
}

// Collects the parts, one call after another.
class RequestBuilder {
  private url: string;
  private method: string;
  private body: string | null;

  constructor(url: string) {
    this.url = url;
    this.method = "GET";
    this.body = null;
  }

  // Each step returns the builder, so calls can be put in a row.
  withMethod(method: string) {
    this.method = method;
    return this;
  }

  // What to send along.
  withBody(body: string) {
    this.body = body;
    return this;
  }

  // Check everything once, at the end, then make the request.
  build() {
    if (this.method === "GET" && this.body) {
      throw new Error("A GET cannot have a body");
    }
    return new HttpRequest(this.method, this.url, this.body);
  }
}

const request = new RequestBuilder("/orders")
  .withMethod("POST")
  .withBody('{"item":7}')
  .build();
console.log(request.method, request.url, request.body);

try {
  new RequestBuilder("/orders").withBody("hi").build();
} catch (err) {
  console.log((err as Error).message);
}`, out: `POST /orders {"item":7}
A GET cannot have a body` },
  story: [
    ['🥪', 'Your own sandwich', '"Brown bread. Cheese. No onions. Extra pickles." You say it one after the other.'],
    ['✅', 'Ready?', 'At the end they ask "is that all?" and check: bread chosen, something on it. Good.'],
    ['😵', 'The other way', 'Imagine a form: sandwich(true, false, null, 2, false, true). What was the fourth one again?'],
  ],
  link: 'Each wish is a method of the builder. "Is that all?" is build(), which checks everything and hands you the finished object.',
  why: 'A constructor with eight values is hard to read and easy to get wrong: swap two numbers and nobody notices. With many optional parts you would need many constructors. A builder names each part, lets you leave some out, and checks the whole at the end.',
  how: [
    ['Start with what is needed', 'new RequestBuilder("/orders"). Required things go here, so they cannot be forgotten.'],
    ['Add parts by name', '.method("POST").header("Accept", "json").timeout(500). Each method returns the builder, so you can go on.'],
    ['Check at the end', 'build() tests rules that span several parts, such as "a GET has no body".'],
    ['Hand out a finished object', 'It cannot be changed any more. No half built object is ever seen by others.'],
  ],
  example: ['Read these two lines', ['new Request("/orders", "POST", null, 500, true, false, 3)', 'What is true? What is 3? You have to look it up.', 'new RequestBuilder("/orders").method("POST").timeout(500).retries(3).build()', 'No need to look anything up.', 'And if you forget the body of a POST, build() tells you right away.']],
  real: [
    ['SQL builders', 'select("name").from("users").where(...). The query is made at the end.'],
    ['Java', 'StringBuilder and HttpRequest.newBuilder().'],
    ['Test data', 'anOrder().withItems(3).paid().build() makes tests easy to read.'],
  ],
  words: [
    ['Fluent interface', 'Methods that return the object, so calls can be chained.'],
    ['Immutable', 'It cannot be changed after it is made.'],
    ['Telescoping constructor', 'Many constructors, each with one more value.'],
  ],
  oops: [
    ['A builder for three fields', 'In TypeScript or Python, named options do the job: request({ url, timeout: 500 }).'],
    ['No check in build()', 'Then it is only a long way to write a constructor. The check is half of the value.'],
  ],
  quiz: [
    ['Why does each method return the builder?', ['So calls can be chained', 'To save memory', 'So it can be tested'], 'builder.a().b().c().build() reads like a sentence.'],
    ['Where do you check "a GET may not have a body"?', ['In build()', 'In the method for the body', 'In the caller'], 'The method might be set after the body. Only at the end everything is known.'],
    ['What is a simpler choice in TypeScript for few options?', ['One object with named fields', 'A singleton', 'Eight constructors'], 'You get names and optional parts without an extra class.'],
  ],
  remember: ['Name each part, check at build().', 'The finished object does not change.', 'For few options, a plain options object is enough.'],
  questions: [
    ['What is a director?', 'An optional class that knows common recipes, such as "a standard report", and drives the builder.'],
    ['Why not setters on the object itself?', 'Then a half-finished object can be used by mistake, and it can change later.'],
  ],
  more: ['factory', 'command'],
});
