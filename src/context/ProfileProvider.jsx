import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import * as api from "../api/api";
import { AuthContext } from "./AuthContext";
import { ProfileContext } from "./ProfileContext";

// The chosen profile is remembered per account on this device until sign-out
const storageKey = (uid) => `mm.profile.${uid}`;
const readSaved = (uid) => {
  try {
    return localStorage.getItem(storageKey(uid));
  } catch {
    return null;
  }
};
const writeSaved = (uid, id) => {
  try {
    if (id) localStorage.setItem(storageKey(uid), id);
    else localStorage.removeItem(storageKey(uid));
  } catch {
    // private mode or storage blocked: the choice just isn't remembered
  }
};

/**
 * Viewer profiles of the signed-in account ("Who's watching?").
 *
 *   profiles      [{ id, name, avatar, isPrimary, isKids, hasPin }] — null while loading or signed out
 *   isKids        true while a Kids profile is in use (the catalogue is then limited to PG)
 *   current       the profile in use, or null (then the app asks "Who's watching?")
 *   failed        true if the list couldn't be loaded (the app then works without profiles)
 *   selectProfile(id)   use this profile (after its PIN, if it has one)
 *   leaveProfile()      back to "Who's watching?"
 *   refresh()           reload the list after adding / editing / deleting
 */
const ProfileProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const uid = user?.uid ?? null;
  const [profiles, setProfiles] = useState(null);
  const [currentId, setCurrentId] = useState(null);
  const [failed, setFailed] = useState(false);
  const lastUid = useRef(null);

  const refresh = useCallback(async () => {
    if (!uid) return [];
    const list = await api.getProfiles();
    setProfiles(list);
    setFailed(false);
    // Forget a remembered profile that no longer exists
    setCurrentId((id) => {
      const keep = id && list.some((p) => p.id === id) ? id : null;
      if (!keep) writeSaved(uid, null);
      return keep;
    });
    return list;
  }, [uid]);

  useEffect(() => {
    // Signing out forgets the choice and every unlocked PIN, so the next sign-in asks again
    if (lastUid.current && lastUid.current !== uid) {
      writeSaved(lastUid.current, null);
      api.forgetProfileTokens();
    }
    lastUid.current = uid;

    setProfiles(null);
    setFailed(false);
    setCurrentId(uid ? readSaved(uid) : null);
    if (!uid) return;
    refresh().catch(() => setFailed(true));
  }, [uid, refresh]);

  const selectProfile = useCallback(
    (id) => {
      setCurrentId(id);
      if (uid) writeSaved(uid, id);
    },
    [uid]
  );

  const leaveProfile = useCallback(() => selectProfile(null), [selectProfile]);

  // The server stopped accepting this profile (PIN changed on another device, or deleted)
  useEffect(() => {
    const onRejected = () => {
      leaveProfile();
      refresh().catch(() => {});
    };
    window.addEventListener("mm:profile-rejected", onRejected);
    return () => window.removeEventListener("mm:profile-rejected", onRejected);
  }, [leaveProfile, refresh]);

  const value = useMemo(() => {
    const current = profiles?.find((p) => p.id === currentId) ?? null;
    // Set while rendering (not in an effect), so pages' first requests already use them
    api.setKidsMode(current?.isKids);
    api.setActiveProfile(current?.id);
    return { profiles, current, isKids: Boolean(current?.isKids), failed, selectProfile, leaveProfile, refresh };
  }, [profiles, currentId, failed, selectProfile, leaveProfile, refresh]);

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
};

export default ProfileProvider;
