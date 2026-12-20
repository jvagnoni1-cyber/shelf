"use client";

import { Star } from "lucide-react";

// Half-star rating control (0.5 to 5). Moved out of app/page.tsx so the
// film and person pages can share it. Behaviour matches the original.
export function StarRating({ value, onChange, label }: { value: number; onChange: (value: number) => void; label: string }) {
  return (
    <div className="star-rating" aria-label={`${label}: ${value ? `${value} out of 5` : "not rated"}`}>
      <div className="star-row">
        {Array.from({ length: 5 }).map((_, index) => {
          const fill = Math.max(0, Math.min(1, value - index));
          return (
            <span className="star-control" key={index}>
              <Star className="star-base" aria-hidden="true" />
              <span className="star-fill" style={{ width: `${fill * 100}%` }}><Star aria-hidden="true" /></span>
              <button type="button" className="star-half star-half-left" onClick={() => onChange(index + 0.5)} aria-label={`Rate ${label} ${index + 0.5} stars`} />
              <button type="button" className="star-half star-half-right" onClick={() => onChange(index + 1)} aria-label={`Rate ${label} ${index + 1} stars`} />
            </span>
          );
        })}
      </div>
      <button type="button" className="rating-readout" onClick={() => value && onChange(0)} aria-label={value ? `${value.toFixed(1)}: clear rating for ${label}` : undefined}>{value ? value.toFixed(1) : "Rate"}</button>
    </div>
  );
}
