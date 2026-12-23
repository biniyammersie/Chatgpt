import { useState } from "react";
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
  Pencil,
} from "lucide-react";
import styles from "./Sidebar.module.css";

const MODE_ITEMS = [
  { key: "images", label: "Images", Icon: ImageIcon },
  { key: "deep-research", label: "Deep research", Icon: Microscope },
  { key: "codex", label: "Codex", Icon: Code2 },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  onNewChat,
  onSearchClick,
  activeMode = "default",
  onSelectMode,
  onOpenApps,
  onOpenProjects,
  projectsCount = 0,
  chats = [],
  currentChatId,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
}) {
  const [editingChatId, setEditingChatId] = useState(null);
  const [draftTitle, setDraftTitle] = useState("");

  const handleStartRename = (e, chat) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setDraftTitle(chat.title);
  };

  const handleCommitRename = async (chatId) => {
    const trimmed = draftTitle.trim();
    setEditingChatId(null);
    if (trimmed && onRenameChat) {
      await onRenameChat(chatId, trimmed);
    }
  };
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

            {MODE_ITEMS.map((item) => {
              const isActive = activeMode === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`${styles.item} ${isActive ? styles.itemActive : ""}`}
                  onClick={() => onSelectMode(isActive ? "default" : item.key)}
                >
                  <item.Icon size={18} />
                  <span>{item.label}</span>
                  {isActive && <span className={styles.modeDot} />}
                </button>
              );
            })}

            <button type="button" className={styles.item} onClick={onOpenApps}>
              <LayoutGrid size={18} />
              <span>Apps</span>
            </button>

            <button
              type="button"
              className={styles.item}
              onClick={onOpenProjects}
            >
              <FolderKanban size={18} />
              <span>Projects</span>
              {projectsCount > 0 && (
                <span className={styles.badge}>{projectsCount}</span>
              )}
            </button>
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
                {editingChatId === chat.id ? (
                  <input
                    type="text"
                    className={styles.renameInput}
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    onBlur={() => handleCommitRename(chat.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleCommitRename(chat.id);
                      } else if (e.key === "Escape") {
                        setEditingChatId(null);
                      }
                    }}
                    autoFocus
                  />
                ) : (
                  <>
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
                      className={styles.chatActionBtn}
                      onClick={(e) => handleStartRename(e, chat)}
                      aria-label={`Rename "${chat.title}"`}
                      title="Rename chat"
                    >
                      <Pencil size={13} />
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
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </aside>
    </>
  );
}
