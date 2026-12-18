import type { ConverterOptions as Options } from "../../features/converter/engine/pipeline";

interface ConverterOptionsProps {
  options: Options;
  onChange: (options: Partial<Options>) => void;
  disabled?: boolean;
}

export function ConverterOptions({ options, onChange, disabled = false }: ConverterOptionsProps) {
  return (
    <section className="settings-card">
      <div className="settings-heading">
        <div>
          <h3>Generation settings</h3>
          <p>Customize the Go struct output</p>
        </div>
        <span className="settings-label">Options</span>
      </div>

      <div className="settings-grid">
        <div className="field-group">
          <label htmlFor="struct-name">Struct name</label>
          <input id="struct-name" type="text" value={options.structName ?? "ExampleData"} disabled={disabled}
            onChange={(event) => onChange({ structName: event.target.value })} placeholder="ExampleData" className="form-control" />
        </div>

        <div className="field-group">
          <label htmlFor="pointer-strategy">Pointer strategy</label>

          <select value={options.pointerStrategy ?? "both"}
            onChange={(e) => onChange({ pointerStrategy: e.target.value as Options["pointerStrategy"]})}  className="form-control">
            <option value="never">Never</option>
            <option value="missing">Missing</option>
            <option value="nullable">Nullable</option>
            <option value="both">Both</option>
          </select>
        </div>

        <div className="field-group">
          
          <label htmlFor="union-strategy">Union strategy</label>
          <select id="union-strategy" value={options.unionStrategy ?? "any"} disabled={disabled}
            onChange={(event) => onChange({ unionStrategy: event.target.value as "any" | "error" })} className="form-control">
            <option value="any">Use any</option>
            <option value="error">Throw error</option>
          </select>
        </div>
        
        <div className="checkbox-group">
          <label className="checkbox-label">
            <input type="checkbox" checked={options.jsonTag ?? true} disabled={disabled}
              onChange={(event) => onChange({ jsonTag: event.target.checked })} />
            <span>JSON tags</span>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={options.bsonTag ?? true} disabled={disabled}
              onChange={(event) => onChange({ bsonTag: event.target.checked })} />
            <span>BSON tags</span>
          </label>
          <label className="checkbox-label">
            <input type="checkbox" checked={options.omitempty ?? false} disabled={disabled}
              onChange={(event) => onChange({ omitempty: event.target.checked })} />
            <span>omitempty</span>
          </label>
        </div>
      </div>
    </section>
  );
}
