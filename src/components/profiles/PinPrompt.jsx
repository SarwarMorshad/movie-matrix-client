import { useState } from "react";
import * as api from "../../api/api";
import ProfileAvatar from "./ProfileAvatar";
import PinInput from "./PinInput";
import { Button } from "../ui";

/**
 * "Profile lock is on. Enter your PIN to open Sam." Checks the PIN on the server
 * and calls onUnlocked(pin) when it's right.
 *
 * <PinPrompt profile={profile} onUnlocked={(pin) => …} onForgot={() => …} onCancel={() => …} />
 */
const PinPrompt = ({ profile, onUnlocked, onForgot, onCancel, purpose = "open" }) => {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const check = async (digits) => {
    setBusy(true);
    setError("");
    try {
      const { token } = await api.unlockProfile(profile.id, digits);
      api.saveProfileToken(profile.id, token); // proves to the server this device knows the PIN
      onUnlocked(digits);
    } catch (err) {
      setPin("");
      setError(err.response?.data?.message || "Couldn't check the PIN. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <ProfileAvatar avatar={profile.avatar} className="size-24" />
      <div className="flex flex-col gap-2">
        <p className="text-sm text-mm-muted">Profile lock is on.</p>
        <h1 className="font-display text-3xl font-extrabold text-mm-ink md:text-4xl">
          Enter your PIN to {purpose === "edit" ? "edit" : "open"} {profile.name}
        </h1>
      </div>
      <PinInput
        value={pin}
        onChange={(v) => {
          setPin(v);
          if (error) setError("");
        }}
        onComplete={check}
        label={`PIN for ${profile.name}`}
        error={Boolean(error)}
        disabled={busy}
        autoFocus
      />
      <p role="alert" className="min-h-5 text-sm text-mm-danger-ink">
        {error}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button variant="ghost" onClick={onForgot}>
          Forgot PIN?
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default PinPrompt;
