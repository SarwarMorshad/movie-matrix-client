import { Fragment, useContext } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { Spinner } from "../components/ui";
import { AuthContext } from "../context/AuthContext";
import useProfiles from "../hooks/useProfiles";
import { hasHero, isFullScreenPage } from "../utils/heroPages";
import { NOT_FOR_KIDS } from "../config/kids";

const MainLayout = () => {
  const location = useLocation();
  const { pathname } = location;
  const { user } = useContext(AuthContext);
  const { profiles, current, isKids, failed } = useProfiles();

  // Signed in but no profile picked yet: ask "Who's watching?" first, then come back here.
  // (If the profiles can't be loaded at all, the app carries on without them.)
  if (user && !failed && !current && !isFullScreenPage(pathname)) {
    if (!profiles) return <Spinner fullPage label="Loading profiles" />;
    return <Navigate to="/profiles" replace state={{ from: location }} />;
  }

  // Kids profiles can't add or edit movies, see the account or plans: back to the Kids home
  if (isKids && NOT_FOR_KIDS.some((page) => page.test(pathname))) return <Navigate to="/" replace />;

  // Log in / sign up and "Who's watching?" fill the screen on their own: no navbar or footer
  if (isFullScreenPage(pathname)) {
    return (
      <div className="flex min-h-screen flex-col bg-mm-bg text-mm-ink">
        <Outlet />
      </div>
    );
  }

  // The navbar is fixed. Pages with a hero slide under it; others start below it.
  return (
    <div className="flex min-h-screen flex-col bg-mm-bg text-mm-ink">
      <Navbar />
      <main className={`flex grow flex-col ${hasHero(pathname) ? "" : "pt-16 lg:pt-[68px]"}`}>
        {/* Switching profile reloads the page, so rows match the new profile (e.g. Kids) */}
        <Fragment key={current?.id ?? "none"}>
          <Outlet />
        </Fragment>
      </main>
      <Footer />
    </div>
  );
};

export default MainLayout;
