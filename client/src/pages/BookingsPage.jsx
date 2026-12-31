import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, ClipboardList, PackageCheck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import BookingCard from "../components/bookings/BookingCard.jsx";
import { EmptyView, ErrorView, LoadingView } from "../components/common/StateViews.jsx";
import api, { getApiError } from "../services/api.js";

export default function BookingsPage() {
  const location = useLocation();
  const isOwnerView = location.pathname === "/requests";
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(isOwnerView ? "/bookings/my-requests" : "/bookings/my-rentals", { params: { limit: 100 } });
      setBookings(data.data.items);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [isOwnerView]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  return (
    <div className="rl-page">
      <div className="rl-container">
        <div className="rl-page-heading">
          <div><span className="rl-eyebrow">{isOwnerView ? "ON THE OTHER SIDE OF THE LOOP" : "YOUR RENTAL HISTORY"}</span><h1>{isOwnerView ? "Incoming <em>requests.</em>" : "Your <em>rentals.</em>"}</h1><p>Clear dates. Clear status. Everything in one place.</p></div>
          <Link className="rl-button rl-button-ghost" to={isOwnerView ? "/my-listings" : "/explore"}>{isOwnerView ? "Manage listings" : "Find a rental"} <ArrowUpRight size={15} /></Link>
        </div>
        <div className="rl-tabs" role="tablist" aria-label="Booking view">
          <Link to="/rentals" role="tab" aria-selected={!isOwnerView} className={!isOwnerView ? "is-active" : ""}><PackageCheck size={16} /> My rentals</Link>
          <Link to="/requests" role="tab" aria-selected={isOwnerView} className={isOwnerView ? "is-active" : ""}><ClipboardList size={16} /> Rental requests</Link>
        </div>
        {loading ? <LoadingView label="Loading your bookings…" /> : error ? <ErrorView message={error} onRetry={loadBookings} /> : bookings.length ? (
          <div className="rl-booking-list">{bookings.map((booking) => <BookingCard key={booking._id} booking={booking} side={isOwnerView ? "owner" : "renter"} onUpdated={loadBookings} />)}</div>
        ) : (
          <EmptyView title={isOwnerView ? "No rental requests yet." : "Your next rental is out there."} message={isOwnerView ? "When someone requests one of your listings, it will appear here." : "Find a useful thing nearby and request the dates you need."} action={<Link className="rl-button rl-button-primary" to={isOwnerView ? "/listings/new" : "/explore"}>{isOwnerView ? "List an item" : "Explore rentals"} <ArrowUpRight size={15} /></Link>} />
        )}
      </div>
    </div>
  );
}
