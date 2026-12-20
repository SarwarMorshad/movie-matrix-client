import { useCallback, useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import toast from "react-hot-toast";
import * as api from "../api/api";
import { AuthContext } from "../context/AuthContext";

const keyOf = (item) => `${item.type}-${item.id}`;

/**
 * The "Remind me" list of the profile in use.
 *
 *   const { reminders, has, toggle, isBusy } = useReminders();
 *   reminders      [{ ...card, type, releaseDate }], soonest first ([] while loading or signed out)
 *   has(item)      is there a reminder for this { type, id }?
 *   toggle(item)   adds or removes it; signed-out visitors are sent to log in and brought back
 *
 * `enabled: false` loads nothing, for pages where the button won't show.
 */
const useReminders = ({ enabled = true } = {}) => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [reminders, setReminders] = useState([]);
  const [busy, setBusy] = useState(null); // key of the title being saved

  useEffect(() => {
    setReminders([]);
    if (!user || !enabled) return;
    let cancelled = false;
    api
      .getReminders()
      .then(({ items }) => !cancelled && setReminders(items))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, enabled]);

  const has = useCallback((item) => reminders.some((r) => keyOf(r) === keyOf(item)), [reminders]);

  const toggle = async (item) => {
    if (!user) return navigate("/login", { state: { from: location } });
    const key = keyOf(item);
    const without = (list) => list.filter((r) => keyOf(r) !== key);
    setBusy(key);
    try {
      if (has(item)) {
        await api.removeReminder(item.type, item.id);
        setReminders(without);
        toast.success("Reminder removed");
      } else {
        const saved = await api.addReminder(item.type, item.id);
        setReminders((list) => [...without(list), saved].sort((a, b) => (a.releaseDate || "9999").localeCompare(b.releaseDate || "9999")));
        toast.success("Added to your reminders");
      }
    } catch (error) {
      const code = error.response?.data?.code;
      toast.error(["REMINDER_LIMIT", "ALREADY_RELEASED"].includes(code) ? error.response.data.message : "Couldn't update your reminders");
    } finally {
      setBusy(null);
    }
  };

  return { reminders, has, toggle, isBusy: (item) => busy === keyOf(item) };
};

export default useReminders;
