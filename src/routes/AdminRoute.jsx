import { useContext } from "react";
import { Navigate, useLocation } from "react-router";
import { AuthContext } from "../context/AuthContext";
import useAccount from "../hooks/useAccount";
import { Spinner } from "../components/ui";

// Admin pages: signed-out visitors go to log in, everyone else who isn't an admin goes home.
// (The server checks the role again on every admin request.)
const AdminRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  const { isAdmin, loading: accountLoading } = useAccount();
  const location = useLocation();

  if (loading || accountLoading) return <Spinner fullPage label="Checking access" />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
};

export default AdminRoute;
