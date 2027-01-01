import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Locate, Plus, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { categories } from "../constants/marketplace.js";
import api, { getApiError } from "../services/api.js";
import { useCurrentLocation } from "../hooks/useCurrentLocation.js";

const emptyListing = {
  title: "",
  description: "",
  category: "",
  brand: "",
  condition: "good",
  city: "",
  state: "",
  country: "",
  latitude: "",
  longitude: "",
  address: "",
  dailyPrice: "",
  weeklyPrice: "",
  securityDeposit: "0",
  images: [""],
  imageAssets: [],
  specifications: "",
};

function readSpecifications(specifications) {
  if (!specifications) return "";
  const entries = specifications instanceof Map ? [...specifications] : Object.entries(specifications);
  return entries.map(([key, value]) => `${key} = ${value}`).join("\n");
}

function parseSpecifications(value) {
  return Object.fromEntries(
    value.split(/\r?\n/)
      .map((line) => line.split("="))
      .filter(([key, item]) => key?.trim() && item?.trim())
      .map(([key, item]) => [key.trim(), item.trim()]),
  );
}

export default function ListingFormPage() {
  const { productId } = useParams();
  const editing = Boolean(productId);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyListing);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [error, setError] = useState("");
  const { detect, loading: locating, error: locationError, clearError: clearLocationError } = useCurrentLocation();

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  useEffect(() => {
    if (!editing) return undefined;
    let active = true;
    api.get(`/products/my-listings/${productId}`)
      .then(({ data }) => {
        if (!active) return;
        const product = data.data.product;
        setForm({
          ...emptyListing,
          ...product,
          state: product.state || "",
          country: product.country || "",
          latitude: product.latitude == null ? "" : String(product.latitude),
          longitude: product.longitude == null ? "" : String(product.longitude),
          dailyPrice: String(product.dailyPrice),
          weeklyPrice: product.weeklyPrice == null ? "" : String(product.weeklyPrice),
          securityDeposit: String(product.securityDeposit || 0),
          images: product.images?.length ? product.images : [""],
          imageAssets: product.imageAssets || [],
          specifications: readSpecifications(product.specifications),
        });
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
  }, [editing, productId]);

  function update(event) {
    const { name, value } = event.target;
    if (name === "city") {
      setForm((current) => ({ ...current, city: value, state: "", country: "", latitude: "", longitude: "" }));
    } else if (name === "state" || name === "country") {
      setForm((current) => ({ ...current, [name]: value, latitude: "", longitude: "" }));
    } else {
      setForm((current) => ({ ...current, [name]: value }));
    }
    clearLocationError();
  }

  async function handleDetectLocation() {
    const location = await detect();
    if (!location) return;
    setForm((current) => ({
      ...current,
      city: location.city,
      state: location.state,
      country: location.country,
      latitude: String(location.latitude),
      longitude: String(location.longitude),
    }));
  }

  function updateImage(index, value) {
    setForm((current) => ({
      ...current,
      images: current.images.map((image, itemIndex) => itemIndex === index ? value : image),
    }));
  }

  function addImage() {
    setForm((current) => current.images.length >= 8 ? current : { ...current, images: [...current.images, ""] });
  }

  function removeImage(index) {
    setForm((current) => ({
      ...current,
      images: current.images.filter((_image, itemIndex) => itemIndex !== index),
    }));
  }

  function chooseFiles(event) {
    const selected = Array.from(event.target.files || []);
    event.target.value = "";
    const allowed = selected.filter((file) => ["image/jpeg", "image/png", "image/webp"].includes(file.type) && file.size <= 5 * 1024 * 1024);
    if (allowed.length !== selected.length) setError("Choose JPEG, PNG, or WebP images up to 5 MB each.");
    else setError("");
    setFiles((current) => [...current, ...allowed].slice(0, Math.max(0, 8 - form.images.filter((image) => image.trim()).length)));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    let uploadedAssets = [];
    if (files.length) {
      const body = new FormData();
      files.forEach((file) => body.append("images", file));
      setUploading(true);
      try {
        const { data } = await api.post("/uploads/images", body, { headers: { "Content-Type": "multipart/form-data" } });
        uploadedAssets = data.data.images;
      } catch (requestError) {
        setError(getApiError(requestError));
        setSaving(false);
        setUploading(false);
        return;
      }
    }
    const images = [...form.images.map((image) => image.trim()).filter(Boolean), ...uploadedAssets.map((image) => image.url)].slice(0, 8);
    const imageAssets = [
      ...(form.imageAssets || []).filter((asset) => images.includes(asset.url)),
      ...uploadedAssets,
    ].slice(0, 8);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      brand: form.brand.trim(),
      condition: form.condition,
      city: form.city.trim(),
      state: form.state.trim(),
      country: form.country.trim(),
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
      address: form.address.trim(),
      dailyPrice: Number(form.dailyPrice),
      weeklyPrice: form.weeklyPrice === "" ? null : Number(form.weeklyPrice),
      securityDeposit: Number(form.securityDeposit || 0),
      images,
      imageAssets,
      specifications: parseSpecifications(form.specifications),
    };

    try {
      const response = editing
        ? await api.patch(`/products/${productId}`, payload)
        : await api.post("/products", payload);
      navigate("/my-listings", {
        replace: true,
        state: { notice: response.data.data.cleanupWarnings?.join(" ") || "" },
      });
    } catch (requestError) {
      let message = getApiError(requestError);
      if (uploadedAssets.length && requestError.response?.status >= 400 && requestError.response.status < 500) {
        try {
          await api.delete("/uploads/images", { data: { publicIds: uploadedAssets.map((image) => image.publicId) } });
        } catch (cleanupError) {
          message = `${message} Uploaded files also need cleanup: ${getApiError(cleanupError)}`;
        }
      }
      setError(message);
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  if (loading) return <div className="page-state">Opening your listing…</div>;
  if (error && editing && !form.title) {
    return <div className="page-state"><p>{error}</p><Link className="button button-dark" to="/my-listings">Back to my listings</Link></div>;
  }

  return (
    <div className="listing-form-page section-pad">
      <Link className="back-link" to="/my-listings"><ArrowLeft size={16} /> Back to my listings</Link>
      <div className="listing-form-heading">
        <span className="eyebrow">{editing ? "A SMALL REFRESH" : "PASS SOMETHING GOOD ON"}</span>
        <h1>{editing ? "Edit your listing." : <>List a <span className="font-serif">good thing.</span></>}</h1>
        <p>Clear details make for happy handoffs. You can update your listing anytime.</p>
      </div>

      <form className="listing-form" onSubmit={submit}>
        <section className="listing-form-section">
          <div className="listing-section-title"><span>01</span><div><h2>Tell us about it</h2><p>The details someone needs to know before borrowing.</p></div></div>
          <div className="listing-fields">
            <label className="field-wide">Listing title<input name="title" required minLength={3} maxLength={120} placeholder="e.g. Mirrorless camera kit" value={form.title} onChange={update} /></label>
            <label>Description<textarea name="description" required minLength={20} maxLength={5000} rows={5} placeholder="What makes this useful? What comes with it? Anything a neighbour should know?" value={form.description} onChange={update} /></label>
            <label>Category<select name="category" required value={form.category} onChange={update}><option value="">Choose a category</option>{categories.map((item) => <option key={item.value} value={item.value}>{item.value}</option>)}<option value="Other everyday items">Other everyday items</option></select></label>
            <label>Brand <span className="field-optional">(optional)</span><input name="brand" maxLength={80} placeholder="e.g. Sony" value={form.brand} onChange={update} /></label>
            <label>Condition<select name="condition" required value={form.condition} onChange={update}><option value="new">New</option><option value="like_new">Like new</option><option value="good">Good</option><option value="fair">Fair</option></select></label>
          </div>
        </section>

        <section className="listing-form-section">
          <div className="listing-section-title"><span>02</span><div><h2>Where can it be picked up?</h2><p>Share a city and a pickup area. Keep your exact address private until needed.</p></div></div>
          <div className="listing-fields">
            <div className="field-wide rl-listing-location-tools">
              <button className="rl-location-detect" type="button" onClick={handleDetectLocation} disabled={locating}>
                <Locate size={15} /> {locating ? "Detecting location…" : "Detect My Location"}
              </button>
              <span className="rl-location-attribution">Reverse geocoding by <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a></span>
              <small>Location coordinates are saved privately with your listing and are not shown in public search results.</small>
              {locationError && <span className="rl-location-message rl-location-error" role="alert">{locationError}</span>}
              {form.city && <span className="rl-location-message" role="status">Selected: {[form.city, form.state, form.country].filter(Boolean).join(", ")}</span>}
            </div>
            <label>City<input name="city" required minLength={2} maxLength={100} placeholder="e.g. Bengaluru" value={form.city} onChange={update} /></label>
            <label>State / region <span className="field-optional">(optional)</span><input name="state" maxLength={100} placeholder="e.g. Karnataka" value={form.state} onChange={update} /></label>
            <label>Country <span className="field-optional">(optional)</span><input name="country" maxLength={100} placeholder="e.g. India" value={form.country} onChange={update} /></label>
            <label>Pickup area <span className="field-optional">(optional)</span><input name="address" maxLength={200} placeholder="Neighbourhood, not a full address" value={form.address} onChange={update} /></label>
            <div className="rl-location-coordinates field-wide">
              <label>Latitude <input name="latitude" type="number" min="-90" max="90" step="any" required={Boolean(form.latitude || form.longitude)} value={form.latitude} onChange={update} /></label>
              <label>Longitude <input name="longitude" type="number" min="-180" max="180" step="any" required={Boolean(form.latitude || form.longitude)} value={form.longitude} onChange={update} /></label>
            </div>
          </div>
        </section>

        <section className="listing-form-section">
          <div className="listing-section-title"><span>03</span><div><h2>Set your price</h2><p>Choose a daily rate and a refundable security deposit.</p></div></div>
          <div className="listing-fields listing-price-fields">
            <label>Daily price <span className="field-required">Required</span><div className="price-input"><span>₹</span><input name="dailyPrice" type="number" min="1" max="1000000" step="1" required placeholder="0" value={form.dailyPrice} onChange={update} /></div></label>
            <label>Weekly price <span className="field-optional">(optional)</span><div className="price-input"><span>₹</span><input name="weeklyPrice" type="number" min="1" max="5000000" step="1" placeholder="0" value={form.weeklyPrice} onChange={update} /></div></label>
            <label>Security deposit<div className="price-input"><span>₹</span><input name="securityDeposit" type="number" min="0" max="10000000" step="1" placeholder="0" value={form.securityDeposit} onChange={update} /></div></label>
          </div>
        </section>

        <section className="listing-form-section">
          <div className="listing-section-title"><span>04</span><div><h2>Add the useful details</h2><p>Photos and specs help your listing find the right person.</p></div></div>
          <div className="listing-fields">
            <div className="field-wide">
              <div className="field-heading"><span>Image links</span><span className="field-optional">Secure image URLs · up to 8</span></div>
              <p className="rl-upload-note">You can add image links or upload files. File uploads require Cloudinary to be configured on the server; HTTPS image links work independently.</p>
              <div className="image-url-list">
                {form.images.map((image, index) => (
                  <div className="image-url-row" key={index}>
                    <input type="url" aria-label={`Image URL ${index + 1}`} placeholder="https://…" value={image} onChange={(event) => updateImage(index, event.target.value)} />
                    {form.images.length > 1 && <button className="icon-button" type="button" aria-label="Remove image URL" onClick={() => removeImage(index)}><Trash2 size={15} /></button>}
                  </div>
                ))}
                {form.images.length < 8 && <button className="add-image-button" type="button" onClick={addImage}><Plus size={14} /> Add another image</button>}
              </div>
              <label className="rl-upload-picker">Choose images<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={files.length + form.images.filter((image) => image.trim()).length >= 8} onChange={chooseFiles} /><small>JPEG, PNG, WebP · 5 MB max each · 8 images total</small></label>
              {form.images.filter((image) => image.trim()).length > 0 && <div className="rl-upload-previews">{form.images.filter((image) => image.trim()).map((image, index) => <div className="rl-upload-preview rl-url-preview" key={`${image}-${index}`}><img src={image} alt={`Listing image preview ${index + 1}`} onError={(event) => { event.currentTarget.hidden = true; }} /><span>{index + 1}</span></div>)}</div>}
              {previews.length > 0 && <div className="rl-upload-previews">{previews.map((preview, index) => <div className="rl-upload-preview" key={preview}><img src={preview} alt={`Selected listing image ${index + 1}`} /><button type="button" className="icon-button" aria-label={`Remove selected image ${index + 1}`} onClick={() => setFiles((current) => current.filter((_file, fileIndex) => fileIndex !== index))}><Trash2 size={14} /></button></div>)}</div>}
            </div>
            <label className="field-wide">Specifications <span className="field-optional">(one key = value per line)</span><textarea name="specifications" rows={4} placeholder={"Battery = 2 included\nAccessories = Carry case"} value={form.specifications} onChange={update} /></label>
          </div>
        </section>

        {error && <div className="notice-card" role="alert">{error}</div>}
        <div className="listing-submit-row">
          <p><Check size={15} /> New and edited listings go to the RentLoop team for a quick review.</p>
          <button className="button button-dark" type="submit" disabled={saving}>{uploading ? "Uploading images…" : saving ? "Saving listing…" : editing ? "Save changes" : "Submit for review"} <ArrowUpRight size={16} /></button>
        </div>
      </form>
    </div>
  );
}
