import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Armchair,
  Bike,
  Camera,
  Check,
  CircleDollarSign,
  Compass,
  Leaf,
  Locate,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ProductCard from "../components/products/ProductCard.jsx";
import { EmptyView, ErrorView } from "../components/common/StateViews.jsx";
import { categories, categoryImages } from "../constants/marketplace.js";
import api, { getApiError } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSelectedLocation } from "../context/LocationContext.jsx";
import { useCurrentLocation } from "../hooks/useCurrentLocation.js";
import { formatLocation } from "../services/location.js";

const visualItems = [
  { name: "Make room for the moment", category: "CAMERAS & CREATIVE", image: categoryImages.camera, className: "hero-image-main" },
  { name: "Take the long way home", category: "BIKES & OUTDOORS", image: categoryImages.bike, className: "hero-image-side" },
  { name: "Work from anywhere", category: "TECH & EVERYDAY", image: categoryImages.laptop, className: "hero-image-small" },
];

const renterSteps = [
  { number: "01", title: "Find your thing", copy: "Search your city for the gear you need, without the commitment of buying." },
  { number: "02", title: "Choose your dates", copy: "See the daily price, deposit, and a clear estimate before requesting." },
  { number: "03", title: "Meet your neighbour", copy: "The owner reviews your request and arranges a hand-off." },
  { number: "04", title: "Bring it back", copy: "Return it on time and keep the good things in circulation." },
];

const ownerSteps = [
  { number: "01", title: "Share what you own", copy: "Add the details, condition, photos, and a fair daily price." },
  { number: "02", title: "Review a request", copy: "See the requested dates and choose whether to confirm." },
  { number: "03", title: "Hand it over", copy: "Meet your renter and mark the booking active when it begins." },
  { number: "04", title: "Earn, then repeat", copy: "Complete the rental and make room for the next neighbour." },
];

