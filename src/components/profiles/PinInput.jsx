import { useEffect, useRef } from "react";

/**
 * Four PIN boxes. One real (invisible) input sits on top, so typing, pasting,
 * backspace and screen readers all just work; the boxes only show its digits.
 *
 * <PinInput value={pin} onChange={setPin} onComplete={check} label="PIN for Sam" error={hasError} autoFocus />
 */
const PinInput = ({ value, onChange, onComplete, label = "4-digit PIN", error = false, disabled = false, autoFocus = false }) => {
  const inputRef = useRef(null);

  // After a check (disabled while it runs), put the cursor back so the next try can be typed straight away
  useEffect(() => {
    if (autoFocus && !disabled) inputRef.current?.focus();
  }, [autoFocus, disabled]);

  const handleChange = (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
    onChange(digits);
    if (digits.length === 4) onComplete?.(digits);
  };

  return (
    <div className={`group relative inline-flex gap-3 ${error ? "motion-safe:animate-[pinShake_300ms_ease-in-out]" : ""}`}>
      {[0, 1, 2, 3].map((i) => {
        const filled = i < value.length;
        const focused = i === Math.min(value.length, 3);
        return (
          <span
            key={i}
            aria-hidden="true"
            className={`flex size-14 items-center justify-center rounded-[6px] border-2 font-display text-2xl text-mm-ink transition-colors ${
              error ? "border-mm-danger" : focused ? "border-mm-ink group-focus-within:border-mm-accent group-focus-within:ring-2 group-focus-within:ring-mm-accent/40" : "border-white/30"
            }`}
          >
            {filled ? "•" : ""}
          </span>
        );
      })}
      <input
        ref={inputRef}
        type="password"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d{4}"
        maxLength={4}
        aria-label={label}
        aria-invalid={error || undefined}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        autoFocus={autoFocus}
        className="absolute inset-0 size-full cursor-text opacity-0"
      />
    </div>
  );
};

export default PinInput;
