import { useContext, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { FiChevronDown, FiEdit2, FiFilm, FiHeart, FiLock, FiLogOut, FiPlus, FiShield, FiShuffle, FiUser } from "react-icons/fi";
import { AuthContext } from "../../context/AuthContext";
import Logo from "./Logo";
import NavSearch from "./NavSearch";
import ProfileAvatar from "../profiles/ProfileAvatar";
import useProfiles from "../../hooks/useProfiles";
import useAccount from "../../hooks/useAccount";
import { hasHero } from "../../utils/heroPages";

// Netflix-style top bar: transparent over the home hero, solid once you scroll,
// small text links, an expanding search, and a square avatar menu.

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/tv", label: "TV Shows" },
  { to: "/movies", label: "Movies" },
  { to: "/new", label: "New & Upcoming" },
  { to: "/my-watchlist", label: "My List", auth: true },
  { to: "/my-collection", label: "My Collection", auth: true, notForKids: true },
  { to: "/surprise", label: "Surprise me", auth: true, icon: <FiShuffle aria-hidden="true" className="mr-1.5 inline align-[-2px]" /> },
];

// Closes a popup on outside click, when Tab leaves it, or on Escape (back to the button that opened it)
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

// "Browse" dropdown that replaces the links on small screens
const BrowseMenu = ({ links }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useDismiss(open, setOpen, ref);

  return (
    <div ref={ref} className="relative xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-10 items-center gap-1 text-sm font-semibold text-mm-ink"
      >
        Browse <FiChevronDown aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          className="absolute top-full left-1/2 z-50 mt-3 w-56 -translate-x-1/2 border-t-2 border-mm-ink bg-black/95 py-2"
        >
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block py-3 text-center text-sm hover:bg-white/5 ${isActive ? "font-bold text-mm-ink" : "text-mm-muted"}`
              }
            >
              {l.icon}
              {l.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
};

// Square avatar + caret, opening the account menu: the profile in use, the other
// profiles to switch to, "Manage profiles", then the account links
const ProfileMenu = ({ user, onLogout }) => {
  const [open, setOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { profiles, current, isKids, selectProfile } = useProfiles();
  const { isAdmin } = useAccount();
  useDismiss(open, setOpen, ref);

  // Without profiles (e.g. they couldn't load), fall back to the account photo or initial
  const initial = (user.displayName || user.email || "?").charAt(0).toUpperCase();
  const avatar = (size) =>
    current ? (
      <ProfileAvatar avatar={current.avatar} className={size} />
    ) : (
      <span
        className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-mm-accent font-display font-extrabold text-mm-on-accent`}
      >
        {user.photoURL && !imageFailed ? (
          <img src={user.photoURL} alt="" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} className="size-full object-cover" />
        ) : (
          initial
        )}
      </span>
    );
  const item = "flex items-center gap-3 px-4 py-2.5 text-sm text-mm-ink hover:underline";
  const others = (profiles || []).filter((p) => p.id !== current?.id);

  // A locked profile asks for its PIN on the profiles page, then comes back here
  const switchTo = (profile) => {
    setOpen(false);
    if (profile.hasPin) navigate("/profiles", { state: { from: location, unlock: profile.id } });
    else selectProfile(profile.id);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={current ? `Account menu, watching as ${current.name}` : "Account menu"}
        className="flex items-center gap-2 text-mm-ink"
      >
        {avatar("size-8")}
        {/* The Kids bar has more in it, so phones drop the caret there */}
        <FiChevronDown
          aria-hidden="true"
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""} ${isKids ? "max-sm:hidden" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute top-full right-0 z-50 mt-4 max-h-[calc(100dvh-5rem)] w-64 overflow-y-auto border border-white/15 bg-black/95 shadow-2xl">
          <div className="flex items-center gap-3 px-4 py-3">
            {avatar("size-8")}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-mm-ink">{current?.name || user.displayName || "Member"}</p>
              <p className="truncate text-xs text-mm-muted">{user.email}</p>
            </div>
          </div>

          {profiles && (
            <div className="flex flex-col border-t border-white/15 py-1">
              {others.map((p) => (
                <button key={p.id} type="button" onClick={() => switchTo(p)} className={`${item} w-full text-left`}>
                  <ProfileAvatar avatar={p.avatar} className="size-7" />
                  <span className="truncate">{p.name}</span>
                  {p.hasPin && <FiLock role="img" aria-label="PIN lock on" className="ml-auto shrink-0 text-xs text-mm-muted" />}
                </button>
              ))}
              {!isKids && (
                <Link to="/profiles?manage=1" onClick={() => setOpen(false)} className={item}>
                  <FiEdit2 aria-hidden="true" className="text-mm-muted" /> Manage profiles
                </Link>
              )}
            </div>
          )}

          {/* Kids profiles only get My List here */}
          <div className="flex flex-col border-t border-white/15 py-1" onClick={() => setOpen(false)}>
            {!isKids && (
              <Link to="/profile" className={item}>
                <FiUser aria-hidden="true" className="text-mm-muted" /> Account
              </Link>
            )}
            <Link to="/my-watchlist" className={item}>
              <FiHeart aria-hidden="true" className="text-mm-muted" /> My List
            </Link>
            {!isKids && (
              <>
                <Link to="/my-collection" className={item}>
                  <FiFilm aria-hidden="true" className="text-mm-muted" /> My Collection
                </Link>
                <Link to="/add-movie" className={item}>
                  <FiPlus aria-hidden="true" className="text-mm-muted" /> Add a movie
                </Link>
                {isAdmin && (
                  <Link to="/admin" className={item}>
                    <FiShield aria-hidden="true" className="text-mm-accent" /> Admin
                  </Link>
                )}
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 border-t border-white/15 px-4 py-3.5 text-sm text-mm-ink hover:underline"
          >
            <FiLogOut aria-hidden="true" /> Sign out of Movie Matrix
          </button>
        </div>
      )}
    </div>
  );
};

