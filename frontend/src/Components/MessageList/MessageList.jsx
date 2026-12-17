import { Bot } from 'lucide-react';
import ChatMessage from '../ChatMessage/ChatMessage';
import styles from './MessageList.module.css';

export default function MessageList({
  conversations,
  isLoading,
  messagesEndRef,
  onEditMessage,
  onDeleteMessage,
  onCopyMessage,
}) {
  return (
    <div className={`${styles.messages} ${styles.background_3}`}>
      {conversations.length === 0 ? (
        <div className={styles.empty}>What are you working on?</div>
      ) : (
        conversations.map((msg) => (
          // CHANGED: pass a DOM id so SearchModal can scroll to this message
          <ChatMessage
            key={msg.id}
            id={`msg-${msg.id}`}
            messageId={msg.id}
            role={msg.role}
            content={msg.content}
            onEditMessage={onEditMessage}
            onDeleteMessage={onDeleteMessage}
            onCopyMessage={onCopyMessage}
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
