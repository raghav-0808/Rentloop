import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Bell, Check, Circle } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyView, ErrorView, LoadingView } from "../components/common/StateViews.jsx";
import api, { getApiError } from "../services/api.js";

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/notifications", { params: { limit: 100 } });
      setNotifications(data.data.items);
      setUnreadCount(data.data.unreadCount);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  async function markRead(notification) {
    if (notification.isRead) return;
    setBusyId(notification._id);
    setError("");
    try {
      await api.patch(`/notifications/${notification._id}/read`);
      setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, isRead: true } : item));
      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusyId("");
    }
  }

  async function markAllRead() {
    if (!unreadCount) return;
    setMarkingAll(true);
    setError("");
    try {
      await api.patch("/notifications/read-all");
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="rl-page">
      <div className="rl-container rl-narrow-container">
        <header className="rl-page-heading"><div><span className="rl-eyebrow"><Bell size={13} /> A NOTE FROM THE LOOP</span><h1>Your <em>updates.</em></h1><p>Booking and account updates, all in one place.</p></div>{unreadCount > 0 && <button className="rl-button rl-button-quiet rl-button-small" type="button" disabled={markingAll} onClick={markAllRead}>{markingAll ? "Saving…" : "Mark all read"} <Check size={14} /></button>}</header>
        {error && !loading && <ErrorView message={error} onRetry={loadNotifications} />}
        {loading ? <LoadingView label="Checking for updates…" /> : notifications.length ? <div className="rl-notification-list">{notifications.map((notification) => <article className={`rl-notification ${notification.isRead ? "" : "is-unread"}`} key={notification._id}><span className="rl-notification-icon">{notification.isRead ? <Check size={17} /> : <Circle size={11} fill="currentColor" />}</span><div className="rl-notification-copy"><span className="rl-eyebrow">{notification.type?.replaceAll("_", " ") || "UPDATE"}</span><h2>{notification.title}</h2><p>{notification.message}</p><small>{formatDate(notification.createdAt)}</small></div><div className="rl-notification-actions">{!notification.isRead && <button className="rl-button rl-button-quiet rl-button-small" type="button" disabled={busyId === notification._id} onClick={() => markRead(notification)}>{busyId === notification._id ? "Saving…" : "Mark read"}</button>}<Link className="rl-icon-button" to="/rentals" aria-label="View rentals"><ArrowUpRight size={16} /></Link></div></article>)}</div> : <EmptyView title="All caught up." message="When something changes on a booking, you’ll find the update here." action={<Link className="rl-button rl-button-primary" to="/explore">Explore rentals <ArrowUpRight size={15} /></Link>} />}
      </div>
    </div>
  );
}
