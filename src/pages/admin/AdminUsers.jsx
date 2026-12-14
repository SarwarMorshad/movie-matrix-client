import { useCallback, useContext, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Helmet } from "react-helmet-async";
import toast from "react-hot-toast";
import { FiCheckCircle, FiFilm, FiSearch, FiStar, FiUser } from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import { MdOutlineEmail } from "react-icons/md";
import * as api from "../../api/api";
import { AuthContext } from "../../context/AuthContext";
import { planFor } from "../../config/plans";
import AdminLayout from "../../components/admin/AdminLayout";
import { ConfirmDialog, Pagination, Spinner } from "../../components/ui";
import useDebounced from "../../hooks/useDebounced";
import useAccount from "../../hooks/useAccount";

const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "—");

const selectClass =
  "h-10 rounded-[6px] border border-white/20 bg-mm-surface px-3 text-sm text-mm-ink focus:border-mm-ink focus:outline-none";

const PLAN_STYLE = {
  free: "bg-white/10 text-mm-muted",
  pro: "bg-mm-accent/20 text-mm-accent",
  premium: "bg-pink-500/20 text-pink-300",
};

const Stat = ({ label, value }) => (
  <div className="rounded-card border border-mm-border bg-mm-surface px-5 py-4">
    <p className="text-xs font-semibold tracking-wide text-mm-muted uppercase">{label}</p>
    <p className="mt-1 font-display text-3xl font-extrabold text-mm-ink">{value ?? "—"}</p>
  </div>
);

const Avatar = ({ user }) => {
  const [failed, setFailed] = useState(false);
  const initial = (user.name || user.email || "?").charAt(0).toUpperCase();
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mm-raised font-display font-bold text-mm-ink">
      {user.photoURL && !failed ? (
        <img src={user.photoURL} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        initial
      )}
    </span>
  );
};

/**
 * Admin → Users: every account with its plan, role, activity and status.
 * Admins suspend (ban) or restore members; the super admin also makes or
 * removes admins and suspends admins. Nobody can change the super admin or
 * themselves. The server enforces the same rules.
 */
