// After a form shows its errors, move the cursor to the first field that needs fixing
// (screen readers then read the field with its message). Call it right after setErrors.
export const focusFirstError = (form) =>
  requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
