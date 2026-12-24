import type { ConverterOptions as Options } from "../../features/converter/engine/pipeline";

interface ConverterOptionsProps {
  options: Options;
  onChange: (options: Partial<Options>) => void;
  disabled?: boolean;
}

export function ConverterOptions({ options, onChange, disabled = false }: ConverterOptionsProps) {
  return (
    <section className="settings-card" aria-labelledby="generation-settings-title">
      <div className="settings-heading">
        <div>
          <div className="settings-title-row">
            <span className="settings-heading-icon" aria-hidden="true">⚙</span>
            <h3 id="generation-settings-title">Generation settings</h3>
          </div>
          <p>Customize how your Go structs are generated.</p>
        </div>
        <span className="settings-label">GO OPTIONS</span>
      </div>

      <div className="settings-fields">
        <div className="field-group">
          <label htmlFor="struct-name">Struct name</label>
          <input
            id="struct-name"
            type="text"
            value={options.structName ?? "Root"}
            disabled={disabled}
            onChange={(event) => onChange({ structName: event.target.value })}
            placeholder="Root"
            className="form-control"
          />
        </div>

        <div className="field-group">
          <label htmlFor="pointer-strategy">Pointer strategy</label>
          <select
            id="pointer-strategy"
            value={options.pointerStrategy ?? "both"}
            disabled={disabled}
            onChange={(event) => onChange({ pointerStrategy: event.target.value as Options["pointerStrategy"] })}
            className="form-control"
          >
            <option value="never">Never</option>
            <option value="missing">Missing</option>
            <option value="nullable">Nullable</option>
            <option value="both">Both</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="union-strategy">Union strategy</label>
          <select
            id="union-strategy"
            value={options.unionStrategy ?? "any"}
            disabled={disabled}
            onChange={(event) => onChange({ unionStrategy: event.target.value as Options["unionStrategy"] })}
            className="form-control"
          >
            <option value="any">Use any</option>
            <option value="error">Throw error</option>
          </select>
        </div>
      </div>

      <div className="settings-options">
        <div className="settings-options-heading">
          <span>Struct tags</span>
          <small>Choose which tags to include in the generated output.</small>
        </div>
        <div className="checkbox-group">
          <label className="checkbox-label">
            <input type="checkbox" checked={options.jsonTag ?? true} disabled={disabled}
              onChange={(event) => onChange({ jsonTag: event.target.checked })} />
            <span>JSON tags</span>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={options.bsonTag ?? false} disabled={disabled}
              onChange={(event) => onChange({ bsonTag: event.target.checked })} />
            <span>BSON tags</span>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={options.omitempty ?? false} disabled={disabled}
              onChange={(event) => onChange({ omitempty: event.target.checked })} />
            <span>omitempty</span>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={options.includeVariable ?? false} disabled={disabled}
              onChange={(event) => onChange({ includeVariable: event.target.checked })} />
            <span>variable</span>
          </label>
        </div>
      </div>
    </section>
  );
}
