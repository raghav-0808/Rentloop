import { ArrowUpRight, Repeat2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="rl-footer">
      <div className="rl-footer-main">
        <div className="rl-footer-brand">
          <Link className="brand" to="/">
            <span className="brand-mark"><Repeat2 size={20} strokeWidth={2.2} /></span>
            <span className="brand-name">rentloop<span className="brand-dot">.</span></span>
          </Link>
          <p>Own less. Experience more.<br />Good things are better when they go around.</p>
          <span className="rl-social-note">Social accounts coming soon</span>
        </div>
        <div className="rl-footer-column"><strong>Explore</strong><Link to="/explore">Browse rentals</Link><Link to="/explore?category=Electronics">Electronics</Link><Link to="/explore?category=Bicycles">Bikes</Link></div>
        <div className="rl-footer-column"><strong>RentLoop</strong><Link to="/about">About us</Link><Link to="/how-it-works">How it works</Link><Link to="/contact">Contact</Link><Link to="/faq">FAQs</Link></div>
        <div className="rl-footer-column"><strong>Legal</strong><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><Link to="/register">List an item <ArrowUpRight size={13} /></Link></div>
      </div>
      <div className="rl-footer-bottom">
        <span>© 2026 RentLoop. Built for the things between owning.</span>
        <span>OWN LESS. EXPERIENCE MORE.</span>
      </div>
    </footer>
  );
}
