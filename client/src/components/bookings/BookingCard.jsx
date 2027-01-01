import { useState } from "react";
import { ArrowUpRight, CalendarDays, Check, CircleDollarSign, ShieldAlert, Star } from "lucide-react";
import { Link } from "react-router-dom";
import StatusBadge from "../common/StatusBadge.jsx";
import { formatPrice, imageForProduct } from "../../constants/marketplace.js";
import api, { getApiError } from "../../services/api.js";

const actionLabels = {
  confirmed: "Accept request",
  rejected: "Decline",
  cancelled: "Cancel request",
  active: "Confirm hand-off",
};

function dateLabel(value) {
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export default function BookingCard({ booking, side, onUpdated }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const party = side === "owner" ? booking.renter : booking.owner;
  const startDate = new Date(booking.startDate);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const canStart = startDate <= today;
  const returnStatus = booking.returnStatus || "not_started";
  const actions = side === "owner"
    ? booking.bookingStatus === "pending" ? ["confirmed", "rejected"]
      : booking.bookingStatus === "confirmed" && canStart ? ["active"] : []
    : ["pending", "confirmed"].includes(booking.bookingStatus) ? ["cancelled"] : [];

  async function updateStatus(status) {
    setBusy(status);
    setError("");
    try {
      await api.patch(`/bookings/${booking._id}/status`, { bookingStatus: status });
      await onUpdated();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy("");
    }
  }

  async function submitReview(event) {
    event.preventDefault();
    setBusy("review");
    setError("");
    try {
      await api.post("/reviews", { booking: booking._id, rating: Number(rating), comment: comment.trim() });
      setReviewed(true);
      setReviewing(false);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy("");
    }
  }

  async function updateReturnStatus(status) {
    setBusy(status);
    setError("");
    try {
      await api.patch(`/bookings/${booking._id}/return-status`, { returnStatus: status });
      await onUpdated();
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy("");
    }
  }

  return (
    <article className="rl-booking-card">
      <div className="rl-booking-card-top">
        <div className="rl-booking-item">
          {booking.product ? <Link to={`/products/${booking.product._id}`} className="rl-booking-thumb"><img src={imageForProduct(booking.product)} alt="" loading="lazy" /></Link> : <span className="rl-booking-thumb"><img src={imageForProduct({})} alt="" loading="lazy" /></span>}
          <div><span className="rl-eyebrow">{side === "owner" ? "RENTAL REQUEST" : "YOUR RENTAL"}</span>{booking.product ? <Link to={`/products/${booking.product._id}`}><h3>{booking.product.title}</h3></Link> : <h3>Listing no longer available</h3>}<small>{side === "owner" ? "From" : "Shared by"} {party?.name || "RentLoop member"}</small></div>
        </div>
        <StatusBadge status={booking.bookingStatus} />
      </div>
      <div className="rl-booking-facts">
        <span><CalendarDays size={15} /> {dateLabel(booking.startDate)} <i>→</i> {dateLabel(booking.endDate)} <small>({booking.totalDays} {booking.totalDays === 1 ? "day" : "days"})</small></span>
        <span><CircleDollarSign size={15} /> {formatPrice(booking.totalAmount)} total</span>
      </div>
      <div className="rl-booking-card-bottom">
        <div className="rl-booking-mini-facts"><span>Rental {formatPrice(booking.rentalAmount)}</span><span>Deposit {formatPrice(booking.securityDeposit)}</span><span>Payment <StatusBadge status={booking.paymentStatus} /></span>{booking.bookingStatus === "active" && <span>Return <StatusBadge status={returnStatus} /></span>}</div>
        <div className="rl-booking-actions">
          {!["rejected", "cancelled"].includes(booking.bookingStatus) && <Link className="rl-button rl-button-quiet rl-button-small" to="/disputes"><ShieldAlert size={14} /> Raise an issue</Link>}
          {booking.bookingStatus === "completed" && !reviewed && <button className="rl-button rl-button-quiet rl-button-small" type="button" onClick={() => setReviewing((value) => !value)}><Star size={14} /> {reviewing ? "Close review" : "Leave a review"}</button>}
          {reviewed && <span className="rl-form-success"><Check size={14} /> Review sent</span>}
          {actions.map((status) => <button className={`rl-button ${status === "rejected" || status === "cancelled" ? "rl-button-danger" : "rl-button-primary"} rl-button-small`} key={status} type="button" disabled={Boolean(busy)} onClick={() => updateStatus(status)}>{busy === status ? "Saving…" : actionLabels[status]}{status !== "rejected" && <ArrowUpRight size={14} />}</button>)}
          {side === "renter" && booking.bookingStatus === "active" && returnStatus === "not_started" && <button className="rl-button rl-button-primary rl-button-small" type="button" disabled={Boolean(busy)} onClick={() => updateReturnStatus("return_requested")}>{busy === "return_requested" ? "Requesting…" : "Request return"} <ArrowUpRight size={14} /></button>}
          {side === "owner" && booking.bookingStatus === "active" && returnStatus === "return_requested" && <button className="rl-button rl-button-primary rl-button-small" type="button" disabled={Boolean(busy)} onClick={() => updateReturnStatus("returned")}>{busy === "returned" ? "Confirming…" : "Confirm return"} <Check size={14} /></button>}
        </div>
      </div>
      {reviewing && <form className="rl-review-form" onSubmit={submitReview}><label>Rating<select value={rating} onChange={(event) => setRating(event.target.value)}>{[5, 4, 3, 2, 1].map((value) => <option value={value} key={value}>{value} / 5</option>)}</select></label><label>Your review<textarea maxLength={2000} rows={3} placeholder="How did the rental go?" value={comment} onChange={(event) => setComment(event.target.value)} /></label><button className="rl-button rl-button-primary rl-button-small" type="submit" disabled={busy === "review"}>{busy === "review" ? "Sending…" : "Submit review"}</button></form>}
      {side === "owner" && booking.bookingStatus === "confirmed" && !canStart && <p className="rl-booking-hint">The hand-off can be confirmed when the rental period begins.</p>}
      {error && <p className="rl-form-error" role="alert">{error}</p>}
    </article>
  );
}
