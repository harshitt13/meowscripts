import { useState, useCallback, useEffect } from "react";
import "./styles.css";
import Documentation from "./components/Documentation";

const API_URL =
  import.meta.env.VITE_API_URL || "https://meowscript-backend.vercel.app";

const EXAMPLE_SNIPPETS = [
  {
    label: "Hello World",
    code: `meow("Hello, MeowScript! 🐱")`,
  },
  {
    label: "Math",
    code: `x = 10\ny = 25\nsum = x + y\nmeow("Sum: " + sum)`,
  },
  {
    label: "Loop",
    code: `i = 0\nwhile (i < 5) {\n  meow("Meow #" + i)\n  i = i + 1\n}`,
  },
  {
    label: "Conditionals",
    code: `age = 3\nif (age > 2) {\n  meow("Big kitty! 🐈")\n}\nif (age < 2) {\n  meow("Smol kitten! 🐱")\n}`,
  },
  {
    label: "Error Handling",
    code: `try {\n  meow(oops)\n} scratch {\n  meow("Caught an error! 😼")\n}`,
  },
  {
    label: "Full Program",
    code: `~ purr purr Welcome to MeowScript!\nx = 5\ny = 10\nz = x + y\nmeow("The sum is: " + z)\n\nif (z > 10) {\n  meow("😺 " + z + " is greater than 10!")\n}\n\npurr()\n\nwhile (z < 20) {\n  z = z + 2\n  meow("z is now: " + z)\n}`,
  },
];

export default function App() {
  const [code, setCode] = useState(`meow("Hello, MeowScript! 🐱")`);
  const [output, setOutput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [hasRun, setHasRun] = useState(false);

  const runMeowScript = useCallback(async () => {
    if (isLoading || !code.trim()) return;

    setIsLoading(true);
    setHasError(false);
    setHasRun(true);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`${API_URL}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error || `Server error (${response.status})`
        );
      }

      const data = await response.json();

      if (data.error) {
        setHasError(true);
        setOutput(data.error);
      } else {
        setOutput(data.output || "");
      }
    } catch (error) {
      setHasError(true);
      if (error.name === "AbortError") {
        setOutput("Request timed out. The server took too long to respond.");
      } else {
        setOutput(error.message || "Unable to connect to the MeowScript server.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [code, isLoading]);

  const clearOutput = useCallback(() => {
    setOutput("");
    setHasError(false);
    setHasRun(false);
  }, []);

  const loadExample = useCallback((exampleCode) => {
    setCode(exampleCode);
    setOutput("");
    setHasError(false);
    setHasRun(false);
  }, []);

  // Keyboard shortcut: Ctrl+Enter to run
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        runMeowScript();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [runMeowScript]);

  const outputStatusClass = hasError
    ? "output-header__dot--error"
    : hasRun && output
    ? "output-header__dot--active"
    : "";

  return (
    <div className="app-wrapper">
      <div className="bg-orbs" aria-hidden="true">
        <div className="bg-orb bg-orb--pink" />
        <div className="bg-orb bg-orb--purple" />
        <div className="bg-orb bg-orb--cyan" />
      </div>

      <div className="paw-bg" aria-hidden="true" />

      <div className="main-content">
        <header className="hero">
          <div className="hero__cat-emoji" aria-hidden="true">🐱</div>
          <h1 className="hero__title">
            <span className="hero__title-gradient">MeowScript</span>
          </h1>
          <p className="hero__subtitle">
            A fun, cat-themed programming language.
            Write code with <code>meow()</code>, <code>purr()</code>, and <code>catnap()</code> — try it live below!
          </p>
        </header>

        <section className="playground" id="playground">
          <div className="playground__header">
            <div className="playground__dots" aria-hidden="true">
              <div className="playground__dot playground__dot--red" />
              <div className="playground__dot playground__dot--yellow" />
              <div className="playground__dot playground__dot--green" />
            </div>
            <span className="playground__label">meowscript</span>
            <span className="playground__shortcut">Ctrl + Enter to run</span>
          </div>

          <div className="editor-wrapper">
            <textarea
              id="code-editor"
              className="code-editor"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Write your MeowScript code here..."
              spellCheck="false"
              autoComplete="off"
              autoCorrect="off"
              aria-label="MeowScript code editor"
            />
          </div>

          <div className="action-bar">
            <div className="action-bar__left">
              <button
                id="run-button"
                className={`run-btn ${isLoading ? "run-btn--loading" : ""}`}
                onClick={runMeowScript}
                disabled={isLoading || !code.trim()}
                aria-label="Run MeowScript code"
              >
                {isLoading ? (
                  <>
                    <span className="spinner" />
                    Running...
                  </>
                ) : (
                  <>
                    <span className="run-btn__icon">▶</span>
                    Run
                  </>
                )}
              </button>

              <button
                id="clear-button"
                className="clear-btn"
                onClick={clearOutput}
                aria-label="Clear output"
              >
                Clear
              </button>
            </div>

            <span className="char-count">{code.length} / 5000</span>
          </div>

          <div className="output-section">
            <div className="output-header">
              <div className={`output-header__dot ${outputStatusClass}`} />
              <span className="output-header__label">output</span>
            </div>
            <div
              id="output-area"
              className={`output-content ${
                hasError
                  ? "output-content--error"
                  : hasRun && output
                  ? "output-content--has-output"
                  : "output-content--placeholder"
              }`}
              role="log"
              aria-live="polite"
            >
              {output || (hasRun ? "(no output)" : "🐾 Run your code to see the output here...")}
            </div>
          </div>
        </section>

        <section className="examples" aria-label="Example code snippets">
          <h2 className="examples__title">Try an example</h2>
          <div className="examples__grid">
            {EXAMPLE_SNIPPETS.map((snippet) => (
              <button
                key={snippet.label}
                className="example-chip"
                onClick={() => loadExample(snippet.code)}
              >
                {snippet.label}
              </button>
            ))}
          </div>
        </section>

        <Documentation onTryCode={loadExample} />

        <footer className="footer">
          <div className="footer__links">
            <a
              href="https://github.com/harshitt13/meowscript"
              target="_blank"
              rel="noopener noreferrer"
              className="footer__link"
            >
              ⭐ Star on GitHub
            </a>
            <a
              href="https://github.com/harshitt13/meowscript/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="footer__link"
            >
              🐛 Report a Bug
            </a>
          </div>
          <p className="footer__text">
            Made by{" "}
            <a
              href="https://github.com/harshitt13"
              target="_blank"
              rel="noopener noreferrer"
            >
              harshitt13
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
