import { useEffect } from "react";
import styles from "./Toast.module.css";

export default function Toast({ message, position, onDismiss }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onDismiss, 2500);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (!message) return null;

  const style = position
    ? {
        top: position.y,
        left: position.x,
        bottom: "auto",
        transform: "translateY(-50%)",
      }
    : undefined;

  return (
    <div
      className={`${styles.toast} ${position ? styles.toastAtPoint : ""}`}
      style={style}>
      {message}
    </div>
  );
}
