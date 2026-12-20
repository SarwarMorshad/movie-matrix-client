import { useState } from "react";
import { Link } from "react-router";
import { Helmet } from "react-helmet-async";
import toast from "react-hot-toast";
import { FiEye, FiEyeOff, FiStar, FiTrash2 } from "react-icons/fi";
import * as api from "../../api/api";
import AdminLayout from "../../components/admin/AdminLayout";
import { AdminTable, Avatar, SearchBox, Stat, Thumb } from "../../components/admin/AdminUi";
import { formatDate, rowClass, selectClass } from "../../components/admin/adminStyles";
import { ConfirmDialog, Pagination, Spinner } from "../../components/ui";
import useAdminList from "../../hooks/useAdminList";

// Where each kind of title lives, and its label in the table
const KINDS = {
  movie: { label: "Member's movie", page: (id) => `/movies/${id}` },
  film: { label: "Movie", page: (id) => `/film/${id}` },
  series: { label: "TV show", page: (id) => `/tv/${id}` },
};

/**
 * Admin → Reviews: every member review, newest first. Reviews show on the site as
 * soon as they're written; admins can hide one (kept, but off the title's page and
 * out of its rating) or delete it.
 */
const AdminReviews = () => {
  const { params, setParam, search, setSearch, data, error, reload } = useAdminList(api.adminListReviews);
  const [busy, setBusy] = useState(null); // id of the review being changed
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toggleHidden = async (review) => {
    setBusy(review._id);
    try {
      await api.adminSetReviewHidden(review._id, !review.hidden);
      toast.success(review.hidden ? "Review is visible again" : "Review hidden from the site");
      await reload();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update this review");
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.deleteReview(toDelete._id);
      toast.success("Review deleted");
      setToDelete(null);
      await reload();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete this review");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout title="Reviews" description="Member reviews appear straight away. Hide anything that doesn't belong; hidden reviews don't count toward ratings.">
      <Helmet>
        <title>Reviews · Admin · Movie Matrix</title>
      </Helmet>

      <div className="grid grid-cols-2 gap-3 md:max-w-md">
        <Stat label="Reviews" value={data?.summary.total} />
        <Stat label="Hidden" value={data?.summary.hidden} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={search} onChange={setSearch} label="Search reviews" placeholder="Search text, member or title" />
        <label>
          <span className="sr-only">Status</span>
          <select value={params.get("status") || ""} onChange={(e) => setParam("status", e.target.value)} className={selectClass}>
            <option value="">All reviews</option>
            <option value="visible">Visible</option>
            <option value="hidden">Hidden</option>
          </select>
        </label>
      </div>

      {error && <p className="rounded-card border border-mm-border bg-mm-surface px-5 py-8 text-center text-mm-muted">Couldn't load reviews. Please try again.</p>}
      {!data && !error && (
        <div className="py-16 text-center">
          <Spinner label="Loading reviews" />
        </div>
      )}

      {data && (
        <>
          <AdminTable columns={["Member", "Title", "Rating", "Review", "Written", "Status", ""]} minWidth="min-w-[980px]">
            {data.reviews.map((r) => (
              <tr key={r._id} className={`${rowClass} ${r.hidden ? "opacity-70" : ""}`}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.userName} email={r.userEmail} photoURL={r.userPhoto} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-mm-ink">{r.userName || "Member"}</p>
                      <p className="truncate text-xs text-mm-muted">{r.userEmail}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  {r.title ? (
                    <Link to={KINDS[r.type].page(r.titleId)} className="flex items-center gap-3 font-semibold text-mm-ink hover:underline">
                      <Thumb src={r.posterUrl} className="h-12 w-8" />
                      <span>
                        <span className="line-clamp-2">{r.title}</span>
                        <span className="text-xs font-normal text-mm-muted">{KINDS[r.type].label}</span>
                      </span>
                    </Link>
                  ) : (
                    <span className="text-mm-faint italic">Movie deleted</span>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1 font-semibold text-mm-ink">
                    <FiStar aria-hidden="true" className="fill-mm-accent text-mm-accent" /> {r.rating}
                    <span className="font-normal text-mm-muted">/10</span>
                  </span>
                </td>
                <td className="max-w-xs px-4 py-3 text-mm-muted">
                  <p className="line-clamp-3" title={r.comment}>
                    {r.comment || <span className="italic text-mm-faint">No comment</span>}
                  </p>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-mm-muted">{formatDate(r.createdAt)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${r.hidden ? "bg-white/10 text-mm-muted" : "bg-green-500/15 text-green-300"}`}
                    title={r.hidden && r.hiddenBy ? `Hidden by ${r.hiddenBy} on ${formatDate(r.hiddenAt)}` : undefined}
                  >
                    {r.hidden ? "Hidden" : "Visible"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => toggleHidden(r)}
                      disabled={busy === r._id}
                      className="flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-semibold text-mm-ink hover:bg-white/10 disabled:opacity-50"
                    >
                      {r.hidden ? <FiEye aria-hidden="true" /> : <FiEyeOff aria-hidden="true" />} {r.hidden ? "Show" : "Hide"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setToDelete(r)}
                      aria-label={`Delete the review by ${r.userName || r.userEmail}`}
                      className="rounded-[6px] p-2 text-mm-danger-ink hover:bg-mm-danger/15"
                    >
                      <FiTrash2 aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {data.reviews.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-mm-muted">
                  No reviews match these filters.
                </td>
              </tr>
            )}
          </AdminTable>
          <p className="text-sm text-mm-muted">
            {data.total} {data.total === 1 ? "review" : "reviews"}
          </p>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setParam("page", p > 1 ? String(p) : "")} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this review?"
        message={`The review by ${toDelete?.userName || toDelete?.userEmail} will be removed for good. To keep it but take it off the site, hide it instead.`}
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </AdminLayout>
  );
};

export default AdminReviews;
