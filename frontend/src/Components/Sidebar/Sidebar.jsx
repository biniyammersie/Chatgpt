import {
  MessageSquare,
  Search,
  Image as ImageIcon,
  LayoutGrid,
  Microscope,
  Code2,
  FolderKanban,
  PanelLeftClose,
  PanelLeftOpen,
  Trash2,
} from "lucide-react";
import styles from "./Sidebar.module.css";

// ADDED: nav items that don't have a real feature behind them yet.
// Centralized here so it's obvious what's a stub vs. what's wired up.
const COMING_SOON_ITEMS = [
  { key: "images", label: "Images", Icon: ImageIcon },
  { key: "apps", label: "Apps", Icon: LayoutGrid },
  { key: "deep-research", label: "Deep research", Icon: Microscope },
  { key: "codex", label: "Codex", Icon: Code2 },
  { key: "projects", label: "Projects", Icon: FolderKanban },
];

// CHANGED: Sidebar now accepts callbacks/state from App instead of rendering
// dead `<a href="#">` links, plus the list of real chats for the sidebar.
export default function Sidebar({
  collapsed,
  onToggleCollapse,
  onNewChat,
  onSearchClick,
  onComingSoon,
  chats = [],
  currentChatId,
  onSelectChat,
  onDeleteChat,
}) {
  return (
    <>
      {/* ADDED: mobile-only backdrop; only visually shown under 768px via CSS */}
      {!collapsed && (
        <div className={styles.backdrop} onClick={onToggleCollapse} />
      )}
      <aside
        className={`${styles.sidebar} ${styles.background_1} ${
          collapsed ? styles.collapsed : ""
        }`}
      >
        <div className={styles.header}>
          <div className={styles.logo}>
            {/* CHANGED: collapse/expand button now actually toggles state */}
            <button
              type="button"
              className={styles.iconBtn}
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen size={20} />
              ) : (
                <PanelLeftClose size={20} />
              )}
            </button>
          </div>
          {!collapsed && (
            // CHANGED: header "new chat" icon now calls onNewChat
            <button
              type="button"
              className={styles.iconBtn}
              onClick={onNewChat}
              aria-label="New chat"
              title="New chat"
            >
              <MessageSquare size={20} />
            </button>
          )}
        </div>

        {!collapsed && (
          <nav className={styles.nav}>
            {/* CHANGED: <a href="#"> -> <button onClick={...}> for every item below */}
            <button type="button" className={styles.item} onClick={onNewChat}>
              <MessageSquare size={18} />
              <span>New chat</span>
            </button>

            <button
              type="button"
              className={styles.item}
              onClick={onSearchClick}
            >
              <Search size={18} />
              <span>Search chats</span>
            </button>

            {COMING_SOON_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={styles.item}
                onClick={(e) =>
                  onComingSoon(
                    item.label,
                    e.currentTarget.getBoundingClientRect(),
                  )
                }
              >
                <item.Icon size={18} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        )}

        {/* ADDED: list of real chats, most recent first, matches currentChatId */}
        {!collapsed && chats.length > 0 && (
          <div className={styles.chatList}>
            <p className={styles.chatListLabel}>Chats</p>
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={`${styles.chatItem} ${
                  chat.id === currentChatId ? styles.chatItemActive : ""
                }`}
              >
                <button
                  type="button"
                  className={styles.chatItemLabel}
                  onClick={() => onSelectChat(chat.id)}
                  title={chat.title}
                >
                  {chat.title}
                </button>
                <button
                  type="button"
                  className={styles.chatDeleteBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(chat.id, chat.title);
                  }}
                  aria-label={`Delete "${chat.title}"`}
                  title="Delete chat"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </aside>
    </>
  );
}
