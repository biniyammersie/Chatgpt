import { useState, useMemo, useEffect, useRef } from 'react';
import axios from 'axios';
import { Search, X } from 'lucide-react';
import styles from './SearchModal.module.css';

export default function SearchModal({
  conversations = [],
  chats = [],
  currentChatId,
  apiBaseUrl,
  onClose,
  onSelect,
}) {
  const [query, setQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    const q = query.trim();
    if (!q || !apiBaseUrl) {
      setRemoteResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`${apiBaseUrl}/chat/search`, {
          params: { q },
        });
        if (!cancelled && res.data?.success) {
          setRemoteResults(res.data.data || []);
        }
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, apiBaseUrl]);

  const localMessageResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const terms = q.split(/\s+/).filter(Boolean);
    return conversations
      .filter((c) => {
        const content = c.content?.toLowerCase() ?? '';
        return terms.every((term) => content.includes(term));
      })
      .map((c) => ({
        messageId: c.id,
        chatId: currentChatId,
        chatTitle: 'Current chat',
        role: c.role,
        content: c.content,
      }));
  }, [query, conversations, currentChatId]);

  const matchingChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return chats.filter((chat) =>
      (chat.title || '').toLowerCase().includes(q),
    );
  }, [query, chats]);

  const combinedMessages = useMemo(() => {
    const seen = new Set();
    const merged = [];
    for (const item of [...localMessageResults, ...remoteResults]) {
      const key = `${item.chatId}-${item.messageId}`;
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(item);
      }
    }
    return merged;
  }, [localMessageResults, remoteResults]);

  const hasQuery = query.trim() !== '';
  const hasResults = matchingChats.length > 0 || combinedMessages.length > 0;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.searchBar}>
          <Search size={18} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search chats and messages..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={styles.input}
          />
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.results}>
          {!hasQuery && (
            <p className={styles.hint}>Start typing to search chats and messages.</p>
          )}
          {hasQuery && isSearching && !hasResults && (
            <p className={styles.hint}>Searching...</p>
          )}
          {hasQuery && !isSearching && !hasResults && (
            <p className={styles.hint}>No matches found.</p>
          )}

          {matchingChats.map((chat) => (
            <button
              key={`chat-${chat.id}`}
              type="button"
              className={styles.resultItem}
              onClick={() => onSelect(null, chat.id)}
            >
              <span className={styles.resultRole}>Chat</span>
              <span className={styles.resultContent}>{chat.title}</span>
            </button>
          ))}

          {combinedMessages.map((item) => (
            <button
              key={`msg-${item.chatId}-${item.messageId}`}
              type="button"
              className={styles.resultItem}
              onClick={() => onSelect(item.messageId, item.chatId)}
            >
              <span className={styles.resultRole}>
                {item.role === 'user' ? 'You' : 'Assistant'}
                {item.chatTitle && item.chatId !== currentChatId
                  ? ` · ${item.chatTitle}`
                  : ''}
              </span>
              <span className={styles.resultContent}>{item.content}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
