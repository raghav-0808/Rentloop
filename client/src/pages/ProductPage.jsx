import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, MapPin, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { formatPrice, imageForProduct } from "../constants/marketplace.js";
import { useAuth } from "../context/AuthContext.jsx";
import api, { getApiError } from "../services/api.js";

export default function ProductPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    api.get(`/products/${productId}`)
      .then(({ data }) => {
        if (active) setProduct(data.data.product);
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
  }, [productId]);

  async function requestBooking(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    setSending(true);
    try {
      await api.post("/bookings", { product: productId, startDate, endDate });
      setMessage("Request sent. The owner will get back to you soon.");
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSending(false);
    }
  }

  if (loading) return <div className="page-state">Finding the details…</div>;
  if (error && !product) return <div className="page-state"><p>{error}</p><Link to="/explore" className="button button-dark">Back to explore</Link></div>;
  if (!product) return null;

  return (
    <div className="product-detail-page section-pad">
      <Link to="/explore" className="back-link"><ArrowLeft size={16} /> Back to the good stuff</Link>
      <div className="detail-layout">
        <div className="detail-main">
          <div className="detail-image"><img src={imageForProduct(product)} alt={product.title} /><span><ShieldCheck size={14} /> Community listing</span></div>
          <div className="detail-copy">
            <div className="detail-overline"><span className="eyebrow">{product.category}</span><span className="detail-rating"><ShieldCheck size={14} /> Community listing</span></div>
            <h1>{product.title}</h1>
            <div className="detail-location"><MapPin size={15} /> {product.city}{product.brand ? ` · ${product.brand}` : ""}</div>
            <p className="detail-description">{product.description}</p>
            {product.specifications && Object.keys(product.specifications).length > 0 && (
              <div className="spec-list">
                {Object.entries(product.specifications).map(([key, value]) => <span key={key}><Check size={14} /> <strong>{key}:</strong> {value}</span>)}
              </div>
            )}
            <div className="owner-note"><span className="owner-avatar">{product.owner?.name?.slice(0, 1) || "R"}</span><span>Shared by <strong>{product.owner?.name || "a RentLoop neighbour"}</strong><small>A good thing, going around.</small></span><ShieldCheck size={18} /></div>
          </div>
        </div>
        <aside className="booking-card">
          <span className="eyebrow">MAKE IT YOURS FOR A BIT</span>
          <div className="detail-price">{formatPrice(product.dailyPrice)} <small>/ day</small></div>
          <p className="deposit-line">Refundable deposit <strong>{formatPrice(product.securityDeposit)}</strong></p>
          <form onSubmit={requestBooking} className="booking-form">
            <label>Pick-up date<input type="date" min={new Date().toISOString().slice(0, 10)} required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
            <label>Return date<input type="date" min={startDate || new Date().toISOString().slice(0, 10)} required value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
            <button className="button button-lime button-full" type="submit" disabled={sending}>{sending ? "Sending request…" : "Request to rent"} <ArrowUpRight size={16} /></button>
          </form>
          {message && <p className="form-success">{message}</p>}
          {error && <p className="form-error">{error}</p>}
          <p className="booking-fineprint"><CalendarDays size={15} /> The owner reviews every rental request.</p>
          <div className="booking-protection"><ShieldCheck size={17} /><span>Clear dates. Clear terms.<br /><strong>Good neighbour energy.</strong></span></div>
        </aside>
      </div>
    </div>
  );
}
