import { useState, useRef, useEffect } from "react";
import { ChevronDown, Menu, Sun, Moon, LogOut, Check, Sparkles } from "lucide-react";
import styles from "./ChatHeader.module.css";

const MODEL_OPTIONS = [
  {
    id: "gemini-3.5-flash-lite",
    label: "ChatGPT Fast",
    description: "Quick everyday answers",
  },
  {
    id: "gemini-3.5-flash",
    label: "ChatGPT Balanced",
    description: "Best for reasoning & coding",
  },
  {
    id: "gemini-2.5-flash",
    label: "ChatGPT Classic",
    description: "Reliable general assistant",
  },
];

function getInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// CHANGED: accepts onMenuClick to open the sidebar drawer on mobile, where
// the sidebar's own toggle button is off-screen until opened.
export default function ChatHeader({
  onMenuClick,
  theme = "dark",
  onToggleTheme,
  user,
  onSignOut,
  selectedModel = "gemini-3.5-flash-lite",
  onSelectModel,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const currentModel =
    MODEL_OPTIONS.find((m) => m.id === selectedModel) || MODEL_OPTIONS[0];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className={`${styles.header} ${styles.background_2}`}>
      <div className={styles.left} ref={dropdownRef}>
        {/* ADDED: hamburger button, only visible on narrow screens (CSS) */}
        <button
          type="button"
          className={styles.menuBtn}
          onClick={onMenuClick}
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        <button
          type="button"
          className={styles.modelTrigger}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="listbox"
        >
          <span>{currentModel.label}</span>
          <ChevronDown size={16} />
        </button>

        {menuOpen && (
          <div className={styles.modelDropdown} role="listbox">
            {MODEL_OPTIONS.map((model) => {
              const isSelected = model.id === currentModel.id;
              return (
                <button
                  key={model.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={`${styles.modelOption} ${
                    isSelected ? styles.modelOptionActive : ""
                  }`}
                  onClick={() => {
                    onSelectModel?.(model.id);
                    setMenuOpen(false);
                  }}
                >
                  <Sparkles size={15} className={styles.modelIcon} />
                  <div className={styles.modelInfo}>
                    <span className={styles.modelName}>{model.label}</span>
                    <span className={styles.modelDesc}>{model.description}</span>
                  </div>
                  {isSelected && <Check size={15} className={styles.modelCheck} />}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className={styles.right}>
        {user?.isGuest && <span className={styles.guestBadge}>Guest</span>}
        <button
          type="button"
          className={styles.themeBtn}
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
        >
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div
          className={styles.avatar}
          title={user?.isGuest ? "Guest session" : user?.email || user?.name}
        >
          {user?.isGuest ? "G" : getInitials(user?.name)}
        </div>
        {onSignOut && (
          <button
            type="button"
            className={styles.signOutBtn}
            onClick={onSignOut}
            aria-label={user?.isGuest ? "Sign in" : "Sign out"}
            title={user?.isGuest ? "Sign in to an account" : "Sign out"}
          >
            <LogOut size={16} />
            <span className={styles.signOutText}>
              {user?.isGuest ? "Sign in" : "Sign out"}
            </span>
          </button>
        )}
      </div>
    </header>
  );
}
