import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";

import Sidebar from "./Components/Sidebar/Sidebar.jsx";
import ChatHeader from "./Components/ChatHeader/ChatHeader.jsx";
import MessageList from "./Components/MessageList/MessageList.jsx";
import ChatInput from "./Components/ChatInput/ChatInput.jsx";
import SearchModal from "./Components/SearchModal/SearchModal.jsx";
import Toast from "./Components/Toast/Toast.jsx";

import "./App.css";

const API_BASE_URL = `${import.meta.env.VITE_API_URL}/api`;

function App() {
  const [conversations, setConversations] = useState([]);
  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState("");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth <= 768,
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toast, setToast] = useState({ message: "", position: null });
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "dark",
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = useCallback(async (chatId) => {
    if (!chatId) return;

    try {
      const response = await axios.get(
        `${API_BASE_URL}/chat/${chatId}/conversations`,
      );

      if (response.data.success) {
        setConversations(response.data.data || []);
      } else {
        setConversations([]);
      }
    } catch (err) {
      console.error(
        "Error fetching conversations:",
        err.response?.data || err.message,
      );
      setError("Failed to load conversations.");
    }
  }, []);

  const fetchChats = useCallback(async () => {
    const response = await axios.get(`${API_BASE_URL}/chat`);

    if (response.data.success) {
      return response.data.data || [];
    }

    return [];
  }, []);

  useEffect(() => {
    let isMounted = true;

    const initializeApp = async () => {
      try {
        setIsInitializing(true);
        setError("");

        const existingChats = await fetchChats();

        if (!isMounted) return;

        if (existingChats.length > 0) {
          setChats(existingChats);
          const firstChatId = existingChats[0].id ?? existingChats[0].chat_id;
          setCurrentChatId(firstChatId);

          const response = await axios.get(
            `${API_BASE_URL}/chat/${firstChatId}/conversations`,
          );

          if (!isMounted) return;

          if (response.data.success) {
            setConversations(response.data.data || []);
          }
        } else {
          const response = await axios.post(`${API_BASE_URL}/chat`);

          if (!isMounted) return;

          if (response.data.success) {
            const newChat = response.data.data;
            const newChatId = newChat.id ?? newChat.chat_id ?? newChat.chatId;

            if (!newChatId) {
              throw new Error("New chat ID was not returned by the server.");
            }

            setChats([newChat]);
            setCurrentChatId(newChatId);
            setConversations([]);
          }
        }
      } catch (err) {
        console.error(
          "Application initialization error:",
          err.response?.data || err.message,
        );

        if (isMounted) {
          setError(
            "Unable to connect to the server. Check your backend and API URL.",
          );
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    };

    initializeApp();

    return () => {
      isMounted = false;
    };
  }, [fetchChats]);

  useEffect(() => {
    if (isLoading) {
      scrollToBottom();
    }
  }, [isLoading]);

  const closeSidebarOnMobile = () => {
    if (window.innerWidth <= 768) {
      setSidebarCollapsed(true);
    }
  };

  const handleToggleSidebar = () => {
    setSidebarCollapsed((prev) => !prev);
  };

  const handleSelectChat = async (chatId) => {
    if (!chatId || chatId === currentChatId) {
      closeSidebarOnMobile();
      return;
    }

    setCurrentChatId(chatId);
    setConversations([]);
    setError("");
    closeSidebarOnMobile();

    await fetchConversations(chatId);
    requestAnimationFrame(scrollToBottom);
  };

  const handleNewChat = async () => {
    if (currentChatId && conversations.length === 0) {
      closeSidebarOnMobile();
      return;
    }

    try {
      setError("");

      const response = await axios.post(`${API_BASE_URL}/chat`);

      if (response.data.success) {
        const newChat = response.data.data;
        const newChatId = newChat.id ?? newChat.chat_id ?? newChat.chatId;

        if (!newChatId) {
          throw new Error("New chat ID was not returned by the server.");
        }

        setChats((previousChats) => [newChat, ...previousChats]);
        setCurrentChatId(newChatId);
        setConversations([]);
        closeSidebarOnMobile();
      }
    } catch (err) {
      console.error("Error creating chat:", err.response?.data || err.message);
      setError("Failed to create a new chat.");
    }
  };

  const handleDeleteChat = async (chatId, chatTitle) => {
    const confirmed = window.confirm(
      `Delete "${chatTitle}"? This can't be undone.`,
    );
    if (!confirmed) return;

    try {
      await axios.delete(`${API_BASE_URL}/chat/${chatId}`);

      const remaining = chats.filter((c) => c.id !== chatId);
      setChats(remaining);

      if (chatId === currentChatId) {
        if (remaining.length > 0) {
          const nextChatId = remaining[0].id;
          setCurrentChatId(nextChatId);
          await fetchConversations(nextChatId);
        } else {
          const createResponse = await axios.post(`${API_BASE_URL}/chat`, {});
          const newChat = createResponse.data.data;
          setChats([newChat]);
          setCurrentChatId(newChat.id);
          setConversations([]);
        }
      }

      setToast({ message: "Chat deleted", position: null });
    } catch (err) {
      console.error("Error deleting chat:", err.response?.data || err.message);
      setToast({
        message: "Couldn't delete that chat — try again.",
        position: null,
      });
    }
  };

  const handleSendMessage = async (question) => {
    const message = question?.trim();

    if (!message || !currentChatId || isLoading) return;

    const temporaryId = `temp-${Date.now()}`;

    const temporaryMessage = {
      id: temporaryId,
      role: "user",
      content: message,
    };

    setConversations((previous) => [...previous, temporaryMessage]);
    setIsLoading(true);
    setError("");
    requestAnimationFrame(scrollToBottom);

    try {
      const response = await axios.post(
        `${API_BASE_URL}/chat/${currentChatId}/conversations`,
        {
          question: message,
        },
      );

      if (!response.data.success) {
        throw new Error(response.data.message || "Failed to send message.");
      }

      const { userConversation, assistantConversation } = response.data.data;

      setConversations((previous) => [
        ...previous.filter((item) => item.id !== temporaryId),
        userConversation,
        assistantConversation,
      ]);

      setChats((previousChats) =>
        previousChats.map((chat) => {
          const chatId = chat.id ?? chat.chat_id ?? chat.chatId;

          if (chatId === currentChatId && (!chat.title || chat.title === "New chat")) {
            return {
              ...chat,
              title: message.length > 40 ? `${message.slice(0, 40)}...` : message,
            };
          }

          return chat;
        }),
      );

      requestAnimationFrame(scrollToBottom);
    } catch (err) {
      console.error(
        "Error sending message:",
        err.response?.data || err.message,
      );

      setConversations((previous) => [
        ...previous.filter((item) => item.id !== temporaryId),
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            err.response?.data?.message ||
            "Sorry, something went wrong. Please try again.",
        },
      ]);

      setError("Message could not be sent.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditMessage = async (messageId, newContent) => {
    if (!currentChatId || !messageId) return;

    try {
      const response = await axios.patch(
        `${API_BASE_URL}/chat/${currentChatId}/conversations/${messageId}`,
        { content: newContent },
      );

      if (response.data.success) {
        const updated = response.data.data;
        setConversations((previous) =>
          previous.map((item) =>
            item.id === messageId ? { ...item, content: updated.content } : item,
          ),
        );
        setToast({ message: "Message updated", position: null });
      }
    } catch (err) {
      console.error("Error updating message:", err.response?.data || err.message);
      setToast({
        message: "Couldn't update that message — try again.",
        position: null,
      });
      throw err;
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!currentChatId || !messageId) return;

    try {
      const response = await axios.delete(
        `${API_BASE_URL}/chat/${currentChatId}/conversations/${messageId}`,
      );

      if (response.data.success) {
        setConversations((previous) =>
          previous.filter((item) => item.id !== messageId),
        );
        setToast({ message: "Message deleted", position: null });
      }
    } catch (err) {
      console.error("Error deleting message:", err.response?.data || err.message);
      setToast({
        message: "Couldn't delete that message — try again.",
        position: null,
      });
    }
  };

  const handleCopyMessage = () => {
    setToast({ message: "Copied to clipboard", position: null });
  };

  const handleComingSoon = (label, rect) => {
    let position = null;
    if (rect) {
      const estimatedToastWidth = 220;
      const x = Math.min(
        rect.right + 12,
        window.innerWidth - estimatedToastWidth,
      );
      position = { x, y: rect.top + rect.height / 2 };
    }
    setToast({ message: `${label} is coming soon`, position });
  };

  const handleSelectSearchResult = async (messageId, chatId) => {
    setIsSearchOpen(false);

    if (chatId && chatId !== currentChatId) {
      setCurrentChatId(chatId);
      setConversations([]);
      await fetchConversations(chatId);
    }

    if (messageId) {
      setTimeout(() => {
        const el = document.getElementById(`msg-${messageId}`);
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("search-highlight");
        setTimeout(() => el.classList.remove("search-highlight"), 1600);
      }, 60);
    }
  };

  if (isInitializing) {
    return (
      <div className="app-loading">
        <p>Loading your chats...</p>
      </div>
    );
  }

  return (
    <div className="app">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        onNewChat={handleNewChat}
        onSearchClick={() => setIsSearchOpen(true)}
        onComingSoon={handleComingSoon}
        chats={chats}
        currentChatId={currentChatId}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />

      <div className="main-content">
        <ChatHeader
          onMenuClick={handleToggleSidebar}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        {error && <div className="error-message">{error}</div>}

        <MessageList
          conversations={conversations}
          isLoading={isLoading}
          messagesEndRef={messagesEndRef}
          onEditMessage={handleEditMessage}
          onDeleteMessage={handleDeleteMessage}
          onCopyMessage={handleCopyMessage}
        />

        <ChatInput
          handleSendMessage={handleSendMessage}
          isLoading={isLoading}
        />
      </div>

      {isSearchOpen && (
        <SearchModal
          conversations={conversations}
          chats={chats}
          currentChatId={currentChatId}
          apiBaseUrl={API_BASE_URL}
          onClose={() => setIsSearchOpen(false)}
          onSelect={handleSelectSearchResult}
        />
      )}

      <Toast
        message={toast.message}
        position={toast.position}
        onDismiss={() => setToast({ message: "", position: null })}
      />
    </div>
  );
}

export default App;
