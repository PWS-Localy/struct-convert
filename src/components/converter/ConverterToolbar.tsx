import { useState } from "react";

interface ConverterToolbarProps {
  onConvert: () => void;
  onReset: () => void;
  code: string;
  isLoading: boolean;
  hasInput: boolean;
}

export function ConverterToolbar({ onConvert, onReset, code, isLoading, hasInput }: ConverterToolbarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { setCopied(false); }
  };

  return (
    <div className="toolbar-card">
      <div className="toolbar-status"><span className="status-dot" />{code ? "Conversion complete" : "Ready when you are"}</div>
      <div className="toolbar-actions">
        <button type="button" onClick={onReset} disabled={!hasInput && !code} className="button button-ghost">Reset</button>
        {/* <button type="button" onClick={handleCopy} disabled={!code} className="button button-secondary">{copied ? "✓ Copied" : "Copy code"}</button> */}
        <button type="button" onClick={onConvert} disabled={!hasInput || isLoading} className="button button-primary">
          {isLoading ? <><span className="spinner" /> Converting...</> : <>Generate Go struct <span aria-hidden="true">→</span></>}
        </button>
      </div>
    </div>
  );
}
