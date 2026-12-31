import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import StatusBadge from "../components/common/StatusBadge.jsx";
import { EmptyView, ErrorView, LoadingView } from "../components/common/StateViews.jsx";
import api, { getApiError } from "../services/api.js";

const reasons = [
  ["damage", "Item damage"],
  ["late_return", "Late return"],
  ["item_not_as_described", "Item not as described"],
  ["payment", "Payment concern"],
  ["other", "Something else"],
];

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, { timeZone: "UTC" });
}

export default function DisputesPage() {
  const [bookings, setBookings] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [form, setForm] = useState({ booking: "", reason: "other", description: "", evidence: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDisputes = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [rentalsResponse, requestsResponse, disputesResponse] = await Promise.all([
        api.get("/bookings/my-rentals", { params: { limit: 100 } }),
        api.get("/bookings/my-requests", { params: { limit: 100 } }),
        api.get("/disputes/my-disputes", { params: { limit: 100 } }),
      ]);
      setBookings([...rentalsResponse.data.data.items, ...requestsResponse.data.data.items]);
      setDisputes(disputesResponse.data.data.items);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDisputes();
  }, [loadDisputes]);

  const eligibleBookings = useMemo(() => {
    const openBookingIds = new Set(disputes.filter((dispute) => ["open", "under_review"].includes(dispute.status)).map((dispute) => String(dispute.booking?._id || dispute.booking)));
    return bookings.filter((booking) => !["rejected", "cancelled"].includes(booking.bookingStatus) && !openBookingIds.has(String(booking._id)));
  }, [bookings, disputes]);

  async function submitDispute(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const evidenceImages = form.evidence.split(/\r?\n/).map((url) => url.trim()).filter(Boolean);
    if (evidenceImages.length > 8 || evidenceImages.some((url) => {
      try {
        return new URL(url).protocol !== "https:";
      } catch {
        return true;
      }
    })) {
      setError("Add up to 8 valid HTTPS evidence image links.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post("/disputes", {
        booking: form.booking,
        reason: form.reason,
        description: form.description.trim(),
        evidenceImages,
      });
      setNotice(data.message || "Your dispute was submitted.");
      setForm({ booking: "", reason: "other", description: "", evidence: "" });
      await loadDisputes();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rl-page">
      <div className="rl-container">
        <header className="rl-page-heading"><div><span className="rl-eyebrow"><ShieldAlert size={13} /> WHEN SOMETHING DOESN’T GO TO PLAN</span><h1>Resolve it <em>together.</em></h1><p>Record an issue related to a booking and keep the details in one place.</p></div><Link className="rl-button rl-button-ghost" to="/rentals">View bookings <ArrowUpRight size={15} /></Link></header>
        <div className="rl-disputes-grid">
          <section className="rl-dispute-form-card">
            <div className="rl-section-heading"><div><span className="rl-eyebrow">OPEN A CASE</span><h2>Tell us what happened.</h2></div><AlertTriangle size={18} /></div>
            <p className="rl-dispute-warning">Dispute submission requires a MongoDB replica set. Admin responses and resolutions are not available in this build.</p>
            <form className="rl-form" onSubmit={submitDispute}>
              <label>Related booking<select required value={form.booking} onChange={(event) => setForm((value) => ({ ...value, booking: event.target.value }))}><option value="">Choose a booking</option>{eligibleBookings.map((booking) => <option value={booking._id} key={booking._id}>{booking.product?.title || "Rental"} · {formatDate(booking.startDate)} · {booking.bookingStatus}</option>)}</select></label>
              <label>Reason<select value={form.reason} onChange={(event) => setForm((value) => ({ ...value, reason: event.target.value }))}>{reasons.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
              <label>What happened?<textarea required minLength={10} maxLength={3000} rows={5} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} placeholder="Share the relevant details (10–3000 characters)." /></label>
              <label>Evidence image links <span className="rl-optional">(optional, one HTTPS URL per line)</span><textarea rows={3} value={form.evidence} onChange={(event) => setForm((value) => ({ ...value, evidence: event.target.value }))} placeholder="https://…" /></label>
              {error && <p className="rl-form-error" role="alert">{error}</p>}
              {notice && <p className="rl-form-success" role="status">{notice}</p>}
              <button className="rl-button rl-button-primary rl-button-full" type="submit" disabled={saving || !eligibleBookings.length}>{saving ? "Submitting…" : "Submit dispute"} <ArrowUpRight size={15} /></button>
            </form>
            {!eligibleBookings.length && !loading && <p className="rl-muted">You need an eligible booking before opening a dispute.</p>}
          </section>
          <section className="rl-dispute-list-card">
            <div className="rl-section-heading"><div><span className="rl-eyebrow">YOUR RECORDS</span><h2>Reported issues</h2></div><button className="rl-button rl-button-quiet rl-button-small" type="button" onClick={loadDisputes}>Refresh</button></div>
            {loading ? <LoadingView label="Loading disputes…" /> : error ? <ErrorView message={error} onRetry={loadDisputes} /> : disputes.length ? <div className="rl-dispute-list">{disputes.map((dispute) => <article className="rl-dispute-item" key={dispute._id}><div className="rl-dispute-item-top"><span className="rl-eyebrow">{reasons.find(([value]) => value === dispute.reason)?.[1] || dispute.reason}</span><StatusBadge status={dispute.status} /></div><p>{dispute.description}</p><small>Booking {String(dispute.booking?._id || dispute.booking).slice(-8)} · {formatDate(dispute.createdAt)}</small>{dispute.adminResponse && <div className="rl-dispute-response"><strong>Admin response</strong><p>{dispute.adminResponse}</p></div>}{dispute.resolution && <div className="rl-dispute-response"><strong>Resolution</strong><p>{dispute.resolution}</p></div>}</article>)}</div> : <EmptyView title="No issues on record." message="If a booking needs attention, you can document it here." />}
          </section>
        </div>
      </div>
    </div>
  );
}
