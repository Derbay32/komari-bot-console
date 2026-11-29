"use client";

import { useRef, type KeyboardEvent } from "react";

import styles from "@/components/config/settings.module.css";

export type SegmentedOption<T extends string = string> = {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean;
};

export type SegmentedControlProps<T extends string = string> = {
  readonly name: string;
  readonly value: T;
  readonly options: readonly SegmentedOption<T>[];
  readonly onChange: (value: T) => void;
  readonly disabled?: boolean;
  readonly ariaLabel?: string;
  readonly ariaLabelledBy?: string;
  readonly ariaDescribedBy?: string;
};

/** Resolve the next enabled option index for arrow-key radiogroup navigation. */
export function getNextSegmentedOptionIndex<T extends string>(
  options: readonly SegmentedOption<T>[],
  currentIndex: number,
  key: string,
): number | null {
  if (options.length === 0) {
    return null;
  }

  let step = 0;
  if (key === "ArrowRight" || key === "ArrowDown") {
    step = 1;
  } else if (key === "ArrowLeft" || key === "ArrowUp") {
    step = -1;
  } else {
    return null;
  }

  for (let offset = 1; offset <= options.length; offset += 1) {
    const candidateIndex =
      (currentIndex + step * offset + options.length) % options.length;
    if (!options[candidateIndex]?.disabled) {
      return candidateIndex;
    }
  }

  return null;
}

/** Accessible `role="radiogroup"` segmented control styled via `settings.module.css`. */
export function SegmentedControl<T extends string = string>({
  name,
  value,
  options,
  onChange,
  disabled = false,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
}: SegmentedControlProps<T>) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    currentIndex: number,
  ) {
    if (disabled) {
      return;
    }

    const nextIndex = getNextSegmentedOptionIndex(
      options,
      currentIndex,
      event.key,
    );
    if (nextIndex === null) {
      return;
    }

    event.preventDefault();
    const nextOption = options[nextIndex];
    if (!nextOption) {
      return;
    }

    inputRefs.current[nextIndex]?.focus();
    if (nextOption.value !== value) {
      onChange(nextOption.value);
    }
  }

  return (
    <div
      className={styles.segmented}
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
    >
      {options.map((option, index) => {
        const optionDisabled = disabled || Boolean(option.disabled);
        return (
          <label key={option.value} className={styles.segment}>
            <input
              ref={(node) => {
                inputRefs.current[index] = node;
              }}
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              disabled={optionDisabled}
              onChange={() => {
                if (!optionDisabled) {
                  onChange(option.value);
                }
              }}
              onKeyDown={(event) => handleKeyDown(event, index)}
            />
            <span className={styles.segmentLabel}>{option.label}</span>
          </label>
        );
      })}
    </div>
  );
}
