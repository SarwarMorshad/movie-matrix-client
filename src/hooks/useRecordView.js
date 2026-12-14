import { useContext, useEffect } from "react";
import * as api from "../api/api";
import { AuthContext } from "../context/AuthContext";

/**
 * Adds a title to the profile's "Recently viewed" row once its page has loaded.
 * Signed-out visitors have no history, and a failure never bothers the viewer.
 *
 * useRecordView("film", id, status === "ready");
 */
const useRecordView = (type, id, ready) => {
  const { user } = useContext(AuthContext);

  useEffect(() => {
    if (!user || !ready || !id) return;
    api.recordView(type, id).catch(() => {});
  }, [user, type, id, ready]);
};

export default useRecordView;
