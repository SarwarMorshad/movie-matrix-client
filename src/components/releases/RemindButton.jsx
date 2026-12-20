import { FiBell, FiCheck } from "react-icons/fi";
import { Button } from "../ui";

/**
 * "Remind me" / "Reminder set" for a title that isn't out yet. Takes the result of useReminders().
 *
 * <RemindButton item={film} reminders={useReminders()} />
 */
const RemindButton = ({ item, reminders, size = "sm" }) => {
  const on = reminders.has(item);
  return (
    <Button
      size={size}
      variant={on ? "secondary" : "primary"}
      onClick={() => reminders.toggle({ type: item.type, id: item.id })}
      disabled={reminders.isBusy(item)}
      aria-pressed={on}
      aria-label={`${on ? "Reminder set" : "Remind me"}: ${item.title}`}
      icon={on ? <FiCheck /> : <FiBell />}
    >
      {on ? "Reminder set" : "Remind me"}
    </Button>
  );
};

export default RemindButton;
