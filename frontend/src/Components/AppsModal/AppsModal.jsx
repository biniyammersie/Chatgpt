import { X, Code2, Image, Microscope, Mail, Database, GraduationCap } from "lucide-react";
import styles from "./AppsModal.module.css";

const APPS_LIST = [
  {
    id: "code-reviewer",
    name: "Code Reviewer",
    description: "Review code for bugs, security issues, and clean structure.",
    mode: "codex",
    starterPrompt: "Review this code and suggest improvements:\n\n",
    Icon: Code2,
  },
  {
    id: "image-prompt-studio",
    name: "Image Prompt Studio",
    description: "Craft detailed AI image prompts, styles, and SVG visuals.",
    mode: "images",
    starterPrompt: "Create a detailed image prompt for: ",
    Icon: Image,
  },
  {
    id: "research-analyst",
    name: "Research Analyst",
    description: "Generate structured deep-dive reports with trade-offs.",
    mode: "deep-research",
    starterPrompt: "Research and compare: ",
    Icon: Microscope,
  },
  {
    id: "email-writer",
    name: "Email & Message Writer",
    description: "Draft clear, professional emails and replies.",
    mode: "default",
    starterPrompt: "Write a professional email about: ",
    Icon: Mail,
  },
  {
    id: "sql-helper",
    name: "SQL & DB Helper",
    description: "Design schemas, optimize queries, and debug SQL.",
    mode: "codex",
    starterPrompt: "Help me write a SQL query for: ",
    Icon: Database,
  },
  {
    id: "study-tutor",
    name: "Study Tutor",
    description: "Explain complex topics step by step with examples.",
    mode: "default",
    starterPrompt: "Explain this concept simply with examples: ",
    Icon: GraduationCap,
  },
];

export default function AppsModal({ onClose, onSelectApp }) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Apps &amp; Assistants</h2>
            <p className={styles.subtitle}>
              Pick a specialized assistant to start a focused chat.
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close apps modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.grid}>
          {APPS_LIST.map((app) => {
            const IconComponent = app.Icon;
            return (
              <button
                key={app.id}
                type="button"
                className={styles.card}
                onClick={() => onSelectApp(app)}
              >
                <div className={styles.iconWrap}>
                  <IconComponent size={20} />
                </div>
                <div className={styles.cardBody}>
                  <span className={styles.cardTitle}>{app.name}</span>
                  <span className={styles.cardDesc}>{app.description}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
