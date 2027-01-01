import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Bell, Heart, Package, PackageCheck, Plus, Sparkles } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import BookingCard from "../components/bookings/BookingCard.jsx";
import ProductCard from "../components/products/ProductCard.jsx";
import { EmptyView, ErrorView, LoadingView } from "../components/common/StateViews.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFavourites } from "../context/FavouritesContext.jsx";
import api, { getApiError } from "../services/api.js";

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    products: favouriteProducts,
    total: favouriteTotal,
    loading: favouritesLoading,
    error: favouritesError,
    refresh: refreshFavourites,
  } = useFavourites();
  const location = useLocation();
  const [totals, setTotals] = useState({ rentals: 0, requests: 0, listings: 0 });
  const [data, setData] = useState({ rentals: [], requests: [], listings: [] });
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const endpoints = [
      ["rentals", "/bookings/my-rentals"],
      ["requests", "/bookings/my-requests"],
      ["listings", "/products/my-listings"],
    ];
    const results = await Promise.allSettled(endpoints.map(([, endpoint]) => api.get(endpoint, { params: { limit: 100 } })));
    const nextData = { rentals: [], requests: [], listings: [] };
    const nextTotals = { rentals: 0, requests: 0, listings: 0 };
    const nextErrors = [];
    results.forEach((result, index) => {
      const [key] = endpoints[index];
      if (result.status === "fulfilled") {
        const payload = result.value.data.data;
        nextData[key] = payload.items || payload.notifications || [];
        if (key in nextTotals) nextTotals[key] = payload.pagination?.total ?? nextData[key].length;
      } else {
        nextErrors.push(getApiError(result.reason));
      }
    });
    setData(nextData);
    setTotals(nextTotals);
    setErrors([...new Set(nextErrors)]);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <div className="rl-page"><div className="rl-container"><LoadingView label="Gathering your RentLoop…" /></div></div>;

  return (
    <div className="rl-page">
      <div className="rl-container">
        <header className="rl-dashboard-welcome"><div><span className="rl-eyebrow">YOUR RENTLOOP</span><h1>Good to see you, <em>{user?.name?.split(" ")[0] || "neighbor"}.</em></h1><p>Rent a little. Share a little. Make room for more.</p></div><Link className="rl-button rl-button-primary" to="/listings/new"><Plus size={16} /> List an item</Link></header>
        {location.state?.notice && <div className="rl-dashboard-notice" role="status">{location.state.notice}</div>}
        {errors.length > 0 && <div className="rl-dashboard-notice" role="status"><span>Some dashboard information could not be loaded: {errors[0]}</span><button className="rl-button rl-button-quiet rl-button-small" type="button" onClick={loadDashboard}>Retry</button></div>}
        <section className="rl-stat-grid" aria-label="Your activity">
          <Link to="/rentals" className="rl-stat-card"><span className="rl-stat-icon"><PackageCheck size={18} /></span><span className="rl-stat-label">Rentals</span><strong>{totals.rentals}</strong><small>Your rental history</small></Link>
          <Link to="/requests" className="rl-stat-card"><span className="rl-stat-icon"><Bell size={18} /></span><span className="rl-stat-label">Requests</span><strong>{totals.requests}</strong><small>Items requested from you</small></Link>
          <Link to="/my-listings" className="rl-stat-card"><span className="rl-stat-icon"><Package size={18} /></span><span className="rl-stat-label">Your listings</span><strong>{totals.listings}</strong><small>Items in your neighborhood</small></Link>
          <Link to="/wishlist" className="rl-stat-card"><span className="rl-stat-icon"><Heart size={18} /></span><span className="rl-stat-label">Wishlist</span><strong>{favouriteTotal}</strong><small>Saved for another day</small></Link>
        </section>
        <div className="rl-dashboard-columns">
          <section className="rl-dashboard-section">
            <div className="rl-section-heading"><div><span className="rl-eyebrow">THE LATEST</span><h2>Booking activity</h2></div><Link to="/rentals">See rentals <ArrowUpRight size={14} /></Link></div>
            {data.rentals.length + data.requests.length ? <div className="rl-booking-list">{[...data.rentals.map((booking) => ({ ...booking, viewSide: "renter" })), ...data.requests.map((booking) => ({ ...booking, viewSide: "owner" }))].slice(0, 4).map((booking) => <BookingCard key={`${booking.viewSide}-${booking._id}`} booking={booking} side={booking.viewSide} onUpdated={loadDashboard} />)}</div> : <EmptyView title="Nothing booked yet." message="A great rental can be closer than you think." action={<Link className="rl-button rl-button-primary" to="/explore">Explore rentals <ArrowUpRight size={14} /></Link>} />}
          </section>
          <aside className="rl-dashboard-aside">
            <section className="rl-dashboard-section"><div className="rl-section-heading"><div><span className="rl-eyebrow">A GOOD PLACE TO START</span><h2>Make it a loop.</h2></div><Sparkles size={18} /></div><p>That camera in a drawer or camping kit in the closet could help someone make a memory—and earn a little while it does.</p><Link className="rl-button rl-button-ghost" to="/listings/new">Share an item <ArrowUpRight size={15} /></Link></section>
            <section className="rl-dashboard-section"><div className="rl-section-heading"><div><span className="rl-eyebrow">SAVED FOR LATER</span><h2>Your wishlist</h2></div><Link to="/wishlist" aria-label="View wishlist"><ArrowUpRight size={15} /></Link></div>{favouritesLoading ? <LoadingView label="Loading saved items…" /> : favouritesError ? <ErrorView message={favouritesError} onRetry={refreshFavourites} /> : favouriteProducts.slice(0, 2).map((product) => <ProductCard key={product._id} product={product} compact />)}{!favouritesLoading && !favouritesError && !favouriteProducts.length && <p className="rl-muted">Tap the heart on any listing to save it here.</p>}</section>
          </aside>
        </div>
        <section className="rl-dashboard-section rl-dashboard-listings"><div className="rl-section-heading"><div><span className="rl-eyebrow">YOUR CORNER OF THE MARKET</span><h2>Recently listed</h2></div><Link to="/my-listings">Manage listings <ArrowUpRight size={14} /></Link></div>{data.listings.length ? <div className="rl-product-grid">{data.listings.slice(0, 4).map((product) => <ProductCard key={product._id} product={product} />)}</div> : <p className="rl-muted">No listings yet. <Link to="/listings/new">List your first item.</Link></p>}</section>
      </div>
    </div>
  );
}
