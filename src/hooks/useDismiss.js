import { useEffect } from "react";

// Closes a popup on outside click, when Tab leaves it, or on Escape (back to the button that opened it)
// useDismiss(open, setOpen, ref), with ref on the element around both
const useDismiss = (open, setOpen, ref) => {
  useEffect(() => {
    if (!open) return;
    const closeOutside = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const closeOnEscape = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      ref.current?.querySelector("button")?.focus();
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, setOpen, ref]);
};

export default useDismiss;
