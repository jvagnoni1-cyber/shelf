"use client";

/** One choice from a few, as tappable chips (native radios underneath). */
export function ChipGroup({ name, legend, hint, options, value, onChange, onClear }: {
  name: string;
  legend: string;
  hint?: string;
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  onClear?: () => void;
}) {
  return (
    <fieldset className="chip-group">
      <legend>{legend}{hint && <span> {hint}</span>}</legend>
      <div className="chip-row">
        {options.map((option) => (
          <label key={option.id} className="chip">
            <input type="radio" name={name} value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} />
            <span>{option.label}</span>
          </label>
        ))}
        {onClear && value && <button type="button" className="chip-clear" onClick={onClear} aria-label={`Clear ${legend.toLowerCase()}`}>Clear</button>}
      </div>
    </fieldset>
  );
}
