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
  code: { title: 'A request builder', text: `class HttpRequest {
  constructor(readonly method: string, readonly url: string, readonly body?: string) { Object.freeze(this); }
}
class RequestBuilder {
  private method = 'GET';
  private body?: string;
  constructor(private url: string) {}

  post(body: string) { this.method = 'POST'; this.body = body; return this; }
  use(method: string) { this.method = method; return this; }
  build() {
    if (this.method === 'GET' && this.body) throw new Error('A GET cannot have a body');
    return new HttpRequest(this.method, this.url, this.body);
  }
}

const r = new RequestBuilder('/orders').post('{"item":7}').build();
console.log(r.method, r.url, r.body);
try { new RequestBuilder('/x').post('hi').use('GET').build(); } catch (e) { console.log((e as Error).message); }`, out: `POST /orders {"item":7}
A GET cannot have a body` },
  questions: [
    ['What is a director?', 'An optional class that knows common recipes, such as "a standard report", and drives the builder.'],
    ['Why not setters on the object itself?', 'Then a half-finished object can be used by mistake, and it can change later.'],
  ],
  more: ['factory', 'command'],
});
