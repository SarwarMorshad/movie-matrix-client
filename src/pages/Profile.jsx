import { useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router";
import { Helmet } from "react-helmet-async";
import { AuthContext } from "../context/AuthContext";
import * as api from "../api/api";
import { planFor } from "../config/plans";
import { forgetAccount } from "../hooks/useAccount";
import ProfileBanner from "../components/profile/ProfileBanner";
import StatTiles from "../components/profile/StatTiles";
import MembershipCard from "../components/profile/MembershipCard";
import AccountDetails from "../components/profile/AccountDetails";

// The signed-in member's page: banner with inline edit, counters, plan and account
const Profile = () => {
  const { user } = useContext(AuthContext);
  const [searchParams] = useSearchParams(); // ?edit=1 opens the editor (old /edit-profile links)
  const [stats, setStats] = useState(null);
  const [planKey, setPlanKey] = useState("free");
  const [billing, setBilling] = useState(null);
  const billingReturn = searchParams.get("billing") === "updated"; // ?billing=updated: back from Stripe

  useEffect(() => {
    let alive = true;
    Promise.all([
      api.getMyList().then((r) => r.items.length),
      api.getMyMovies().then((m) => m.length),
      api.getMyReviews().then((r) => r.length),
    ])
      .then(([myList, moviesAdded, reviews]) => alive && setStats({ myList, moviesAdded, reviews }))
      .catch(() => alive && setStats({ myList: 0, moviesAdded: 0, reviews: 0 }));
    // Back from Stripe's billing page: read the subscription from Stripe right away,
    // so a cancellation shows without waiting for Stripe's notification
    const back = billingReturn;
    (back ? api.syncBilling() : api.getMe())
      .then((me) => {
        if (back) forgetAccount(); // the plan may have changed
        if (!alive) return;
        setPlanKey(me.plan || "free");
        setBilling(me.billing || null);
        if (back) toast.success("Billing updated");
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [billingReturn]);

  return (
    <>
      <Helmet>
        <title>{`${user.displayName || "Your profile"} · Movie Matrix`}</title>
      </Helmet>

      <ProfileBanner planName={planFor(planKey).name} startEditing={searchParams.get("edit") === "1"} />

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-20 sm:px-8">
        <StatTiles stats={stats} />
        <div className="grid gap-6 lg:grid-cols-2">
          <MembershipCard planKey={planKey} billing={billing} />
          <AccountDetails />
        </div>
      </div>
    </>
  );
};

export default Profile;
