import { useContext, useState } from "react";
import { Link } from "react-router";
import toast from "react-hot-toast";
import * as api from "../../api/api";
import { AuthContext } from "../../context/AuthContext";
import { authErrorMessage, isCancelledPopup } from "../../utils/authErrors";
import { GoogleButton, SubmitButton } from "../auth";
import { Button, TextField } from "../ui";
import PinInput from "./PinInput";
import ProfileAvatar from "./ProfileAvatar";

const WRONG_PASSWORD = ["auth/invalid-credential", "auth/wrong-password"];

/**
 * Forgot a profile's PIN? Step 1: the account owner proves it's them (account password or
 * Google). Step 2: they choose a new PIN, or take the lock off.
 * onDone(profile, pin) gets the updated profile and its new PIN (null when removed).
 *
 * <ForgotPin profile={profile} onDone={(profile, pin) => …} onCancel={() => …} />
 */
const ForgotPin = ({ profile, onDone, onCancel }) => {
  const { user, confirmIdentity } = useContext(AuthContext);
  const [confirmed, setConfirmed] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const has = (providerId) => user.providerData.some((p) => p.providerId === providerId);
  const hasPassword = has("password");
  const hasGoogle = has("google.com");

  const confirm = async (password) => {
    setBusy(true);
    setError("");
    try {
      await confirmIdentity(password);
      setConfirmed(true);
    } catch (err) {
      if (WRONG_PASSWORD.includes(err.code)) setError("That password isn't right.");
      else if (!isCancelledPopup(err)) setError(authErrorMessage(err, "Couldn't confirm it's you. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  // With a PIN: set it. Without: remove the lock.
  const reset = async (newPin) => {
    setBusy(true);
    setError("");
    try {
      const { token, ...updated } = await api.resetProfilePin(profile.id, newPin);
      api.saveProfileToken(profile.id, token ?? null); // this device stays unlocked
      toast.success(newPin ? "New PIN saved" : "PIN removed");
      onDone(updated, newPin ?? null);
    } catch (err) {
      setPin("");
      // Took longer than the server allows: confirm again
      if (err.response?.data?.code === "RECENT_SIGN_IN_REQUIRED") setConfirmed(false);
      setError(err.response?.data?.message || "Couldn't reset the PIN. Please try again.");
      setBusy(false);
    }
  };

  return (
    <div className="flex w-full max-w-[380px] flex-col items-center gap-6 text-center">
      <ProfileAvatar avatar={profile.avatar} className="size-24" />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-extrabold text-mm-ink">{confirmed ? "Choose a new PIN" : "Forgot your PIN?"}</h1>
        <p className="leading-relaxed text-mm-muted">
          {confirmed ? (
            <>This replaces the old PIN for {profile.name} on every device.</>
          ) : (
            <>
              Confirm you own <strong className="break-all text-mm-ink">{user.email}</strong> to reset the PIN for {profile.name}.
            </>
          )}
        </p>
      </div>

      {confirmed ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (pin.length === 4) reset(pin);
            else setError("Enter 4 digits");
          }}
          className="flex w-full flex-col items-center gap-6"
        >
          <PinInput
            value={pin}
            onChange={(v) => {
              setPin(v);
              if (error) setError("");
            }}
            label={`New 4-digit PIN for ${profile.name}`}
            error={Boolean(error)}
            disabled={busy}
            autoFocus
          />
          <SubmitButton busy={busy} busyText="Saving…">
            Save PIN
          </SubmitButton>
          <Button variant="outline" size="lg" className="-mt-3 w-full" onClick={() => reset()} disabled={busy}>
            Remove the PIN instead
          </Button>
        </form>
      ) : (
        <div className="w-full">
          {hasPassword && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                confirm(e.currentTarget.password.value);
              }}
              className="flex flex-col gap-4 text-left"
            >
              <TextField label="Account password" name="password" type="password" autoComplete="current-password" required autoFocus />
              <SubmitButton busy={busy} busyText="Checking…">
                Continue
              </SubmitButton>
              <Link to="/forgot-password" className="self-center py-1 text-sm text-mm-muted hover:text-mm-ink hover:underline">
                Forgot your password?
              </Link>
            </form>
          )}
          {hasGoogle && <GoogleButton onClick={() => confirm()} disabled={busy} divider={hasPassword} />}
        </div>
      )}

      <p role="alert" className="min-h-5 text-sm text-mm-danger-ink">
        {error}
      </p>
      <Button variant="ghost" onClick={onCancel} disabled={busy}>
        Cancel
      </Button>
    </div>
  );
};

export default ForgotPin;
