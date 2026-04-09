import React from "react";

const DOC_ITEMS = [
  {
    icon: "💬",
    title: "Comments",
    description: "Annotate your code with cat-style comments.",
    code: `~ purr purr this is a comment`,
  },
  {
    icon: "📢",
    title: "Print / meow()",
    description: "Display text or values to the output.",
    code: `meow("Hello, world!")`,
  },
  {
    icon: "📦",
    title: "Variables",
    description: "Store and manipulate values with simple assignments.",
    code: `x = 42\ny = x + 8\nmeow(y)`,
  },
  {
    icon: "🔀",
    title: "Conditionals",
    description: "Execute code blocks based on conditions.",
    code: `x = 15\nif (x > 10) {\n  meow("Big number!")\n}`,
  },
  {
    icon: "🔄",
    title: "Loops",
    description: "Repeat code while a condition is true.",
    code: `i = 0\nwhile (i < 3) {\n  meow("Meow #" + i)\n  i = i + 1\n}`,
  },
  {
    icon: "😴",
    title: "Delays / catnap()",
    description: "Pause execution for a number of seconds (max 3s).",
    code: `meow("Napping...")\ncatnap(2)\nmeow("Awake!")`,
  },
  {
    icon: "😸",
    title: "Purr",
    description: "Make your cat purr with a cute output.",
    code: `purr()`,
  },
  {
    icon: "🛡️",
    title: "Error Handling",
    description: "Catch errors gracefully with try/scratch blocks.",
    code: `try {\n  meow(oops)\n} scratch {\n  meow("Caught it! 😼")\n}`,
  },
];

export default function Documentation({ onTryCode }) {
  return (
    <section className="docs" id="documentation">
      <div className="docs__header">
        <h2 className="docs__title">
          📜 Language Reference
        </h2>
        <p className="docs__subtitle">
          Everything you need to write MeowScript programs
        </p>
      </div>

      <div className="docs__grid">
        {DOC_ITEMS.map((item) => (
          <article className="doc-card" key={item.title}>
            <span className="doc-card__icon" aria-hidden="true">
              {item.icon}
            </span>
            <h3 className="doc-card__title">{item.title}</h3>
            <p className="doc-card__description">{item.description}</p>
            <code
              className="doc-card__code"
              onClick={() => onTryCode && onTryCode(item.code)}
              title="Click to try this example"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onTryCode && onTryCode(item.code);
                }
              }}
            >
              {item.code}
              <span className="doc-card__code-hint">
                Click to try →
              </span>
            </code>
          </article>
        ))}
      </div>
    </section>
  );
}
