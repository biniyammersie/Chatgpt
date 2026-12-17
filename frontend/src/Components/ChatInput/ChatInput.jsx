import { useState, useRef, useEffect } from 'react';
import { Plus, Mic, ArrowUp, X, Paperclip } from 'lucide-react';
import styles from './ChatInput.module.css';

export default function ChatInput({ handleSendMessage, isLoading }) {
  const [input, setInput] = useState('');
  // ADDED: state for the file-attach and voice-input features
  const [attachedFile, setAttachedFile] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);

  // Auto-resize textarea as text wraps onto new lines
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  // ADDED: set up the browser's SpeechRecognition engine once on mount
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return; // not supported in this browser (e.g. Firefox)

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(' ');
      setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsRecording(false);
    };

    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;

    const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return () => recognition.stop();
  }, []);

  // ADDED: mic button now actually starts/stops voice capture
  const handleMicClick = () => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      alert(
        'Voice input is not supported in this browser. Try Chrome or Edge.',
      );
      return;
    }
    if (isRecording) {
      recognition.stop();
      setIsRecording(false);
    } else {
      recognition.start();
      setIsRecording(true);
    }
  };

  // ADDED: "+" button now opens a real file picker
  const handleAttachClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) setAttachedFile(file);
    e.target.value = ''; // allow re-selecting the same file later
  };

  const handleRemoveFile = () => setAttachedFile(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if ((!input.trim() && !attachedFile) || isLoading) return;

    // NOTE: the backend has no upload endpoint yet, so an attached file is
    // sent as a text note rather than real file content. See CHANGES.md
    // "Optional backend addition" for how to wire up real uploads.
    const messageText = attachedFile
      ? `${input.trim()}${input.trim() ? '\n' : ''}📎 Attached file: ${attachedFile.name}`
      : input.trim();

    handleSendMessage(messageText);

    setInput("");
    setAttachedFile(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className={`${styles.container} ${styles.background_5}`}>
      {/* ADDED: preview chip for the currently attached file */}
      {attachedFile && (
        <div className={styles.attachmentChip}>
          <Paperclip size={14} />
          <span className={styles.attachmentName}>{attachedFile.name}</span>
          <button
            type="button"
            className={styles.removeAttachment}
            onClick={handleRemoveFile}
            aria-label="Remove attachment"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        {/* ADDED: hidden native file input driven by the "+" button */}
        <input
          type="file"
          ref={fileInputRef}
          className={styles.hiddenFileInput}
          onChange={handleFileChange}
        />

        {/* CHANGED: was a plain <div>, now a real button with a click handler */}
        <button
          type="button"
          className={styles.icon}
          onClick={handleAttachClick}
          aria-label="Attach file"
          title="Attach file"
        >
          <Plus size={20} />
        </button>

        <textarea
          ref={textareaRef}
          rows={1}
          className={styles.input}
          placeholder="Ask anything"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
        />

        {input.trim() || attachedFile ? (
          <button type="submit" className={styles.submitBtn} disabled={isLoading}>
            <ArrowUp size={18} />
          </button>
        ) : (
          // CHANGED: was a plain <div>, now a real button wired to speech recognition
          <button
            type="button"
            className={`${styles.icon} ${isRecording ? styles.recording : ''}`}
            onClick={handleMicClick}
            aria-label={isRecording ? 'Stop recording' : 'Start voice input'}
            title={isRecording ? 'Stop recording' : 'Start voice input'}
          >
            <Mic size={20} />
          </button>
        )}
      </form>
    </div>
  );
}
