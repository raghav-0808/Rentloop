import { useEffect, useState } from "react";
import { ArrowUpRight, Box, CircleDashed, Plus, RefreshCw, Store, Trash2 } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { formatPrice, imageForProduct } from "../constants/marketplace.js";
import api, { getApiError } from "../services/api.js";
import { formatLocation } from "../services/location.js";

const statusCopy = {
  pending: "In review",
  approved: "Live",
  rejected: "Needs a rethink",
  suspended: "Paused",
};

export default function MyListingsPage() {
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [deletingId, setDeletingId] = useState("");
  const [availabilityId, setAvailabilityId] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/products/my-listings", { params: { limit: 100 } })
      .then(({ data }) => {
        if (active) setProducts(data.data.items);
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function removeListing(product) {
    if (!window.confirm(`Remove “${product.title}” from your listings?`)) return;
    setError("");
    setDeletingId(product._id);
    try {
      const { data } = await api.delete(`/products/${product._id}`);
      setProducts((items) => items.filter((item) => item._id !== product._id));
      setNotice(data.data.cleanupWarnings?.join(" ") || "");
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setDeletingId("");
    }
  }

  async function toggleAvailability(product) {
    setError("");
    setAvailabilityId(product._id);
    try {
      const { data } = await api.patch(`/products/${product._id}/availability`, {
        isAvailable: product.isAvailable === false,
      });
      setProducts((items) => items.map((item) => item._id === product._id ? data.data.product : item));
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setAvailabilityId("");
    }
  }

  const liveCount = products.filter((product) => product.status === "approved").length;
  const reviewCount = products.filter((product) => product.status === "pending").length;

  return (
    <div className="owner-page section-pad">
      <div className="owner-heading">
        <div>
          <span className="eyebrow">YOUR LITTLE CORNER OF THE LOOP</span>
          <h1>My <span className="font-serif">listings.</span></h1>
          <p>Make room in your cupboard. Make someone’s day.</p>
        </div>
        <Link className="button button-lime" to="/listings/new"><Plus size={17} /> List a new thing <ArrowUpRight size={15} /></Link>
      </div>

      <div className="owner-stats">
        <article><span className="owner-stat-icon"><Store size={18} /></span><span><strong>{products.length}</strong><small>Total listings</small></span></article>
        <article><span className="owner-stat-icon owner-stat-lime"><Box size={18} /></span><span><strong>{liveCount}</strong><small>Live in the loop</small></span></article>
        <article><span className="owner-stat-icon"><CircleDashed size={18} /></span><span><strong>{reviewCount}</strong><small>In review</small></span></article>
      </div>

      <div className="owner-listings-heading">
        <div><span className="eyebrow">THE THINGS YOU’RE SHARING</span><h2>Your inventory</h2></div>
        <span className="owner-listing-count">{products.length} {products.length === 1 ? "listing" : "listings"}</span>
      </div>

      {error && <div className="notice-card" role="alert">{error}</div>}
      {notice && <div className="notice-card" role="status">{notice}</div>}
      {loading ? (
        <div className="owner-loading"><RefreshCw size={17} className="spin" /> Gathering your listings…</div>
      ) : products.length ? (
        <div className="owner-listing-list">
          {products.map((product) => (
            <article className="owner-listing-row" key={product._id}>
              <img src={imageForProduct(product)} alt="" />
              <div className="owner-product-main">
                <span className="eyebrow">{product.category}</span>
                <h3>{product.title}</h3>
                <span className="owner-product-location">{formatLocation(product)} · {formatPrice(product.dailyPrice)} / day</span>
              </div>
              <span className={`status-pill status-${product.status}`}>{statusCopy[product.status] || product.status}</span>
              <div className="owner-row-actions">
                <button
                  className="button button-outline button-small"
                  type="button"
                  aria-label={product.isAvailable === false ? `Make ${product.title} available` : `Pause ${product.title}`}
                  disabled={availabilityId === product._id || deletingId === product._id}
                  onClick={() => toggleAvailability(product)}
                >
                  {availabilityId === product._id ? "Saving…" : product.isAvailable === false ? "Make available" : "Pause"}
                </button>
                <Link className="button button-outline button-small" to={`/listings/${product._id}/edit`}>Edit listing</Link>
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Remove ${product.title}`}
                  disabled={deletingId === product._id}
                  onClick={() => removeListing(product)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="owner-empty">
          <span className="owner-empty-icon"><Store size={21} /></span>
          <span className="eyebrow">A LITTLE SPACE FOR SOMETHING GOOD</span>
          <h2>Your first listing starts the loop.</h2>
          <p>Share a thing you don’t use every day. Someone nearby might need it tomorrow.</p>
          <Link to="/listings/new" className="button button-dark">Create your first listing <ArrowUpRight size={16} /></Link>
        </div>
      )}
    </div>
  );
}
