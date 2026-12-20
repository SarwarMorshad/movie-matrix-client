import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router";

/**
 * What a browser does by itself on a normal page load, for pages opened inside the app:
 * starts a new page at the top, moves keyboard focus to its content, and lets screen
 * readers announce the new page title. Back / forward keep the browser's scroll position.
 */
const RouteFocus = () => {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const lastPath = useRef(pathname);
  const [title, setTitle] = useState("");

  useEffect(() => {
    if (lastPath.current === pathname) return; // first load, or only the ?query changed
    lastPath.current = pathname;
    if (navigationType !== "POP") window.scrollTo({ top: 0, behavior: "instant" });

    const main = document.querySelector("main");
    if (!main || main.contains(document.activeElement)) return; // e.g. a field with autofocus
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  }, [pathname, navigationType]);

  // Titles arrive a moment after the page (some wait for its data), so follow the <title> itself
  useEffect(() => {
    let last = document.title;
    const observer = new MutationObserver(() => {
      if (document.title === last) return;
      last = document.title;
      setTitle(last);
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);

  return (
    <p aria-live="polite" className="sr-only">
      {title}
    </p>
  );
};

export default RouteFocus;
