import { createBrowserRouter, Navigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import Home from "../pages/Home";
import Login from "../pages/Login";
import Register from "../pages/Register";
import VerifyEmail from "../pages/VerifyEmail";
import ForgotPassword from "../pages/ForgotPassword";
import AllMovies from "../pages/AllMovies";
import Movies from "../pages/Movies";
import TvShows from "../pages/TvShows";
import SeriesDetails from "../pages/SeriesDetails";
import MovieDetails from "../pages/MovieDetails";
import AddMovie from "../pages/AddMovie";
import UpdateMovie from "../pages/UpdateMovie";
import Library from "../pages/Library";
import ErrorPage from "../pages/ErrorPage";
import PrivateRoute from "./PrivateRoute";
import Profile from "../pages/Profile";
import Plans from "../pages/Plans";
import PlanSuccess from "../pages/PlanSuccess";
import FilmDetails from "../pages/FilmDetails";
import Person from "../pages/Person";
import Search from "../pages/Search";
import NewUpcoming from "../pages/NewUpcoming";
import Surprise from "../pages/Surprise";
import Profiles from "../pages/Profiles";
import AdminUsers from "../pages/admin/AdminUsers";
import AdminMovies from "../pages/admin/AdminMovies";
import AdminReviews from "../pages/admin/AdminReviews";
import AdminHero from "../pages/admin/AdminHero";
import AdminStats from "../pages/admin/AdminStats";
import AdminRoute from "./AdminRoute";
import GuestRoute from "./GuestRoute";

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        path: "/login",
        element: (
          <GuestRoute>
            <Login />
          </GuestRoute>
        ),
      },
      {
        path: "/register",
        element: (
          <GuestRoute>
            <Register />
          </GuestRoute>
        ),
      },
      {
        path: "/forgot-password",
        element: <ForgotPassword />,
      },
      {
        path: "/verify-email",
        element: <VerifyEmail />,
      },
      {
        path: "/movies",
        element: <Movies />, // TMDB films, laid out like TV Shows
      },
      {
        path: "/movies/community",
        element: <AllMovies />, // the members' own movies, with search and filters
      },
      {
        path: "/tv",
        element: <TvShows />,
      },
      {
        path: "/tv/:id",
        element: <SeriesDetails />,
      },
      {
        path: "/film/:id",
        element: <FilmDetails />, // a movie from TMDB
      },
      {
        path: "/people/:id",
        element: <Person />, // an actor, opened from a cast list
      },
      {
        path: "/movies/:id",
        element: <MovieDetails />, // public; reviewing and My List ask for a login
      },
      {
        path: "/add-movie",
        element: (
          <PrivateRoute>
            <AddMovie />
          </PrivateRoute>
        ),
      },
      {
        path: "/update-movie/:id",
        element: (
          <PrivateRoute>
            <UpdateMovie />
          </PrivateRoute>
        ),
      },
      {
        path: "/my-collection",
        element: (
          <PrivateRoute>
            <Library />
          </PrivateRoute>
        ),
      },
      {
        path: "/my-watchlist",
        element: (
          <PrivateRoute>
            <Library />
          </PrivateRoute>
        ),
      },
      {
        path: "/profile",
        element: (
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        ),
      },
      {
        // Editing now happens on the profile page itself
        path: "/edit-profile",
        element: <Navigate to="/profile?edit=1" replace />,
      },
      {
        path: "/plans",
        element: <Plans />,
      },
      {
        // Stripe sends members back here after paying
        path: "/plans/success",
        element: (
          <PrivateRoute>
            <PlanSuccess />
          </PrivateRoute>
        ),
      },
      {
        path: "/surprise",
        element: (
          <PrivateRoute>
            <Surprise />
          </PrivateRoute>
        ), // one random title to suit the profile
      },
      {
        path: "/new",
        element: <NewUpcoming />, // films and series by release date, and reminders
      },
      {
        path: "/search",
        element: <Search />,
      },
      {
        // Admin pages (admins only; the server checks the role again)
        path: "/admin",
        element: <Navigate to="/admin/users" replace />,
      },
      {
        path: "/admin/users",
        element: (
          <AdminRoute>
            <AdminUsers />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/movies",
        element: (
          <AdminRoute>
            <AdminMovies />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/reviews",
        element: (
          <AdminRoute>
            <AdminReviews />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/stats",
        element: (
          <AdminRoute>
            <AdminStats />
          </AdminRoute>
        ),
      },
      {
        path: "/admin/hero",
        element: (
          <AdminRoute>
            <AdminHero />
          </AdminRoute>
        ),
      },
      {
        // "Who's watching?" (signed-in users are sent here until they pick a profile)
        path: "/profiles",
        element: <Profiles />,
      },
    ],
  },
]);

export default router;
