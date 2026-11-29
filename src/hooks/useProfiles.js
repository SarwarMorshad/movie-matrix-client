import { useContext } from "react";
import { ProfileContext } from "../context/ProfileContext";

// const { profiles, current, selectProfile, leaveProfile, refresh } = useProfiles();
const useProfiles = () => useContext(ProfileContext);

export default useProfiles;
