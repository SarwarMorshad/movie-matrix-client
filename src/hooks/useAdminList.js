import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import useDebounced from "./useDebounced";

/**
 * Paged, filtered admin list kept in the URL (?search=&page=&…), so filters
 * survive a reload and the back button.
 *
 * const { params, setParam, search, setSearch, data, error, reload } = useAdminList(api.adminListReviews);
 * `load` must be a stable function (an api.js export) that takes the query params.
 */
const useAdminList = (load) => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const typed = useDebounced(search.trim(), 300);
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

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

  // Typing updates the URL once the visitor pauses
  useEffect(() => {
    if ((params.get("search") || "") !== typed) setParam("search", typed);
  }, [typed, params, setParam]);

  const reload = useCallback(() => {
    setError(false);
    return load(Object.fromEntries(params))
      .then(setData)
      .catch(() => setError(true));
  }, [load, params]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { params, setParam, search, setSearch, data, error, reload };
};

export default useAdminList;
