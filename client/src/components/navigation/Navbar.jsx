import { useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  CircleUserRound,
  Heart,
  Menu,
  Repeat2,
  Search,
  ShieldAlert,
  Store,
  X,
} from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useFavourites } from "../../context/FavouritesContext.jsx";
import api, { getApiError } from "../../services/api.js";

export default function Navbar() {
  const { user, ready, logout } = useAuth();
  const { ids } = useFavourites();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;
    if (!user) {
      setUnreadCount(0);
      setNotificationError("");
      return undefined;
    }
    api.get("/notifications/unread-count")
      .then(({ data }) => {
        if (active) {
          setUnreadCount(data.data.unreadCount);
          setNotificationError("");
        }
      })
      .catch((error) => {
        if (active && error.response?.status !== 401) setNotificationError(getApiError(error));
      });
    return () => {
      active = false;
    };
  }, [location.pathname, user]);

  async function handleLogout() {
    setLogoutError("");
    const menus = { open, profileOpen };
    const request = logout();
    closeMenus();
    navigate("/", { replace: true });
    try {
      await request;
    } catch (error) {
      setLogoutError(getApiError(error));
      setOpen(menus.open);
      setProfileOpen(menus.profileOpen);
    }
  }

  function closeMenus() {
    setOpen(false);
    setProfileOpen(false);
  }

  return (
    <header className="site-header">
      <div className="nav-wrap">
        <Link className="brand" to="/" aria-label="RentLoop home">
          <span className="brand-mark"><Repeat2 size={20} strokeWidth={2.2} /></span>
          <span className="brand-name">rentloop<span className="brand-dot">.</span><small>OWN LESS. EXPERIENCE MORE.</small></span>
        </Link>
        <nav className={`primary-nav ${open ? "primary-nav-open" : ""}`} aria-label="Primary navigation">
          <NavLink to="/explore" onClick={closeMenus}>Explore</NavLink>
          <a href="/#categories" onClick={closeMenus}>Categories</a>
          <a href="/#how-it-works" onClick={closeMenus}>How it works</a>
          <Link to="/about" onClick={closeMenus}>About</Link>
          <div className="mobile-menu-actions">
            {!ready ? <span className="header-loading" aria-label="Checking account" /> : user ? <>
              <Link to="/dashboard" onClick={closeMenus}><CircleUserRound size={15} /> Dashboard</Link>
              <Link to="/profile" onClick={closeMenus}>Profile & security</Link>
              <Link to="/rentals" onClick={closeMenus}>My rentals</Link>
              <Link to="/requests" onClick={closeMenus}>Rental requests</Link>
              <Link to="/disputes" onClick={closeMenus}><ShieldAlert size={15} /> Disputes</Link>
              <Link to="/my-listings" onClick={closeMenus}>My listings</Link>
              <Link to="/wishlist" onClick={closeMenus}><Heart size={15} /> Wishlist <span className="menu-count">{ids.length}</span></Link>
              <Link to="/notifications" onClick={closeMenus}><Bell size={15} /> Notifications {unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}</Link>
              {user.role === "admin" && <Link to="/admin" onClick={closeMenus}>Admin workspace</Link>}
              {notificationError && <p className="rl-nav-error" role="status">{notificationError}</p>}
              {logoutError && <p className="rl-nav-error" role="alert">{logoutError}</p>}
              <button type="button" onClick={handleLogout}>Log out</button>
            </> : <><Link to="/login" onClick={closeMenus}>Log in</Link><Link className="rl-button rl-button-primary" to="/register" onClick={closeMenus}>Create account</Link></>}
          </div>
        </nav>
        <div className="header-actions">
          <button className="rl-icon-button header-search" type="button" aria-label="Search rentals" onClick={() => { closeMenus(); navigate("/explore"); }}>
            <Search size={18} />
          </button>
          <Link className="header-list-link" to={user ? "/listings/new" : "/register"} onClick={closeMenus}>
            <Store size={16} /> <span>List an item</span>
          </Link>
          {!ready ? <span className="header-loading" aria-label="Checking account" /> : user ? (
            <div className="profile-control">
              <button className="profile-trigger" type="button" aria-expanded={profileOpen} onClick={() => setProfileOpen((value) => !value)}>
                <span className="profile-avatar">{user.name?.slice(0, 1)?.toUpperCase() || "R"}</span>
                <span className="profile-name">{user.name?.split(" ")[0] || "Account"}</span>
                <ChevronDown size={14} />
              </button>
              {profileOpen && (
                <div className="profile-menu">
                  <div className="profile-menu-heading"><strong>{user.name}</strong><span>{user.email}</span></div>
                  <Link to="/dashboard" onClick={closeMenus}><CircleUserRound size={16} /> Dashboard</Link>
                  <Link to="/profile" onClick={closeMenus}>Profile & security</Link>
                  <Link to="/rentals" onClick={closeMenus}>My rentals</Link>
                  <Link to="/requests" onClick={closeMenus}>Rental requests</Link>
                  <Link to="/disputes" onClick={closeMenus}><ShieldAlert size={16} /> Disputes</Link>
                  <Link to="/my-listings" onClick={closeMenus}>My listings</Link>
                  <Link to="/wishlist" onClick={closeMenus}><Heart size={16} /> Wishlist <span className="menu-count">{ids.length}</span></Link>
                  <Link to="/notifications" onClick={closeMenus}><Bell size={16} /> Notifications {unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}</Link>
                  {user.role === "admin" && <Link to="/admin" onClick={closeMenus}>Admin workspace</Link>}
                  {notificationError && <p className="rl-nav-error" role="status">{notificationError}</p>}
                  {logoutError && <p className="rl-nav-error" role="alert">{logoutError}</p>}
                  <button type="button" onClick={handleLogout}>Log out</button>
                </div>
              )}
            </div>
          ) : (
            <div className="guest-actions">
              <Link className="header-login" to="/login" onClick={closeMenus}>Log in</Link>
              <Link className="rl-button rl-button-primary rl-button-small" to="/register" onClick={closeMenus}>Create account</Link>
            </div>
          )}
        </div>
        <button className="mobile-menu" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
