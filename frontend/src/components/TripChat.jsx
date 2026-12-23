import { Lock, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, getStoredUser } from "../services/api";
import { acquireSocket, releaseSocket } from "../services/socket";

function TripChat({ tripId, canChat }) {
  const user = getStoredUser();
  const currentUserId = user?._id;
  const scrollContainerRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingEmitRef = useRef(0);
  const remoteTypingTimersRef = useRef(new Map());

  const [mode, setMode] = useState("group"); // "group" | "dm"
  const [chatMembers, setChatMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState("");

  const [messages, setMessages] = useState([]);
  const [dmMessages, setDmMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [onlineMembers, setOnlineMembers] = useState([]);
  const [typingUsers, setTypingUsers] = useState({});
  const [dmTypingUsers, setDmTypingUsers] = useState({});
  const [shareStatus, setShareStatus] = useState("");
  const [status, setStatus] = useState({
    loading: true,
    dmLoading: false,
    sending: false,
    error: "",
    connected: false,
  });

  const onlineIdSet = useMemo(
    () => new Set(onlineMembers.map((m) => m._id?.toString())),
    [onlineMembers]
  );

  const totalUnreadDm = useMemo(
    () => chatMembers.reduce((sum, m) => sum + (m.unreadCount || 0), 0),
    [chatMembers]
  );

  const activeMember = useMemo(
    () => chatMembers.find((m) => m._id?.toString() === selectedMemberId) || null,
    [chatMembers, selectedMemberId]
  );

  const refreshMembers = useCallback(async () => {
    if (!canChat || !tripId) return [];
    try {
      const data = await api.getChatMembers(tripId);
      const list = Array.isArray(data?.members) ? data.members : [];
      setChatMembers(list);
      return list;
    } catch {
      return [];
    }
  }, [canChat, tripId]);

  useEffect(() => {
    let isActive = true;
    setMessages([]);
    setDmMessages([]);
    setOnlineMembers([]);
    setTypingUsers({});
    setDmTypingUsers({});
    setSelectedMemberId("");
    setMode("group");
    setStatus((current) => ({ ...current, loading: Boolean(canChat), error: "" }));

    async function loadInitial() {
      if (!canChat) {
        if (isActive) {
          setStatus((current) => ({ ...current, loading: false }));
        }
        return;
      }

      try {
        const [data, membersList] = await Promise.all([
          api.getMessages(tripId),
          refreshMembers(),
        ]);
        if (!isActive) return;
        setMessages(data.messages || []);
        if (membersList.length) {
          setSelectedMemberId(membersList[0]._id.toString());
        }
        api.markMessagesRead(tripId).catch(() => {});
        setStatus((current) => ({ ...current, loading: false }));
      } catch (error) {
        if (!isActive) return;
        setStatus((current) => ({
          ...current,
          loading: false,
          error: error.message,
        }));
      }
    }

    loadInitial();
    return () => {
      isActive = false;
    };
  }, [canChat, tripId, refreshMembers]);

  useEffect(() => {
    if (!canChat || mode !== "dm" || !selectedMemberId) {
      return undefined;
    }

    let isActive = true;
    setDmMessages([]);
    setDmTypingUsers({});
    setStatus((current) => ({ ...current, dmLoading: true, error: "" }));

    async function loadDm() {
      try {
        const data = await api.getDirectMessages(tripId, selectedMemberId);
        if (!isActive) return;
        setDmMessages(data.messages || []);
        api.markDirectMessagesRead(tripId, selectedMemberId).catch(() => {});
        setChatMembers((prev) =>
          prev.map((m) =>
            m._id?.toString() === selectedMemberId ? { ...m, unreadCount: 0 } : m
          )
        );
        setStatus((current) => ({ ...current, dmLoading: false }));
      } catch (error) {
        if (!isActive) return;
        setStatus((current) => ({ ...current, dmLoading: false, error: error.message }));
      }
    }

    loadDm();
    return () => {
      isActive = false;
    };
  }, [canChat, mode, tripId, selectedMemberId]);

  useEffect(() => {
    if (!canChat) {
      return undefined;
    }

    const socket = acquireSocket();
    if (!socket) {
      return undefined;
    }

    socketRef.current = socket;
    const remoteTimers = remoteTypingTimersRef.current;

    const joinRoom = () => {
      setStatus((current) => ({ ...current, connected: true, error: "" }));
      socket.emit("join-trip", { tripId });
    };

    const handleConnectError = (error) => {
      setStatus((current) => ({
        ...current,
        connected: false,
        error: error.message,
      }));
    };

    const handleDisconnect = () => {
      setStatus((current) => ({ ...current, connected: false }));
    };

    const handleReceiveMessage = (message) => {
      if (!message || message.recipient) return;
      if (message.tripId && message.tripId.toString() !== tripId.toString()) return;

      setMessages((current) => {
        if (message._id && current.some((item) => item._id === message._id)) {
          return current;
        }
        return [...current, message];
      });

      const senderId = message.sender?._id || message.sender;
      if (senderId && senderId !== currentUserId) {
        api.markMessagesRead(tripId).catch(() => {});
        setTypingUsers((current) => {
          if (!current[senderId]) return current;
          const next = { ...current };
          delete next[senderId];
          return next;
        });
      }
    };

    const handleReceiveDm = (message) => {
      if (!message?.recipient) return;
      if (message.tripId && message.tripId.toString() !== tripId.toString()) return;

      setDmMessages((current) => {
        if (message._id && current.some((item) => item._id === message._id)) {
          return current;
        }
        return [...current, message];
      });

      const senderId = message.sender?._id || message.sender;
      if (senderId && senderId !== currentUserId) {
        api.markDirectMessagesRead(tripId, senderId).catch(() => {});
        setDmTypingUsers((current) => {
          if (!current[senderId]) return current;
          const next = { ...current };
          delete next[senderId];
          return next;
        });
      }
    };

    const handleDmNotify = (payload) => {
      if (!payload?.fromUserId) return;
      if (payload.tripId && payload.tripId.toString() !== tripId.toString()) return;
      setChatMembers((prev) =>
        prev.map((m) =>
          m._id?.toString() === payload.fromUserId.toString()
            ? { ...m, unreadCount: (m.unreadCount || 0) + 1 }
            : m
        )
      );
    };

    const handlePresence = (members) => {
      setOnlineMembers(Array.isArray(members) ? members : []);
    };

    const makeTypingHandler = (setter, keyPrefix) => (payload) => {
      if (!payload?.userId || payload.userId === currentUserId) return;
      if (payload.tripId && payload.tripId.toString() !== tripId.toString()) return;

      setter((current) => ({
        ...current,
        [payload.userId]: payload.name || "Someone",
      }));

      const timerKey = `${keyPrefix}:${payload.userId}`;
      const existingTimer = remoteTimers.get(timerKey);
      if (existingTimer) window.clearTimeout(existingTimer);

      const timer = window.setTimeout(() => {
        setter((current) => {
          if (!current[payload.userId]) return current;
          const next = { ...current };
          delete next[payload.userId];
          return next;
        });
        remoteTimers.delete(timerKey);
      }, 4000);
      remoteTimers.set(timerKey, timer);
    };

    const makeStopTypingHandler = (setter, keyPrefix) => (payload) => {
      if (!payload?.userId) return;
      if (payload.tripId && payload.tripId.toString() !== tripId.toString()) return;

      const timerKey = `${keyPrefix}:${payload.userId}`;
      const existingTimer = remoteTimers.get(timerKey);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        remoteTimers.delete(timerKey);
      }

      setter((current) => {
        if (!current[payload.userId]) return current;
        const next = { ...current };
        delete next[payload.userId];
        return next;
      });
    };

    const handleUserTyping = makeTypingHandler(setTypingUsers, "group");
    const handleUserStopTyping = makeStopTypingHandler(setTypingUsers, "group");
    const handleDmTyping = makeTypingHandler(setDmTypingUsers, "dm");
    const handleDmStopTyping = makeStopTypingHandler(setDmTypingUsers, "dm");

    const handleErrorMessage = (message) => {
      setStatus((current) => ({ ...current, error: message, sending: false }));
    };

    socket.on("connect", joinRoom);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("receive-message", handleReceiveMessage);
    socket.on("receive-dm", handleReceiveDm);
    socket.on("dm:notify", handleDmNotify);
    socket.on("trip-presence", handlePresence);
    socket.on("user-typing", handleUserTyping);
    socket.on("user-stop-typing", handleUserStopTyping);
    socket.on("user-dm-typing", handleDmTyping);
    socket.on("user-dm-stop-typing", handleDmStopTyping);
    socket.on("error-message", handleErrorMessage);

    if (socket.connected) {
      joinRoom();
    }

    return () => {
      if (typingTimeoutRef.current) {
        window.clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      remoteTimers.forEach((timer) => window.clearTimeout(timer));
      remoteTimers.clear();

      socket.emit("stop-typing", { tripId });
      socket.emit("leave-trip", { tripId });
      socket.off("connect", joinRoom);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("receive-message", handleReceiveMessage);
      socket.off("receive-dm", handleReceiveDm);
      socket.off("dm:notify", handleDmNotify);
      socket.off("trip-presence", handlePresence);
      socket.off("user-typing", handleUserTyping);
      socket.off("user-stop-typing", handleUserStopTyping);
      socket.off("user-dm-typing", handleDmTyping);
      socket.off("user-dm-stop-typing", handleDmStopTyping);
      socket.off("error-message", handleErrorMessage);
      releaseSocket();
      socketRef.current = null;
    };
  }, [canChat, tripId, currentUserId]);

  useEffect(() => {
    if (!canChat || mode !== "dm" || !selectedMemberId || !socketRef.current) {
      return undefined;
    }

    const socket = socketRef.current;
    const joinDm = () => {
      socket.emit("join-dm", { tripId, targetUserId: selectedMemberId });
    };

    if (socket.connected) {
      joinDm();
    }
    socket.on("connect", joinDm);

    return () => {
      socket.off("connect", joinDm);
      socket.emit("dm-stop-typing", { tripId, targetUserId: selectedMemberId });
      socket.emit("leave-dm", { tripId, targetUserId: selectedMemberId });
    };
  }, [canChat, mode, tripId, selectedMemberId]);

  const displayedMessages = mode === "dm" ? dmMessages : messages;

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [displayedMessages, mode]);

  function emitStopTyping() {
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    lastTypingEmitRef.current = 0;
    if (!socketRef.current?.connected) return;

    if (mode === "dm" && selectedMemberId) {
      socketRef.current.emit("dm-stop-typing", { tripId, targetUserId: selectedMemberId });
    } else {
      socketRef.current.emit("stop-typing", { tripId });
    }
  }

  function handleInputChange(event) {
    const value = event.target.value;
    setMessageText(value);

    if (!socketRef.current?.connected) return;
    if (mode === "dm" && !selectedMemberId) return;

    if (!value.trim()) {
      emitStopTyping();
      return;
    }

    const now = Date.now();
    if (now - lastTypingEmitRef.current > 1500) {
      if (mode === "dm") {
        socketRef.current.emit("dm-typing", { tripId, targetUserId: selectedMemberId });
      } else {
        socketRef.current.emit("typing", { tripId });
      }
      lastTypingEmitRef.current = now;
    }

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = window.setTimeout(() => {
      emitStopTyping();
    }, 2000);
  }

  async function handleShareTrip() {
    const shareUrl = `${window.location.origin}/trips/${tripId}`;
    const shareData = {
      title: "Join my TripSync trip",
      text: "Join our trip on TripSync.",
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setShareStatus("Trip link copied.");
      } else {
        window.prompt("Copy this trip link", shareUrl);
      }
    } catch (error) {
      if (error?.name !== "AbortError") {
        setShareStatus("Could not share the trip link.");
      }
    }
  }

  function handleSend(event) {
    event.preventDefault();
    const content = messageText.trim();

    if (!content || !socketRef.current?.connected) {
      return;
    }
    if (mode === "dm" && !selectedMemberId) {
      return;
    }

    emitStopTyping();
    setStatus((current) => ({ ...current, sending: true, error: "" }));

    const handleAck = (response) => {
      if (response?.ok) {
        setMessageText("");
        setStatus((current) => ({ ...current, sending: false }));
      } else {
        setStatus((current) => ({
          ...current,
          sending: false,
          error: response?.error || "Could not send message",
        }));
      }
    };

    if (mode === "dm") {
      socketRef.current.emit(
        "send-dm",
        {
          tripId,
          targetUserId: selectedMemberId,
          content,
          type: "text",
        },
        handleAck
      );
    } else {
      socketRef.current.emit(
        "send-message",
        {
          tripId,
          content,
          type: "text",
        },
        handleAck
      );
    }
  }

  function switchToPrivateMode() {
    emitStopTyping();
    setMode("dm");
    refreshMembers().then((list) => {
      if (!selectedMemberId && list.length) {
        setSelectedMemberId(list[0]._id.toString());
      }
    });
  }

  const activeTypingMap = mode === "dm" ? dmTypingUsers : typingUsers;
  const typingNames = Object.values(activeTypingMap);
  const typingLabel =
    typingNames.length === 1
      ? `${typingNames[0]} is typing...`
      : typingNames.length === 2
        ? `${typingNames[0]} and ${typingNames[1]} are typing...`
        : typingNames.length > 2
          ? "Several travelers are typing..."
          : "";

  if (!canChat) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-black text-slate-950">Trip chat</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Chat unlocks once the trip admin accepts your join request.
        </p>
      </div>
    );
  }

  const isLoadingList = mode === "dm" ? status.dmLoading : status.loading;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-950">Trip chat</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            {status.connected
              ? `${onlineMembers.length} online`
              : "Connecting socket..."}
          </p>
          {onlineMembers.length > 0 && mode === "group" && (
            <p className="mt-1 text-xs font-bold text-slate-400">
              {onlineMembers
                .map((member) =>
                  member._id === currentUserId ? "You" : member.name || "Traveler"
                )
                .join(", ")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleShareTrip}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
          >
            Share trip
          </button>
          <span
            className={`h-3 w-3 rounded-full ${
              status.connected ? "bg-emerald-500" : "bg-amber-400"
            }`}
          />
        </div>
      </div>

      {/* Mode Switcher: Group Chat vs Private 1-on-1 DMs */}
      <div className="mt-4 flex gap-2 rounded-2xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => {
            emitStopTyping();
            setMode("group");
          }}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-black transition ${
            mode === "group"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-950"
          }`}
        >
          <Users size={14} />
          Group chat
        </button>
        <button
          type="button"
          onClick={switchToPrivateMode}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-black transition ${
            mode === "dm"
              ? "bg-slate-950 text-white shadow-sm"
              : "text-slate-600 hover:text-slate-950"
          }`}
        >
          <Lock size={14} />
          Private chat
          {totalUnreadDm > 0 && (
            <span className="rounded-full bg-cyan-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
              {totalUnreadDm}
            </span>
          )}
        </button>
      </div>

      {mode === "dm" && (
        <div className="mt-3">
          {chatMembers.length ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {chatMembers.map((member) => {
                const memberId = member._id.toString();
                const isSelected = memberId === selectedMemberId;
                const isOnline = onlineIdSet.has(memberId);
                return (
                  <button
                    key={memberId}
                    type="button"
                    onClick={() => {
                      emitStopTyping();
                      setSelectedMemberId(memberId);
                    }}
                    className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      isSelected
                        ? "border-slate-950 bg-slate-950 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isOnline ? "bg-emerald-400" : "bg-slate-300"
                      }`}
                    />
                    <span>{member.name || "Traveler"}</span>
                    {member.unreadCount > 0 && !isSelected && (
                      <span className="rounded-full bg-cyan-400 px-1.5 text-[10px] font-black text-slate-950">
                        {member.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="rounded-2xl bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500">
              Private chat unlocks once another traveler joins this trip.
            </p>
          )}
        </div>
      )}

      {shareStatus && (
        <p className="mt-3 text-xs font-bold text-emerald-700">{shareStatus}</p>
      )}

      {status.error && (
        <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">
          {status.error}
        </p>
      )}

      <div
        ref={scrollContainerRef}
        className="mt-4 h-80 overflow-y-auto rounded-2xl bg-slate-50 p-4"
      >
        {isLoadingList ? (
          <p className="text-sm font-semibold text-slate-500">
            Loading messages...
          </p>
        ) : mode === "dm" && !selectedMemberId ? (
          <p className="text-sm font-semibold text-slate-500">
            Select a trip member to start a private conversation.
          </p>
        ) : displayedMessages.length ? (
          <div className="space-y-3">
            {displayedMessages.map((message) => {
              const senderId = message.sender?._id || message.sender;
              const isOwnMessage = senderId === currentUserId;

              return (
                <div
                  key={message._id || `${message.createdAt}-${message.content}`}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 ${
                      isOwnMessage
                        ? "bg-slate-950 text-white"
                        : "bg-white text-slate-800 shadow-sm"
                    }`}
                  >
                    <p className="text-xs font-black opacity-70">
                      {isOwnMessage ? "You" : message.sender?.name || "Traveler"}
                    </p>
                    <p className="mt-1 text-sm leading-6">{message.content}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm font-semibold text-slate-500">
            {mode === "dm" && activeMember
              ? `No private messages with ${activeMember.name} yet. Say hi!`
              : "No messages yet. Send the first one."}
          </p>
        )}
      </div>

      <div className="mt-2 min-h-[1.25rem]">
        {typingLabel && (
          <p className="text-xs font-bold text-teal-700">{typingLabel}</p>
        )}
      </div>

      <form onSubmit={handleSend} className="mt-2 flex gap-3">
        <input
          value={messageText}
          onChange={handleInputChange}
          maxLength={2000}
          disabled={mode === "dm" && !selectedMemberId}
          aria-label={mode === "dm" ? "Private message" : "Message"}
          className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold outline-none focus:border-slate-950 focus:bg-white disabled:opacity-60"
          placeholder={
            mode === "dm"
              ? activeMember
                ? `Private message to ${activeMember.name}...`
                : "Wait for a member to join..."
              : "Type a message"
          }
        />
        <button
          disabled={
            status.sending ||
            !status.connected ||
            !messageText.trim() ||
            (mode === "dm" && !selectedMemberId)
          }
          className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-black text-white transition hover:bg-slate-800 disabled:opacity-60"
        >
          {status.sending ? "Sending..." : "Send"}
        </button>
      </form>
    </div>
  );
}

export default TripChat;
