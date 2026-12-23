import { useState } from "react";
import { X, FolderPlus, FolderKanban, Trash2, Check } from "lucide-react";
import styles from "./ProjectsModal.module.css";

export default function ProjectsModal({
  projects,
  chats,
  currentChatId,
  onCreateProject,
  onDeleteProject,
  onAssignChatToProject,
  onSelectChat,
  onClose,
}) {
  const [newName, setNewName] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreateProject(trimmed);
    setNewName("");
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Projects</h2>
            <p className={styles.subtitle}>
              Organize your chats into folders and jump between them.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close projects modal"
          >
            <X size={18} />
          </button>
        </div>

        <form className={styles.createForm} onSubmit={handleSubmit}>
          <input
            type="text"
            className={styles.input}
            placeholder="New project name (e.g. Work, Study, App)..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit" className={styles.createBtn} disabled={!newName.trim()}>
            <FolderPlus size={16} />
            <span>Create</span>
          </button>
        </form>

        <div className={styles.list}>
          {projects.length === 0 ? (
            <div className={styles.empty}>
              No projects yet. Create one above to group your chats!
            </div>
          ) : (
            projects.map((project) => {
              const projectChats = chats.filter((c) =>
                project.chatIds.includes(c.id),
              );
              const isCurrentAssigned =
                currentChatId && project.chatIds.includes(currentChatId);

              return (
                <div key={project.id} className={styles.projectCard}>
                  <div className={styles.projectTop}>
                    <div className={styles.projectNameRow}>
                      <FolderKanban size={18} className={styles.projectIcon} />
                      <span className={styles.projectName}>{project.name}</span>
                      <span className={styles.count}>
                        {projectChats.length}
                      </span>
                    </div>
                    <div className={styles.projectActions}>
                      {currentChatId && (
                        <button
                          type="button"
                          className={`${styles.assignBtn} ${
                            isCurrentAssigned ? styles.assignBtnActive : ""
                          }`}
                          onClick={() =>
                            onAssignChatToProject(project.id, currentChatId)
                          }
                        >
                          {isCurrentAssigned && <Check size={13} />}
                          <span>
                            {isCurrentAssigned
                              ? "In project"
                              : "Add current chat"}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        className={styles.deleteBtn}
                        onClick={() => onDeleteProject(project.id)}
                        aria-label={`Delete project ${project.name}`}
                        title="Delete project"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {projectChats.length > 0 && (
                    <div className={styles.chatChips}>
                      {projectChats.map((chat) => (
                        <button
                          key={chat.id}
                          type="button"
                          className={`${styles.chatChip} ${
                            chat.id === currentChatId ? styles.chatChipActive : ""
                          }`}
                          onClick={() => {
                            onSelectChat(chat.id);
                            onClose();
                          }}
                        >
                          {chat.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
