import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Heart } from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "../components/products/ProductCard.jsx";
import { EmptyView, ErrorView, LoadingView } from "../components/common/StateViews.jsx";
import api, { getApiError } from "../services/api.js";

export default function WishlistPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadFavourites = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/favourites", { params: { limit: 100 } });
      setProducts(data.data.items.map((item) => item.product).filter(Boolean));
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavourites();
  }, [loadFavourites]);

  return (
    <div className="rl-page">
      <div className="rl-container">
        <header className="rl-page-heading"><div><span className="rl-eyebrow"><Heart size={13} /> SAVED FOR ANOTHER DAY</span><h1>Your <em>wishlist.</em></h1><p>Good finds worth coming back to.</p></div><Link className="rl-button rl-button-ghost" to="/explore">Keep exploring <ArrowUpRight size={15} /></Link></header>
        {loading ? <LoadingView label="Gathering your saved items…" /> : error ? <ErrorView message={error} onRetry={loadFavourites} /> : products.length ? <div className="rl-product-grid">{products.map((product) => <ProductCard key={product._id} product={product} onFavouriteChange={() => setProducts((items) => items.filter((item) => item._id !== product._id))} />)}</div> : <EmptyView title="Your wishlist is taking a little nap." message="Save a listing with the heart button and it’ll be waiting here." action={<Link className="rl-button rl-button-primary" to="/explore">Explore rentals <ArrowUpRight size={15} /></Link>} />}
      </div>
    </div>
  );
}
