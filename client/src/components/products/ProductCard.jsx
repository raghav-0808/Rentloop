import { ArrowUpRight, MapPin, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { formatPrice, imageForProduct } from "../../constants/marketplace.js";

export default function ProductCard({ product, index = 0 }) {
  const image = imageForProduct(product);
  return (
    <article className={`product-card product-card-${index % 4}`}>
      <Link className="product-image-wrap" to={`/products/${product._id}`} aria-label={`View ${product.title}`}>
        <img src={image} alt={product.title} loading="lazy" />
        <span className="image-chip"><ShieldCheck size={13} /> Ready to rent</span>
        <span className="image-arrow"><ArrowUpRight size={19} /></span>
      </Link>
      <div className="product-card-info">
        <div className="product-card-title">
          <div>
            <span className="eyebrow">{product.category}</span>
            <Link to={`/products/${product._id}`}><h3>{product.title}</h3></Link>
          </div>
          <span className="product-condition">{product.condition?.replaceAll("_", " ")}</span>
        </div>
        <div className="product-meta">
          <span><MapPin size={14} /> {product.city}</span>
          <span className="product-rating"><ShieldCheck size={13} /> Available</span>
        </div>
        <div className="product-price-row">
          <span><strong>{formatPrice(product.dailyPrice)}</strong><small> / day</small></span>
          <span className="deposit-note">Deposit {formatPrice(product.securityDeposit)}</span>
        </div>
      </div>
    </article>
  );
}
