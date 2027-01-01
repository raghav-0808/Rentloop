import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { formatPrice, imageForProduct } from "../constants/marketplace.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFavourites } from "../context/FavouritesContext.jsx";
import { ErrorView, LoadingView } from "../components/common/StateViews.jsx";
import api, { getApiError } from "../services/api.js";
import { formatLocation } from "../services/location.js";

const platformFeeRate = Number.isFinite(Number(import.meta.env.VITE_PLATFORM_FEE_RATE))
  ? Number(import.meta.env.VITE_PLATFORM_FEE_RATE)
  : 0.1;

function addUtcDays(dateString, days) {
  if (!dateString) return "";
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function rentalDays(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  return Math.round((Date.parse(`${endDate}T00:00:00.000Z`) - Date.parse(`${startDate}T00:00:00.000Z`)) / 86_400_000);
}

export default function ProductPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { has, toggle } = useFavourites();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [reviewSummary, setReviewSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewPages, setReviewPages] = useState(1);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [savingFavourite, setSavingFavourite] = useState(false);
  const [favouriteError, setFavouriteError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setProduct(null);
    setReviews([]);
    setReviewCount(0);
    setReviewSummary({ averageRating: 0, totalReviews: 0 });
    setReviewPage(1);
    setReviewPages(1);
    setReviewError("");
    Promise.all([
      api.get(`/products/${productId}`),
      api.get(`/reviews/product/${productId}`, { params: { limit: 5 } }),
    ]).then(([productResponse, reviewsResponse]) => {
      if (!active) return;
      setProduct(productResponse.data.data.product);
      setReviews(reviewsResponse.data.data.items);
      setReviewCount(reviewsResponse.data.data.pagination.total);
      setReviewSummary(reviewsResponse.data.data.summary);
      setReviewPage(1);
      setReviewPages(reviewsResponse.data.data.pagination.pages);
      setSelectedImage(0);
    }).catch(async (requestError) => {
      if (!active) return;
      if (requestError.response?.config?.url?.includes("/reviews/")) {
        setReviewError(getApiError(requestError));
        try {
          const { data } = await api.get(`/products/${productId}`);
          if (active) setProduct(data.data.product);
        } catch (productError) {
          if (active) setError(getApiError(productError));
        }
      } else setError(getApiError(requestError));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [productId]);

  const days = rentalDays(startDate, endDate);
  const estimate = useMemo(() => {
    if (!product || days < 1) return null;
    const rentalAmount = Math.round(product.dailyPrice * days * 100) / 100;
    const deposit = product.securityDeposit || 0;
    const fee = Math.round(rentalAmount * platformFeeRate * 100) / 100;
    return { rentalAmount, deposit, fee, total: rentalAmount + deposit + fee };
  }, [days, product]);

  const imageList = product?.images?.length ? product.images : [imageForProduct(product || {})];
  const isOwner = Boolean(user && product && String(user._id) === String(product.owner?._id));
  const today = new Date().toISOString().slice(0, 10);

  async function requestBooking(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    if (isOwner) {
      setError("You cannot book your own listing.");
      return;
    }
    if (days < 1) {
      setError("Choose a return date after the pick-up date.");
      return;
    }
    setSending(true);
    try {
      const { data } = await api.post("/bookings", { product: productId, startDate, endDate });
      setMessage(data.message || "Rental request sent to the owner.");
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSending(false);
    }
  }

  async function handleFavourite() {
    setFavouriteError("");
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    setSavingFavourite(true);
    try {
      await toggle(productId, product);
    } catch (requestError) {
      setFavouriteError(getApiError(requestError));
    } finally {
      setSavingFavourite(false);
    }
  }

  async function loadMoreReviews() {
    setLoadingMoreReviews(true);
    setReviewError("");
    try {
      const nextPage = reviewPage + 1;
      const { data } = await api.get(`/reviews/product/${productId}`, { params: { limit: 5, page: nextPage } });
      setReviews((current) => [...current, ...data.data.items]);
      setReviewPage(nextPage);
    } catch (requestError) {
      setReviewError(getApiError(requestError));
    } finally {
      setLoadingMoreReviews(false);
    }
  }

  if (loading) return <LoadingView label="Finding the details…" />;
  if (error && !product) return <div className="rl-container rl-product-error"><ErrorView message={error} onRetry={() => window.location.reload()} /><Link className="rl-text-link" to="/explore"><ArrowLeft size={15} /> Back to explore</Link></div>;
  if (!product) return null;

  return (
    <div className="rl-page rl-product-page">
      <div className="rl-container">
        <Link to="/explore" className="rl-back-link"><ArrowLeft size={16} /> Back to rentals</Link>
        <div className="rl-product-detail-grid">
          <section className="rl-product-detail-main">
            <div className="rl-gallery">
              <div className="rl-gallery-main"><img src={imageList[selectedImage]} alt={`${product.title} — image ${selectedImage + 1}`} /><span className="rl-gallery-caption"><ShieldCheck size={14} /> Community listing</span></div>
              {imageList.length > 1 && <div className="rl-gallery-thumbs">{imageList.map((image, index) => <button type="button" key={`${image}-${index}`} aria-label={`View image ${index + 1}`} aria-pressed={selectedImage === index} onClick={() => setSelectedImage(index)}><img src={image} alt="" loading="lazy" /></button>)}</div>}
            </div>
            <div className="rl-product-copy">
              <div className="rl-product-copy-top"><span className="rl-eyebrow">{product.category}</span><button className={`rl-save-inline ${has(productId) ? "is-active" : ""}`} type="button" onClick={handleFavourite} disabled={savingFavourite}><Heart size={16} fill={has(productId) ? "currentColor" : "none"} /> {has(productId) ? "Saved" : "Save"}</button></div>
              {favouriteError && <p className="rl-inline-error" role="alert">{favouriteError}</p>}
              <h1>{product.title}</h1>
              <div className="rl-detail-meta"><span><MapPin size={15} /> {formatLocation(product)}</span><span className="rl-condition">{product.condition?.replaceAll("_", " ")}</span><span className={`rl-availability ${product.isAvailable ? "" : "is-unavailable"}`}><i /> {product.isAvailable ? "Available" : "Currently unavailable"}</span></div>
              <p className="rl-product-description">{product.description}</p>
              {product.specifications && Object.keys(product.specifications).length > 0 && (
                <div className="rl-specifications"><h2>Good to know</h2><div>{Object.entries(product.specifications).map(([key, value]) => <span key={key}><Check size={14} /><strong>{key}:</strong> {value}</span>)}</div></div>
              )}
              <div className="rl-owner-card">
                <span className="rl-owner-avatar">{product.owner?.name?.slice(0, 1)?.toUpperCase() || "R"}</span>
                <span><small>SHARED BY</small><strong>{product.owner?.name || "A RentLoop neighbour"}</strong></span>
              </div>
            </div>
            <section className="rl-reviews-section" id="reviews">
              <div className="rl-reviews-heading"><div><span className="rl-eyebrow">FROM THE COMMUNITY</span><h2>Rental reviews <span>{reviewCount}</span></h2>{reviewCount > 0 && <p className="rl-muted-copy"><Star size={14} /> {reviewSummary.averageRating.toFixed(1)} average rating</p>}</div>{reviewCount > 5 && <Link className="rl-text-link" to={`/products/${productId}#reviews`}>View all</Link>}</div>
              {reviewError && <p className="rl-inline-error" role="alert">{reviewError}</p>}
              {reviews.length ? (
                <div className="rl-review-list">{reviews.map((review) => <article className="rl-review-card" key={review._id}><div className="rl-review-heading"><span className="rl-owner-avatar">{review.reviewer?.name?.slice(0, 1)?.toUpperCase() || "R"}</span><div><strong>{review.reviewer?.name || "RentLoop member"}</strong><small>{new Date(review.createdAt).toLocaleDateString()}</small></div><span className="rl-review-rating"><Star size={13} fill="currentColor" /> {review.rating}.0</span></div><p>{review.comment || "A completed rental, shared with care."}</p></article>)}</div>
              ) : !reviewError && <p className="rl-muted-copy">No reviews yet. Completed rentals can leave the first one.</p>}
              {reviewPage < reviewPages && <button className="rl-button rl-button-quiet rl-button-small rl-load-reviews" type="button" disabled={loadingMoreReviews} onClick={loadMoreReviews}>{loadingMoreReviews ? "Loading…" : "Load more reviews"}</button>}
            </section>
          </section>

          <aside className="rl-booking-panel">
            <div className="rl-booking-price"><strong>{formatPrice(product.dailyPrice)}</strong><span>/ day</span></div>
            {product.weeklyPrice && <p className="rl-weekly-price"><span>Weekly rate</span><strong>{formatPrice(product.weeklyPrice)} / week</strong></p>}
            <p className="rl-deposit-line"><span>Refundable security deposit</span><strong>{formatPrice(product.securityDeposit)}</strong></p>
            {isOwner ? <div className="rl-booking-notice"><ShieldCheck size={17} /> This is your listing. You can’t rent it to yourself.</div> : !product.isAvailable ? <div className="rl-booking-notice"><ShieldCheck size={17} /> This listing is currently unavailable for new requests.</div> : (
              <form className="rl-booking-form" onSubmit={requestBooking}>
                <div className="rl-date-fields">
                  <label>Pick-up date<input type="date" required min={today} value={startDate} onChange={(event) => { setStartDate(event.target.value); if (endDate && endDate <= event.target.value) setEndDate(""); }} /></label>
                  <label>Return date<input type="date" required min={addUtcDays(startDate || today, 1)} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
                </div>
                {estimate && <div className="rl-cost-breakdown"><div><span>{formatPrice(product.dailyPrice)} × {days} {days === 1 ? "day" : "days"}</span><strong>{formatPrice(estimate.rentalAmount)}</strong></div><div><span>Security deposit</span><strong>{formatPrice(estimate.deposit)}</strong></div><div><span>Platform fee estimate ({Math.round(platformFeeRate * 100)}%)</span><strong>{formatPrice(estimate.fee)}</strong></div><div className="rl-cost-total"><span>Estimated total</span><strong>{formatPrice(estimate.total)}</strong></div><small>Final amount is calculated by the server. The end date is exclusive.</small></div>}
                {error && <p className="rl-form-error" role="alert">{error}</p>}
                {message && <p className="rl-form-success" role="status">{message}</p>}
                <button className="rl-button rl-button-primary rl-button-full" type="submit" disabled={sending || days < 1}>{sending ? "Sending request…" : user ? "Request to rent" : "Log in to request"} <ArrowRight size={16} /></button>
              </form>
            )}
            <p className="rl-booking-note"><CalendarDays size={15} /> The owner reviews every rental request.</p>
            <div className="rl-protection-note"><ShieldCheck size={17} /><span>Clear dates. Clear terms.<br /><strong>Good neighbour energy.</strong></span></div>
          </aside>
        </div>
      </div>
    </div>
  );
}
