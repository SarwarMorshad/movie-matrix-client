// Arrow-key support for custom radio groups (buttons with role="radio"): like native
// radios, arrows move to the next option and pick it, and Tab enters the group once.
// Put it on the role="radiogroup" element, and tabIndex={checked ? 0 : -1} on each option.
const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export const radioKeys = (e) => {
  const step = STEPS[e.key];
  if (!step) return;
  const radios = [...e.currentTarget.querySelectorAll('[role="radio"]')];
  const at = radios.indexOf(document.activeElement);
  if (at < 0) return;
  e.preventDefault();
  const next = radios[(at + step + radios.length) % radios.length];
  next.focus();
  next.click();
};
