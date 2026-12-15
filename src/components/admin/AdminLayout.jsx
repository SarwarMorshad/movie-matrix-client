import { NavLink } from "react-router";
import { FiBarChart2, FiFilm, FiImage, FiMessageSquare, FiShield, FiUsers } from "react-icons/fi";

// Admin sections; the later ones arrive with their phases
const SECTIONS = [
  { to: "/admin/users", label: "Users", icon: FiUsers },
  { to: "/admin/movies", label: "Movies", icon: FiFilm },
  { to: "/admin/reviews", label: "Reviews", icon: FiMessageSquare },
  { to: "/admin/hero", label: "Home hero", icon: FiImage },
  { label: "Stats", icon: FiBarChart2, soon: "Phase 22" },
];

/**
 * Frame for admin pages: a sidebar (a row of tabs on small screens) and the page.
 *
 * <AdminLayout title="Users" description="…">…</AdminLayout>
 */
const AdminLayout = ({ title, description, actions, children }) => (
  <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-8 px-4 pt-8 pb-20 sm:px-8 lg:flex-row lg:gap-10">
    <aside className="lg:w-56 lg:shrink-0">
      <p className="mb-3 flex items-center gap-2 font-display text-xs font-bold tracking-[0.18em] text-mm-accent uppercase">
        <FiShield aria-hidden="true" /> Admin
      </p>
      <nav aria-label="Admin sections" className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
        {SECTIONS.map(({ to, label, icon: Icon, soon }) =>
          to ? (
            <NavLink
              key={label}
              to={to}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-[6px] px-3 py-2.5 text-sm font-semibold transition-colors ${
                  isActive ? "bg-white/10 text-mm-ink" : "text-mm-muted hover:bg-white/5 hover:text-mm-ink"
                }`
              }
            >
              <Icon aria-hidden="true" /> {label}
            </NavLink>
          ) : (
            <span key={label} title={`Coming in ${soon}`} className="flex shrink-0 cursor-default items-center gap-3 rounded-[6px] px-3 py-2.5 text-sm text-mm-faint" aria-disabled="true">
              <Icon aria-hidden="true" /> {label}
              <span className="ml-auto rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">Soon</span>
            </span>
          )
        )}
      </nav>
    </aside>

    <section aria-labelledby="admin-title" className="flex min-w-0 grow flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="admin-title" className="font-display text-3xl font-extrabold text-mm-ink md:text-4xl">{title}</h1>
          {description && <p className="mt-1 text-mm-muted">{description}</p>}
        </div>
        {actions}
      </header>
      {children}
    </section>
  </div>
);

export default AdminLayout;
