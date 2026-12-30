lesson({
  id: 'sidecar', title: 'Sidecar and service mesh', line: 'Put shared network jobs in a helper next to each service',
  idea: 'Retries, TLS, metrics and routing are the same for every service. Run them in a small helper process beside each one instead of in every codebase.',
  stage: sketch({
    label: 'Two services talking through their sidecars, set up by a control plane',
    map: ['. control .', 'orders side1 side2', '. . pay'],
    tall: ['control .', 'orders side1', 'pay side2'],
    boxes: { orders: ['service:Orders', 'Only business code. Calls localhost.'], side1: ['edgebox:Sidecar', 'Next to Orders. TLS, retries, metrics.'], side2: ['edgebox:Sidecar', 'Next to Payments. Checks who is calling.'], pay: ['service:Payments', 'Only business code.'], control: ['state:Control plane', 'Sends rules and certificates to every sidecar.'] },
    wires: 'orders-side1 side1-side2 side2-pay control-side1 control-side2',
    flows: [
      { name: 'One call', steps: [
        ['Orders calls payments', 'It calls its own sidecar on localhost, in plain text.', 'orders>side1=POST /charge', 'side1 wait'],
        ['Sidecar to sidecar', 'Encrypted, with a timeout and one retry, and the call is measured.', 'side1>side2=mTLS, traced', 'side2 ok who: orders'],
        ['Into payments', 'Payments gets a normal local call.', 'side2>pay=POST /charge', 'pay ok charged'],
        ['Change a rule for all', 'A new timeout is pushed to every sidecar. No service is rebuilt.', 'control>side1=timeout 800 ms', 'side1 ok new rule; side2 ok new rule'],
      ] },
    ],
  }),
  points: [
    ['Sidecar', 'A helper process deployed with each service, sharing its machine or pod.'],
    ['Ambassador', 'A sidecar that only handles calls going out, such as to a slow outside API.'],
    ['Service mesh', 'Sidecars everywhere plus a control plane that configures them all.'],
    ['Language free', 'The same retries and TLS for Go, Java and Node services.'],
  ],
  use: ['Many services in many languages that all need TLS, retries and metrics', 'Rules that must change without rebuilding services', 'Zero trust: every call checked, inside the network too'],
  avoid: ['A few services in one language, where a shared library is simpler', 'Very tight latency budgets, since each call gets two extra hops'],
  say: 'Every service gets a sidecar proxy. It does mutual TLS, timeouts, retries and tracing, and the control plane pushes rules to all of them. Service code just calls localhost and stays focused on business logic.',
  story: [
    ['🏍️', 'A motorbike with a sidecar', 'The rider steers. The passenger in the sidecar reads the map and talks on the radio.'],
    ['🔁', 'Same sidecar, any bike', 'You can bolt the same kind of sidecar to a different bike.'],
    ['📻', 'Orders from base', 'Every sidecar passenger hears the same radio, so all bikes follow new orders at once.'],
  ],
  link: 'The rider is your service, the passenger is the sidecar, and the radio base is the control plane.',
  why: 'Every service needs the same plumbing: encrypted calls, timeouts, retries, metrics, who may call whom. Writing it into each service in each language means many copies, each a bit different and each needing a release to change. A sidecar does it once, outside the code.',
  how: [
    ['Deploy a proxy with each service', 'In the same pod, so they talk over localhost.'],
    ['Send all traffic through it', 'In and out, usually by network rules, not code changes.'],
    ['Let the proxy do the plumbing', 'mTLS, timeouts, retries, circuit breaking, metrics, traces.'],
    ['Add a control plane', 'It hands out certificates and rules to every sidecar.'],
    ['Watch the cost', 'Each call gets two more hops and each pod a bit more memory.'],
  ],
  example: ['What the extra hops cost', ['A call between two services: 2 ms.', 'Each sidecar adds about 0.5 to 1 ms.', 'So a call becomes 3 to 4 ms.', 'A request that makes 10 calls in a row pays 10 to 20 ms more.', 'Fine for most APIs, too much for a trading engine.']],
  real: [
    ['Envoy', 'The proxy used as the sidecar in most meshes.'],
    ['Istio, Linkerd', 'Service meshes with a control plane.'],
    ['Log and secret agents', 'Sidecars that ship logs or refresh secrets for the main container.'],
  ],
  words: [
    ['Sidecar', 'A helper process deployed next to a service.'],
    ['Data plane', 'All the sidecars that carry the traffic.'],
    ['Control plane', 'The part that configures the sidecars.'],
    ['mTLS', 'Both sides prove who they are with certificates.'],
  ],
  oops: [
    ['Retries in the code and in the sidecar', 'Two layers of retries multiply calls. Pick one place.'],
    ['A mesh for three services', 'You run a big system to save a small library. Wait until it hurts.'],
  ],
  quiz: [
    ['What does a sidecar usually handle?', ['TLS, retries and metrics', 'Business rules', 'The database schema'], 'Plumbing that every service needs.'],
    ['What does the control plane do?', ['Configures all sidecars', 'Carries every request', 'Stores orders'], 'Traffic goes through the data plane.'],
    ['What is the main cost?', ['Extra hops and memory per service', 'More code in each service', 'No encryption'], 'Each call passes two proxies.'],
  ],
  remember: ['Plumbing beside the service, not in it.', 'Sidecars carry traffic, the control plane sets rules.', 'Worth it with many services and languages.'],
  questions: [
    ['Sidecar or shared library?', 'A library is faster and simpler with one language. A sidecar wins with many languages and when rules must change without rebuilding services.'],
    ['How does a mesh help security?', 'Every call uses mutual TLS, so each side knows who the other is, and rules can say which service may call which.'],
  ],
  more: ['proxies', 'service-discovery', 'circuit-breaker', 'observability'],
});
