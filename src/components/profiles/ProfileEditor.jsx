import { useState } from "react";
import toast from "react-hot-toast";
import * as api from "../../api/api";
import { AVATARS } from "../../config/avatars";
import ProfileAvatar from "./ProfileAvatar";
import PinInput from "./PinInput";
import { Button, ConfirmDialog, TextField } from "../ui";
import { focusFirstError } from "../../utils/focusFirstError";
import { radioKeys } from "../../utils/radioKeys";

const MAX_NAME = 20;

/**
 * Add or edit a profile: avatar, name and an optional 4-digit PIN lock.
 * For a locked profile, `verifiedPin` is the PIN the viewer has just entered;
 * the server needs it to change or remove the PIN, or to delete the profile.
 *
 * <ProfileEditor profile={null} usedAvatars={[…]} onSaved={…} onDeleted={…} onCancel={…} />   // add
 * <ProfileEditor profile={p} verifiedPin="1234" … />                                          // edit
 */
const ProfileEditor = ({ profile, verifiedPin = null, usedAvatars = [], onSaved, onDeleted, onCancel, kidsAllowed = true }) => {
  const isNew = !profile;
  const [name, setName] = useState(profile?.name ?? "");
  const [avatar, setAvatar] = useState(profile?.avatar ?? (AVATARS.find((a) => !usedAvatars.includes(a.id)) || AVATARS[0]).id);
  // PIN: "keep" (unchanged), "set" (new PIN typed below) or "remove"
  const [pinAction, setPinAction] = useState(profile?.hasPin ? "keep" : "none");
  const [pin, setPin] = useState("");
  const [isKids, setIsKids] = useState(Boolean(profile?.isKids));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const locked = pinAction === "keep" || pinAction === "set";

  const toggleLock = (on) => {
    setPin("");
    if (on) setPinAction(profile?.hasPin ? "keep" : "set");
    else setPinAction(profile?.hasPin ? "remove" : "none");
  };

  const save = async (e) => {
    e.preventDefault();
    const found = {};
    const cleanName = name.trim().replace(/\s+/g, " ");
    if (!cleanName) found.name = "Give the profile a name";
    else if (cleanName.length > MAX_NAME) found.name = `Up to ${MAX_NAME} characters`;
    if (pinAction === "set" && pin.length !== 4) found.pin = "Enter 4 digits";
    setErrors(found);
    if (Object.keys(found).length) return focusFirstError(e.currentTarget);

    setSaving(true);
    try {
      let saved;
      if (isNew) {
        saved = await api.createProfile({ name: cleanName, avatar, isKids, ...(pinAction === "set" ? { pin } : {}) });
      } else {
        const changes = { name: cleanName, avatar, ...(profile.isPrimary ? {} : { isKids }) };
        if (pinAction === "set") Object.assign(changes, { pin, currentPin: verifiedPin });
        if (pinAction === "remove") Object.assign(changes, { removePin: true, currentPin: verifiedPin });
        saved = await api.updateProfile(profile.id, changes);
        // A new PIN comes with a fresh token for this device; a removed PIN needs none
        if (pinAction === "set") api.saveProfileToken(profile.id, saved.token);
        if (pinAction === "remove") api.saveProfileToken(profile.id, null);
      }
      toast.success(isNew ? `Added ${saved.name}` : "Profile saved");
      onSaved(saved);
    } catch (err) {
      const message = err.response?.data?.message || "Couldn't save the profile";
      if (/name/i.test(message)) setErrors({ name: message });
      else toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.deleteProfile(profile.id, verifiedPin);
      api.saveProfileToken(profile.id, null);
      toast.success(`Deleted ${profile.name}`);
      onDeleted(profile);
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete the profile");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <h1 className="font-display text-4xl font-extrabold text-mm-ink md:text-5xl">{isNew ? "Add a profile" : "Edit profile"}</h1>
      {isNew && <p className="-mt-5 text-mm-muted">Add a profile for another person watching on this account.</p>}

      <div className="flex flex-col gap-8 border-y border-white/15 py-8 sm:flex-row">
        <ProfileAvatar avatar={avatar} className="size-28 sm:size-32" title="Chosen avatar" />

        <div className="flex min-w-0 grow flex-col gap-7">
          <TextField
            label="Profile name"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_NAME + 10}
            error={errors.name}
            autoFocus={isNew}
            required
          />

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-sm font-semibold text-mm-ink">Avatar</legend>
            <div role="radiogroup" aria-label="Avatar" onKeyDown={radioKeys} className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
              {AVATARS.map((a, i) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={avatar === a.id}
                  tabIndex={avatar === a.id ? 0 : -1}
                  aria-label={`Avatar ${i + 1}`}
                  onClick={() => setAvatar(a.id)}
                  className={`rounded-[8px] p-0.5 transition ${
                    avatar === a.id ? "ring-2 ring-mm-ink" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  <ProfileAvatar avatar={a.id} className="aspect-square w-full" />
                </button>
              ))}
            </div>
          </fieldset>

          {!profile?.isPrimary && (
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1 text-sm font-semibold text-mm-ink">Kids</legend>
              <label className="flex items-start gap-3 text-sm text-mm-ink">
                <input
                  type="checkbox"
                  checked={isKids}
                  // Free plans can't add Kids profiles (an existing one can still be switched off)
                  disabled={!kidsAllowed && !isKids}
                  onChange={(e) => setIsKids(e.target.checked)}
                  className="checkbox checkbox-sm mt-0.5 rounded-[4px] border-white/40 checked:border-mm-accent checked:bg-mm-accent checked:text-mm-on-accent"
                />
                <span>
                  Kids profile
                  <span className="block text-xs text-mm-muted">
                    {kidsAllowed || isKids
                      ? "Only shows movies and TV rated up to PG, with a simpler menu."
                      : "Kids profiles come with the Pro and Premium plans."}
                  </span>
                </span>
              </label>
            </fieldset>
          )}

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 text-sm font-semibold text-mm-ink">Profile lock</legend>
            <label className="flex items-start gap-3 text-sm text-mm-ink">
              <input
                type="checkbox"
                checked={locked}
                onChange={(e) => toggleLock(e.target.checked)}
                className="checkbox checkbox-sm mt-0.5 rounded-[4px] border-white/40 checked:border-mm-accent checked:bg-mm-accent checked:text-mm-on-accent"
              />
              <span>
                Require a 4-digit PIN to open this profile
                <span className="block text-xs text-mm-muted">Anyone on this account will need the PIN to watch as {name.trim() || "this profile"}.</span>
              </span>
            </label>

            {pinAction === "keep" && (
              <button type="button" onClick={() => setPinAction("set")} className="self-start text-sm font-semibold text-mm-accent hover:underline">
                Change PIN
              </button>
            )}
            {pinAction === "set" && (
              <div className="flex flex-col gap-2">
                <p className="text-sm text-mm-muted">{profile?.hasPin ? "New PIN" : "Choose a PIN"}</p>
                <PinInput value={pin} onChange={setPin} label="New 4-digit PIN" error={Boolean(errors.pin)} />
                {errors.pin && <p role="alert" className="text-sm text-mm-danger-ink">{errors.pin}</p>}
              </div>
            )}
            {pinAction === "remove" && <p className="text-sm text-mm-muted">The PIN will be removed when you save.</p>}
          </fieldset>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="light" size="lg" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </Button>
        <Button variant="outline" size="lg" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        {!isNew && !profile.isPrimary && (
          <Button variant="danger" size="lg" className="sm:ml-auto" onClick={() => setConfirmDelete(true)} disabled={saving}>
            Delete profile
          </Button>
        )}
      </div>

      {!isNew && !profile.isPrimary && (
        <ConfirmDialog
          open={confirmDelete}
          title={`Delete ${profile.name}?`}
          message="This profile will be gone from this account. This can't be undone."
          confirmLabel="Delete profile"
          busy={deleting}
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </form>
  );
};

export default ProfileEditor;
