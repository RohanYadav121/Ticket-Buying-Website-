import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

const links = [
  { label: "Home", href: "/#home" },
  { label: "Movies", href: "/movies" },
  { label: "Theatres", href: "/#theatres" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { user, loading, logout } = useAuth();

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
      setMenuOpen(false);
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  return (
    <header
      className="absolute inset-x-0 top-0 z-20 border-b border-white/[0.07] bg-[#09090b]/60 backdrop-blur-xl"
      id="home"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 lg:px-12">
        <Link
          aria-label="ReelTime home"
          className="flex items-center gap-2.5"
          to="/#home"
          onClick={() => setMenuOpen(false)}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500 text-white shadow-lg shadow-rose-950/40">
            <BrandIcon />
          </span>
          <span className="text-lg font-bold tracking-[-0.04em]">
            reel<span className="text-rose-400">time</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              className="text-sm text-zinc-400 transition hover:text-white"
              href={link.href}
              key={link.label}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {!loading &&
            (user ? (
              <>
                <Link
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
                  to="/account"
                >
                  My account
                </Link>
                {user.role === "admin" && (
                  <Link
                    className="rounded-lg px-3 py-2 text-sm font-medium text-rose-200 transition hover:text-white"
                    to="/admin"
                  >
                    Admin
                  </Link>
                )}
                <button
                  className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-900 transition hover:bg-rose-100"
                  onClick={handleLogout}
                  type="button"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:text-white"
                  to="/login"
                >
                  Sign in
                </Link>
                <Link
                  className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-900 transition hover:bg-rose-100"
                  to="/register"
                >
                  Create account
                </Link>
              </>
            ))}
        </div>

        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-zinc-200 md:hidden"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
          type="button"
        >
          <MenuIcon open={menuOpen} />
        </button>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-white/[0.08] bg-[#09090b]/95 px-5 py-3 backdrop-blur-xl md:hidden"
        >
          {links.map((link) => (
            <a
              className="block rounded-lg px-3 py-3 text-sm text-zinc-300 transition hover:bg-white/[0.05] hover:text-white"
              href={link.href}
              key={link.label}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </a>
          ))}
          {!loading &&
            (user ? (
              <div className="flex gap-2 px-3 py-2">
                <Link
                  className="rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-200"
                  onClick={() => setMenuOpen(false)}
                  to="/account"
                >
                  My account
                </Link>
                {user.role === "admin" && (
                  <Link
                    className="rounded-lg border border-rose-300/20 px-3 py-2 text-sm text-rose-100"
                    onClick={() => setMenuOpen(false)}
                    to="/admin"
                  >
                    Admin
                  </Link>
                )}
                <button
                  className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-zinc-900"
                  onClick={handleLogout}
                  type="button"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex gap-2 px-3 py-2">
                <Link
                  className="rounded-lg border border-white/10 px-3 py-2 text-sm text-zinc-200"
                  onClick={() => setMenuOpen(false)}
                  to="/login"
                >
                  Sign in
                </Link>
                <Link
                  className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-zinc-900"
                  onClick={() => setMenuOpen(false)}
                  to="/register"
                >
                  Create account
                </Link>
              </div>
            ))}
          {logoutError && (
            <p className="px-3 py-2 text-xs text-rose-200" role="alert">
              {logoutError}
            </p>
          )}
        </nav>
      )}
      {logoutError && !menuOpen && (
        <p
          className="absolute right-5 top-full mt-2 rounded-lg border border-rose-300/20 bg-zinc-950 px-3 py-2 text-xs text-rose-200"
          role="alert"
        >
          {logoutError}
        </p>
      )}
    </header>
  );
}

function BrandIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M5 4.8c0-.7.8-1.1 1.4-.7l13 7.2a.8.8 0 0 1 0 1.4l-13 7.2c-.6.4-1.4 0-1.4-.7V4.8Z" />
    </svg>
  );
}

function MenuIcon({ open }) {
  return open ? (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="m6 6 12 12M18 6 6 18"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  ) : (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 7h16M4 12h16M4 17h16"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export default Navbar;
