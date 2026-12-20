import { useContext, useEffect, useState } from "react";
import * as api from "../api/api";
import { AuthContext } from "../context/AuthContext";

// The signed-in account's server record (role, plan, limits, billing), loaded once
// per account and shared by every component that asks.
let cached = { uid: null, promise: null };

const load = (uid) => {
  if (cached.uid !== uid || !cached.promise) {
    cached = { uid, promise: api.getMe().catch(() => null) };
  }
  return cached.promise;
};

// Call when the plan has just changed, so the next component that asks loads it again
export const forgetAccount = () => {
  cached = { uid: null, promise: null };
};

/**
 * const { account, isAdmin, isSuperAdmin, loading } = useAccount();
 * isAdmin is true for admins and the super admin.
 */
const useAccount = () => {
  const { user } = useContext(AuthContext);
  const uid = user?.uid ?? null;
  const [state, setState] = useState({ uid: null, account: null });

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    load(uid).then((account) => alive && setState({ uid, account }));
    return () => {
      alive = false;
    };
  }, [uid]);

  const account = state.uid === uid ? state.account : null;
  const role = account?.role;
  return {
    account,
    isAdmin: role === "admin" || role === "superadmin",
    isSuperAdmin: role === "superadmin",
    loading: Boolean(uid) && state.uid !== uid,
  };
};

export default useAccount;
