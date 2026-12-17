import { ChevronDown, Menu, Sun, Moon, LogOut } from "lucide-react";
import styles from "./ChatHeader.module.css";

function getInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

// CHANGED: accepts onMenuClick to open the sidebar drawer on mobile, where
// the sidebar's own toggle button is off-screen until opened.
export default function ChatHeader({
  onMenuClick,
  theme = "dark",
  onToggleTheme,
  user,
  onLogout,
}) {
  return (
    <header className={`${styles.header} ${styles.background_2}`}>
      <div className={styles.left}>
        {/* ADDED: hamburger button, only visible on narrow screens (CSS) */}
        <button
          type="button"
          className={styles.menuBtn}
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <span>ChatGPT</span>
        <ChevronDown size={16} />
      </div>
      <div className={styles.right}>
        <button
          type="button"
          className={styles.themeBtn}
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className={styles.avatar} title={user?.email || user?.name || "User"}>
          {getInitials(user?.name)}
        </div>
        {onLogout && (
          <button
            type="button"
            className={styles.themeBtn}
            onClick={onLogout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        )}
      </div>
    </header>
  );
}
