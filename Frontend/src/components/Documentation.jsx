export const examples = [
  {
    title: "Roll call",
    description: "Repeat a block while its condition is true.",
    code: `~ purr purr Check who's home.
cats = 3
i = 1
while (i <= cats) {
  meow("Cat " + i + " is here.")
  i = i + 1
}`,
  },
  {
    title: "Print",
    description: "Use meow() to print a value on its own line.",
    code: 'meow("Hello, world!")',
  },
  {
    title: "Variables",
    description: "Assign a value with = and use it in later expressions.",
    code: "bowls = 2\nkibble = 12\nmeow(kibble / bowls)",
  },
  {
    title: "Conditionals",
    description: "Run the block inside the braces when the condition is true.",
    code: 'bowls = 0\nif (bowls == 0) {\n  meow("Dinner?")\n}',
  },
  {
    title: "Comments",
    description: "Start a comment line with ~ purr purr.",
    code: '~ purr purr The cat is asleep.\nmeow("Shh.")',
  },
  {
    title: "Pauses",
    description: "Pause execution for up to three seconds with catnap().",
    code: 'catnap(2)\nmeow("Good morning.")',
  },
  {
    title: "Purring",
    description: "Call purr() to print the interpreter's purr message.",
    code: "purr()",
  },
  {
    title: "Error handling",
    description: "Use scratch to handle an error raised inside try.",
    code: 'try {\n  meow(missing)\n} scratch {\n  meow("Could not find the variable.")\n}',
  },
];

export default function Documentation({ onLoad, disabled }) {
  return (
    <section className="reference" id="documentation" aria-labelledby="reference-title">
      <h2 id="reference-title">Language reference</h2>
      {examples.map(({ title, description, code }, index) => (
        <article className="reference-row" key={title}>
          <div>
            <h3>{index === 0 ? "Loops" : title}</h3>
            <p>{description}</p>
            <button
              className="text-button"
              aria-label={`Load ${title.toLowerCase()} example in editor`}
              disabled={disabled}
              onClick={() => onLoad(index)}
            >
              Load in editor
            </button>
          </div>
          <pre><code>{code}</code></pre>
        </article>
      ))}
    </section>
  );
}
