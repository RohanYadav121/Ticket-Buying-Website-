import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthContext.jsx";
import Footer from "./components/Footer.jsx";
import Navbar from "./components/Navbar.jsx";
import AccountPage from "./pages/AccountPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import BookingPage from "./pages/BookingPage.jsx";
import CheckoutPage from "./pages/CheckoutPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import MovieDetailsPage from "./pages/MovieDetailsPage.jsx";
import MoviesPage from "./pages/MoviesPage.jsx";
import PublicTicketPage from "./pages/PublicTicketPage.jsx";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen overflow-hidden bg-[#09090b] text-zinc-100">
          <Navbar />
          <Routes>
            <Route element={<HomePage />} path="/" />
            <Route element={<MoviesPage />} path="/movies" />
            <Route element={<MovieDetailsPage />} path="/movies/:movieId" />
            <Route
              element={
                <RequireAuth>
                  <BookingPage />
                </RequireAuth>
              }
              path="/booking/:movieId"
            />
            <Route
              element={
                <RequireAuth>
                  <CheckoutPage />
                </RequireAuth>
              }
              path="/checkout/:bookingId"
            />
            <Route
              element={
                <RequireAuth>
                  <CheckoutPage />
                </RequireAuth>
              }
              path="/tickets/:bookingId"
            />
            <Route element={<AuthPage mode="login" />} path="/login" />
            <Route element={<AuthPage mode="register" />} path="/register" />
            <Route
              element={<PublicTicketPage />}
              path="/ticket/:bookingCode"
            />
            <Route
              element={
                <RequireAuth>
                  <AccountPage />
                </RequireAuth>
              }
              path="/account"
            />
            <Route
              element={
                <RequireAdmin>
                  <AdminPage />
                </RequireAdmin>
              }
              path="/admin"
            />
            <Route element={<NotFoundPage />} path="*" />
          </Routes>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main
        aria-live="polite"
        className="mx-auto flex min-h-[75vh] max-w-7xl items-center justify-center px-5 pt-24 text-sm text-zinc-400"
        role="status"
      >
        Checking your account…
      </main>
    );
  }

  return user ? (
    children
  ) : (
    <Navigate replace state={{ from: location }} to="/login" />
  );
}

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main
        aria-live="polite"
        className="mx-auto flex min-h-[75vh] max-w-7xl items-center justify-center px-5 pt-24 text-sm text-zinc-400"
        role="status"
      >
        Checking administrator access…
      </main>
    );
  }

  if (!user) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }
  if (user.role !== "admin") {
    return (
      <main className="mx-auto flex min-h-[75vh] max-w-7xl flex-col items-center justify-center px-5 pt-24 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-rose-300">
          Administrator area
        </p>
        <h1 className="mt-3 text-3xl font-semibold">You do not have access.</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Sign in with an administrator account to manage ReelTime.
        </p>
      </main>
    );
  }

  return children;
}

function NotFoundPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 pb-24 pt-40 text-center sm:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-300">
        404 · Not found
      </p>
      <h1 className="mt-4 text-4xl font-semibold">This page isn’t in the programme.</h1>
      <a
        className="mt-8 inline-flex rounded-lg bg-rose-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-400"
        href="/"
      >
        Return home
      </a>
    </main>
  );
}

export default App;
