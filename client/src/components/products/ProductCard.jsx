import { ArrowUpRight, Heart, MapPin, ShieldCheck, Star } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { formatPrice, imageForProduct } from "../../constants/marketplace.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useFavourites } from "../../context/FavouritesContext.jsx";
import { useState } from "react";
import { getApiError } from "../../services/api.js";
import { formatLocation } from "../../services/location.js";

export default function ProductCard({ product, index = 0, rating, compact = false }) {
  const { user } = useAuth();
  const { has, toggle } = useFavourites();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const image = imageForProduct(product);
  const isFavourite = has(product._id);
  const isAvailable = product.status === "approved" && product.isAvailable !== false;

  async function handleFavourite(event) {
    event.preventDefault();
    event.stopPropagation();
    setError("");
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    setSaving(true);
    try {
      await toggle(product._id, product);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className={`rl-product-card ${index % 2 ? "rl-product-card-offset" : ""} ${compact ? "rl-product-card-compact" : ""}`}>
      <div className="rl-product-image-wrap">
        <Link to={`/products/${product._id}`} aria-label={`View ${product.title}`}>
          <img src={image} alt={product.title} loading="lazy" />
        </Link>
        <span className={`rl-product-tag ${isAvailable ? "" : "is-unavailable"}`}><ShieldCheck size={13} /> {isAvailable ? "Available to rent" : product.status === "pending" ? "In review" : "Not available"}</span>
        <button
          className={`rl-favourite-button ${isFavourite ? "is-favourite" : ""}`}
          type="button"
          aria-label={isFavourite ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`}
          aria-pressed={isFavourite}
          disabled={saving}
          onClick={handleFavourite}
        >
          <Heart size={18} fill={isFavourite ? "currentColor" : "none"} />
        </button>
        <Link className="rl-product-arrow" to={`/products/${product._id}`} aria-label={`See ${product.title}`}>
          <ArrowUpRight size={18} />
        </Link>
      </div>
      <div className="rl-product-info">
        <div className="rl-product-overline"><span>{product.category}</span><span>{product.condition?.replaceAll("_", " ")}</span></div>
        <Link className="rl-product-title" to={`/products/${product._id}`}><h3>{product.title}</h3></Link>
        <div className="rl-product-meta">
          <span><MapPin size={14} /> {formatLocation(product)}</span>
          {rating?.count && <span><Star size={13} fill="currentColor" /> {rating.average.toFixed(1)} <small>({rating.count})</small></span>}
        </div>
        <div className="rl-product-price">
          <span><strong>{formatPrice(product.dailyPrice)}</strong><small> / day</small></span>
          {product.securityDeposit > 0 && <small>Deposit {formatPrice(product.securityDeposit)}</small>}
        </div>
        {error && <p className="rl-inline-error" role="alert">{error}</p>}
      </div>
    </article>
  );
}
