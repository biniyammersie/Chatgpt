import { useState } from 'react';
import { User, Bot, Copy, Check, Pencil, RotateCcw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from "react-syntax-highlighter/dist/cjs/styles/prism/index.js";
import styles from './ChatMessage.module.css';

function CodeBlock({ className, children, ...props }) {
  const match = /language-(\w+)/.exec(className || '');

  if (!match) {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  }

  return (
    <SyntaxHighlighter
      style={vscDarkPlus}
      language={match[1]}
      PreTag="div"
      customStyle={{ borderRadius: 8, fontSize: '85%', margin: '0 0 16px 0' }}
    >
      {String(children).replace(/\n$/, '')}
    </SyntaxHighlighter>
  );
}

export default function ChatMessage({
  id,
  messageId,
  role,
  content,
  isLastAssistant = false,
  onEditMessage,
  onCopyMessage,
  onRegenerate,
}) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftContent, setDraftContent] = useState(content);
  const [isSaving, setIsSaving] = useState(false);

  const isPersisted =
    messageId !== undefined &&
    messageId !== null &&
    !String(messageId).startsWith('temp-') &&
    !String(messageId).startsWith('error-');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      onCopyMessage?.();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for environments where clipboard API is restricted
      const textarea = document.createElement('textarea');
      textarea.value = content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      onCopyMessage?.();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStartEdit = () => {
    setDraftContent(content);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraftContent(content);
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    const trimmed = draftContent.trim();
    if (!trimmed || trimmed === content) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);
    try {
      await onEditMessage?.(messageId, trimmed);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditKeyDown = (e) => {
    if (e.key === 'Escape') {
      handleCancelEdit();
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSaveEdit();
    }
  };

  return (
    <div id={id} className={`${styles.message} ${styles[role]}`}>
      <div className={`${styles.avatar} ${styles[role]}`}>
        {role === 'user' ? (
          <User size={18} color='white' />
        ) : (
          <Bot size={18} color='white' />
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.content}>
          {isEditing ? (
            <div className={styles.editBox}>
              <textarea
                className={styles.editTextarea}
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                onKeyDown={handleEditKeyDown}
                rows={Math.min(10, Math.max(2, draftContent.split('\n').length))}
                autoFocus
                disabled={isSaving}
              />
              <div className={styles.editActions}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={handleCancelEdit}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.saveBtn}
                  onClick={handleSaveEdit}
                  disabled={isSaving || !draftContent.trim()}
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          ) : role === 'user' ? (
            content
          ) : (
            <div className={styles.markdownBody}>
              <ReactMarkdown components={{ code: CodeBlock }}>
                {content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {!isEditing && (
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={handleCopy}
              aria-label="Copy message"
              title={copied ? 'Copied!' : 'Copy message'}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {isPersisted && onEditMessage && (
              <button
                type="button"
                className={styles.actionBtn}
                onClick={handleStartEdit}
                aria-label="Edit message"
                title="Edit message"
              >
                <Pencil size={14} />
                <span>Edit</span>
              </button>
            )}

            {isLastAssistant && isPersisted && onRegenerate && (
              <button
                type="button"
                className={styles.actionBtn}
                onClick={onRegenerate}
                aria-label="Regenerate response"
                title="Regenerate response"
              >
                <RotateCcw size={14} />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
