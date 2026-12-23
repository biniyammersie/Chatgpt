import { useState } from "react";
import axios from "axios";
import { Bot, Eye, EyeOff, Sun, Moon, UserRound } from "lucide-react";
import styles from "./AuthPage.module.css";

export default function AuthPage({
  apiBaseUrl,
  onAuthSuccess,
  theme = "dark",
  onToggleTheme,
}) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGuestLoading, setIsGuestLoading] = useState(false);
  const [error, setError] = useState("");

  const isBusy = isSubmitting || isGuestLoading;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim();
    if (mode === "register" && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!cleanEmail || !password) {
      setError("Please enter both email and password.");
      return;
    }

    try {
      setIsSubmitting(true);
      const endpoint =
        mode === "register" ? "/auth/register" : "/auth/login";
      const payload =
        mode === "register"
          ? { name: name.trim(), email: cleanEmail, password }
          : { email: cleanEmail, password };

      const response = await axios.post(`${apiBaseUrl}${endpoint}`, payload);
      if (response.data?.success && response.data?.data?.token) {
        onAuthSuccess(response.data.data);
      } else {
        setError("Unexpected response from server.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to connect to the server. Make sure the backend is running.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuestLogin = async () => {
    setError("");
    try {
      setIsGuestLoading(true);
      const response = await axios.post(`${apiBaseUrl}/auth/guest`);
      if (response.data?.success && response.data?.data?.token) {
        onAuthSuccess(response.data.data);
      } else {
        setError("Could not start guest session.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to connect to the server. Make sure the backend is running.",
      );
    } finally {
      setIsGuestLoading(false);
    }
  };

  const toggleMode = () => {
    setMode((prev) => (prev === "login" ? "register" : "login"));
    setError("");
  };

  return (
    <div className={styles.page}>
      <button
        type="button"
        className={styles.themeToggle}
        onClick={onToggleTheme}
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        title={theme === "dark" ? "Light mode" : "Dark mode"}
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.logoCircle}>
            <Bot size={26} />
          </div>
          <h1 className={styles.title}>
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className={styles.subtitle}>
            {mode === "login"
              ? "Sign in to access your private chats."
              : "Sign up to keep your chats private and saved."}
          </p>
        </div>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          {mode === "register" && (
            <div className={styles.field}>
              <label htmlFor="auth-name" className={styles.label}>
                Name
              </label>
              <input
                id="auth-name"
                type="text"
                className={styles.input}
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isBusy}
                autoComplete="name"
              />
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="auth-email" className={styles.label}>
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              className={styles.input}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isBusy}
              autoComplete="email"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="auth-password" className={styles.label}>
              Password
            </label>
            <div className={styles.passwordWrap}>
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                className={styles.input}
                placeholder={
                  mode === "register" ? "At least 6 characters" : "Enter password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isBusy}
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className={styles.primaryBtn}
            disabled={isBusy}
          >
            {isSubmitting
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <div className={styles.switchRow}>
          <span>
            {mode === "login"
              ? "Don't have an account?"
              : "Already have an account?"}
          </span>
          <button
            type="button"
            className={styles.linkBtn}
            onClick={toggleMode}
            disabled={isBusy}
          >
            {mode === "login" ? "Sign up" : "Sign in"}
          </button>
        </div>

        <div className={styles.divider}>
          <span>or</span>
        </div>

        <button
          type="button"
          className={styles.guestBtn}
          onClick={handleGuestLogin}
          disabled={isBusy}
        >
          <UserRound size={18} />
          <span>
            {isGuestLoading ? "Starting guest session..." : "Continue as Guest"}
          </span>
        </button>

        <p className={styles.guestHint}>
          Guest mode creates a separate, private session so nobody else&apos;s
          chats are visible.
        </p>
      </div>
    </div>
  );
}
