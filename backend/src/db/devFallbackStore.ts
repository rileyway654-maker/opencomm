import crypto from "node:crypto";

type FallbackUser = {
  id: string;
  email: string;
  username: string;
  passwordHash: string;
};

type FallbackChannel = {
  id: string;
  name: string;
  type: "TEXT" | "VOICE" | "ANNOUNCEMENT";
  position: number;
};

type FallbackSpace = {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  categories: Array<{
    id: string;
    name: string;
    position: number;
    channels: FallbackChannel[];
  }>;
  channels: FallbackChannel[];
};

type FallbackMessage = {
  id: string;
  channelId?: string;
  conversationId?: string;
  authorId: string;
  content: string;
  createdAt: string;
};

type FallbackConversation = {
  id: string;
  type: "DM" | "GROUP";
  name?: string;
  createdAt: string;
  participants: string[];
};

type FallbackFriendship = {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: "PENDING" | "ACCEPTED" | "BLOCKED";
  createdAt: string;
  updatedAt: string;
};

const users = new Map<string, FallbackUser>();
const spaces = new Map<string, FallbackSpace>();
const messages = new Map<string, FallbackMessage[]>();
const conversations = new Map<string, FallbackConversation>();
const conversationMessages = new Map<string, FallbackMessage[]>();
const memberships = new Map<string, Set<string>>();
const friendships = new Map<string, FallbackFriendship>();
const themes = new Map<string, Array<{ id: string; name: string; tokens: unknown; createdAt: string; updatedAt: string }>>();
const layouts = new Map<string, Array<{ id: string; name: string; config: unknown; createdAt: string; updatedAt: string }>>();
const appStates = new Map<string, unknown>();

export const isDatabaseUnavailable = (error: unknown) => {
  const text = error instanceof Error ? error.message : String(error);

  return (
    text.includes("Can't reach database server") ||
    text.includes("Environment variable not found: DATABASE_URL") ||
    text.includes("P1001")
  );
};

const publicUser = (user: FallbackUser) => ({
  id: user.id,
  email: user.email,
  username: user.username
});

const publicFriendship = (friendship: FallbackFriendship, currentUserId: string) => {
  const otherUserId =
    friendship.requesterId === currentUserId ? friendship.addresseeId : friendship.requesterId;
  const otherUser = users.get(otherUserId);

  return {
    ...friendship,
    user: otherUser ? publicUser(otherUser) : null
  };
};

const withAuthor = (message: FallbackMessage) => {
  const author = users.get(message.authorId);

  return {
    ...message,
    author: {
      id: author?.id || message.authorId,
      username: author?.username || "unknown"
    },
    attachments: [],
    reactions: []
  };
};

