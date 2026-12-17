import { useState } from "react";
import axios from "axios";
import { Sun, Moon, MessageSquare } from "lucide-react";
import styles from "./AuthPage.module.css";

export default function AuthPage({
  apiBaseUrl,
  onAuthSuccess,
  theme,
  onToggleTheme,
}) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === "register";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const endpoint = isRegister
        ? `${apiBaseUrl}/auth/register`
        : `${apiBaseUrl}/auth/login`;

      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const response = await axios.post(endpoint, payload);

      if (response.data?.success && response.data?.data?.token) {
        onAuthSuccess(response.data.data);
      } else {
        setError(response.data?.message || "Authentication failed.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reach the server. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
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
        className={styles.themeBtn}
        onClick={onToggleTheme}
        aria-label={
          theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
        }
        title={theme === "dark" ? "Light mode" : "Dark mode"}
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.logoBadge}>
            <MessageSquare size={22} color="#ffffff" />
          </div>
          <h1 className={styles.title}>
            {isRegister ? "Create your account" : "Welcome back"}
          </h1>
          <p className={styles.subtitle}>
            {isRegister
              ? "Sign up to save and access your private chats."
              : "Log in to continue your conversations."}
          </p>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          {isRegister && (
            <label className={styles.field}>
              <span>Full name</span>
              <input
                type="text"
                placeholder="Biniyam Mersie"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
                disabled={isSubmitting}
              />
            </label>
          )}

          <label className={styles.field}>
            <span>Email address</span>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              disabled={isSubmitting}
            />
          </label>

          <label className={styles.field}>
            <span>Password</span>
            <input
              type="password"
              placeholder={isRegister ? "At least 6 characters" : "Enter password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={isRegister ? "new-password" : "current-password"}
              disabled={isSubmitting}
            />
          </label>

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Please wait..."
              : isRegister
                ? "Sign up"
                : "Log in"}
          </button>
        </form>

        <p className={styles.switchRow}>
          {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
          <button
            type="button"
            className={styles.switchBtn}
            onClick={toggleMode}
          >
            {isRegister ? "Log in" : "Sign up"}
          </button>
        </p>
      </div>
    </div>
  );
}
