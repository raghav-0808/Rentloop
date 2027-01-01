import { useEffect, useState } from "react";
import { Grid2X2, List, Locate, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import ProductCard from "../components/products/ProductCard.jsx";
import Pagination from "../components/common/Pagination.jsx";
import { EmptyView, ErrorView } from "../components/common/StateViews.jsx";
import { categories } from "../constants/marketplace.js";
import api, { getApiError } from "../services/api.js";
import { useSelectedLocation } from "../context/LocationContext.jsx";
import { useCurrentLocation } from "../hooks/useCurrentLocation.js";
import { formatLocation } from "../services/location.js";

const pageSize = 12;

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedLocation, setSelectedLocation, clearSelectedLocation } = useSelectedLocation();
  const { detect, loading: locating, error: locationError, clearError: clearLocationError } = useCurrentLocation();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState("grid");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [city, setCity] = useState(searchParams.get("city") || selectedLocation?.city || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [condition, setCondition] = useState(searchParams.get("condition") || "");

  useEffect(() => {
    setSearch(searchParams.get("search") || "");
    const queryCity = searchParams.get("city");
    setCity(queryCity ?? selectedLocation?.city ?? "");
    if (queryCity) {
      setSelectedLocation((current) => current?.city === queryCity ? current : { city: queryCity });
    }
    setMinPrice(searchParams.get("minPrice") || "");
    setMaxPrice(searchParams.get("maxPrice") || "");
    setCondition(searchParams.get("condition") || "");
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = Object.fromEntries(searchParams.entries());
    api.get("/products", { params: { ...params, limit: pageSize } })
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

  function applyFilters(event) {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    const values = { search: search.trim(), city: city.trim(), minPrice, maxPrice, condition };
    for (const [key, value] of Object.entries(values)) value ? next.set(key, value) : next.delete(key);
    if (city.trim()) {
      setSelectedLocation((current) => current?.city === city.trim() ? current : { city: city.trim() });
    } else {
      clearSelectedLocation();
    }
    next.delete("page");
    setSearchParams(next);
  }

  function setFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    value ? next.set(key, value) : next.delete(key);
    next.delete("page");
    setSearchParams(next);
  }

  function changePage(page) {
    const next = new URLSearchParams(searchParams);
    next.set("page", String(page));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearFilters() {
    setSearch("");
    setCity("");
    setMinPrice("");
    setMaxPrice("");
    setCondition("");
    clearSelectedLocation();
    setSearchParams({});
  }

  function updateCity(value) {
    setCity(value);
    clearLocationError();
    setSelectedLocation(value.trim() ? { city: value.trim() } : null);
  }

  async function handleUseCurrentLocation() {
    const location = await detect();
    if (!location) return;
    setCity(location.city);
    setSelectedLocation(location);
  }

  function clearCity() {
    setCity("");
    clearSelectedLocation();
    clearLocationError();
    const next = new URLSearchParams(searchParams);
    next.delete("city");
    next.delete("page");
    setSearchParams(next);
  }

  const selectedCategory = searchParams.get("category") || "";
  const hasFilters = ["search", "city", "category", "minPrice", "maxPrice", "condition"].some((key) => searchParams.has(key));

  return (
    <div className="rl-page rl-explore-page">
      <div className="rl-container">
        <div className="rl-page-heading rl-explore-heading">
          <div><span className="rl-eyebrow">THE MARKETPLACE</span><h1>Find your next <em>thing.</em></h1><p>Useful gear, shared by people in your city.</p></div>
          <div className="rl-result-count"><strong>{pagination.total}</strong><span>rentals<br />in the loop</span></div>
        </div>

        <form className="rl-filter-panel" onSubmit={applyFilters}>
          <div className="rl-filter-main">
            <label className="rl-filter-search"><Search size={17} /><input aria-label="Search products" placeholder="Search gear or a brand" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
            <div className="rl-filter-location-controls">
              <div className="rl-filter-search rl-filter-location"><MapPin size={17} /><input aria-label="Filter by city" maxLength={100} placeholder="City or neighbourhood" value={city} onChange={(event) => updateCity(event.target.value)} /></div>
              <div className="rl-location-tools">
                <button className="rl-location-detect" type="button" onClick={handleUseCurrentLocation} disabled={locating}>
                  <Locate size={14} /> {locating ? "Finding you…" : "Use Current Location"}
                </button>
                {city && <button className="rl-location-clear" type="button" aria-label="Clear selected location" onClick={clearCity}><X size={13} /> Clear</button>}
              </div>
              {locationError && <small className="rl-location-message rl-location-error" role="alert">{locationError}</small>}
              {selectedLocation && city.trim().toLowerCase() === selectedLocation.city?.toLowerCase() && <small className="rl-location-message" role="status">Selected: {formatLocation(selectedLocation)}</small>}
              <small className="rl-location-attribution">Reverse geocoding by <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></small>
            </div>
            <button className="rl-button rl-button-primary" type="submit">Find rentals <Search size={15} /></button>
          </div>
          <div className="rl-filter-secondary">
            <label><span>MIN / DAY</span><input aria-label="Minimum daily price" type="number" min="0" placeholder="₹ min" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} /></label>
            <label><span>MAX / DAY</span><input aria-label="Maximum daily price" type="number" min="0" placeholder="₹ max" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /></label>
            <label><span>CONDITION</span><select aria-label="Filter by condition" value={condition} onChange={(event) => setCondition(event.target.value)}><option value="">Any condition</option><option value="new">New</option><option value="like_new">Like new</option><option value="good">Good</option><option value="fair">Fair</option></select></label>
            <label className="rl-sort-select"><span>SORT BY</span><select aria-label="Sort products" value={searchParams.get("sort") || "newest"} onChange={(event) => setFilter("sort", event.target.value === "newest" ? "" : event.target.value)}><option value="newest">Newest</option><option value="popular">Popular · reviews</option><option value="price_asc">Price · low to high</option><option value="price_desc">Price · high to low</option></select></label>
            {hasFilters && <button className="rl-clear-filters" type="button" onClick={clearFilters}><X size={14} /> Clear filters</button>}
          </div>
        </form>

        <div className="rl-category-rail" aria-label="Product categories">
          <button className={`rl-category-chip ${!selectedCategory ? "is-active" : ""}`} type="button" onClick={() => setFilter("category", "")}>All gear</button>
          {categories.map(({ name, value }) => <button className={`rl-category-chip ${selectedCategory === value ? "is-active" : ""}`} type="button" key={value} onClick={() => setFilter("category", selectedCategory === value ? "" : value)}>{name}</button>)}
        </div>

        <div className="rl-results-toolbar">
          <div><SlidersHorizontal size={16} /><span>{loading ? "Finding rentals…" : `${pagination.total} ${pagination.total === 1 ? "result" : "results"}`}</span>{selectedCategory && <span className="rl-filter-token">{selectedCategory}</span>}</div>
          <div className="rl-view-switch" role="group" aria-label="Product layout">
            <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} className={view === "grid" ? "is-active" : ""} onClick={() => setView("grid")}><Grid2X2 size={16} /></button>
            <button type="button" aria-label="List view" aria-pressed={view === "list"} className={view === "list" ? "is-active" : ""} onClick={() => setView("list")}><List size={17} /></button>
          </div>
        </div>

        {error ? <ErrorView message={error} onRetry={() => setSearchParams(new URLSearchParams(searchParams))} /> : loading ? (
          <div className={`rl-product-grid ${view === "list" ? "rl-list-view" : ""}`}>{Array.from({ length: 8 }, (_, index) => <div className="rl-product-skeleton" key={index} />)}</div>
        ) : products.length ? (
          <>
            <div className={`rl-product-grid ${view === "list" ? "rl-list-view" : ""}`}>{products.map((product, index) => <ProductCard key={product._id} product={product} index={index} />)}</div>
            <Pagination page={pagination.page} pages={pagination.pages} onChange={changePage} />
          </>
        ) : (
          <EmptyView title="No rentals match just yet." message="Try a nearby city or loosen a filter to see what’s available." action={<><button className="rl-button rl-button-quiet" onClick={clearFilters} type="button">Clear filters</button><Link className="rl-text-link" to="/register">List an item instead</Link></>} />
        )}
      </div>
    </div>
  );
}