export const devFallbackStore = {
  createUser(input: { email: string; username: string; passwordHash: string }) {
    const email = input.email.toLowerCase();
    const username = input.username;

    if (Array.from(users.values()).some((user) => user.email === email || user.username === username)) {
      throw new Error("Email or username already exists in the dev fallback store.");
    }

    const user: FallbackUser = {
      id: crypto.randomUUID(),
      email,
      username,
      passwordHash: input.passwordHash
    };

    users.set(user.id, user);
    return publicUser(user);
  },

  findUserByEmail(email: string) {
    return Array.from(users.values()).find((user) => user.email === email.toLowerCase()) || null;
  },

  publicUser,

  updateUser(input: { userId: string; username: string }) {
    const user = users.get(input.userId);

    if (!user) {
      throw new Error("User not found.");
    }

    if (Array.from(users.values()).some((item) => item.id !== input.userId && item.username === input.username)) {
      throw new Error("Username already exists.");
    }

    user.username = input.username;
    users.set(user.id, user);

    return publicUser(user);
  },

  searchUsers(query: string, currentUserId: string) {
    const normalized = query.trim().toLowerCase();

    if (!normalized) {
      return [];
    }

    return Array.from(users.values())
      .filter((user) => user.id !== currentUserId)
      .filter(
        (user) =>
          user.username.toLowerCase().includes(normalized) ||
          user.email.toLowerCase().includes(normalized)
      )
      .slice(0, 12)
      .map(publicUser);
  },

  listFriendships(userId: string) {
    const visible = Array.from(friendships.values()).filter(
      (friendship) => friendship.requesterId === userId || friendship.addresseeId === userId
    );

    return {
      friends: visible
        .filter((friendship) => friendship.status === "ACCEPTED")
        .map((friendship) => publicFriendship(friendship, userId)),
      incoming: visible
        .filter((friendship) => friendship.status === "PENDING" && friendship.addresseeId === userId)
        .map((friendship) => publicFriendship(friendship, userId)),
      outgoing: visible
        .filter((friendship) => friendship.status === "PENDING" && friendship.requesterId === userId)
        .map((friendship) => publicFriendship(friendship, userId))
    };
  },

  createFriendRequest(input: { requesterId: string; addresseeUsername: string }) {
    const addressee = Array.from(users.values()).find(
      (user) => user.username.toLowerCase() === input.addresseeUsername.toLowerCase()
    );

    if (!addressee) {
      throw new Error("User not found.");
    }

    if (addressee.id === input.requesterId) {
      throw new Error("You cannot add yourself.");
    }

    const existing = Array.from(friendships.values()).find(
      (friendship) =>
        (friendship.requesterId === input.requesterId && friendship.addresseeId === addressee.id) ||
        (friendship.requesterId === addressee.id && friendship.addresseeId === input.requesterId)
    );

    if (existing) {
      return publicFriendship(existing, input.requesterId);
    }

    const now = new Date().toISOString();
    const friendship: FallbackFriendship = {
      id: crypto.randomUUID(),
      requesterId: input.requesterId,
      addresseeId: addressee.id,
      status: "PENDING",
      createdAt: now,
      updatedAt: now
    };

    friendships.set(friendship.id, friendship);
    return publicFriendship(friendship, input.requesterId);
  },

  acceptFriendRequest(input: { friendshipId: string; userId: string }) {
    const friendship = friendships.get(input.friendshipId);

    if (!friendship || friendship.addresseeId !== input.userId) {
      throw new Error("Friend request not found.");
    }

    friendship.status = "ACCEPTED";
    friendship.updatedAt = new Date().toISOString();
    friendships.set(friendship.id, friendship);

    return publicFriendship(friendship, input.userId);
  },

  removeFriendship(input: { friendshipId: string; userId: string }) {
    const friendship = friendships.get(input.friendshipId);

    if (!friendship || (friendship.requesterId !== input.userId && friendship.addresseeId !== input.userId)) {
      throw new Error("Friendship not found.");
    }

    friendships.delete(input.friendshipId);
  },

  listSpacesForUser(userId: string) {
    const memberSpaceIds = memberships.get(userId) || new Set<string>();
    return Array.from(memberSpaceIds)
      .map((spaceId) => spaces.get(spaceId))
      .filter(Boolean);
  },

  createSpace(input: { ownerId: string; name: string; slug: string }) {
    const generalChannel: FallbackChannel = {
      id: crypto.randomUUID(),
      name: "general",
      type: "TEXT",
      position: 0
    };
    const voiceChannel: FallbackChannel = {
      id: crypto.randomUUID(),
      name: "voice",
      type: "VOICE",
      position: 1
    };
    const space: FallbackSpace = {
      id: crypto.randomUUID(),
      ownerId: input.ownerId,
      name: input.name,
      slug: input.slug,
      categories: [
        {
          id: crypto.randomUUID(),
          name: "General",
          position: 0,
          channels: [generalChannel, voiceChannel]
        }
      ],
      channels: []
    };

    spaces.set(space.id, space);
    memberships.set(input.ownerId, new Set([...(memberships.get(input.ownerId) || []), space.id]));
    messages.set(generalChannel.id, []);

    return space;
  },

  listMessages(channelId: string) {
    return (messages.get(channelId) || []).map(withAuthor);
  },

  createMessage(input: { channelId: string; authorId: string; content: string }) {
    const message: FallbackMessage = {
      id: crypto.randomUUID(),
      channelId: input.channelId,
      authorId: input.authorId,
      content: input.content,
      createdAt: new Date().toISOString()
    };
    const channelMessages = messages.get(input.channelId) || [];
    channelMessages.push(message);
    messages.set(input.channelId, channelMessages);

    return withAuthor(message);
  },

  listConversations(userId: string) {
    return Array.from(conversations.values())
      .filter((conversation) => conversation.participants.includes(userId))
      .map((conversation) => ({
        id: conversation.id,
        type: conversation.type,
        name: conversation.name,
        createdAt: conversation.createdAt,
        participants: conversation.participants
          .map((participantId) => users.get(participantId))
          .filter(Boolean)
          .map((user) => publicUser(user!))
      }));
  },

  createDirectConversation(input: { userId: string; username: string }) {
    const otherUser = Array.from(users.values()).find(
      (user) => user.username.toLowerCase() === input.username.toLowerCase()
    );

    if (!otherUser) {
      throw new Error("User not found.");
    }

    if (otherUser.id === input.userId) {
      throw new Error("You cannot message yourself.");
    }

    const existing = Array.from(conversations.values()).find(
      (conversation) =>
        conversation.type === "DM" &&
        conversation.participants.includes(input.userId) &&
        conversation.participants.includes(otherUser.id)
    );

    if (existing) {
      return {
        ...existing,
        participants: existing.participants.map((id) => publicUser(users.get(id)!))
      };
    }

    const conversation: FallbackConversation = {
      id: crypto.randomUUID(),
      type: "DM",
      createdAt: new Date().toISOString(),
      participants: [input.userId, otherUser.id]
    };
    conversations.set(conversation.id, conversation);
    conversationMessages.set(conversation.id, []);

    return {
      ...conversation,
      participants: conversation.participants.map((id) => publicUser(users.get(id)!))
    };
  },

  listConversationMessages(conversationId: string) {
    return (conversationMessages.get(conversationId) || []).map(withAuthor);
  },

  createConversationMessage(input: { conversationId: string; authorId: string; content: string }) {
    const conversation = conversations.get(input.conversationId);

    if (!conversation || !conversation.participants.includes(input.authorId)) {
      throw new Error("Conversation not found.");
    }

    const message: FallbackMessage = {
      id: crypto.randomUUID(),
      conversationId: input.conversationId,
      authorId: input.authorId,
      content: input.content,
      createdAt: new Date().toISOString()
    };
    const current = conversationMessages.get(input.conversationId) || [];
    current.push(message);
    conversationMessages.set(input.conversationId, current);

    return withAuthor(message);
  },

  listCustomization(userId: string) {
    return {
      themes: themes.get(userId) || [],
      layouts: layouts.get(userId) || [],
      appState: appStates.get(userId) || null
    };
  },

  createTheme(input: { userId: string; name: string; tokens: unknown }) {
    const now = new Date().toISOString();
    const theme = {
      id: crypto.randomUUID(),
      name: input.name,
      tokens: input.tokens,
      createdAt: now,
      updatedAt: now
    };
    themes.set(input.userId, [theme, ...(themes.get(input.userId) || [])]);

    return theme;
  },

  createLayout(input: { userId: string; name: string; config: unknown }) {
    const now = new Date().toISOString();
    const layout = {
      id: crypto.randomUUID(),
      name: input.name,
      config: input.config,
      createdAt: now,
      updatedAt: now
    };
    layouts.set(input.userId, [layout, ...(layouts.get(input.userId) || [])]);

    return layout;
  },

  saveAppState(userId: string, state: unknown) {
    appStates.set(userId, state);
    return state;
  }
};
