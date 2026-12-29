lesson({
  id: 'logger', title: 'Logger', line: 'Levels, formats and several outputs',
  idea: 'A logger decides if a message matters, how it looks and where it goes. Those are three separate parts.',
  stage: sketch({
    label: 'A message going through a logger to two outputs',
    map: ['. . console', 'code logger .', '. . file'],
    tall: ['. code .', '. logger .', 'console . file'],
    boxes: { code: 'client:Your code', logger: ['service:Logger', 'Checks the level, adds time and fields, and passes the entry to every output.'], console: ['state:Console: all', 'Its own lowest level: debug.'], file: ['state:File: errors', 'Its own lowest level: error.'] },
    wires: 'code-logger logger-console logger-file',
    flows: [{ name: 'Log something', steps: [
      ['logger.debug("cache miss")', 'The logger is set to info, so it stops here. This must cost almost nothing.', '~code>logger=debug', 'logger wait ignored'],
      ['logger.info("order 7 saved")', 'Info is important enough.', 'code>logger=info', 'logger ok add time'],
      ['Each output decides again', 'The console takes it. The file only wants errors.', 'logger>console=info', 'console ok printed; file - skipped'],
      ['logger.error("card refused")', 'Both want this one.', '!code>logger=error', 'logger bad error'],
      ['Written twice', 'As coloured text for people and as JSON for machines.', 'logger>console=text | logger>file=JSON', 'console ok printed; file ok saved'],
    ] }],
  }),
  needs: ['Levels: debug, info, warn, error', 'Send to several outputs, each with its own level and format', 'Add fields such as a request id to every line', 'Never crash or slow down the program'],
  ask: ['May a few lines be lost in a crash?', 'Text or JSON?', 'Do files need to be rotated?', 'Is it used by many threads?'],
  classes: [
    ['Logger', 'class', ['level', 'outputs', 'fields'], ['debug, info, warn, error', 'child(fields)'], 'child() returns a logger that adds the request id to every line.'],
    ['Output', 'interface', ['level'], ['write(entry)'], 'Console, file, network.'],
    ['Format', 'type', [], ['(entry) => string'], 'Text or JSON. A small strategy.'],
  ],
  why: [
    ['Outputs are a list', 'Adding one does not change the logger. This is open/closed.'],
    ['Level checked first', 'Most debug lines are thrown away, so do that before any text is built.'],
    ['Errors are caught', 'A full disk must not stop an order.'],
  ],
  code: { text: `const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 } as const;
type Level = keyof typeof LEVELS;
type Entry = { time: string; level: Level; text: string; [field: string]: unknown };
type Format = (e: Entry) => string;

const asText: Format = ({ time, level, text, ...rest }) => time + ' ' + level.toUpperCase() + ' ' + text + ' ' + JSON.stringify(rest);
const asJson: Format = e => JSON.stringify(e);

interface Output { level: Level; write(e: Entry): void; }
class ConsoleOutput implements Output {
  constructor(readonly level: Level, private format: Format) {}
  write(e: Entry) { console.log(this.format(e)); }
}

class Logger {
  constructor(private level: Level, private outputs: Output[], private clock: () => string, private fields: object = {}) {}

  child(fields: object) { return new Logger(this.level, this.outputs, this.clock, { ...this.fields, ...fields }); }
  debug(text: string, more = {}) { this.log('debug', text, more); }
  info(text: string, more = {}) { this.log('info', text, more); }
  warn(text: string, more = {}) { this.log('warn', text, more); }
  error(text: string, more = {}) { this.log('error', text, more); }

  private log(level: Level, text: string, more: object) {
    if (LEVELS[level] < LEVELS[this.level]) return;
    const entry: Entry = { time: this.clock(), level, text, ...this.fields, ...more };
    for (const out of this.outputs) {
      if (LEVELS[level] < LEVELS[out.level]) continue;
      try { out.write(entry); } catch { /* logging must never break the program */ }
    }
  }
}

const log = new Logger('info', [new ConsoleOutput('info', asText), new ConsoleOutput('error', asJson)], () => '10:00');
const request = log.child({ requestId: 'r7' });
request.debug('cache miss');
request.info('order saved', { order: 7 });
request.error('card refused');`, out: `10:00 INFO order saved {"requestId":"r7","order":7}
10:00 ERROR card refused {"requestId":"r7"}
{"time":"10:00","level":"error","text":"card refused","requestId":"r7"}` },
  how: [
    ['Start with what people type', 'log.info("order placed", { id: 7 }). Design from the outside in.'],
    ['One entry goes to many places', 'Make an entry with time, level, text and fields. Hand it to every output in the list.'],
    ['Each output decides for itself', 'The console wants everything from debug up, the file only errors. So the level and the format belong to the output.'],
    ['Add context without repeating it', 'const l = log.child({ requestId }). Every line of l has the id, and you do not type it again.'],
    ['Think about speed and errors', 'Check the level first. Catch errors of outputs. For busy programs collect lines and write them together in the background.'],
  ],
  oops: [
    ['A singleton that everyone calls', 'It works, but tests cannot catch the lines. Hand the logger in, or at least make it replaceable.'],
    ['Building the text before checking the level', 'log.debug(JSON.stringify(huge)) costs time, even if debug is off. Pass a function or the raw fields.'],
    ['Logging passwords and card numbers', 'Add a step that hides known fields before anything is written.'],
  ],
  quiz: [
    ['A new output for a chat channel is needed. What changes in Logger?', ['Nothing', 'A new branch in each method', 'The levels'], 'You write one class and put it in the list.'],
    ['The disk is full and write() throws an error. What should happen?', ['The program goes on', 'The program stops', 'The user sees the error'], 'A log line is never worth a lost order.'],
    ['What does child() give you?', ['A logger that adds the same fields to each line', 'A second file', 'A new level'], 'So you can find all lines of one request.'],
  ],
  remember: ['One entry, many outputs.', 'Level first, text later.', 'Logging must never break the program.'],
  questions: [
    ['How do you keep it from slowing the program down?', 'Put entries in a buffer in memory and let one background task write them in groups. Decide what to drop when the buffer is full. Usually debug goes first.'],
    ['How do you add file rotation?', 'Inside the file output only: when the file is over a size or a day old, close it, rename it and open a new one.'],
    ['How do you avoid logging secrets?', 'Remove known fields, such as password, token and card, in one place before any output sees the entry.'],
  ],
  more: ['chain', 'strategy', 'observability', 'producer-consumer'],
});
