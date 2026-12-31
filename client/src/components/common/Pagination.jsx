import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className="rl-pagination" aria-label="Product pages">
      <button className="rl-icon-button" type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={18} />
      </button>
      <span>Page <strong>{page}</strong> of {pages}</span>
      <button className="rl-icon-button" type="button" aria-label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        <ChevronRight size={18} />
      </button>
    </nav>
  );
}
