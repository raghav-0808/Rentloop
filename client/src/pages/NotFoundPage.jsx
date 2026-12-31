import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="not-found-page">
      <span className="eyebrow">A LITTLE OFF THE BEATEN PATH</span>
      <h1>Well, this<br /><span className="font-serif">isn’t it.</span></h1>
      <p>Looks like this page took a different turn.</p>
      <div><Link className="button button-dark" to="/"><ArrowLeft size={16} /> Back to RentLoop</Link><Link className="text-link" to="/explore">Explore instead <ArrowUpRight size={16} /></Link></div>
    </div>
  );
}