const benefits = [
  { icon: CircleDollarSign, title: "Keep more in your pocket", copy: "Rent what you need for the days you need it, instead of buying once and storing forever." },
  { icon: Sparkles, title: "Let idle things earn", copy: "Give well-loved gear a second life and turn unused belongings into rental opportunities." },
  { icon: Leaf, title: "Choose a lighter footprint", copy: "Make better use of the things already made, one local rental at a time." },
  { icon: MapPin, title: "Find it close to home", copy: "Discover useful things shared by people in your own city and neighbourhood." },
];

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const { selectedLocation, setSelectedLocation, clearSelectedLocation } = useSelectedLocation();
  const { detect, loading: locating, error: locationError, clearError: clearLocationError } = useCurrentLocation();
  const [city, setCity] = useState(selectedLocation?.city || "");
  const [category, setCategory] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();

  async function loadProducts() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/products", { params: { limit: 4, sort: "popular" } });
      setProducts(data.data.items);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    api.get("/products", { params: { limit: 4, sort: "popular" } })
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

  function handleSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (city.trim()) params.set("city", city.trim());
    if (category) params.set("category", category);
    navigate(`/explore${params.size ? `?${params}` : ""}`);
  }

  async function handleUseCurrentLocation() {
    const location = await detect();
    if (!location) return;
    setCity(location.city);
    setSelectedLocation(location);
  }

  function updateCity(value) {
    setCity(value);
    clearLocationError();
    setSelectedLocation((current) => {
      const nextCity = value.trim();
      if (!nextCity) return null;
      return current?.city === nextCity ? current : { city: nextCity };
    });
  }

  return (
    <>
      <section className="rl-hero">
        <div className="rl-container rl-hero-grid">
          <div className="rl-hero-copy">
            <span className="rl-eyebrow"><span className="rl-live-dot" /> THE NEIGHBOURHOOD RENTAL MARKETPLACE</span>
            <h1>Why buy when<br />you can <em>rent?</em></h1>
            <p>Access the things you need. Earn from the things you own. Good gear, shared close to home.</p>
            <div className="rl-hero-actions">
              <Link className="rl-button rl-button-primary" to="/explore">Explore rentals <ArrowRight size={17} /></Link>
              <Link className="rl-button rl-button-ghost" to={user ? "/listings/new" : "/register"}>List your item <ArrowUpRight size={16} /></Link>
            </div>
            <div className="rl-hero-note"><ShieldCheck size={15} /><span>Thoughtful rentals, clearer terms, more room to live.</span></div>
          </div>
          <div className="rl-hero-visual" aria-label="Rentable cameras, bikes, and laptops">
            <div className="rl-visual-index">RENTLOOP / EVERYDAY, SHARED</div>
            <div className="rl-visual-frame">
              {visualItems.map((item) => (
                <div className={`rl-visual-tile ${item.className}`} key={item.category}>
                  <img src={item.image} alt={item.name} fetchPriority={item.className === "hero-image-main" ? "high" : "auto"} />
                  <span>{item.category}</span>
                  {item.className === "hero-image-main" && <strong>{item.name}</strong>}
                </div>
              ))}
              <span className="rl-visual-stamp"><PackageCheck size={17} /> SHARE<br />THE GOOD<br />STUFF</span>
            </div>
            <div className="rl-visual-caption"><span>01 — 03</span><span>LESS OWNED. MORE EXPERIENCED.</span></div>
          </div>
        </div>
        <div className="rl-container rl-hero-bottom"><span>GOOD THINGS GO AROUND</span><a href="#rl-search">FIND YOUR NEXT THING <ArrowDown size={14} /></a></div>
      </section>

      <section className="rl-search-section" id="rl-search">
        <form className="rl-container rl-search-panel" onSubmit={handleSearch}>
          <label className="rl-search-field">
            <Search size={18} />
            <span><small>WHAT ARE YOU LOOKING FOR?</small><input aria-label="What are you looking for?" placeholder="Camera, bike, camping gear…" value={search} onChange={(event) => setSearch(event.target.value)} /></span>
          </label>
          <div className="rl-search-field rl-location-search-field">
            <MapPin size={18} />
            <span>
              <label htmlFor="home-location"><small>YOUR LOCATION</small></label>
              <input id="home-location" aria-label="City or location" maxLength={100} placeholder="City or neighbourhood" value={city} onChange={(event) => updateCity(event.target.value)} />
              <span className="rl-location-tools">
                <button className="rl-location-detect" type="button" onClick={handleUseCurrentLocation} disabled={locating}>
                  <Locate size={14} /> {locating ? "Finding you…" : "Use Current Location"}
                </button>
                {city && <button className="rl-location-clear" type="button" aria-label="Clear selected location" onClick={() => { setCity(""); clearSelectedLocation(); clearLocationError(); }}><X size={13} /> Clear</button>}
              </span>
              {locationError && <small className="rl-location-message rl-location-error" role="alert">{locationError}</small>}
              {selectedLocation && <small className="rl-location-message" role="status">Selected: {formatLocation(selectedLocation)}</small>}
              <small className="rl-location-attribution">Reverse geocoding by <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></small>
            </span>
          </div>
          <label className="rl-search-field rl-search-category">
            <Compass size={18} />
            <span><small>CATEGORY</small><select aria-label="Choose a category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Everything</option>{categories.map((item) => <option key={item.value} value={item.value}>{item.name}</option>)}</select></span>
          </label>
          <button className="rl-button rl-button-primary" type="submit">Search rentals <ArrowRight size={16} /></button>
        </form>
      </section>

      <section className="rl-section rl-container" id="categories">
        <div className="rl-section-heading">
          <div><span className="rl-eyebrow">A GOOD PLACE TO START</span><h2>What are you <em>into?</em></h2></div>
          <Link className="rl-text-link" to="/explore">All categories <ArrowUpRight size={15} /></Link>
        </div>
        <div className="rl-category-grid">
          {categories.map(({ name, value, Icon }, index) => (
            <Link className="rl-category-card" to={`/explore?category=${encodeURIComponent(value)}`} key={value}>
              <span className="rl-category-number">0{index + 1}</span>
              <span className="rl-category-icon"><Icon size={22} strokeWidth={1.7} /></span>
              <span className="rl-category-name">{name}</span>
              <ArrowUpRight className="rl-category-arrow" size={16} />
            </Link>
          ))}
        </div>
      </section>

      <section className="rl-featured-section">
        <div className="rl-container">
          <div className="rl-section-heading">
            <div><span className="rl-eyebrow">GOOD THINGS, CLOSE BY</span><h2>In the <em>loop.</em></h2></div>
            <Link className="rl-button rl-button-ghost" to="/explore">Explore all rentals <ArrowUpRight size={16} /></Link>
          </div>
          {error ? <ErrorView message={error} onRetry={loadProducts} /> : loading ? (
            <div className="rl-product-grid">{[1, 2, 3, 4].map((item) => <div className="rl-product-skeleton" key={item} />)}</div>
          ) : products.length ? (
            <div className="rl-product-grid">{products.map((product, index) => <ProductCard key={product._id} product={product} index={index} />)}</div>
          ) : (
            <EmptyView title="The neighbourhood is just getting started." message="Be the first to share something useful." action={<Link className="rl-button rl-button-primary" to={user ? "/listings/new" : "/register"}>List your first item <ArrowRight size={16} /></Link>} />
          )}
        </div>
      </section>

      <section className="rl-section rl-how-section" id="how-it-works">
        <div className="rl-container">
          <div className="rl-section-heading">
            <div><span className="rl-eyebrow">SIMPLE BY DESIGN</span><h2>Two sides. One <em>loop.</em></h2></div>
            <p className="rl-section-intro">A better way to get what you need — and make more of what you already have.</p>
          </div>
          <div className="rl-how-columns">
            <article className="rl-how-card">
              <div className="rl-how-card-heading"><span className="rl-how-icon"><Camera size={19} /></span><div><span className="rl-eyebrow">FOR RENTERS</span><h3>Borrow with a little more ease.</h3></div></div>
              {renterSteps.map((step) => <div className="rl-step-row" key={step.number}><span>{step.number}</span><div><strong>{step.title}</strong><p>{step.copy}</p></div><Check size={15} /></div>)}
            </article>
            <article className="rl-how-card rl-how-card-accent">
              <div className="rl-how-card-heading"><span className="rl-how-icon"><CircleDollarSign size={20} /></span><div><span className="rl-eyebrow">FOR OWNERS</span><h3>Let good gear do more.</h3></div></div>
              {ownerSteps.map((step) => <div className="rl-step-row" key={step.number}><span>{step.number}</span><div><strong>{step.title}</strong><p>{step.copy}</p></div><Check size={15} /></div>)}
            </article>
          </div>
        </div>
      </section>

      <section className="rl-benefits-section">
        <div className="rl-container">
          <div className="rl-section-heading"><div><span className="rl-eyebrow">A SMALLER FOOTPRINT. A BIGGER LIFE.</span><h2>Make room for <em>more.</em></h2></div></div>
          <div className="rl-benefit-grid">
            {benefits.map(({ icon: Icon, title, copy }, index) => <article className="rl-benefit" key={title}><span>0{index + 1}</span><Icon size={21} /><h3>{title}</h3><p>{copy}</p></article>)}
          </div>
        </div>
      </section>

      <section className="rl-final-cta rl-container">
        <div className="rl-cta-image"><img src={categoryImages.home} alt="A thoughtfully furnished living space" loading="lazy" /><span>THINGS CAN HAVE MORE THAN ONE STORY.</span></div>
        <div className="rl-cta-copy"><span className="rl-eyebrow">YOUR CUPBOARD HAS POTENTIAL</span><h2>List the thing.<br /><em>Start the loop.</em></h2><p>Share a little of what you own. Someone nearby might need it tomorrow.</p><Link className="rl-button rl-button-primary" to={user ? "/listings/new" : "/register"}>List your first item <ArrowRight size={16} /></Link></div>
      </section>
    </>
  );
}
