import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Helmet } from "react-helmet-async";
import { FiAlertCircle, FiCheck } from "react-icons/fi";
import * as api from "../api/api";
import { planFor } from "../config/plans";
import { forgetAccount } from "../hooks/useAccount";
import { Button, Spinner } from "../components/ui";

/**
 * Where Stripe sends a member after paying (/plans/success?session_id=…).
 * The server checks the payment with Stripe before switching the plan, so
 * opening this page by hand changes nothing.
 */
const PlanSuccess = () => {
  const [params] = useSearchParams();
  const sessionId = params.get("session_id");
  const [state, setState] = useState({ status: sessionId ? "checking" : "error" });

  useEffect(() => {
    if (!sessionId) return;
    let alive = true;
    api
      .confirmCheckout(sessionId)
      .then((res) => {
        forgetAccount(); // the new plan's features work right away
        if (alive) setState({ status: "done", ...res });
      })
      .catch((error) => alive && setState({ status: "error", code: error.response?.data?.code, message: error.response?.data?.message }));
    return () => {
      alive = false;
    };
  }, [sessionId]);

  if (state.status === "checking") return <Spinner fullPage label="Confirming your payment" />;

  if (state.status === "error") {
    return (
      <div className="flex flex-col items-center gap-4 px-6 pt-32 pb-24 text-center">
        <Helmet>
          <title>Payment not confirmed · Movie Matrix</title>
        </Helmet>
        <span className="flex size-16 items-center justify-center rounded-full bg-mm-danger/15 text-3xl text-mm-danger-ink">
          <FiAlertCircle aria-hidden="true" />
        </span>
        <h1 className="font-display text-3xl font-extrabold text-mm-ink">
          {state.code === "NOT_PAID" ? "The payment wasn't completed" : "We couldn't confirm this payment"}
        </h1>
        <p className="max-w-md text-mm-muted">
          {state.code === "NOT_PAID"
            ? "Nothing was charged, and you're still on your current plan."
            : state.message || "If you were charged, your plan will update shortly. Otherwise, please try again."}
        </p>
        <Button className="mt-2" to="/plans">
          Back to plans
        </Button>
      </div>
    );
  }

  const plan = planFor(state.plan);
  return (
    <div className="flex flex-col items-center gap-6 px-6 pt-32 pb-24 text-center">
      <Helmet>
        <title>{`Welcome to ${plan.name} · Movie Matrix`}</title>
      </Helmet>
      <span className="flex size-20 items-center justify-center rounded-full bg-mm-accent text-4xl text-mm-on-accent shadow-[0_0_60px_rgba(255,176,32,0.35)] motion-safe:animate-[tileFadeIn_500ms_ease-out]">
        <FiCheck aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-2">
        <p className="font-display text-sm font-bold tracking-[0.14em] text-mm-accent uppercase">Payment complete</p>
        <h1 className="font-display text-4xl font-extrabold text-mm-ink md:text-5xl">Welcome to {plan.name}</h1>
        <p className="text-mm-muted">
          Billed {state.interval === "yearly" ? "yearly" : "monthly"}. Here's what you get:
        </p>
      </div>
      <ul className="flex flex-col gap-2 text-left">
        {plan.perks.map((perk) => (
          <li key={perk} className="flex items-center gap-3 text-mm-ink">
            <FiCheck aria-hidden="true" className="shrink-0 text-mm-accent" /> {perk}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Button size="lg" to="/">
          Start watching
        </Button>
        <Button size="lg" variant="secondary" to="/profile">
          View your membership
        </Button>
      </div>
    </div>
  );
};

export default PlanSuccess;
