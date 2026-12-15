import type { InferenceWarning } from "../../features/converter/engine/inference/schema";

interface StructViewerProps {
  code: string;
  error?: string | null;
  warnings?: InferenceWarning[];
}

export function StructViewer({ code, error = null, warnings = [] }: StructViewerProps) {
  const lines = code ? code.split("\n") : [];

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-group">
          <div className="panel-icon go-icon">Go</div>
          <div><h3>Go Struct Output</h3><p>Generated code</p></div>
        </div>
        <span className="language-label">Go</span>
      </div>
      {error && <div className="conversion-error"><p>Conversion error</p><span>{error}</span></div>}
      <div className="editor-surface output-surface">
        {code ? (
          <>
            <div className="line-numbers" aria-hidden="true">{lines.map((_, index) => <div key={index}>{index + 1}</div>)}</div>
            <pre className="code-output"><code>{code}</code></pre>
          </>
        ) : (
          <div className="empty-output">
            <div className="empty-output-icon">{"{ }"}</div>
            <p>Your Go struct will appear here</p>
            <span>Add JSON on the left, then click Generate to create your struct.</span>
          </div>
        )}
      </div>
      <div className="editor-statusbar">
        <span>{code ? `${lines.length} lines` : "No output yet"}</span>
        <span className={code ? "validation valid" : ""}>{code ? "Generated" : "Ready to generate"}</span>
      </div>
      {warnings.length > 0 && (
        <div className="warning-list">
          <h4>Inference warnings ({warnings.length})</h4>
          <ul>{warnings.map((warning, index) => (
            <li key={`${warning.code}-${warning.path}-${index}`}><strong>[{warning.code}]</strong> {warning.message} <span>({warning.path})</span></li>
          ))}</ul>
        </div>
      )}
    </div>
  );
}
