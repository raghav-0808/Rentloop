import { ArrowUpRight, Heart } from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "../components/products/ProductCard.jsx";
import { EmptyView, ErrorView, LoadingView } from "../components/common/StateViews.jsx";
import { useFavourites } from "../context/FavouritesContext.jsx";

export default function WishlistPage() {
  const { products, loading, error, refresh } = useFavourites();

  return (
    <div className="rl-page">
      <div className="rl-container">
        <header className="rl-page-heading"><div><span className="rl-eyebrow"><Heart size={13} /> SAVED FOR ANOTHER DAY</span><h1>Your <em>wishlist.</em></h1><p>Good finds worth coming back to.</p></div><Link className="rl-button rl-button-ghost" to="/explore">Keep exploring <ArrowUpRight size={15} /></Link></header>
        {loading ? <LoadingView label="Gathering your saved items…" /> : error ? <ErrorView message={error} onRetry={refresh} /> : products.length ? <div className="rl-product-grid">{products.map((product) => <ProductCard key={product._id} product={product} />)}</div> : <EmptyView title="Your wishlist is taking a little nap." message="Save a listing with the heart button and it’ll be waiting here." action={<Link className="rl-button rl-button-primary" to="/explore">Explore rentals <ArrowUpRight size={15} /></Link>} />}
      </div>
    </div>
  );
}
