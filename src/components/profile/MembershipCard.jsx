import { useState } from "react";
import toast from "react-hot-toast";
import { FiAlertTriangle, FiCheck, FiCreditCard } from "react-icons/fi";
import * as api from "../../api/api";
import { planFor } from "../../config/plans";
import { Button } from "../ui";

const formatDate = (iso) => new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

// "Renews on …", "Ends on …" or a payment problem, from the server's billing summary
const BillingStatus = ({ planName, billing }) => {
  if (!billing) return null;
  if (billing.status === "past_due" || billing.status === "unpaid") {
    return (
      <p className="mt-3 flex items-center gap-2 text-sm text-mm-danger-ink">
        <FiAlertTriangle aria-hidden="true" /> The last payment didn't go through. Update your card in Manage billing.
      </p>
    );
  }
  if (billing.endsAt) {
    return (
      <p className="mt-3 text-sm text-mm-ink/85">
        Cancelled — you keep {planName} until <strong>{formatDate(billing.endsAt)}</strong>, then move to Free.
      </p>
    );
  }
  if (billing.renewsAt) {
    return (
      <p className="mt-3 text-sm text-mm-muted">
        Renews on {formatDate(billing.renewsAt)} · billed {billing.interval === "yearly" ? "yearly" : "monthly"}
      </p>
    );
  }
  return null;
};

/**
 * The member's current plan with what it includes, when it renews or ends, and
 * buttons to change plan (Plans page) or manage billing (Stripe's Customer Portal:
 * cancel, update card, invoices).
 *
 * <MembershipCard planKey="pro" billing={{ interval, status, renewsAt, endsAt, canManage }} />
 */
const MembershipCard = ({ planKey, billing }) => {
  const plan = planFor(planKey);
  const isTop = planKey === "premium";
  const [opening, setOpening] = useState(false);

  const manage = async () => {
    setOpening(true);
    try {
      const { url } = await api.openBillingPortal();
      window.location.assign(url);
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't open billing. Please try again.");
      setOpening(false);
    }
  };

  return (
    <section aria-labelledby="membership-title" className="relative overflow-hidden rounded-card border border-mm-border bg-mm-surface p-6 sm:p-7">
      {/* Soft accent glow in the corner */}
      <div aria-hidden="true" className="absolute -top-20 -right-20 size-56 rounded-full bg-mm-accent/15 blur-3xl" />

      <p className="text-xs font-semibold tracking-[0.2em] text-mm-accent uppercase">Membership</p>
      <h2 id="membership-title" className="mt-1 font-display text-2xl font-extrabold text-mm-ink">
        {plan.name} plan
      </h2>
      <BillingStatus planName={plan.name} billing={planKey === "free" ? null : billing} />
      <ul className="mt-4 flex flex-col gap-2 text-sm text-mm-muted">
        {plan.perks.map((perk) => (
          <li key={perk} className="flex items-center gap-2">
            <FiCheck aria-hidden="true" className="text-mm-accent" /> {perk}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button to="/plans">{isTop ? "View plans" : "Upgrade plan"}</Button>
        {billing?.canManage && (
          <Button variant="secondary" icon={<FiCreditCard />} onClick={manage} disabled={opening}>
            {opening ? "Opening…" : "Manage billing"}
          </Button>
        )}
      </div>
    </section>
  );
};

export default MembershipCard;
