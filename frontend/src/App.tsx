import {
  AtSign,
  Bell,
  Check,
  Hash,
  Headphones,
  Inbox,
  LayoutPanelLeft,
  LogOut,
  MessageSquare,
  Mic2,
  MicOff,
  Palette,
  PanelLeftClose,
  Pin,
  Plus,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Upload,
  UserPlus,
  X
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ThemeProvider } from "./customization/ThemeProvider";
import { defaultTheme, themePresets, type ThemeTokens } from "./customization/themeTokens";
import { LayoutManager } from "./layout/LayoutManager";
import { defaultLayout, layoutPresets, type LayoutConfig } from "./layout/layoutPresets";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

type User = {
  id: string;
  email: string;
  username: string;
};

type Channel = {
  id: string;
  name: string;
  type: "TEXT" | "VOICE" | "ANNOUNCEMENT";
  unread?: number;
};

type Space = {
  id: string;
  name: string;
  slug: string;
  categories: Array<{
    id: string;
    name: string;
    channels: Channel[];
  }>;
  channels: Channel[];
};

type Message = {
  id: string;
  content: string;
  createdAt?: string;
  pinned?: boolean;
  author: {
    id: string;
    username: string;
  };
};

type AiDesign = {
  concept: string;
  rationale: string;
  theme: ThemeTokens;
  layout: LayoutConfig;
  surfaceCopy: {
    workspaceName: string;
    channelName: string;
    topic: string;
    emptyState: string;
    aiStatus: string;
  };
};

type View = "chat" | "friends" | "dms" | "inbox" | "pins" | "mentions" | "voice" | "moderation" | "settings" | "uploads";

type FriendRelation = {
  id: string;
  status: "PENDING" | "ACCEPTED" | "BLOCKED";
  user: User | null;
};

type Conversation = {
  id: string;
  type: "DM" | "GROUP";
  name?: string;
  participants: User[];
};

type SavedTheme = {
  id: string;
  name: string;
  tokens: {
    theme: ThemeTokens;
    layout: LayoutConfig;
    aiDesign: AiDesign | null;
    brief: string;
  };
};

type AppState = {
  theme: ThemeTokens;
  layout: LayoutConfig;
  aiDesign: AiDesign | null;
  view: View;
  activeSpaceId: string;
  activeChannelId: string;
  showCustomizer: boolean;
  brief: string;
};

const demoMessages: Message[] = [
  {
    id: "demo-1",
    author: { id: "system", username: "system" },
    content: "Create an account, make a space, pick a channel, then messages will persist through the backend."
  }
];

const viewTitles: Record<View, string> = {
  chat: "Channel",
  friends: "Friends",
  dms: "Direct messages",
  inbox: "Inbox",
  pins: "Pins",
  mentions: "Mentions",
  voice: "Voice",
  moderation: "Moderation",
  settings: "Settings",
  uploads: "Uploads"
};

