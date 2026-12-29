lesson({
  id: 'logger', title: 'Logger', line: 'Levels, formats and several appenders',
  idea: 'A logger decides if a message matters, how it looks and where it goes. Those are three separate parts.',
  stage: sketch({
    label: 'A message going through a logger to two appenders',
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
  needs: ['Levels: debug, info, warn, error', 'Send to several appenders, each with its own level and format', 'Add fields such as a request id to every line', 'Never crash or slow down the program'],
  ask: ['May a few lines be lost in a crash?', 'Text or JSON?', 'Do files need to be rotated?', 'Is it used by many threads?'],
  classes: [
    ['Logger', 'class', ['level', 'appenders', 'clock', 'fields'], ['debug, info, warn, error', 'child(fields)'], 'child() returns a logger that adds the request id to every line.'],
    ['Appender', 'interface', ['level'], ['write(entry)'], 'Console, file, network.'],
    ['Formatter', 'type', [], ['(entry) => string'], 'Text or JSON. A small strategy.'],
  ],
  why: [
    ['Outputs are a list', 'Adding one does not change the logger. This is open/closed.'],
    ['Level checked first', 'Most debug lines are thrown away, so do that before any text is built.'],
    ['Errors are caught', 'A full disk must not stop an order.'],
  ],
  code: {
    // What I think at each step. A line //@ 3 in the code means: written in step 3. //@ 1-2 means: only there in steps 1 and 2
    steps: [
      ['Write the problem down', 'Everyone has used a logger, so I ask what matters here: levels, several appenders, and it must never break the program.'],
      ['Levels as numbers', 'I want to ask "is this important enough?". That is easy if each level is a number.'],
      ['One line of the log', 'An entry is data, not text. So one output can print it for people and another one as JSON for machines.'],
      ['Formats and appenders', 'How it looks and where it goes are two different things. I keep them apart, so I can mix them.'],
      ['The logger', 'It gets its level, its appenders and a clock from outside. With my own clock the test always prints the same time.'],
      ['The short methods', 'People want to write log.info(...). These four only pass on the level, so there is one place with the real work.'],
      ['The real work', 'First the level: most lines stop here, and that must be cheap. Then each output, and if one fails the others still get the line.'],
      ['Fields for one request', 'With child() all lines of one request carry the same id. It is a new logger, so nobody else is changed.'],
      ['Try it', 'A debug line must not show up. An error must show up twice: once as text and once as JSON.'],
    ],
    text: `//@ 1
// Problem: a logger
// It has levels, can write to several places, and must never break the program.

//@ 2
// A higher number is more important.
const LEVELS = { DEBUG: 0, INFO: 1, WARN: 2, ERROR: 3 };
type LogLevel = keyof typeof LEVELS;

//@ 3 ts
// One line of the log, as data. You can add any fields you like.
type LogEntry = { time: string; level: LogLevel; text: string; [field: string]: unknown };

//@ 3 js
// One line of the log is data, and you can add any fields you like:
// { time: "10:00", level: "INFO", text: "order saved", order: 7 }

//@ 4 ts
// A format turns an entry into text.
type Formatter = (entry: LogEntry) => string;

//@ 4 all
// For people: time, level, text, and the rest as JSON.
const asText = ({ time, level, text, ...rest }: LogEntry) => {
  return \`\${time} \${level} \${text} \${JSON.stringify(rest)}\`;
};

// For machines: everything as JSON.
const asJson = (entry: LogEntry) => JSON.stringify(entry);

//@ 4 ts
// A place where lines go. It has its own level.
interface Appender {
  level: LogLevel;
  write(entry: LogEntry): void;
}

//@ 4 all
// The simplest place where lines go: print them. It has its own level.
class ConsoleAppender implements Appender {
  level: LogLevel;
  private format: Formatter;

  constructor(level: LogLevel, format: Formatter) {
    this.level = level;
    this.format = format;
  }

  // Any format works here, the output does not care.
  write(entry: LogEntry) {
    console.log(this.format(entry));
  }
}

//@ 1
// This is what the rest of the program uses.
class Logger {
//@ 1-1

//@ 5
  private level: LogLevel;
  private appenders: Appender[];
  private clock: () => string;
  private fields: object;

  constructor(level: LogLevel, appenders: Appender[], clock: () => string, fields: object = {}) {
    this.level = level;
    this.appenders = appenders;
    this.clock = clock;
    this.fields = fields;
  }

//@ 8
  // A new logger that adds the same fields to each line, such as a request id.
  child(fields: object) {
    const allFields = { ...this.fields, ...fields };
    return new Logger(this.level, this.appenders, this.clock, allFields);
  }

//@ 6
  // Details that help to find a bug.
  debug(text: string, more = {}) {
    this.log("DEBUG", text, more);
  }

  // Normal news.
  info(text: string, more = {}) {
    this.log("INFO", text, more);
  }

  // Strange, but it still works.
  warn(text: string, more = {}) {
    this.log("WARN", text, more);
  }

  // Something failed.
  error(text: string, more = {}) {
    this.log("ERROR", text, more);
  }

  // Stop early if nobody wants this level. Otherwise give the line to each output.
//@ 7
  private log(level: LogLevel, text: string, more: object) {
    if (LEVELS[level] < LEVELS[this.level]) return;

    const entry = { time: this.clock(), level, text, ...this.fields, ...more };

    for (const appender of this.appenders) {
      if (LEVELS[level] < LEVELS[appender.level]) continue;

      try {
        appender.write(entry);
      } catch (err) {
        // logging must never break the program
      }
    }
  }
//@ 1
}
//@ 9

const appenders = [
  new ConsoleAppender("INFO", asText),
  new ConsoleAppender("ERROR", asJson),
];
const logger = new Logger("INFO", appenders, () => "10:00");
const request = logger.child({ requestId: "r7" });

request.debug("cache miss"); // below INFO: nothing
request.info("order saved", { order: 7 });
request.error("card refused"); // both appenders want this one`, out: `10:00 INFO order saved {"requestId":"r7","order":7}
10:00 ERROR card refused {"requestId":"r7"}
{"time":"10:00","level":"ERROR","text":"card refused","requestId":"r7"}` },
  how: [
    ['Start with what people type', 'log.info("order placed", { id: 7 }). Design from the outside in.'],
    ['One entry goes to many places', 'Make an entry with time, level, text and fields. Hand it to every output in the list.'],
    ['Each output decides for itself', 'The console wants everything from debug up, the file only errors. So the level and the format belong to the output.'],
    ['Add context without repeating it', 'const l = log.child({ requestId }). Every line of l has the id, and you do not type it again.'],
    ['Think about speed and errors', 'Check the level first. Catch errors of appenders. For busy programs collect lines and write them together in the background.'],
  ],
  oops: [
    ['A singleton that everyone calls', 'It works, but tests cannot catch the lines. Hand the logger in, or at least make it replaceable.'],
    ['Building the text before checking the level', 'log.debug(JSON.stringify(huge)) costs time, even if debug is off. Pass a function or the raw fields.'],
    ['Logging passwords and card numbers', 'Add a step that hides known fields before anything is written.'],
  ],
  words: [
    ['Log level', 'How serious an entry is: debug, info, warn, error.'],
    ['Appender', 'The part that writes entries somewhere. Some libraries say handler, sink or transport.'],
    ['Formatter', 'Turns an entry into text or JSON.'],
    ['Structured logging', 'Entries with named fields, so a program can search them.'],
    ['Correlation ID', 'One id on all entries of a request. Also called a request id.'],
  ],
  quiz: [
    ['A new output for a chat channel is needed. What changes in Logger?', ['Nothing', 'A new branch in each method', 'The levels'], 'You write one class and put it in the list.'],
    ['The disk is full and write() throws an error. What should happen?', ['The program goes on', 'The program stops', 'The user sees the error'], 'A log line is never worth a lost order.'],
    ['What does child() give you?', ['A logger that adds the same fields to each line', 'A second file', 'A new level'], 'So you can find all lines of one request.'],
  ],
  remember: ['One entry, many appenders.', 'Level first, text later.', 'Logging must never break the program.'],
  questions: [
    ['How do you keep it from slowing the program down?', 'Put entries in a buffer in memory and let one background task write them in groups. Decide what to drop when the buffer is full. Usually debug goes first.'],
    ['How do you add file rotation?', 'Inside the file output only: when the file is over a size or a day old, close it, rename it and open a new one.'],
    ['How do you avoid logging secrets?', 'Remove known fields, such as password, token and card, in one place before any output sees the entry.'],
  ],
  more: ['chain', 'strategy', 'observability', 'producer-consumer'],
});
