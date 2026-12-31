import { useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleDashed,
  Compass,
  HeartHandshake,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ProductCard from "../components/products/ProductCard.jsx";
import { categories, categoryImages } from "../constants/marketplace.js";
import api, { getApiError } from "../services/api.js";

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.get("/products", { params: { limit: 4 } })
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
    navigate(`/explore${params.size ? `?${params}` : ""}`);
  }

  return (
    <>
      <section className="hero-section">
        <div className="hero-grid">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="live-dot" /> THE GOOD STUFF, SHARED</div>
            <h1>Get more<br />out of <span className="text-highlight">less.</span></h1>
            <p className="hero-description">
              The camera for your next trip. The drill for your next shelf.
              Find what you need from people just around the corner.
            </p>
            <form className="hero-search" onSubmit={handleSearch}>
              <label className="search-field">
                <Search size={19} />
                <input
                  aria-label="What are you looking for?"
                  placeholder="What are you looking for?"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <span className="search-divider" />
              <label className="search-field search-location">
                <Compass size={18} />
                <input
                  aria-label="City or neighbourhood"
                  placeholder="City or neighbourhood"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                />
              </label>
              <button className="search-submit" type="submit" aria-label="Search listings"><ArrowRight size={20} /></button>
            </form>
            <div className="hero-proof">
              <div className="avatar-stack" aria-hidden="true">
                <span>AK</span><span>RV</span><span>MS</span><span>+</span>
              </div>
              <p><strong>Good gear. Good neighbours.</strong><br />A better way to get what you need.</p>
            </div>
          </div>

          <div className="hero-art" aria-label="A camera available to rent">
            <div className="hero-art-top">
              <span className="art-index">01 / 04</span>
              <span className="art-status"><i /> A LITTLE RENTAL INSPIRATION</span>
            </div>
            <div className="hero-photo">
              <img src={categoryImages.camera} alt="Camera ready for a weekend trip" />
              <div className="photo-grain" />
              <div className="hero-stamp"><span>PASS<br />IT ON</span><ArrowDownRight size={23} /></div>
              <div className="hero-photo-caption">
                <span className="eyebrow">YOUR NEXT LITTLE ADVENTURE</span>
                <strong>Starts with<br />borrowing.</strong>
              </div>
            </div>
            <div className="hero-art-bottom">
              <span>LESS BUYING. MORE DOING.</span>
              <span>EST. FOR EVERYDAY EXPLORERS <ArrowUpRight size={13} /></span>
            </div>
            <div className="hero-orbit" />
          </div>
          <div className="hero-side-note">RENT IT <span>↗</span> RETURN IT <span>↗</span> REPEAT</div>
        </div>
        <div className="hero-bottomline">
          <span>COMMUNITY-FIRST RENTALS</span>
          <span>GOOD THINGS GO AROUND <ArrowDownRight size={14} /></span>
        </div>
      </section>

      <section className="category-section section-pad">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A LITTLE BIT OF EVERYTHING</span>
            <h2>Find your kind<br className="mobile-break" /> of <span className="font-serif">thing.</span></h2>
          </div>
          <Link to="/explore" className="text-link">All categories <ArrowUpRight size={16} /></Link>
        </div>
        <div className="category-list">
          {categories.map(({ name, value, Icon }, index) => (
            <Link
              className={`category-tile category-tile-${index % 4}`}
              key={name}
              to={`/explore?category=${encodeURIComponent(value)}`}
            >
              <span className="category-icon"><Icon size={21} strokeWidth={1.6} /></span>
              <span>{name}</span>
              <ArrowUpRight className="category-arrow" size={15} />
            </Link>
          ))}
        </div>
      </section>

      <section className="featured-section section-pad">
        <div className="featured-heading">
          <div>
            <span className="eyebrow">GOOD THINGS, CLOSE BY</span>
            <h2>In the <span className="font-serif">neighbourhood.</span></h2>
          </div>
          <Link to="/explore" className="button button-outline">Explore all gear <ArrowUpRight size={16} /></Link>
        </div>
        {error ? (
          <div className="notice-card"><CircleDashed size={20} /><span>{error}</span></div>
        ) : loading ? (
          <div className="product-grid">
            {[1, 2, 3, 4].map((item) => <div className="product-skeleton" key={item} />)}
          </div>
        ) : products.length ? (
          <div className="product-grid">
            {products.map((product, index) => <ProductCard product={product} index={index} key={product._id} />)}
          </div>
        ) : (
          <div className="empty-market">
            <div className="empty-market-icon"><PackageCheck size={24} /></div>
            <div>
              <h3>The neighbourhood is just getting started.</h3>
              <p>Try another search, or be the first to share something useful.</p>
            </div>
            <Link to="/register" className="button button-dark">List your first item <ArrowUpRight size={16} /></Link>
          </div>
        )}
      </section>

      <section className="how-section section-pad" id="how-it-works">
        <div className="how-intro">
          <span className="eyebrow">THE LOOP IS PRETTY SIMPLE</span>
          <h2>Use it.<br />Love it.<br /><span className="font-serif">Pass it on.</span></h2>
          <p>Because the best things in life aren’t always the things you own.</p>
          <Link to="/explore" className="button button-lime">Find your next thing <ArrowUpRight size={16} /></Link>
        </div>
        <div className="how-steps">
          <article className="how-step">
            <span className="step-number">01</span>
            <div className="step-icon"><Search size={20} /></div>
            <div><h3>Find your thing</h3><p>Browse useful, loved gear from people nearby. No endless scrolling required.</p></div>
            <Check size={17} className="step-check" />
          </article>
          <article className="how-step">
            <span className="step-number">02</span>
            <div className="step-icon"><HeartHandshake size={20} /></div>
            <div><h3>Make it yours (for a bit)</h3><p>Pick your dates, send a request, and coordinate a handoff with your neighbour.</p></div>
            <Check size={17} className="step-check" />
          </article>
          <article className="how-step">
            <span className="step-number">03</span>
            <div className="step-icon"><Sparkles size={20} /></div>
            <div><h3>Bring it back. Keep it going.</h3><p>Return it ready for the next adventure. That’s the whole loop.</p></div>
            <Check size={17} className="step-check" />
          </article>
        </div>
      </section>

      <section className="community-section section-pad" id="community">
        <div className="community-card">
          <div className="community-copy">
            <span className="eyebrow">MAKE SPACE FOR MORE</span>
            <h2>That thing in<br />your cupboard?<br /><span className="font-serif">It has plans.</span></h2>
            <p>Turn the stuff you barely use into someone else’s best day. You set the price, the dates, and the pace.</p>
            <Link to="/register" className="button button-dark">Become a loop-maker <ArrowUpRight size={16} /></Link>
          </div>
          <div className="community-art">
            <div className="community-art-image"><img src={categoryImages.bike} alt="A bicycle ready to be shared" /></div>
            <div className="community-note"><ShieldCheck size={17} /><span>Good neighbours<br /><strong>make good loops.</strong></span></div>
            <div className="community-circle">YOUR<br />STUFF.<br /><span>NEW<br />STORIES.</span></div>
            <div className="community-footnote"><span>KEEP IT MOVING</span><ArrowUpRight size={15} /></div>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <span><ShieldCheck size={17} /> Thoughtful community</span>
        <span><PackageCheck size={17} /> Clear rental terms</span>
        <span><HeartHandshake size={17} /> A little more circular</span>
      </section>
    </>
  );
}
