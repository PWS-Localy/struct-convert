import { useMemo } from "react";

interface JsonEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

interface JsonValidation {
  valid: boolean;
  message: string | null;
  type: "object" | "array" | null;
}

function validateJson(value: string): JsonValidation {
  if (!value.trim()) return { valid: false, message: null, type: null };
  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed === null || typeof parsed !== "object") {
      return { valid: false, message: "JSON root must be an Object or Array.", type: null };
    }
    return { valid: true, message: null, type: Array.isArray(parsed) ? "array" : "object" };
  } catch (error) {
    return { valid: false, message: error instanceof Error ? error.message : "Invalid JSON syntax.", type: null };
  }
}

export function JsonEditor({ value, onChange, disabled = false }: JsonEditorProps) {
  const validation = useMemo(() => validateJson(value), [value]);
  const lineCount = useMemo(() => Math.max(value.split("\n").length, 1), [value]);

  const formatJson = () => {
    try { onChange(JSON.stringify(JSON.parse(value), null, 2)); } catch { /* Keep invalid input unchanged. */ }
  };

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-group">
          <div className="panel-icon json-icon">{"{}"}</div>
          <div><h3>JSON Input</h3><p>Source data</p></div>
        </div>
        <button type="button" onClick={formatJson} disabled={!value.trim() || !validation.valid || disabled} className="text-button">Format JSON</button>
      </div>
      <div className="editor-surface">
        <div className="line-numbers" aria-hidden="true">
          {Array.from({ length: lineCount }, (_, index) => <div key={index}>{index + 1}</div>)}
        </div>
        <textarea value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}
          spellCheck={false} autoCapitalize="off" autoComplete="off"
          placeholder={`{\n  "name": "John",\n  "age": 25,\n  "active": true\n}`}
          aria-label="JSON input" className="code-textarea" />
      </div>
      <div className="editor-statusbar">
        <span>{lineCount} lines <span className="status-separator">·</span> {value.length} characters</span>
        {value.trim() ? (
          validation.valid
            ? <span className="validation valid"><i />Valid {validation.type} JSON</span>
            : <span className="validation invalid"><i />Invalid JSON</span>
        ) : <span>Waiting for input</span>}
      </div>
      {validation.message && <div className="parse-error"><strong>Parse error:</strong> {validation.message}</div>}
    </div>
  );
}
