"use client";

import styles from "@/components/config/settings.module.css";

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export type ColorFieldControlProps = {
  readonly id: string;
  readonly label: string;
  readonly value: unknown;
  readonly ariaDescribedBy?: string;
  readonly ariaInvalid?: boolean;
  readonly disabled?: boolean;
  readonly onChange: (nextValue: string) => void;
};

/** Normalize color string to a valid `#rrggbb` lowercase hex string for `<input type="color">`. */
export function normalizeHexColorValue(
  value: unknown,
  fallback = "#000000",
): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (HEX_COLOR_PATTERN.test(trimmed)) {
      return trimmed.toLowerCase();
    }
  }
  return fallback;
}

/** Native hex color picker control matching the prototype `.color-control` style. */
export function ColorFieldControl({
  id,
  label,
  value,
  ariaDescribedBy,
  ariaInvalid,
  disabled = false,
  onChange,
}: ColorFieldControlProps) {
  const colorValue = normalizeHexColorValue(value);

  return (
    <div className={styles.colorControl}>
      <input
        id={id}
        type="color"
        aria-label={label}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid || undefined}
        value={colorValue}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
