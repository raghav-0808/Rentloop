import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowUpRight, BarChart3, Check, CircleDollarSign, Package, Shield, Users } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import StatusBadge from "../components/common/StatusBadge.jsx";
import { EmptyView, ErrorView, LoadingView } from "../components/common/StateViews.jsx";
import { formatPrice } from "../constants/marketplace.js";
import { useAuth } from "../context/AuthContext.jsx";
import api, { getApiError } from "../services/api.js";

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, { timeZone: "UTC" });
}

const sections = [
  { id: "overview", label: "Overview", Icon: BarChart3 },
  { id: "users", label: "People", Icon: Users },
  { id: "products", label: "Listings", Icon: Package },
  { id: "bookings", label: "Bookings", Icon: CircleDollarSign },
  { id: "disputes", label: "Disputes", Icon: AlertTriangle },
];

export default function AdminPage() {
  const { user } = useAuth();
  const [section, setSection] = useState("overview");
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadSection = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (section === "overview") {
        const { data } = await api.get("/admin/dashboard");
        setSummary(data.data);
        setItems([]);
      } else {
        const path = { users: "/admin/users", products: "/admin/products", bookings: "/admin/bookings", disputes: "/admin/disputes" }[section];
        const { data } = await api.get(path, { params: { limit: 100 } });
        setItems(data.data.items);
      }
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [section]);

  useEffect(() => {
    loadSection();
  }, [loadSection]);

  if (user?.role !== "admin") return <Navigate to="/dashboard" replace />;

  async function updateUser(userItem) {
    setBusyId(userItem._id);
    setError("");
    try {
      const { data } = await api.patch(`/admin/users/${userItem._id}/status`, { isActive: !userItem.isActive });
      setItems((current) => current.map((item) => item._id === userItem._id ? data.data.user : item));
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusyId("");
    }
  }

  async function updateProduct(product, status) {
    setBusyId(product._id);
    setError("");
    try {
      const { data } = await api.patch(`/admin/products/${product._id}/status`, { status });
      setItems((current) => current.map((item) => item._id === product._id ? { ...item, ...data.data.product } : item));
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="rl-page rl-admin-page">
      <div className="rl-container">
        <header className="rl-page-heading"><div><span className="rl-eyebrow"><Shield size={13} /> RENTLOOP OPERATIONS</span><h1>Admin <em>workspace.</em></h1><p>Keep the community useful, safe, and moving.</p></div><span className="rl-admin-identity">{user.name} · Admin</span></header>
        <div className="rl-admin-layout">
          <nav className="rl-admin-nav" aria-label="Admin sections">{sections.map(({ id, label, Icon }) => <button type="button" key={id} className={section === id ? "is-active" : ""} onClick={() => setSection(id)}><Icon size={17} /> {label}</button>)}</nav>
          <section className="rl-admin-content">
            <div className="rl-section-heading"><div><span className="rl-eyebrow">COMMUNITY OVERVIEW</span><h2>{sections.find((item) => item.id === section)?.label}</h2></div><button className="rl-button rl-button-quiet rl-button-small" type="button" onClick={loadSection}>Refresh</button></div>
            {error && <ErrorView message={error} onRetry={loadSection} />}
            {loading ? <LoadingView label="Loading admin information…" /> : !error && section === "overview" && summary ? (
              <div className="rl-admin-stats">
                {[["Members", summary.users, Users], ["Listings", summary.products, Package], ["Bookings", summary.bookings, CircleDollarSign], ["Pending listings", summary.pendingProducts, Check], ["Open disputes", summary.openDisputes, AlertTriangle]].map(([label, value, Icon]) => <article className="rl-admin-stat" key={label}><Icon size={18} /><span>{label}</span><strong>{value}</strong></article>)}
                <div className="rl-admin-note"><AlertTriangle size={17} /><p>Disputes can be reviewed here, but resolution actions are not available in the current backend.</p></div>
              </div>
            ) : !error && section === "users" ? items.length ? <div className="rl-admin-table-wrap"><table className="rl-admin-table"><thead><tr><th>Member</th><th>Joined</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>{items.map((member) => <tr key={member._id}><td><strong>{member.name}</strong><small>{member.email}</small></td><td>{formatDate(member.createdAt)}</td><td>{member.role}</td><td><StatusBadge status={member.isActive ? "active" : "suspended"} /></td><td><button className={`rl-button ${member.isActive ? "rl-button-danger" : "rl-button-quiet"} rl-button-small`} type="button" disabled={busyId === member._id || member._id === user._id} title={member._id === user._id ? "You cannot deactivate your own account here." : ""} onClick={() => updateUser(member)}>{busyId === member._id ? "Saving…" : member.isActive ? "Deactivate" : "Reactivate"}</button></td></tr>)}</tbody></table></div> : <EmptyView title="No members found." message="New community members will appear here." /> : null}
            {!loading && !error && section === "products" && (items.length ? <div className="rl-admin-table-wrap"><table className="rl-admin-table"><thead><tr><th>Listing</th><th>Owner</th><th>Price / day</th><th>Status</th><th>Review action</th></tr></thead><tbody>{items.map((product) => <tr key={product._id}><td><Link to={`/products/${product._id}`}><strong>{product.title}</strong><small>{product.city} · {product.category}</small></Link></td><td>{product.owner?.name || "Member"}<small>{product.owner?.email}</small></td><td>{formatPrice(product.dailyPrice)}</td><td><StatusBadge status={product.status} /></td><td><div className="rl-admin-row-actions"><button className="rl-button rl-button-primary rl-button-small" type="button" disabled={busyId === product._id || product.status === "approved"} onClick={() => updateProduct(product, "approved")}>{product.status === "approved" ? "Approved" : product.status === "suspended" ? "Reinstate" : "Approve"}</button>{product.status === "approved" ? <button className="rl-button rl-button-quiet rl-button-small" type="button" disabled={busyId === product._id} onClick={() => updateProduct(product, "suspended")}>Pause</button> : product.status !== "rejected" && <button className="rl-button rl-button-danger rl-button-small" type="button" disabled={busyId === product._id} onClick={() => updateProduct(product, "rejected")}>Reject</button>}</div></td></tr>)}</tbody></table></div> : <EmptyView title="No listings to review." message="Product listings will appear here for moderation." />)}
            {!loading && !error && section === "bookings" && (items.length ? <div className="rl-admin-table-wrap"><table className="rl-admin-table"><thead><tr><th>Product</th><th>Renter</th><th>Owner</th><th>Dates</th><th>Amount</th><th>Status</th></tr></thead><tbody>{items.map((booking) => <tr key={booking._id}><td>{booking.product?.title || "Listing"}</td><td>{booking.renter?.name || "Member"}</td><td>{booking.owner?.name || "Member"}</td><td>{formatDate(booking.startDate)} – {formatDate(booking.endDate)}</td><td>{formatPrice(booking.totalAmount)}</td><td><StatusBadge status={booking.bookingStatus} /></td></tr>)}</tbody></table></div> : <EmptyView title="No bookings yet." message="Booking activity will show up here." />)}
            {!loading && !error && section === "disputes" && <><div className="rl-admin-note"><AlertTriangle size={17} /><p>Disputes are visible for review. The backend does not currently provide admin response or resolution actions.</p></div>{items.length ? <div className="rl-admin-table-wrap"><table className="rl-admin-table"><thead><tr><th>Reason</th><th>Booking</th><th>Status</th><th>Raised</th></tr></thead><tbody>{items.map((dispute) => <tr key={dispute._id}><td><strong>{dispute.reason}</strong><small>{dispute.description}</small></td><td>{dispute.booking?.product?.title || "Rental booking"}</td><td><StatusBadge status={dispute.status} /></td><td>{formatDate(dispute.createdAt)}</td></tr>)}</tbody></table></div> : <EmptyView title="No disputes reported." message="We hope it stays that way." />}</>}
            {!loading && !error && section === "overview" && <Link className="rl-text-link rl-admin-view-link" to="/explore">Browse the marketplace <ArrowUpRight size={14} /></Link>}
          </section>
        </div>
      </div>
    </div>
  );
}
