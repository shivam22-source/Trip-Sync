import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  respondToJoinRequest,
} from "../services/notification.service";
import { getToken } from "../services/api";
import { acquireSocket, releaseSocket } from "../services/socket";

function useNotifications({ enabled = true } = {}) {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.isRead).length,
    [notifications]
  );

  const refreshNotifications = useCallback(async () => {
    if (!enabled) {
      return [];
    }

    try {
      setLoading(true);
      setError("");
      const data = await fetchNotifications();
      const list = Array.isArray(data) ? data : [];
      setNotifications(list);
      return list;
    } catch (requestError) {
      setError(requestError.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      refreshNotifications();
    }, 0);

    return () => window.clearTimeout(timerId);
  }, [refreshNotifications]);

  useEffect(() => {
    if (!enabled || !getToken()) {
      return undefined;
    }

    const socket = acquireSocket();
    if (!socket) {
      return undefined;
    }

    const handleNewNotification = () => {
      refreshNotifications();
    };

    const handleConnect = () => {
      setError("");
    };

    socket.on("notification:new", handleNewNotification);
    socket.on("connect", handleConnect);

    return () => {
      socket.off("notification:new", handleNewNotification);
      socket.off("connect", handleConnect);
      releaseSocket();
    };
  }, [enabled, refreshNotifications]);

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
  }, []);

  async function toggleDropdown() {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      const freshList = await refreshNotifications();
      const hasUnread = freshList.some((notification) => !notification.isRead);

      if (hasUnread) {
        try {
          await markAllNotificationsRead();
          setNotifications((current) =>
            current.map((notification) => ({
              ...notification,
              isRead: true,
            }))
          );
        } catch (markError) {
          setError(markError.message);
        }
      }
    }
  }

  async function markRead(notificationId) {
    try {
      await markNotificationRead(notificationId);
      setNotifications((current) =>
        current.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch {
      // Keep UI responsive; next refresh will reconcile.
    }
  }

  async function handleJoinRequest(notification, action) {
    try {
      setActionId(notification._id);
      setError("");
      await respondToJoinRequest(notification, action);
      await markRead(notification._id);
      await refreshNotifications();
    } catch (requestError) {
      if (requestError.message === "This request was already handled") {
        await markRead(notification._id);
        await refreshNotifications();
      } else {
        setError(requestError.message);
      }
    } finally {
      setActionId("");
    }
  }

  return {
    actionId,
    closeDropdown,
    error,
    handleJoinRequest,
    isOpen,
    loading,
    notifications,
    refreshNotifications,
    toggleDropdown,
    unreadCount,
  };
}

export default useNotifications;
