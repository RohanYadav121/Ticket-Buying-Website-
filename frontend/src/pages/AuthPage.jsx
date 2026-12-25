import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";

function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, loading, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return <AuthLoading />;
  }

  if (user) {
    return <Navigate replace to="/account" />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const credentials = isRegister
        ? form
        : { email: form.email, password: form.password };
      if (isRegister) {
        await register(credentials);
      } else {
        await login(credentials);
      }

      navigate(location.state?.from?.pathname || "/account", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[78vh] max-w-7xl items-center justify-center px-5 pb-16 pt-32 sm:px-8">
      <section className="w-full max-w-md rounded-3xl border border-white/[0.09] bg-white/[0.035] p-6 shadow-2xl shadow-black/30 sm:p-9">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
          ReelTime account
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">
          {isRegister ? "Join the movie crowd." : "Welcome back."}
        </h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          {isRegister
            ? "Create an account to keep your cinema bookings together."
            : "Sign in to see your profile and booking history."}
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {isRegister && (
            <FormField
              autoComplete="name"
              label="Full name"
              maxLength={120}
              minLength={2}
              onChange={(name) => setForm((value) => ({ ...value, name }))}
              required
              value={form.name}
            />
          )}
          <FormField
            autoComplete="email"
            label="Email"
            onChange={(email) => setForm((value) => ({ ...value, email }))}
            required
            type="email"
            value={form.email}
          />
          <FormField
            autoComplete={isRegister ? "new-password" : "current-password"}
            hint={isRegister ? "Use at least 12 characters." : ""}
            label="Password"
            maxLength={72}
            minLength={isRegister ? 12 : 1}
            onChange={(password) =>
              setForm((value) => ({ ...value, password }))
            }
            required
            type="password"
            value={form.password}
          />
          {error && (
            <p
              aria-live="assertive"
              className="rounded-lg border border-rose-300/20 bg-rose-400/[0.08] px-4 py-3 text-sm text-rose-100"
              role="alert"
            >
              {error}
            </p>
          )}
          <button
            className="w-full rounded-xl bg-rose-500 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:cursor-wait disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            {submitting
              ? "Please wait…"
              : isRegister
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          {isRegister ? "Already have an account?" : "New to ReelTime?"}{" "}
          <Link
            className="font-semibold text-rose-300 hover:text-rose-200"
            to={isRegister ? "/login" : "/register"}
          >
            {isRegister ? "Sign in" : "Create an account"}
          </Link>
        </p>
        <p className="mt-5 text-center text-xs leading-5 text-zinc-600">
          Your password is hashed on the server. ReelTime stores a secure session
          cookie; it never stores your password in the browser.
        </p>
      </section>
    </main>
  );
}

function FormField({
  autoComplete,
  hint,
  label,
  maxLength,
  minLength,
  onChange,
  required,
  type = "text",
  value,
}) {
  const id = label.toLowerCase().replace(/\s+/g, "-");

  return (
    <label className="block" htmlFor={id}>
      <span className="text-sm font-medium text-zinc-200">{label}</span>
      <input
        autoComplete={autoComplete}
        className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-rose-400/50 focus:ring-2 focus:ring-rose-400/10"
        id={id}
        maxLength={maxLength}
        minLength={minLength}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        type={type}
        value={value}
      />
      {hint && <span className="mt-1.5 block text-xs text-zinc-500">{hint}</span>}
    </label>
  );
}

function AuthLoading() {
  return (
    <main
      aria-live="polite"
      className="mx-auto flex min-h-[78vh] max-w-7xl items-center justify-center px-5 pt-24 text-sm text-zinc-400"
      role="status"
    >
      Checking your account…
    </main>
  );
}

export default AuthPage;
