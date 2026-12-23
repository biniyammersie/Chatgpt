import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";

import Sidebar from "./Components/Sidebar/Sidebar.jsx";
import ChatHeader from "./Components/ChatHeader/ChatHeader.jsx";
import MessageList from "./Components/MessageList/MessageList.jsx";
import ChatInput from "./Components/ChatInput/ChatInput.jsx";
import SearchModal from "./Components/SearchModal/SearchModal.jsx";
import Toast from "./Components/Toast/Toast.jsx";
import AuthPage from "./Components/AuthPage/AuthPage.jsx";
import AppsModal from "./Components/AppsModal/AppsModal.jsx";
import ProjectsModal from "./Components/ProjectsModal/ProjectsModal.jsx";

const MODE_LABELS = {
  images: "Images",
  "deep-research": "Deep research",
  codex: "Codex",
};

import "./App.css";

const isLocalhost =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1");

const envApiUrl = (import.meta.env.VITE_API_URL || "")
  .trim()
  .replace(/\/$/, "");

const resolvedApiUrl =
  envApiUrl && (isLocalhost || !envApiUrl.includes("localhost"))
    ? envApiUrl
    : isLocalhost
      ? "http://localhost:3888"
      : "https://chatgpt-2-60rf.onrender.com";

const API_BASE_URL = `${resolvedApiUrl}/api`;

