import { useContext, useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { Helmet } from "react-helmet-async";
import { FiEdit2, FiLock, FiPlus } from "react-icons/fi";
import * as api from "../api/api";
import { planFor } from "../config/plans";
import { AuthContext } from "../context/AuthContext";
import useProfiles from "../hooks/useProfiles";
import Logo from "../components/layout/Logo";
import ProfileAvatar from "../components/profiles/ProfileAvatar";
import ProfileEditor from "../components/profiles/ProfileEditor";
import PinPrompt from "../components/profiles/PinPrompt";
import ForgotPin from "../components/profiles/ForgotPin";
import { Button, Spinner } from "../components/ui";

const MAX_PROFILES = 5;

// One profile in the grid: avatar square + name. In manage mode a pencil sits on top.
const ProfileTile = ({ profile, manage, onClick }) => (
  <li>
    <button type="button" onClick={onClick} className="group flex w-28 flex-col items-center gap-3 focus-visible:outline-none sm:w-36 2xl:w-44">
      <span className="relative block">
        <ProfileAvatar
          avatar={profile.avatar}
          className={`size-28 ring-mm-ink transition sm:size-36 2xl:size-44 group-hover:ring-[3px] group-focus-visible:ring-[3px] ${manage ? "opacity-50" : ""}`}
        />
        {manage && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-12 items-center justify-center rounded-full border-2 border-mm-ink bg-black/40 text-xl text-mm-ink">
              <FiEdit2 aria-hidden="true" />
            </span>
          </span>
        )}
      </span>
      <span className="flex max-w-full items-center gap-1.5 text-mm-muted transition-colors group-hover:text-mm-ink group-focus-visible:text-mm-ink">
        <span className="truncate text-base sm:text-lg">{profile.name}</span>
        {profile.hasPin && <FiLock role="img" aria-label="PIN lock on" className="shrink-0 text-sm" />}
      </span>
      {profile.isKids && (
        <span className="-mt-1 rounded-full bg-mm-accent px-2.5 py-0.5 font-display text-[11px] font-extrabold tracking-wider text-mm-on-accent uppercase">
          Kids
        </span>
      )}
      <span className="sr-only">{manage ? "Edit profile" : "Open profile"}</span>
    </button>
  </li>
);

/**
 * "Who's watching?" — pick a profile (with its PIN if locked), or manage them:
 * add, rename, change avatar, set / change / remove a PIN, delete.
 * /profiles?manage=1 opens straight into manage mode.
 */
