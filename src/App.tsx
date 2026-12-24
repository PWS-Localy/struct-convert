import { useConverter } from "./features/converter/hook/useConverter";
import { JsonEditor } from "./components/converter/JsonEditor";
import { StructViewer } from "./components/converter/StructViewer";
import { ConverterOptions } from "./components/converter/ConverterOptions";
import { ConverterToolbar } from "./components/converter/ConverterToolbar";

const SAMPLE_JSON = `{
  "id": 1001,
  "name": "John Doe",
  "email": "john@example.com",
  "isActive": true,
  "profile": {
    "age": 28,
    "role": "developer"
  },
  "tags": ["golang", "typescript"]
}`;

export default function App() {
  const converter = useConverter({
    structName: "Example",
    jsonTag: true,
    omitempty: false,
    pointerStrategy: "both",
    bsonTag: false,
    unionStrategy: "any",
    includeVariable: false,
  });

  return (
    <main className="app-shell">
      <div className="page-container">
        <header className="app-header">
          <div className="brand-lockup">
            <div className="brand-mark">{"{}"}</div>
            <div className="brand-copy">
              <div className="brand-title-row">
                <h1>Struct-Convert</h1>
                <span className="eyebrow-badge">Developer tool</span>
              </div>
              <p>Turn JSON into clean, ready-to-use Go structs.</p>
            </div>
          </div>
          <div className="version-pill"><span className="status-dot" />Go generator <span className="pill-divider">/</span> v1</div>
        </header>

        <section className="workspace-heading">
          <div>
            <p className="section-kicker">Workspace</p>
            <h2>JSON to Go struct</h2>
            <p className="section-description">Paste a JSON object or array, configure your output, and generate.</p>
          </div>
          <button type="button" onClick={() => converter.setInput(SAMPLE_JSON)} className="button button-secondary example-button">
            <span aria-hidden="true">✦</span> Load example
          </button>
        </section>

        <ConverterOptions options={converter.options} onChange={converter.updateOptions} />

        <div className="editor-grid">
          <section className="editor-column"><JsonEditor value={converter.input} onChange={converter.setInput} /></section>
          <section className="editor-column">
            <StructViewer code={converter.code} error={converter.error?.message ?? null} warnings={converter.warnings} />
          </section>
        </div>

        <ConverterToolbar
          onConvert={converter.convert}
          onReset={converter.reset}
          code={converter.code}
          isLoading={converter.isLoading}
          hasInput={converter.input.trim().length > 0}
        />

        <footer className="app-footer">
          <span>Built for developers · Struct-Convert</span>
          <span>JSON in <span className="footer-arrow">→</span> Go out</span>
        </footer>
      </div>
    </main>
  );
}