const Navbar = () => {
  const { user, logOut } = useContext(AuthContext);
  const { isKids } = useProfiles();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = NAV_LINKS.filter((l) => (!l.auth || user) && !(isKids && l.notForKids));
  const handleLogout = () => logOut().catch((error) => console.error("Logout error:", error));

  // Only the home page has a hero to sit on; elsewhere the bar is always solid
  const transparent = hasHero(pathname) && !scrolled;
  // Logged-out landing page: just the logo and Sign in, like a streaming sign-up page
  const minimal = pathname === "/" && !user;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        transparent ? "bg-linear-to-b from-black/80 to-transparent" : "bg-mm-bg shadow-lg shadow-black/30"
      }`}
    >
      <nav aria-label="Main" className="flex h-16 items-center gap-2.5 px-4 sm:gap-6 sm:px-8 lg:h-[68px] lg:px-14">
        <Logo compact={!minimal} />
        {isKids && (
          <span className="rounded-full max-[359px]:hidden bg-mm-accent px-2.5 py-0.5 font-display text-xs font-extrabold tracking-wider text-mm-on-accent uppercase sm:-ml-3">
            Kids
          </span>
        )}

        {!minimal && (
          <>
            <ul className="hidden items-center gap-5 whitespace-nowrap xl:flex">
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end={l.end}
                    className={({ isActive }) =>
                      `text-sm transition-colors ${isActive ? "font-bold text-mm-ink" : "text-mm-ink/75 hover:text-mm-muted"}`
                    }
                  >
                    {l.icon}
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <BrowseMenu links={links} />
          </>
        )}

        <div className="ml-auto flex items-center gap-2.5 sm:gap-5">
          {!minimal && <NavSearch />}
          {isKids && (
            <Link
              to="/profiles"
              className="rounded-[4px] border border-white/60 px-2.5 py-1 text-sm font-semibold whitespace-nowrap text-mm-ink hover:border-mm-ink hover:bg-white/10 sm:px-3"
            >
              Exit<span className="max-sm:sr-only"> Kids</span>
            </Link>
          )}
          {user ? (
            <ProfileMenu user={user} onLogout={handleLogout} />
          ) : (
            <Link
              to="/login"
              className="rounded-[4px] bg-mm-accent px-4 py-1.5 text-sm font-semibold whitespace-nowrap text-mm-on-accent hover:bg-mm-accent-hover"
            >
              Sign in
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
