import { ArrowUpRight, Repeat2 } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div>
          <Link className="brand footer-brand" to="/">
            <span className="brand-mark"><Repeat2 size={20} strokeWidth={2.5} /></span>
            <span>rent<span className="brand-light">loop</span><i>.</i></span>
          </Link>
          <p>Good things are better when they go around.</p>
        </div>
        <div className="footer-links">
          <Link to="/explore">Explore gear</Link>
          <a href="/#how-it-works">How it works</a>
          <Link to="/register">Start earning <ArrowUpRight size={14} /></Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 RentLoop</span>
        <span>Own less. Experience more.</span>
        <span>Made for the in-between.</span>
      </div>
    </footer>
  );
}
