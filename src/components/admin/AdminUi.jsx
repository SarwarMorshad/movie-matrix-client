import { useState } from "react";
import { FiSearch } from "react-icons/fi";
import { selectClass } from "./adminStyles";

// Small building blocks shared by the admin pages

// A summary tile: <Stat label="Accounts" value={12} />
export const Stat = ({ label, value }) => (
  <div className="rounded-card border border-mm-border bg-mm-surface px-5 py-4">
    <p className="text-xs font-semibold tracking-wide text-mm-muted uppercase">{label}</p>
    <p className="mt-1 font-display text-3xl font-extrabold text-mm-ink">{value ?? "—"}</p>
  </div>
);

// Round photo with the first letter as a fallback: <Avatar name="…" email="…" photoURL="…" />
export const Avatar = ({ name, email, photoURL, size = "size-10" }) => {
  const [failed, setFailed] = useState(false);
  const initial = (name || email || "?").charAt(0).toUpperCase();
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full bg-mm-raised font-display font-bold text-mm-ink`}>
      {photoURL && !failed ? (
        <img src={photoURL} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        initial
      )}
    </span>
  );
};

// Small poster with a plain block when the picture is missing or broken
export const Thumb = ({ src, className = "h-16 w-11" }) => {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`${className} shrink-0 rounded-[4px] bg-mm-raised object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${className} shrink-0 rounded-[4px] bg-mm-raised`} />
  );
};

// Search box: <SearchBox value={…} onChange={setValue} label="Search reviews" placeholder="…" />
export const SearchBox = ({ value, onChange, label, placeholder }) => (
  <label className="relative grow sm:max-w-sm">
    <span className="sr-only">{label}</span>
    <FiSearch aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mm-muted" />
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${selectClass} w-full pl-9`} />
  </label>
);

// Table frame with a header row: <AdminTable columns={["Title", …]} minWidth="min-w-[860px]">rows</AdminTable>
export const AdminTable = ({ columns, minWidth = "min-w-[860px]", children }) => (
  <div role="region" aria-label="Table, scrolls sideways" tabIndex={0} className="relative overflow-x-auto rounded-card border border-mm-border bg-mm-surface">
    <table className={`w-full ${minWidth} text-left text-sm`}>
      <thead>
        <tr className="border-b border-mm-border text-xs tracking-wide text-mm-muted uppercase">
          {columns.map((c) => (
            <th key={c} scope="col" className="px-4 py-3 font-semibold">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