const AdminUsers = () => {
  const { user: me } = useContext(AuthContext);
  const { isSuperAdmin } = useAccount();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const typed = useDebounced(search.trim(), 300);
  const filters = {
    role: params.get("role") || "",
    plan: params.get("plan") || "",
    status: params.get("status") || "",
    page: Math.max(parseInt(params.get("page"), 10) || 1, 1),
  };
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [confirm, setConfirm] = useState(null); // { user, change: { role } | { banned } }
  const [saving, setSaving] = useState(false);

  const setParam = useCallback(
    (key, value) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          value ? next.set(key, value) : next.delete(key);
          if (key !== "page") next.delete("page");
          return next;
        },
        { replace: key === "search" }
      );
    },
    [setParams]
  );

  useEffect(() => {
    if ((params.get("search") || "") !== typed) setParam("search", typed);
  }, [typed, params, setParam]);

  const load = useCallback(() => {
    setError(false);
    return api
      .adminListUsers({ search: params.get("search") || undefined, role: filters.role || undefined, plan: filters.plan || undefined, status: filters.status || undefined, page: filters.page })
      .then(setData)
      .catch(() => setError(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => {
    load();
  }, [load]);

  const apply = async () => {
    const { user, change } = confirm;
    setSaving(true);
    try {
      await api.adminUpdateUser(user.uid, change);
      toast.success(
        "banned" in change
          ? change.banned
            ? `${user.name || user.email} is suspended`
            : `${user.name || user.email} is restored`
          : `${user.name || user.email} is now ${change.role === "admin" ? "an admin" : "a member"}`
      );
      setConfirm(null);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update this user");
    } finally {
      setSaving(false);
    }
  };

  const confirmText = () => {
    if (!confirm) return {};
    const name = confirm.user.name || confirm.user.email;
    if ("banned" in confirm.change) {
      return confirm.change.banned
        ? { title: `Suspend ${name}?`, message: "They'll be signed out everywhere and can't sign in until you restore the account. Their data is kept.", label: "Suspend" }
        : { title: `Restore ${name}?`, message: "They'll be able to sign in again.", label: "Restore" };
    }
    return confirm.change.role === "admin"
      ? { title: `Make ${name} an admin?`, message: "Admins can manage every user, including suspending accounts.", label: "Make admin" }
      : { title: `Remove admin rights from ${name}?`, message: "They'll become a regular member.", label: "Remove admin" };
  };
  const text = confirmText();

  return (
    <AdminLayout title="Users" description="Everyone with an account: plans, roles, activity and access.">
      <Helmet>
        <title>Users · Admin · Movie Matrix</title>
      </Helmet>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Accounts" value={data?.summary.total} />
        <Stat label="On a paid plan" value={data?.summary.paid} />
        <Stat label="Admins" value={data?.summary.admins} />
        <Stat label="Suspended" value={data?.summary.banned} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative grow sm:max-w-sm">
          <span className="sr-only">Search users</span>
          <FiSearch aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-mm-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email"
            className={`${selectClass} w-full pl-9`}
          />
        </label>
        <label>
          <span className="sr-only">Role</span>
          <select value={filters.role} onChange={(e) => setParam("role", e.target.value)} className={selectClass}>
            <option value="">All roles</option>
            <option value="admin">Admins</option>
            <option value="user">Members</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Plan</span>
          <select value={filters.plan} onChange={(e) => setParam("plan", e.target.value)} className={selectClass}>
            <option value="">All plans</option>
            <option value="free">Free</option>
            <option value="pro">Pro</option>
            <option value="premium">Premium</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Status</span>
          <select value={filters.status} onChange={(e) => setParam("status", e.target.value)} className={selectClass}>
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="banned">Suspended</option>
          </select>
        </label>
      </div>

      {error && <p className="rounded-card border border-mm-border bg-mm-surface px-5 py-8 text-center text-mm-muted">Couldn't load users. Please try again.</p>}
      {!data && !error && (
        <div className="py-16 text-center">
          <Spinner label="Loading users" />
        </div>
      )}

      {data && (
        <>
          <div className="overflow-x-auto rounded-card border border-mm-border bg-mm-surface">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-mm-border text-xs tracking-wide text-mm-muted uppercase">
                  <th scope="col" className="px-4 py-3 font-semibold">Member</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Sign-in</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Plan</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Last sign-in</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Activity</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => {
                  const isMe = u.uid === me?.uid;
                  const isSuper = u.role === "superadmin";
                  const canChangeRole = isSuperAdmin && !isMe && !isSuper && !u.banned;
                  const canSuspend = !isMe && !isSuper && (u.role === "user" || isSuperAdmin);
                  return (
                    <tr key={u.uid} className="border-b border-mm-border/60 last:border-0 hover:bg-white/[0.03]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar user={u} />
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 truncate font-semibold text-mm-ink">
                              {u.name || "No name"}
                              {isMe && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-mm-muted uppercase">You</span>}
                            </p>
                            <p className="truncate text-xs text-mm-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-mm-muted">
                        <span className="flex items-center gap-2">
                          {u.provider === "google" ? <FcGoogle aria-hidden="true" /> : <MdOutlineEmail aria-hidden="true" />}
                          {u.provider === "google" ? "Google" : "Email"}
                          {u.emailVerified && <FiCheckCircle aria-label="Email verified" className="text-green-400" />}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${PLAN_STYLE[u.plan] || PLAN_STYLE.free}`}>{planFor(u.plan).name}</span>
                      </td>
                      <td className="px-4 py-3">
                        {isSuper ? (
                          <span className="inline-flex h-9 items-center rounded-full bg-mm-accent px-3 text-xs font-bold text-mm-on-accent">Super admin</span>
                        ) : (
                          <label>
                            <span className="sr-only">Role for {u.name || u.email}</span>
                            <select
                              value={u.role}
                              disabled={!canChangeRole}
                              title={!isSuperAdmin ? "Only the super admin can change roles" : isMe ? "You can't change your own role" : u.banned ? "Restore the account first" : undefined}
                              onChange={(e) => setConfirm({ user: u, change: { role: e.target.value } })}
                              className={`${selectClass} h-9 disabled:opacity-50`}
                            >
                              <option value="user">Member</option>
                              <option value="admin">Admin</option>
                            </select>
                          </label>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-mm-muted">{formatDate(u.createdAt)}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-mm-muted">{formatDate(u.lastSignIn)}</td>
                      <td className="px-4 py-3 text-mm-muted">
                        <span className="flex items-center gap-3 whitespace-nowrap" title="Movies added · reviews · profiles">
                          <span className="flex items-center gap-1"><FiFilm aria-label="Movies added" /> {u.moviesAdded}</span>
                          <span className="flex items-center gap-1"><FiStar aria-label="Reviews" /> {u.reviews}</span>
                          <span className="flex items-center gap-1"><FiUser aria-label="Profiles" /> {u.profiles}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-bold ${u.banned ? "bg-mm-danger/20 text-mm-danger-ink" : "bg-green-500/15 text-green-300"}`}
                            title={u.banned && u.banReason ? u.banReason : undefined}
                          >
                            {u.banned ? "Suspended" : "Active"}
                          </span>
                          {canSuspend && (
                            <button
                              type="button"
                              onClick={() => setConfirm({ user: u, change: { banned: !u.banned } })}
                              className={`text-xs font-semibold hover:underline ${u.banned ? "text-mm-accent" : "text-mm-danger-ink"}`}
                            >
                              {u.banned ? "Restore" : "Suspend"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {data.users.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-mm-muted">
                      No users match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-mm-muted">
            {data.total} {data.total === 1 ? "user" : "users"}
          </p>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setParam("page", p > 1 ? String(p) : "")} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        title={text.title}
        message={text.message}
        confirmLabel={text.label}
        busy={saving}
        onConfirm={apply}
        onCancel={() => setConfirm(null)}
      />
    </AdminLayout>
  );
};

export default AdminUsers;
