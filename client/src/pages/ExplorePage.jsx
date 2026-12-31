import { useEffect, useState } from "react";
import { ArrowUpRight, Search, SlidersHorizontal } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import ProductCard from "../components/products/ProductCard.jsx";
import { categories } from "../constants/marketplace.js";
import api, { getApiError } from "../services/api.js";

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = Object.fromEntries(searchParams.entries());
    api.get("/products", { params: { ...params, limit: 24 } })
      .then(({ data }) => {
        if (active) {
          setProducts(data.data.items);
          setPagination(data.data.pagination);
        }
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
  }, [searchParams]);

  function submitSearch(event) {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    search.trim() ? next.set("search", search.trim()) : next.delete("search");
    city.trim() ? next.set("city", city.trim()) : next.delete("city");
    next.delete("page");
    setSearchParams(next);
  }

  function chooseCategory(value) {
    const next = new URLSearchParams(searchParams);
    if (next.get("category") === value) next.delete("category");
    else next.set("category", value);
    next.delete("page");
    setSearchParams(next);
  }

  const currentCategory = searchParams.get("category");

  return (
    <div className="explore-page section-pad">
      <div className="explore-heading">
        <div>
          <span className="eyebrow">YOUR NEXT THING IS OUT THERE</span>
          <h1>Good finds.<br /><span className="font-serif">Close by.</span></h1>
          <p>Borrow something brilliant from someone just around the corner.</p>
        </div>
        <div className="explore-count"><span className="count-mark"><SlidersHorizontal size={18} /></span><span>{pagination?.total ?? "—"}<small>things in the loop</small></span></div>
      </div>

      <form className="explore-search" onSubmit={submitSearch}>
        <label><Search size={18} /><input aria-label="Search gear" placeholder="Try “camera” or “camping tent”" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <span className="search-divider" />
        <label><span className="search-pin">↗</span><input aria-label="Filter by city" placeholder="Any neighbourhood" value={city} onChange={(event) => setCity(event.target.value)} /></label>
        <button className="button button-dark" type="submit">Find gear <ArrowUpRight size={16} /></button>
      </form>

      <div className="filter-row">
        <span className="eyebrow">TAKE A SHORTCUT</span>
        <div className="filter-chips">
          {categories.map(({ name, value }) => (
            <button className={`filter-chip ${currentCategory === value ? "filter-chip-active" : ""}`} type="button" key={value} onClick={() => chooseCategory(value)}>
              {name}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="notice-card">{error}</div>
      ) : loading ? (
        <div className="product-grid explore-products">{[1, 2, 3, 4].map((item) => <div className="product-skeleton" key={item} />)}</div>
      ) : products.length ? (
        <div className="product-grid explore-products">
          {products.map((product, index) => <ProductCard product={product} index={index} key={product._id} />)}
        </div>
      ) : (
        <div className="explore-empty">
          <span className="empty-market-icon"><Search size={23} /></span>
          <span className="eyebrow">NOTHING IN THIS CORNER JUST YET</span>
          <h2>No matches this time.</h2>
          <p>Clear a filter or try another search. The good stuff is out there.</p>
          <Link className="button button-lime" to="/explore">See everything <ArrowUpRight size={16} /></Link>
        </div>
      )}
    </div>
  );
}
