import { useState } from "react";
import { Link } from "react-router";
import { Helmet } from "react-helmet-async";
import toast from "react-hot-toast";
import { FiEdit2, FiExternalLink, FiStar, FiTrash2 } from "react-icons/fi";
import * as api from "../../api/api";
import AdminLayout from "../../components/admin/AdminLayout";
import { AdminTable, SearchBox, Stat, Thumb } from "../../components/admin/AdminUi";
import { formatDate, rowClass, selectClass } from "../../components/admin/adminStyles";
import { ConfirmDialog, Pagination, Spinner } from "../../components/ui";
import useAdminList from "../../hooks/useAdminList";

const SORTS = [
  ["newest", "Newest first"],
  ["oldest", "Oldest first"],
  ["title", "Title A–Z"],
  ["rating", "Highest rated"],
  ["reviews", "Most reviewed"],
];

/**
 * Admin → Movies: the members' own catalogue (movies people added, not TMDB titles).
 * Admins can open, edit or delete any of them.
 */
const AdminMovies = () => {
  const { params, setParam, search, setSearch, data, error, reload } = useAdminList(api.adminListMovies);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const remove = async () => {
    setDeleting(true);
    try {
      await api.deleteMovie(toDelete._id);
      toast.success(`"${toDelete.title}" deleted`);
      setToDelete(null);
      await reload();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete this movie");
    } finally {
      setDeleting(false);
    }
  };

  const reviewsNote = toDelete?.reviewCount ? ` Its ${toDelete.reviewCount === 1 ? "review is" : `${toDelete.reviewCount} reviews are`} deleted too.` : "";

  return (
    <AdminLayout title="Movies" description="Movies members added to the catalogue. Edit details or remove anything that shouldn't be there.">
      <Helmet>
        <title>Movies · Admin · Movie Matrix</title>
      </Helmet>

      <div className="grid grid-cols-2 gap-3 md:max-w-md">
        <Stat label="Movies" value={data?.summary.total} />
        <Stat label="Added by" value={data && `${data.summary.contributors} ${data.summary.contributors === 1 ? "member" : "members"}`} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={search} onChange={setSearch} label="Search movies" placeholder="Search title, director or who added it" />
        <label>
          <span className="sr-only">Sort</span>
          <select value={params.get("sort") || "newest"} onChange={(e) => setParam("sort", e.target.value === "newest" ? "" : e.target.value)} className={selectClass}>
            {SORTS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="rounded-card border border-mm-border bg-mm-surface px-5 py-8 text-center text-mm-muted">Couldn't load movies. Please try again.</p>}
      {!data && !error && (
        <div className="py-16 text-center">
          <Spinner label="Loading movies" />
        </div>
      )}

      {data && (
        <>
          <AdminTable columns={["Movie", "Director", "Rating", "Members' rating", "Added by", "Added", ""]} minWidth="min-w-[960px]">
            {data.movies.map((m) => (
              <tr key={m._id} className={rowClass}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Thumb src={m.posterUrl} />
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-semibold text-mm-ink">{m.title}</p>
                      <p className="truncate text-xs text-mm-muted">{[m.releaseYear, [].concat(m.genre || []).slice(0, 3).join(", ")].filter(Boolean).join(" · ")}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-mm-muted">{m.director || "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {m.rating != null ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-mm-ink">
                      <FiStar aria-hidden="true" className="fill-mm-accent text-mm-accent" /> {m.rating}
                    </span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-mm-muted">
                  {m.reviewCount ? `${m.communityRating} from ${m.reviewCount} ${m.reviewCount === 1 ? "review" : "reviews"}` : "No reviews"}
                </td>
                <td className="max-w-[14rem] truncate px-4 py-3 text-mm-muted" title={m.addedBy || undefined}>
                  {m.addedBy || "—"}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-mm-muted">{formatDate(m.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link to={`/movies/${m._id}`} aria-label={`Open ${m.title}`} title="Open" className="rounded-[6px] p-2 text-mm-muted hover:bg-white/10 hover:text-mm-ink">
                      <FiExternalLink aria-hidden="true" />
                    </Link>
                    <Link to={`/update-movie/${m._id}`} aria-label={`Edit ${m.title}`} title="Edit" className="rounded-[6px] p-2 text-mm-muted hover:bg-white/10 hover:text-mm-ink">
                      <FiEdit2 aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setToDelete(m)}
                      aria-label={`Delete ${m.title}`}
                      title="Delete"
                      className="rounded-[6px] p-2 text-mm-danger-ink hover:bg-mm-danger/15"
                    >
                      <FiTrash2 aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {data.movies.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-mm-muted">
                  No movies match this search.
                </td>
              </tr>
            )}
          </AdminTable>
          <p className="text-sm text-mm-muted">
            {data.total} {data.total === 1 ? "movie" : "movies"}
          </p>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setParam("page", p > 1 ? String(p) : "")} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title={`Delete "${toDelete?.title}"?`}
        message={`It will be removed from the catalogue for good.${reviewsNote}`}
        confirmLabel="Delete movie"
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setToDelete(null)}
      />
    </AdminLayout>
  );
};

export default AdminMovies;
