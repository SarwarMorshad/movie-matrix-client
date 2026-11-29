// Profile avatars: our own little characters, drawn as SVG by ProfileAvatar.
// The ids must match AVATARS in the server's src/config/profiles.js.
//   from / to   background gradient
//   ink         colour of the face
//   eyes        dots | ovals | happy | wink | big | sleepy
//   mouth       smile | grin | o | flat | tongue | cat
//   extra       ears | antenna | horns | cheeks | glasses | none

export const AVATARS = [
  { id: "avatar-1", from: "#ffb020", to: "#ff7a1a", ink: "#1a1200", eyes: "dots", mouth: "smile", extra: "cheeks" },
  { id: "avatar-2", from: "#2dd4bf", to: "#0e7490", ink: "#03241f", eyes: "big", mouth: "grin", extra: "none" },
  { id: "avatar-3", from: "#a78bfa", to: "#6d28d9", ink: "#ffffff", eyes: "happy", mouth: "smile", extra: "antenna" },
  { id: "avatar-4", from: "#fb7185", to: "#be123c", ink: "#ffffff", eyes: "ovals", mouth: "o", extra: "ears" },
  { id: "avatar-5", from: "#38bdf8", to: "#1d4ed8", ink: "#ffffff", eyes: "wink", mouth: "tongue", extra: "none" },
  { id: "avatar-6", from: "#a3e635", to: "#4d7c0f", ink: "#142200", eyes: "dots", mouth: "cat", extra: "ears" },
  { id: "avatar-7", from: "#f472b6", to: "#9d174d", ink: "#ffffff", eyes: "sleepy", mouth: "smile", extra: "cheeks" },
  { id: "avatar-8", from: "#818cf8", to: "#3730a3", ink: "#ffffff", eyes: "big", mouth: "flat", extra: "glasses" },
  { id: "avatar-9", from: "#94a3b8", to: "#334155", ink: "#ffffff", eyes: "ovals", mouth: "grin", extra: "horns" },
  { id: "avatar-10", from: "#34d399", to: "#047857", ink: "#022c1e", eyes: "happy", mouth: "o", extra: "antenna" },
  { id: "avatar-11", from: "#f87171", to: "#991b1b", ink: "#ffffff", eyes: "dots", mouth: "grin", extra: "horns" },
  { id: "avatar-12", from: "#fde047", to: "#ca8a04", ink: "#231a00", eyes: "wink", mouth: "smile", extra: "glasses" },
];

export const avatarById = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0];