const Profiles = () => {
  const { user, loading } = useContext(AuthContext);
  const { profiles, failed, selectProfile, refresh } = useProfiles();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const manage = params.get("manage") === "1";
  // null = the grid; { type: "pin", profile, next: "open" | "edit" };
  // { type: "forgot", … same } to reset the PIN; { type: "edit", profile (null = new), pin }
  // Coming from the navbar to switch to a locked profile? Start on its PIN screen.
  const [view, setView] = useState(() => {
    const target = location.state?.unlock && profiles?.find((p) => p.id === location.state.unlock);
    return target ? { type: "pin", profile: target, next: "open" } : null;
  });
  const from = location.state?.from?.pathname || "/";
  // The plan decides how many profiles may be added, and whether Kids profiles are allowed
  const [plan, setPlan] = useState(null); // { key, limits } once loaded

  useEffect(() => {
    if (!user) return;
    let alive = true;
    api
      .getMe()
      .then((me) => alive && setPlan({ key: me.plan || "free", limits: me.limits || null }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user]);

  if (!loading && !user) return <Navigate to="/login" replace />;

  const setManage = (on) => setParams(on ? { manage: "1" } : {}, { replace: true, state: location.state });

  const enter = (profile) => {
    selectProfile(profile.id);
    navigate(from, { replace: true });
  };

  const choose = (profile) => {
    if (manage) setView(profile.hasPin ? { type: "pin", profile, next: "edit" } : { type: "edit", profile, pin: null });
    else if (profile.hasPin) setView({ type: "pin", profile, next: "open" });
    else enter(profile);
  };

  const afterChange = async () => {
    setView(null);
    await refresh().catch(() => {});
  };

  // PIN reset: carry on to where the PIN was being asked for
  const afterReset = (profile, pin) => {
    refresh().catch(() => {});
    if (view.next === "edit") setView({ type: "edit", profile, pin });
    else enter(profile);
  };

  let content;
  if (failed) {
    content = (
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="font-display text-3xl font-extrabold text-mm-ink">Couldn't load your profiles</h1>
        <p className="text-mm-muted">Please check your connection and try again.</p>
        <Button onClick={() => refresh().catch(() => {})}>Try again</Button>
      </div>
    );
  } else if (!profiles) {
    content = <Spinner size="lg" label="Loading profiles" />;
  } else if (view?.type === "pin") {
    content = (
      <PinPrompt
        profile={view.profile}
        purpose={view.next}
        onForgot={() => setView({ ...view, type: "forgot" })}
        onCancel={() => setView(null)}
        onUnlocked={(pin) => (view.next === "edit" ? setView({ type: "edit", profile: view.profile, pin }) : enter(view.profile))}
      />
    );
  } else if (view?.type === "forgot") {
    content = <ForgotPin profile={view.profile} onDone={afterReset} onCancel={() => setView({ ...view, type: "pin" })} />;
  } else if (view?.type === "edit") {
    content = (
      <ProfileEditor
        profile={view.profile}
        verifiedPin={view.pin}
        usedAvatars={profiles.map((p) => p.avatar)}
        onSaved={afterChange}
        onDeleted={afterChange}
        onCancel={() => setView(null)}
        kidsAllowed={plan?.limits?.kids ?? true}
      />
    );
  } else {
    const planLimit = plan?.limits?.profiles ?? MAX_PROFILES;
    const atPlanLimit = profiles.length >= planLimit && planLimit < MAX_PROFILES;
    content = (
      <div className="flex flex-col items-center gap-10 text-center md:gap-14">
        <h1 className="font-display text-4xl font-extrabold text-mm-ink md:text-6xl">{manage ? "Manage profiles" : "Who's watching?"}</h1>
        <ul className="flex flex-wrap justify-center gap-6 md:gap-8">
          {profiles.map((p) => (
            <ProfileTile key={p.id} profile={p} manage={manage} onClick={() => choose(p)} />
          ))}
          {atPlanLimit && (
            // The plan is full: say so up front and offer the Plans page, instead of a form that would be refused
            <li>
              <button
                type="button"
                onClick={() => navigate("/plans")}
                className="group flex w-28 flex-col items-center gap-3 focus-visible:outline-none sm:w-36 2xl:w-44"
              >
                <span className="flex size-28 items-center justify-center rounded-[6px] border-2 border-dashed border-white/20 ring-mm-ink transition sm:size-36 2xl:size-44 group-hover:border-transparent group-hover:bg-white/10 group-hover:ring-[3px] group-focus-visible:ring-[3px]">
                  <span className="flex size-16 items-center justify-center rounded-full bg-white/10 text-3xl text-mm-muted group-hover:text-mm-accent">
                    <FiLock aria-hidden="true" />
                  </span>
                </span>
                <span className="text-base text-mm-muted group-hover:text-mm-ink sm:text-lg">Add profile</span>
                <span className="-mt-2 text-xs text-mm-faint">
                  {planFor(plan.key).name}: {planLimit === 1 ? "1 profile" : `up to ${planLimit} profiles`} ·{" "}
                  <span className="font-semibold text-mm-accent">Upgrade</span>
                </span>
              </button>
            </li>
          )}
          {!atPlanLimit && profiles.length < MAX_PROFILES && (
            <li>
              <button
                type="button"
                onClick={() => setView({ type: "edit", profile: null, pin: null })}
                className="group flex w-28 flex-col items-center gap-3 focus-visible:outline-none sm:w-36 2xl:w-44"
              >
                <span className="flex size-28 items-center justify-center rounded-[6px] ring-mm-ink transition sm:size-36 2xl:size-44 group-hover:bg-white/10 group-hover:ring-[3px] group-focus-visible:ring-[3px]">
                  <span className="flex size-16 items-center justify-center rounded-full bg-white/10 text-4xl text-mm-muted group-hover:text-mm-ink">
                    <FiPlus aria-hidden="true" />
                  </span>
                </span>
                <span className="text-base text-mm-muted group-hover:text-mm-ink sm:text-lg">Add profile</span>
              </button>
            </li>
          )}
        </ul>
        <Button variant={manage ? "light" : "outline"} size="lg" uppercase onClick={() => setManage(!manage)}>
          {manage ? "Done" : "Manage profiles"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-mm-bg">
      <Helmet>
        <title>{manage ? "Manage profiles · Movie Matrix" : "Who's watching? · Movie Matrix"}</title>
      </Helmet>
      <header className="flex h-16 items-center px-4 sm:px-8 lg:h-[68px] lg:px-14">
        <Logo />
      </header>
      <main className="flex grow items-center justify-center px-4 py-12 motion-safe:animate-[tileFadeIn_300ms_ease-out]">{content}</main>
    </div>
  );
};

export default Profiles;
