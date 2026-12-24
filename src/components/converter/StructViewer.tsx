
import { useState } from "react";
import { Copy, Check } from "lucide-react";
import type { InferenceWarning } from "../../features/converter/engine/inference/schema";
import { useSyntaxHighlight } from "../../features/converter/hook/useSyntaxHighlight";

interface StructViewerProps {
  code: string;
  error?: string | null;
  warnings?: InferenceWarning[];
}

export function StructViewer({
  code,
  error = null,
  warnings = [],
}: StructViewerProps) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  const { html, isHighlighting, highlightError } =
    useSyntaxHighlight(code, "go");

  const lines = code ? code.split("\n") : [];

  const handleCopy = async () => {
    if (!code || !navigator.clipboard) return;

    try {
      await navigator.clipboard.writeText(code);

      setCopied(true);
      setCopyError(false);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setCopyError(true);
      setCopied(false);
    }
  };

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div className="panel-title-group">
          <div className="panel-icon go-icon">Go</div>
          <div>
            <h3>Go Struct Output</h3>
            <p>Generated code</p>
          </div>
        </div>

        <div className="output-actions">
          <span className="language-label">Go</span>

          <button
            type="button"
            className={`copy-button ${copied ? "copied" : ""}`}
            onClick={handleCopy}
            disabled={!code || !!error}
            title="Copy Go code"
          >
            {copied ? (
              <>
                <Check size={15} />
                Copied!
              </>
            ) : (
              <>
                <Copy size={15} />
                Copy Code
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="conversion-error">
          <p>Conversion error</p>
          <span>{error}</span>
        </div>
      )}

      <div className="editor-surface output-surface">
        {code && !error ? (
          <>
            <div className="line-numbers" aria-hidden="true">
              {lines.map((_, index) => (
                <div key={index}>{index + 1}</div>
              ))}
            </div>

            <div className="code-output shiki-output">
              {html && !highlightError ? (
                <div dangerouslySetInnerHTML={{ __html: html }} />
              ) : (
                <pre>
                  <code>{code}</code>
                </pre>
              )}
            </div>
          </>
        ) : (
          <div className="empty-output">
            <div className="empty-output-icon">{"{ }"}</div>
            <p>Your Go struct will appear here</p>
            <span>
              Add JSON on the left, then click Generate to create your struct.
            </span>
          </div>
        )}
      </div>

      <div className="editor-statusbar">
        <span>{code ? `${lines.length} lines` : "No output yet"}</span>

        <span className={code ? "validation valid" : ""}>
          {code
            ? isHighlighting
              ? "Highlighting..."
              : "Generated"
            : "Ready to generate"}
        </span>
      </div>

      {copyError && (
        <div className="copy-error">
          Unable to copy code. Please try again.
        </div>
      )}

      {warnings.length > 0 && (
        <div className="warning-list">
          <h4>Inference warnings ({warnings.length})</h4>
          <ul>
            {warnings.map((warning, index) => (
              <li key={`${warning.code}-${warning.path}-${index}`}>
                <strong>[{warning.code}]</strong> {warning.message}{" "}
                <span>({warning.path})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