function App() {
  const [theme, setTheme] = useState<ThemeTokens>(defaultTheme);
  const [layout, setLayout] = useState<LayoutConfig>(defaultLayout);
  const [aiDesign, setAiDesign] = useState<AiDesign | null>(null);
  const [brief, setBrief] = useState("Warp every visual surface into a sovereign AI command center: compact, strange, high contrast, legible, and nothing like a Discord clone.");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [savedThemes, setSavedThemes] = useState<SavedTheme[]>([]);
  const [themeName, setThemeName] = useState("");

  const [token, setToken] = useState(() => localStorage.getItem("opencomm-token") || "");
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("opencomm-user");
    return saved ? (JSON.parse(saved) as User) : null;
  });
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [authForm, setAuthForm] = useState({
    email: "riley@example.com",
    username: "riley",
    password: "password123"
  });
  const [authError, setAuthError] = useState("");

  const [spaces, setSpaces] = useState<Space[]>([]);
  const [activeSpaceId, setActiveSpaceId] = useState("");
  const [activeChannelId, setActiveChannelId] = useState("");
  const [messages, setMessages] = useState<Message[]>(demoMessages);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("Ready");
  const [view, setView] = useState<View>("chat");
  const [search, setSearch] = useState("");
  const [showCustomizer, setShowCustomizer] = useState(true);
  const [restoredState, setRestoredState] = useState(false);
  const [friendQuery, setFriendQuery] = useState("");
  const [friendSearchResults, setFriendSearchResults] = useState<User[]>([]);
  const [friends, setFriends] = useState<FriendRelation[]>([]);
  const [incomingFriends, setIncomingFriends] = useState<FriendRelation[]>([]);
  const [outgoingFriends, setOutgoingFriends] = useState<FriendRelation[]>([]);
  const [dmUsername, setDmUsername] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState("");
  const [settingsUsername, setSettingsUsername] = useState(user?.username || "");
  const [voiceJoined, setVoiceJoined] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceDeafened, setVoiceDeafened] = useState(false);

  const request = async <T,>(path: string, options: RequestInit = {}) => {
    const headers = new Headers(options.headers);
    headers.set("Content-Type", "application/json");

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(payload.message || "Request failed");
    }

    return payload as T;
  };

  const activeSpace = spaces.find((space) => space.id === activeSpaceId) || spaces[0];
  const allChannels = activeSpace
    ? [...activeSpace.channels, ...activeSpace.categories.flatMap((category) => category.channels)]
    : [];
  const activeChannel = allChannels.find((channel) => channel.id === activeChannelId) || allChannels[0];
  const activeConversation = conversations.find((conversation) => conversation.id === activeConversationId);
  const filteredMessages = messages.filter((message) =>
    message.content.toLowerCase().includes(search.toLowerCase())
  );

  const exportedTheme = useMemo(
    () =>
      JSON.stringify(
        {
          schema: "opencomm.theme.v1",
          concept: aiDesign?.concept,
          rationale: aiDesign?.rationale,
          theme,
          layout,
          surfaceCopy: aiDesign?.surfaceCopy
        },
        null,
        2
      ),
    [aiDesign, layout, theme]
  );

  const currentAppState = (): AppState => ({
    theme,
    layout,
    aiDesign,
    view,
    activeSpaceId,
    activeChannelId,
    showCustomizer,
    brief
  });

  const saveSession = (nextUser: User, nextToken: string) => {
    localStorage.setItem("opencomm-token", nextToken);
    localStorage.setItem("opencomm-user", JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setRestoredState(false);
  };

  const localStateKey = user ? `opencomm-state:${user.id}` : "";

  const applyAppState = (state: Partial<AppState>) => {
    if (state.theme) setTheme(state.theme);
    if (state.layout) setLayout(state.layout);
    if ("aiDesign" in state) setAiDesign(state.aiDesign || null);
    if (state.view) setView(state.view);
    if (state.activeSpaceId) setActiveSpaceId(state.activeSpaceId);
    if (state.activeChannelId) setActiveChannelId(state.activeChannelId);
    if (typeof state.showCustomizer === "boolean") setShowCustomizer(state.showCustomizer);
    if (state.brief) setBrief(state.brief);
  };

  const loadSpaces = async () => {
    if (!token) {
      return;
    }

    const payload = await request<{ spaces: Space[] }>("/spaces");
    setSpaces(payload.spaces);

    if (payload.spaces[0]) {
      setActiveSpaceId((current) => current || payload.spaces[0].id);
      const channels = [
        ...payload.spaces[0].channels,
        ...payload.spaces[0].categories.flatMap((category) => category.channels)
      ];
      setActiveChannelId((current) => current || channels[0]?.id || "");
    }
  };

  const loadMessages = async (channelId: string) => {
    if (!channelId || !token) {
      setMessages(demoMessages);
      return;
    }

    const payload = await request<{ messages: Message[] }>(`/chat/channels/${channelId}/messages`);
    setMessages(payload.messages.length ? payload.messages : demoMessages);
  };

  const loadFriends = async () => {
    if (!token) return;
    const payload = await request<{
      friends: FriendRelation[];
      incoming: FriendRelation[];
      outgoing: FriendRelation[];
    }>("/friends");
    setFriends(payload.friends || []);
    setIncomingFriends(payload.incoming || []);
    setOutgoingFriends(payload.outgoing || []);
  };

  const searchFriends = async () => {
    const query = friendQuery.trim();
    if (!query) {
      setFriendSearchResults([]);
      return;
    }
    const payload = await request<{ users: User[] }>(`/friends/search?q=${encodeURIComponent(query)}`);
    setFriendSearchResults(payload.users || []);
  };

  const sendFriendRequest = async (username: string) => {
    await request("/friends/requests", {
      method: "POST",
      body: JSON.stringify({ username })
    });
    setStatus(`Friend request sent to ${username}`);
    setFriendQuery("");
    setFriendSearchResults([]);
    await loadFriends();
  };

  const acceptFriendRequest = async (friendshipId: string) => {
    await request(`/friends/requests/${friendshipId}/accept`, { method: "POST" });
    setStatus("Friend request accepted");
    await loadFriends();
  };

  const removeFriendship = async (friendshipId: string) => {
    await request(`/friends/${friendshipId}`, { method: "DELETE" });
    setStatus("Friend removed");
    await loadFriends();
  };

  const loadConversations = async () => {
    if (!token) return;
    const payload = await request<{ conversations: Conversation[] }>("/chat/conversations");
    setConversations(payload.conversations || []);
  };

  const startDirectMessage = async (username: string) => {
    const payload = await request<{ conversation: Conversation }>("/chat/conversations/direct", {
      method: "POST",
      body: JSON.stringify({ username })
    });
    setConversations((current) => {
      const withoutDuplicate = current.filter((conversation) => conversation.id !== payload.conversation.id);
      return [payload.conversation, ...withoutDuplicate];
    });
    setActiveConversationId(payload.conversation.id);
    setView("dms");
    setDmUsername("");
    setStatus(`DM opened with ${username}`);
  };

  const loadConversationMessages = async (conversationId: string) => {
    if (!conversationId || !token) {
      return;
    }
    const payload = await request<{ messages: Message[] }>(`/chat/conversations/${conversationId}/messages`);
    setMessages(payload.messages.length ? payload.messages : demoMessages);
  };

  useEffect(() => {
    loadSpaces().catch((error) => setStatus(error.message));
    loadFriends().catch((error) => setStatus(error.message));
    loadConversations().catch((error) => setStatus(error.message));
  }, [token]);

  useEffect(() => {
    setSettingsUsername(user?.username || "");
  }, [user?.username]);

  useEffect(() => {
    if (!token || !user || restoredState) {
      return;
    }

    const restoreCustomization = async () => {
      const localState = localStorage.getItem(`opencomm-state:${user.id}`);

      if (localState) {
        applyAppState(JSON.parse(localState) as AppState);
      }

      const payload = await request<{
        themes: SavedTheme[];
        appState: AppState | null;
      }>("/customization/me");

      setSavedThemes(payload.themes || []);

      if (payload.appState) {
        applyAppState(payload.appState);
      }

      setRestoredState(true);
    };

    restoreCustomization().catch((error) => {
      setRestoredState(true);
      setStatus(error.message);
    });
  }, [token, user, restoredState]);

  useEffect(() => {
    if (!user || !localStateKey || !restoredState) {
      return;
    }

    const nextState = currentAppState();
    localStorage.setItem(localStateKey, JSON.stringify(nextState));

    const timeout = window.setTimeout(() => {
      request("/customization/app-state", {
        method: "PUT",
        body: JSON.stringify({ state: nextState })
      }).catch(() => {
        // Local storage remains the immediate account-scoped fallback.
      });
    }, 450);

    return () => window.clearTimeout(timeout);
  }, [theme, layout, aiDesign, view, activeSpaceId, activeChannelId, showCustomizer, brief, user, restoredState]);

  useEffect(() => {
    if (view === "dms" && activeConversationId) {
      loadConversationMessages(activeConversationId).catch((error) => setStatus(error.message));
      return;
    }
    loadMessages(activeChannelId).catch((error) => setStatus(error.message));
  }, [activeChannelId, activeConversationId, token, view]);

  const handleAuth = async () => {
    setAuthError("");

    try {
      const path = authMode === "register" ? "/auth/register" : "/auth/login";
      const body =
        authMode === "register"
          ? authForm
          : { email: authForm.email, password: authForm.password };
      const payload = await request<{ user: User; token: string }>(path, {
        method: "POST",
        body: JSON.stringify(body)
      });
      saveSession(payload.user, payload.token);
      setStatus(`Signed in as ${payload.user.username}`);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed");
    }
  };

  const createSpace = async () => {
    if (!user) {
      return;
    }

    const suffix = Math.random().toString(36).slice(2, 6);
    const payload = await request<{ space: Space }>("/spaces", {
      method: "POST",
      body: JSON.stringify({
        name: `${user.username}'s space`,
        slug: `${user.username.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${suffix}`
      })
    });
    setSpaces((current) => [payload.space, ...current]);
    setActiveSpaceId(payload.space.id);
    const firstChannel = payload.space.categories.flatMap((category) => category.channels)[0];
    setActiveChannelId(firstChannel?.id || "");
    setStatus("Space created");
  };

  const sendMessage = async () => {
    const content = draft.trim();

    if (!content || (view !== "dms" && !activeChannel)) {
      return;
    }

    if (!token) {
      setStatus("Sign in before sending messages");
      return;
    }

    if (view === "dms" && !activeConversationId) {
      setStatus("Open a direct message before sending");
      return;
    }

    const payload =
      view === "dms" && activeConversationId
        ? await request<{ message: Message }>(`/chat/conversations/${activeConversationId}/messages`, {
            method: "POST",
            body: JSON.stringify({ content })
          })
        : await request<{ message: Message }>("/chat/messages", {
            method: "POST",
            body: JSON.stringify({
              channelId: activeChannel.id,
              content
            })
          });
    setMessages((current) => [...current.filter((message) => !message.id.startsWith("demo-")), payload.message]);
    setDraft("");
  };

  const askAiDesigner = async () => {
    setAiBusy(true);
    setAiError("");

    try {
      const response = await fetch(`${API_URL}/customization/ai-design`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief })
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.message || "AI designer failed to fetch a design");
      }

      const nextDesign = payload.design as AiDesign;
      setAiDesign(nextDesign);
      setTheme(nextDesign.theme);
      setLayout(nextDesign.layout);
      setStatus("AI warped the visual system");
      setThemeName(nextDesign.theme.name);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "AI designer failed to fetch a design");
    } finally {
      setAiBusy(false);
    }
  };

  const logOut = () => {
    localStorage.removeItem("opencomm-token");
    localStorage.removeItem("opencomm-user");
    setToken("");
    setUser(null);
    setSpaces([]);
    setMessages(demoMessages);
    setFriends([]);
    setIncomingFriends([]);
    setOutgoingFriends([]);
    setConversations([]);
    setStatus("Signed out");
  };

  const saveSettings = async () => {
    const payload = await request<{ user: User }>("/auth/me", {
      method: "PATCH",
      body: JSON.stringify({ username: settingsUsername })
    });
    saveSession(payload.user, token);
    setStatus("Settings saved");
  };

  const saveCurrentTheme = async () => {
    const name = themeName.trim() || `${theme.name} ${new Date().toLocaleTimeString()}`;
    const tokens = {
      theme,
      layout,
      aiDesign,
      brief
    };

    const payload = await request<{ theme: SavedTheme }>("/customization/themes", {
      method: "POST",
      body: JSON.stringify({ name, tokens })
    });
    setSavedThemes((current) => [payload.theme, ...current]);
    setThemeName("");
    setStatus(`Saved theme: ${name}`);
  };

  const applySavedTheme = (savedTheme: SavedTheme) => {
    setTheme(savedTheme.tokens.theme);
    setLayout(savedTheme.tokens.layout);
    setAiDesign(savedTheme.tokens.aiDesign || null);
    setBrief(savedTheme.tokens.brief || brief);
    setThemeName(savedTheme.name);
    setStatus(`Applied theme: ${savedTheme.name}`);
  };

  if (!user) {
    return (
      <ThemeProvider theme={theme}>
        <div className="auth-shell">
          <section className="auth-panel">
            <Palette size={28} />
            <h1>Open Comm</h1>
            <p>Accounts and usernames are now real. Create a local account or sign in to continue.</p>
            <label>
              Email
              <input value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} />
            </label>
            {authMode === "register" ? (
              <label>
                Username
                <input value={authForm.username} onChange={(event) => setAuthForm({ ...authForm, username: event.target.value })} />
              </label>
            ) : null}
            <label>
              Password
              <input type="password" value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} />
            </label>
            <button className="ai-run-button" type="button" onClick={handleAuth}>
              <Sparkles size={16} />
              {authMode === "register" ? "Create account" : "Sign in"}
            </button>
            <button className="text-action" type="button" onClick={() => setAuthMode(authMode === "register" ? "login" : "register")}>
              {authMode === "register" ? "I already have an account" : "Create a new account"}
            </button>
            {authError ? <p className="ai-error">{authError}</p> : null}
          </section>
        </div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <LayoutManager layout={layout}>
        <div className="app-shell" data-density={layout.density} data-animation={theme.motion}>
          <aside className="server-rail" aria-label="Spaces">
            <button className="rail-action" title="Direct messages" type="button" onClick={() => setView("dms")}>
              <MessageSquare size={20} />
            </button>
            <div className="rail-separator" />
            {spaces.map((space) => (
              <button
                className={`space-button ${space.id === activeSpaceId ? "active" : ""}`}
                title={space.name}
                type="button"
                key={space.id}
                onClick={() => {
                  setActiveSpaceId(space.id);
                  setView("chat");
                }}
              >
                <span>{space.name.slice(0, 1).toUpperCase()}</span>
              </button>
            ))}
            <button className="rail-action" title="Create space" type="button" onClick={createSpace}>
              <Plus size={20} />
            </button>
          </aside>

          <aside className="channel-rail" aria-label="Channels">
            <header className="space-header">
              <div>
                <span>{activeSpace?.name || "No space yet"}</span>
                <strong>{aiDesign?.surfaceCopy.workspaceName || "Open Comm"}</strong>
              </div>
              <button title="Space settings" type="button" onClick={() => setView("settings")}>
                <Settings size={18} />
              </button>
            </header>

            <div className="search-box">
              <Search size={16} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search messages" />
            </div>

            <nav className="channel-list">
              {!spaces.length ? (
                <button className="channel-row action-row" type="button" onClick={createSpace}>
                  <Plus size={16} />
                  <span>Create your first space</span>
                </button>
              ) : null}
              {activeSpace?.categories.map((category) => (
                <section key={category.id}>
                  <h2>{category.name}</h2>
                  {category.channels.map((channel) => (
                    <button
                      className={`channel-row ${channel.id === activeChannelId && view === "chat" ? "active" : ""}`}
                      type="button"
                      key={channel.id}
                      onClick={() => {
                        setActiveChannelId(channel.id);
                        setView(channel.type === "VOICE" ? "voice" : "chat");
                      }}
                    >
                      {channel.type === "VOICE" ? <Mic2 size={16} /> : <Hash size={16} />}
                      <span>{channel.name}</span>
                    </button>
                  ))}
                </section>
              ))}
            </nav>

            <footer className="profile-strip">
              <span className="avatar">{user.username.charAt(0).toUpperCase()}</span>
              <div>
                <strong>{user.username}</strong>
                <span>{status}</span>
              </div>
              <button title="Sign out" type="button" onClick={logOut}>
                <LogOut size={16} />
              </button>
            </footer>
          </aside>

          <main className="chat-stage">
            <header className="channel-header">
              <div>
                {view === "chat" ? <Hash size={20} /> : <Sparkles size={20} />}
                <strong>{view === "chat" ? activeChannel?.name || aiDesign?.surfaceCopy.channelName || "general" : viewTitles[view]}</strong>
                <span>{aiDesign?.surfaceCopy.topic || "Every visual surface can be warped by AI."}</span>
              </div>
              <div className="header-actions">
                <button className={view === "inbox" ? "active" : ""} title="Inbox" type="button" onClick={() => setView("inbox")}>
                  <Inbox size={18} />
                </button>
                <button className={view === "friends" ? "active" : ""} title="Friends" type="button" onClick={() => setView("friends")}>
                  <UserPlus size={18} />
                </button>
                <button className={view === "dms" ? "active" : ""} title="Direct messages" type="button" onClick={() => setView("dms")}>
                  <MessageSquare size={18} />
                </button>
                <button className={view === "pins" ? "active" : ""} title="Pins" type="button" onClick={() => setView("pins")}>
                  <Pin size={18} />
                </button>
                <button className={view === "mentions" ? "active" : ""} title="Mentions" type="button" onClick={() => setView("mentions")}>
                  <AtSign size={18} />
                </button>
                <button className={view === "uploads" ? "active" : ""} title="Uploads" type="button" onClick={() => setView("uploads")}>
                  <Upload size={18} />
                </button>
                <button className={view === "moderation" ? "active" : ""} title="Moderation" type="button" onClick={() => setView("moderation")}>
                  <Shield size={18} />
                </button>
                <button title="Customizer" type="button" onClick={() => setShowCustomizer((current) => !current)}>
                  <Palette size={18} />
                </button>
              </div>
            </header>

            <section className="message-feed" aria-label="Workspace">
              {view === "chat" ? (
                <>
                  <div className="channel-intro">
                    <Hash size={28} />
                    <h1>{activeChannel?.name || aiDesign?.surfaceCopy.channelName || "general"}</h1>
                    <p>{aiDesign?.surfaceCopy.emptyState || "This channel is connected to the backend. Send a message to persist it."}</p>
                  </div>
                  {filteredMessages.map((message) => (
                    <article className="message-row" key={message.id}>
                      <span className="avatar">{message.author.username.charAt(0).toUpperCase()}</span>
                      <div>
                        <header>
                          <strong>{message.author.username}</strong>
                          <span>{message.createdAt ? new Date(message.createdAt).toLocaleTimeString() : "now"}</span>
                          {message.pinned ? <em>Pinned</em> : null}
                        </header>
                        <p>{message.content}</p>
                        <div className="reaction-row">
                          <button type="button" onClick={() => setStatus("Reaction controls are wired for UI state")}>spark</button>
                          <button type="button" onClick={() => setMessages((current) => current.map((item) => item.id === message.id ? { ...item, pinned: !item.pinned } : item))}>pin</button>
                        </div>
                      </div>
                    </article>
                  ))}
                </>
              ) : view === "friends" ? (
                <section className="utility-view">
                  <h1>Friends</h1>
                  <p>Search by username, send requests, accept incoming requests, and open direct messages.</p>
                  <div className="inline-form">
                    <input
                      value={friendQuery}
                      onChange={(event) => setFriendQuery(event.target.value)}
                      placeholder="Search username"
                    />
                    <button type="button" onClick={() => searchFriends().catch((error) => setStatus(error.message))}>
                      <Search size={16} />
                      Search
                    </button>
                  </div>
                  <div className="surface-list">
                    {friendSearchResults.map((result) => (
                      <article key={result.id}>
                        <span className="avatar">{result.username.charAt(0).toUpperCase()}</span>
                        <strong>{result.username}</strong>
                        <button type="button" onClick={() => sendFriendRequest(result.username).catch((error) => setStatus(error.message))}>
                          <UserPlus size={16} />
                          Add
                        </button>
                      </article>
                    ))}
                  </div>
                  <h2>Incoming</h2>
                  <div className="surface-list">
                    {incomingFriends.length ? incomingFriends.map((friendship) => (
                      <article key={friendship.id}>
                        <span className="avatar">{friendship.user?.username.charAt(0).toUpperCase() || "?"}</span>
                        <strong>{friendship.user?.username || "Unknown"}</strong>
                        <button type="button" onClick={() => acceptFriendRequest(friendship.id).catch((error) => setStatus(error.message))}>
                          <Check size={16} />
                          Accept
                        </button>
                      </article>
                    )) : <p>No incoming requests.</p>}
                  </div>
                  <h2>Friends</h2>
                  <div className="surface-list">
                    {friends.length ? friends.map((friendship) => (
                      <article key={friendship.id}>
                        <span className="avatar">{friendship.user?.username.charAt(0).toUpperCase() || "?"}</span>
                        <strong>{friendship.user?.username || "Unknown"}</strong>
                        <button type="button" onClick={() => friendship.user && startDirectMessage(friendship.user.username).catch((error) => setStatus(error.message))}>
                          <MessageSquare size={16} />
                          DM
                        </button>
                        <button type="button" onClick={() => removeFriendship(friendship.id).catch((error) => setStatus(error.message))}>
                          <X size={16} />
                        </button>
                      </article>
                    )) : <p>No friends yet.</p>}
                  </div>
                  <h2>Outgoing</h2>
                  <div className="surface-list">
                    {outgoingFriends.length ? outgoingFriends.map((friendship) => (
                      <article key={friendship.id}>
                        <span className="avatar">{friendship.user?.username.charAt(0).toUpperCase() || "?"}</span>
                        <strong>{friendship.user?.username || "Unknown"}</strong>
                        <span>Pending</span>
                      </article>
                    )) : <p>No pending requests.</p>}
                  </div>
                </section>
              ) : view === "dms" ? (
                <section className="utility-view dm-view">
                  <h1>Direct messages</h1>
                  <div className="inline-form">
                    <input
                      value={dmUsername}
                      onChange={(event) => setDmUsername(event.target.value)}
                      placeholder="Username to message"
                    />
                    <button type="button" onClick={() => startDirectMessage(dmUsername).catch((error) => setStatus(error.message))}>
                      <MessageSquare size={16} />
                      Open DM
                    </button>
                  </div>
                  <div className="dm-layout">
                    <nav className="surface-list">
                      {conversations.length ? conversations.map((conversation) => {
                        const other = conversation.participants.find((participant) => participant.id !== user.id);
                        return (
                          <button
                            key={conversation.id}
                            className={conversation.id === activeConversationId ? "active" : ""}
                            type="button"
                            onClick={() => {
                              setActiveConversationId(conversation.id);
                              setView("dms");
                            }}
                          >
                            {other?.username || conversation.name || "Conversation"}
                          </button>
                        );
                      }) : <p>No direct messages yet.</p>}
                    </nav>
                    <div>
                      <h2>{activeConversation ? activeConversation.participants.find((participant) => participant.id !== user.id)?.username || "Conversation" : "No DM selected"}</h2>
                      {filteredMessages.map((message) => (
                        <article className="message-row" key={message.id}>
                          <span className="avatar">{message.author.username.charAt(0).toUpperCase()}</span>
                          <div>
                            <header>
                              <strong>{message.author.username}</strong>
                              <span>{message.createdAt ? new Date(message.createdAt).toLocaleTimeString() : "now"}</span>
                            </header>
                            <p>{message.content}</p>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                </section>
              ) : view === "voice" ? (
                <section className="utility-view voice-console">
                  <h1>Voice</h1>
                  <p>{voiceJoined ? `Connected to ${activeChannel?.name || "voice"}` : "Join the selected voice channel and control local voice state."}</p>
                  <div className="voice-controls">
                    <button className="ai-run-button" type="button" onClick={() => setVoiceJoined((current) => !current)}>
                      {voiceJoined ? <X size={16} /> : <Headphones size={16} />}
                      {voiceJoined ? "Leave Voice" : "Join Voice"}
                    </button>
                    <button type="button" onClick={() => setVoiceMuted((current) => !current)}>
                      {voiceMuted ? <MicOff size={16} /> : <Mic2 size={16} />}
                      {voiceMuted ? "Unmute" : "Mute"}
                    </button>
                    <button type="button" onClick={() => setVoiceDeafened((current) => !current)}>
                      <Headphones size={16} />
                      {voiceDeafened ? "Undeafen" : "Deafen"}
                    </button>
                  </div>
                </section>
              ) : view === "settings" ? (
                <section className="utility-view">
                  <h1>Settings</h1>
                  <p>Update account identity and app controls. Saved state is scoped to this account.</p>
                  <label>
                    Username
                    <input value={settingsUsername} onChange={(event) => setSettingsUsername(event.target.value)} />
                  </label>
                  <button className="ai-run-button" type="button" onClick={() => saveSettings().catch((error) => setStatus(error.message))}>
                    <Check size={16} />
                    Save Settings
                  </button>
                </section>
              ) : (
                <section className="utility-view">
                  <h1>{viewTitles[view]}</h1>
                  <p>
                    {`${viewTitles[view]} is now an actual tab surface. The AI theme affects it through the same tokens and layout rules.`}
                  </p>
                  <button className="ai-run-button" type="button" onClick={() => setStatus(`${viewTitles[view]} action triggered`)}>
                    <Sparkles size={16} />
                    Run {viewTitles[view]} action
                  </button>
                </section>
              )}
            </section>

            <footer className="composer">
              <button title="Attach file" type="button" onClick={() => setView("uploads")}>
                <Plus size={18} />
              </button>
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage().catch((error) => setStatus(error.message));
                  }
                }}
                placeholder={view === "chat" ? `Message #${activeChannel?.name || "general"}` : `Write a note for ${viewTitles[view]}`}
                rows={1}
              />
              <button className="send-button" title="Send message" type="button" onClick={() => sendMessage().catch((error) => setStatus(error.message))}>
                <Send size={18} />
              </button>
            </footer>
          </main>

          {showCustomizer ? (
            <aside className="customizer" aria-label="Customization">
              <header>
                <Palette size={20} />
                <div>
                  <strong>AI Design Director</strong>
                  <span>{aiDesign?.surfaceCopy.aiStatus || "Can warp every visual surface"}</span>
                </div>
              </header>

              <section className="ai-director-panel">
                <h2>Design brief</h2>
                <textarea value={brief} onChange={(event) => setBrief(event.target.value)} rows={5} />
                <button className="ai-run-button" onClick={askAiDesigner} disabled={aiBusy} type="button">
                  <Sparkles size={16} />
                  {aiBusy ? "Redesigning" : "Let AI Warp Everything"}
                </button>
                {aiError ? <p className="ai-error">{aiError}</p> : null}
                {aiDesign ? (
                  <div className="ai-rationale">
                    <strong>{aiDesign.concept}</strong>
                    <p>{aiDesign.rationale}</p>
                  </div>
                ) : null}
              </section>

              <section className="ai-director-panel">
                <h2>Saved themes</h2>
                <input
                  value={themeName}
                  onChange={(event) => setThemeName(event.target.value)}
                  placeholder="Theme name"
                />
                <button className="ai-run-button" type="button" onClick={() => saveCurrentTheme().catch((error) => setStatus(error.message))}>
                  <Sparkles size={16} />
                  Save Current Theme
                </button>
                <div className="saved-theme-list">
                  {savedThemes.length ? (
                    savedThemes.map((savedTheme) => (
                      <button key={savedTheme.id} type="button" onClick={() => applySavedTheme(savedTheme)}>
                        {savedTheme.name}
                      </button>
                    ))
                  ) : (
                    <p>No saved themes yet.</p>
                  )}
                </div>
              </section>

              <section>
                <h2>Theme presets</h2>
                <div className="segmented">
                  {themePresets.map((preset) => (
                    <button className={preset.name === theme.name ? "active" : ""} onClick={() => setTheme(preset)} type="button" key={preset.name}>
                      {preset.name}
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h2>Layout presets</h2>
                <div className="segmented">
                  {layoutPresets.map((preset) => (
                    <button className={preset.name === layout.name ? "active" : ""} onClick={() => setLayout(preset)} type="button" key={preset.name}>
                      {preset.name}
                    </button>
                  ))}
                </div>
              </section>

              <section className="control-grid">
                <label>
                  Density
                  <input
                    min="0"
                    max="2"
                    step="1"
                    type="range"
                    value={layout.density === "compact" ? 0 : layout.density === "comfortable" ? 1 : 2}
                    onChange={(event) => {
                      const density = ["compact", "comfortable", "spacious"][Number(event.target.value)] as LayoutConfig["density"];
                      setLayout((current) => ({ ...current, density }));
                    }}
                  />
                </label>
                <label>
                  Animation
                  <input
                    min="0"
                    max="2"
                    step="1"
                    type="range"
                    value={theme.motion === "reduced" ? 0 : theme.motion === "standard" ? 1 : 2}
                    onChange={(event) => {
                      const motion = ["reduced", "standard", "expressive"][Number(event.target.value)] as ThemeTokens["motion"];
                      setTheme((current) => ({ ...current, motion }));
                    }}
                  />
                </label>
              </section>

              <section className="toggle-stack">
                <button onClick={() => setLayout((current) => ({ ...current, channelRail: current.channelRail === "left" ? "right" : "left" }))} type="button">
                  <PanelLeftClose size={16} />
                  Channel side
                </button>
                <button onClick={() => setLayout((current) => ({ ...current, customizer: current.customizer === "right" ? "left" : "right" }))} type="button">
                  <LayoutPanelLeft size={16} />
                  Customizer side
                </button>
                <button onClick={() => setLayout((current) => ({ ...current, serverRail: current.serverRail === "left" ? "top" : "left" }))} type="button">
                  <Bell size={16} />
                  Space rail
                </button>
              </section>

              <section>
                <h2>Export</h2>
                <textarea readOnly rows={8} value={exportedTheme} />
              </section>
            </aside>
          ) : null}
        </div>
      </LayoutManager>
    </ThemeProvider>
  );
}

export default App;
