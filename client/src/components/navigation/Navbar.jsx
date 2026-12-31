import { useState } from "react";
import { ArrowUpRight, Menu, Repeat2, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  async function handleLogout() {
    try {
      await logout();
      setOpen(false);
    } catch (error) {
      console.error("Could not sign out.", error);
    }
  }

  return (
    <header className="site-header">
      <div className="nav-wrap">
        <Link className="brand" to="/" aria-label="RentLoop home">
          <span className="brand-mark"><Repeat2 size={21} strokeWidth={2.5} /></span>
          <span>rent<span className="brand-light">loop</span><i>.</i></span>
        </Link>
        <button className="mobile-menu" type="button" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={`nav-links ${open ? "nav-open" : ""}`} aria-label="Main navigation">
          <NavLink to="/explore" onClick={() => setOpen(false)}>Explore</NavLink>
          {user && <NavLink to="/my-listings" onClick={() => setOpen(false)}>My listings</NavLink>}
          <a href="/#how-it-works" onClick={() => setOpen(false)}>How it works</a>
          <a href="/#community" onClick={() => setOpen(false)}>The loop</a>
          <div className="nav-account">
            {user ? (
              <>
                <span className="nav-user">{user.name.split(" ")[0]}</span>
                <button className="nav-text-button" type="button" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <Link className="nav-login" to="/login" onClick={() => setOpen(false)}>Log in</Link>
            )}
            <Link className="button button-small button-dark" to={user ? "/listings/new" : "/register"} onClick={() => setOpen(false)}>
              {user ? "List an item" : "Join RentLoop"} <ArrowUpRight size={15} />
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
