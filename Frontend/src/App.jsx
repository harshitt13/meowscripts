import { useEffect, useRef, useState } from "react";
import Documentation, { examples } from "./components/Documentation";
import "./styles.css";

const API_URL = import.meta.env.VITE_API_URL || "https://meowscript-backend.vercel.app";
const REPO = "https://github.com/harshitt13/meowscript";
const CAT = String.raw` /\_/\
( o.o )
 > ^ <`;

export default function App() {
  const editor = useRef(null);
  const pending = useRef(false);
  const [code, setCode] = useState(examples[0].code);
  const [selection, setSelection] = useState("0");
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const canRun = !running && code.trim() && code.length <= 5000;

  async function run() {
    if (!canRun || pending.current) return;
    pending.current = true;
    setRunning(true);
    setResult(null);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(`${API_URL}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
        signal: controller.signal,
      });
      const data = await response.json().catch((error) => {
        if (response.ok || error.name === "AbortError") throw error;
        return {};
      });
      if (!response.ok || data.error) {
        throw new Error(data.error || `Server error (${response.status})`);
      }
      setResult({ text: data.output || "Program finished without output." });
    } catch (error) {
      setResult({ error: true, text: error.name === "AbortError" ? "The request timed out." : error.message });
    } finally {
      clearTimeout(timeout);
      pending.current = false;
      setRunning(false);
    }
  }

  useEffect(() => {
    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        run();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });

  function load(index) {
    setCode(examples[index].code);
    setSelection(String(index));
    setResult(null);
  }

  return (
    <div className="page" id="top">
      <header className="site-header">
        <a className="wordmark" href="#top">~/ meowscript</a>
        <nav aria-label="Main navigation">
          <a href="#playground">Playground</a>
          <a href="#documentation">Reference</a>
          <a href={REPO}>GitHub</a>
        </nav>
      </header>

      <main>
        <section className="intro" aria-labelledby="title">
          <div>
            <h1 id="title">MeowScript<span>.</span></h1>
            <p>A small programming language with a cat vocabulary. Try <code>meow("hello")</code> to print your first line.</p>
          </div>
          <pre className="cat" aria-hidden="true">{CAT}</pre>
        </section>

        <section id="playground" aria-labelledby="playground-title">
          <div className="section-heading">
            <h2 id="playground-title">Playground</h2>
            <label className="example-picker">
              Example
              <select value={selection} disabled={running} onChange={(event) => load(Number(event.target.value))}>
                <option value="" disabled>Choose an example</option>
                {examples.map(({ title }, index) => <option key={title} value={index}>{title}</option>)}
              </select>
            </label>
          </div>

          <div className="workspace">
            <div className="editor-pane">
              <label className="pane-heading" htmlFor="code-editor">Source</label>
              <textarea
                id="code-editor"
                ref={editor}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setSelection("");
                }}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                wrap="off"
                aria-describedby="char-count"
              />
              <div className="pane-footer">
                <button className="run" onClick={run} disabled={!canRun}>
                  {running ? "Running..." : "Run code"}
                </button>
                <span className="shortcut"><kbd>Ctrl</kbd> / <kbd>Cmd</kbd> + <kbd>Enter</kbd></span>
                <span id="char-count" className={code.length > 5000 ? "error" : ""}>{code.length} / 5000</span>
              </div>
            </div>
            <div className="output-pane">
              <h3 className="pane-heading" id="output-title">Output</h3>
              <pre className={result?.error ? "output error" : "output"} role="log" aria-labelledby="output-title">
                {result?.text ?? (running ? "Running program..." : "Run the program to see its output.")}
              </pre>
              <div className="pane-footer">
                <button className="text-button" onClick={() => setResult(null)} disabled={!result}>Clear output</button>
              </div>
            </div>
          </div>
        </section>

        <Documentation disabled={running} onLoad={(index) => {
          load(index);
          editor.current?.focus();
        }} />
      </main>

      <footer className="site-footer">
        <span>Made by <a href="https://github.com/harshitt13">harshitt13</a></span>
        <a href={`${REPO}/issues`}>Report an issue</a>
      </footer>
    </div>
  );
}
