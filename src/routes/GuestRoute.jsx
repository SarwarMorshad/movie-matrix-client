import { useContext, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { Spinner } from "../components/ui";

/**
 * For the log in and sign up pages: someone already signed in goes where they were
 * headed, or home. It only looks once, on arrival: after that, the page itself decides
 * where to go when its own sign-in finishes.
 */
const GuestRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();
  const [signedIn, setSignedIn] = useState(loading ? null : Boolean(user)); // null = not known yet
  if (signedIn === null && !loading) setSignedIn(Boolean(user));

  if (signedIn === null) return <Spinner fullPage label="Loading" />;
  if (signedIn) return <Navigate to={location.state?.from?.pathname || "/"} replace />;
  return children;
};

export default GuestRoute;
