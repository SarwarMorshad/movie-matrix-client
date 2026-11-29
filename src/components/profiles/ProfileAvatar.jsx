import { useId } from "react";
import { avatarById } from "../../config/avatars";

// Face parts on a 100 × 100 canvas
const EYES = {
  dots: (ink) => (
    <>
      <circle cx="35" cy="44" r="6" fill={ink} />
      <circle cx="65" cy="44" r="6" fill={ink} />
    </>
  ),
  ovals: (ink) => (
    <>
      <ellipse cx="35" cy="43" rx="5" ry="9" fill={ink} />
      <ellipse cx="65" cy="43" rx="5" ry="9" fill={ink} />
    </>
  ),
  happy: (ink) => (
    <path d="M27 46 Q35 36 43 46 M57 46 Q65 36 73 46" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
  ),
  wink: (ink) => (
    <>
      <circle cx="35" cy="44" r="6" fill={ink} />
      <path d="M58 45 H72" stroke={ink} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  big: (ink) => (
    <>
      <circle cx="35" cy="44" r="10" fill="#fff" />
      <circle cx="65" cy="44" r="10" fill="#fff" />
      <circle cx="37" cy="46" r="5" fill={ink === "#ffffff" ? "#111" : ink} />
      <circle cx="67" cy="46" r="5" fill={ink === "#ffffff" ? "#111" : ink} />
    </>
  ),
  sleepy: (ink) => (
    <path d="M27 42 Q35 50 43 42 M57 42 Q65 50 73 42" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
  ),
};

const MOUTHS = {
  smile: (ink) => <path d="M36 64 Q50 76 64 64" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />,
  grin: (ink) => <path d="M34 62 H66 Q64 80 50 80 Q36 80 34 62 Z" fill={ink} />,
  o: (ink) => <ellipse cx="50" cy="68" rx="6" ry="7" fill={ink} />,
  flat: (ink) => <path d="M38 68 H62" stroke={ink} strokeWidth="5" strokeLinecap="round" />,
  tongue: (ink) => (
    <>
      <path d="M36 63 Q50 74 64 63" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <path d="M46 69 Q50 79 54 69 Z" fill="#ff6b8a" />
    </>
  ),
  cat: (ink) => (
    <path d="M40 64 Q45 70 50 64 Q55 70 60 64" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
  ),
};

const EXTRAS = {
  none: () => null,
  ears: (ink) => <path d="M18 30 L26 8 L38 24 Z M82 30 L74 8 L62 24 Z" fill={ink} opacity="0.85" />,
  antenna: (ink) => (
    <>
      <path d="M50 22 V8" stroke={ink} strokeWidth="4" strokeLinecap="round" />
      <circle cx="50" cy="7" r="5" fill={ink} />
    </>
  ),
  horns: (ink) => <path d="M22 24 Q20 8 32 14 Z M78 24 Q80 8 68 14 Z" fill={ink} opacity="0.9" />,
  cheeks: () => (
    <>
      <circle cx="24" cy="60" r="6" fill="#ff5a7a" opacity="0.45" />
      <circle cx="76" cy="60" r="6" fill="#ff5a7a" opacity="0.45" />
    </>
  ),
  glasses: (ink) => (
    <g fill="none" stroke={ink} strokeWidth="3.5">
      <circle cx="35" cy="44" r="12" />
      <circle cx="65" cy="44" r="12" />
      <path d="M47 44 H53" />
    </g>
  ),
};

/**
 * A profile's avatar: one of our illustrated characters on a rounded square.
 * Size it with className (it fills its box).
 *
 * <ProfileAvatar avatar="avatar-3" className="size-32" />
 */
const ProfileAvatar = ({ avatar, className = "size-10", title }) => {
  const a = avatarById(avatar);
  const gradient = useId();
  return (
    <svg viewBox="0 0 100 100" className={`shrink-0 rounded-[6px] ${className}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a.from} />
          <stop offset="1" stopColor={a.to} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${gradient})`} />
      {EXTRAS[a.extra]?.(a.ink)}
      {EYES[a.eyes]?.(a.ink)}
      {MOUTHS[a.mouth]?.(a.ink)}
    </svg>
  );
};

export default ProfileAvatar;
