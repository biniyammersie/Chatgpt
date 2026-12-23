import { Bot, Sparkles, Code2, Lightbulb, FileText } from 'lucide-react';
import ChatMessage from '../ChatMessage/ChatMessage';
import styles from './MessageList.module.css';

const STARTER_PROMPTS = [
  {
    title: 'Explain a concept',
    prompt: 'Explain how async/await works in JavaScript with a simple example',
    Icon: Sparkles,
  },
  {
    title: 'Write & debug code',
    prompt: 'Help me build a clean REST API endpoint in Express.js with error handling',
    Icon: Code2,
  },
  {
    title: 'Brainstorm ideas',
    prompt: 'Give me 5 creative project ideas for a full-stack web portfolio',
    Icon: Lightbulb,
  },
  {
    title: 'Summarize & rewrite',
    prompt: 'Rewrite this message to sound clear, polite, and professional: ',
    Icon: FileText,
  },
];

export default function MessageList({
  conversations,
  isLoading,
  messagesEndRef,
  onEditMessage,
  onCopyMessage,
  onRegenerate,
  onStarterPrompt,
}) {
  const lastAssistantId = [...conversations]
    .reverse()
    .find((m) => m.role === 'assistant')?.id;

  return (
    <div className={`${styles.messages} ${styles.background_3}`}>
      {conversations.length === 0 ? (
        <div className={styles.empty}>
          <h2 className={styles.emptyTitle}>What are you working on?</h2>
          <div className={styles.starterGrid}>
            {STARTER_PROMPTS.map((item) => {
              const IconComp = item.Icon;
              return (
                <button
                  key={item.title}
                  type="button"
                  className={styles.starterCard}
                  onClick={() => onStarterPrompt?.(item.prompt)}
                >
                  <IconComp size={16} className={styles.starterIcon} />
                  <span className={styles.starterTitle}>{item.title}</span>
                  <span className={styles.starterPrompt}>{item.prompt}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        conversations.map((msg) => (
          // CHANGED: pass a DOM id so SearchModal can scroll to this message
          <ChatMessage
            key={msg.id}
            id={`msg-${msg.id}`}
            messageId={msg.id}
            role={msg.role}
            content={msg.content}
            isLastAssistant={msg.id === lastAssistantId && !isLoading}
            onEditMessage={onEditMessage}
            onCopyMessage={onCopyMessage}
            onRegenerate={onRegenerate}
          />
        ))
      )}      

      {isLoading && (
        <div className={`${styles.loadingContainer} ${styles.background_4}`}>
          <div className={styles.loadingAvatar}>
            <Bot size={18} color="white" />
          </div>
          <div className={styles.loading}>
            <div className={styles.loadingDot}></div>
            <div className={styles.loadingDot}></div>
            <div className={styles.loadingDot}></div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  ); 
}