function App() {
  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem("authToken") || "",
  );
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("authUser");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [conversations, setConversations] = useState([]);
  const [chats, setChats] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(Boolean(authToken));
  const [error, setError] = useState("");

  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth <= 768,
  );
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAppsOpen, setIsAppsOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [activeMode, setActiveMode] = useState("default");
  const [selectedModel, setSelectedModel] = useState(() => {
    const saved = localStorage.getItem("selectedModel");
    if (!saved || saved === "gemini-2.5-flash-lite" || saved === "gemini-2.0-flash") {
      return "gemini-3.5-flash-lite";
    }
    return saved;
  });
  const [prefill, setPrefill] = useState(null);
  const [projects, setProjects] = useState([]);
  const [toast, setToast] = useState({ message: "", position: null });
  const abortControllerRef = useRef(null);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("theme") || "dark",
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (authToken) {
      axios.defaults.headers.common["Authorization"] = `Bearer ${authToken}`;
    } else {
      delete axios.defaults.headers.common["Authorization"];
    }
  }, [authToken]);

  const handleAuthSuccess = useCallback(({ token, user: signedInUser }) => {
    localStorage.setItem("authToken", token);
    localStorage.setItem("authUser", JSON.stringify(signedInUser));
    axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    setAuthToken(token);
    setUser(signedInUser);
    setChats([]);
    setConversations([]);
    setCurrentChatId(null);
    setError("");
    setIsInitializing(true);
  }, []);

  const handleSignOut = useCallback(() => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    delete axios.defaults.headers.common["Authorization"];
    setAuthToken("");
    setUser(null);
    setChats([]);
    setConversations([]);
    setCurrentChatId(null);
    setError("");
    setIsInitializing(false);
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setProjects([]);
      return;
    }
    try {
      const saved = localStorage.getItem(`projects_${user.id}`);
      setProjects(saved ? JSON.parse(saved) : []);
    } catch {
      setProjects([]);
    }
  }, [user?.id]);

  const saveProjects = useCallback(
    (updater) => {
      setProjects((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        if (user?.id) {
          localStorage.setItem(`projects_${user.id}`, JSON.stringify(next));
        }
        return next;
      });
    },
    [user?.id],
  );

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (err) => {
        if (err.response?.status === 401 && authToken) {
          handleSignOut();
        }
        return Promise.reject(err);
      },
    );
    return () => axios.interceptors.response.eject(interceptorId);
  }, [authToken, handleSignOut]);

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
    if (!authToken) {
      setIsInitializing(false);
      return;
    }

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
        if (err.response?.status === 401) {
          if (isMounted) {
            handleSignOut();
          }
          return;
        }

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
  }, [authToken, fetchChats, handleSignOut]);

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
      if (err.response?.status === 401) return;
      console.error("Error creating chat:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Failed to create a new chat.");
    }
  };

  const handleSelectModel = (modelId) => {
    setSelectedModel(modelId);
    localStorage.setItem("selectedModel", modelId);
  };

  const handleRenameChat = async (chatId, newTitle) => {
    try {
      const response = await axios.patch(`${API_BASE_URL}/chat/${chatId}`, {
        title: newTitle,
      });

      if (response.data.success) {
        setChats((prev) =>
          prev.map((c) =>
            c.id === chatId ? { ...c, title: response.data.data.title } : c,
          ),
        );
        setToast({ message: "Chat renamed", position: null });
      }
    } catch (err) {
      console.error("Error renaming chat:", err.response?.data || err.message);
      setToast({
        message: "Couldn't rename that chat — try again.",
        position: null,
      });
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

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await axios.post(
        `${API_BASE_URL}/chat/${currentChatId}/conversations`,
        {
          question: message,
          mode: activeMode,
          model: selectedModel,
        },
        { signal: controller.signal },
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
      if (axios.isCancel(err) || err.name === "CanceledError") {
        setToast({ message: "Generation stopped", position: null });
        return;
      }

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
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
  };

  const handleRegenerate = async () => {
    if (!currentChatId || isLoading) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsLoading(true);
    setError("");

    try {
      const response = await axios.post(
        `${API_BASE_URL}/chat/${currentChatId}/regenerate`,
        {
          mode: activeMode,
          model: selectedModel,
        },
        { signal: controller.signal },
      );

      if (response.data.success && response.data.data) {
        const newAssistantMsg = response.data.data;
        setConversations((prev) => {
          const lastUserIdx = [...prev]
            .reverse()
            .findIndex((m) => m.role === "user");
          if (lastUserIdx === -1) return [...prev, newAssistantMsg];
          const cutIdx = prev.length - lastUserIdx;
          return [...prev.slice(0, cutIdx), newAssistantMsg];
        });
        requestAnimationFrame(scrollToBottom);
      }
    } catch (err) {
      if (axios.isCancel(err) || err.name === "CanceledError") {
        setToast({ message: "Generation stopped", position: null });
        return;
      }
      const errorMessage =
        err.response?.data?.message || "Couldn't regenerate response.";
      setError(errorMessage);
    } finally {
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const handleStarterPrompt = (promptText) => {
    if (promptText.endsWith(" ")) {
      setPrefill({ text: promptText, key: Date.now() });
    } else {
      handleSendMessage(promptText);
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

  const handleCopyMessage = () => {
    setToast({ message: "Copied to clipboard", position: null });
  };

  const handleSelectMode = (modeKey) => {
    setActiveMode(modeKey);
    closeSidebarOnMobile();
    if (modeKey === "default") {
      setToast({ message: "Switched to standard ChatGPT", position: null });
    } else {
      setToast({
        message: `${MODE_LABELS[modeKey] || modeKey} mode enabled`,
        position: null,
      });
    }
  };

  const handleSelectApp = async (app) => {
    setIsAppsOpen(false);
    setActiveMode(app.mode || "default");
    if (conversations.length > 0) {
      await handleNewChat();
    }
    setPrefill({ text: app.starterPrompt || "", key: Date.now() });
    closeSidebarOnMobile();
    setToast({ message: `${app.name} ready`, position: null });
  };

  const handleCreateProject = (name) => {
    const newProject = {
      id: `proj-${Date.now()}`,
      name,
      chatIds: currentChatId ? [currentChatId] : [],
    };
    saveProjects((prev) => [newProject, ...prev]);
    setToast({ message: `Project "${name}" created`, position: null });
  };

  const handleDeleteProject = (projectId) => {
    saveProjects((prev) => prev.filter((p) => p.id !== projectId));
    setToast({ message: "Project deleted", position: null });
  };

  const handleAssignChatToProject = (projectId, chatId) => {
    saveProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        const exists = p.chatIds.includes(chatId);
        return {
          ...p,
          chatIds: exists
            ? p.chatIds.filter((id) => id !== chatId)
            : [...p.chatIds, chatId],
        };
      }),
    );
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

  if (!authToken) {
    return (
      <AuthPage
        apiBaseUrl={API_BASE_URL}
        onAuthSuccess={handleAuthSuccess}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  return (
    <div className="app">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        onNewChat={handleNewChat}
        onSearchClick={() => setIsSearchOpen(true)}
        activeMode={activeMode}
        onSelectMode={handleSelectMode}
        onOpenApps={() => {
          setIsAppsOpen(true);
          closeSidebarOnMobile();
        }}
        onOpenProjects={() => {
          setIsProjectsOpen(true);
          closeSidebarOnMobile();
        }}
        projectsCount={projects.length}
        chats={chats}
        currentChatId={currentChatId}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
      />

      <div className="main-content">
        <ChatHeader
          onMenuClick={handleToggleSidebar}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          user={user}
          onSignOut={handleSignOut}
          selectedModel={selectedModel}
          onSelectModel={handleSelectModel}
        />

        {isInitializing && (
          <div className="initializing-banner" role="status" aria-live="polite">
            <span className="loading-spinner" aria-hidden="true" />
            <span>Loading your chats...</span>
          </div>
        )}

        {activeMode !== "default" && (
          <div className="mode-banner">
            <span>
              Mode: <strong>{MODE_LABELS[activeMode] || activeMode}</strong>
            </span>
            <button
              type="button"
              className="mode-clear-btn"
              onClick={() => setActiveMode("default")}
            >
              Reset
            </button>
          </div>
        )}

        {error && <div className="error-message">{error}</div>}

        <MessageList
          conversations={conversations}
          isLoading={isLoading}
          messagesEndRef={messagesEndRef}
          onEditMessage={handleEditMessage}
          onCopyMessage={handleCopyMessage}
          onRegenerate={handleRegenerate}
          onStarterPrompt={handleStarterPrompt}
        />

        <ChatInput
          handleSendMessage={handleSendMessage}
          isLoading={isLoading || isInitializing}
          prefill={prefill}
          onStopGenerating={isLoading ? handleStopGenerating : undefined}
        />
      </div>

      {isAppsOpen && (
        <AppsModal
          onClose={() => setIsAppsOpen(false)}
          onSelectApp={handleSelectApp}
        />
      )}

      {isProjectsOpen && (
        <ProjectsModal
          projects={projects}
          chats={chats}
          currentChatId={currentChatId}
          onCreateProject={handleCreateProject}
          onDeleteProject={handleDeleteProject}
          onAssignChatToProject={handleAssignChatToProject}
          onSelectChat={handleSelectChat}
          onClose={() => setIsProjectsOpen(false)}
        />
      )}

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
