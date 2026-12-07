import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, Trash2, ExternalLink, Pencil, X, Save, ImagePlus } from "lucide-react";
import api from "../api/axios.js";
import { imageUrl } from "../api/assets.js";
import { useAuth } from "../context/AuthContext.jsx";
import ArtisanSidebar from "../components/ArtisanSidebar.jsx";

const blankForm = { name: "", description: "", category: "", price: "", stock: "0", material: "", origin: "" };
const allowedImages = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const SellerProducts = () => {
  const { user, isLoggedIn } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [newImage, setNewImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const loadProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/products", { params: { artisan: user.id, limit: 48, page: 1 } });
      setProducts(Array.isArray(data) ? data : data.items || []);
    } catch (error) {
      setNotice(error.response?.data?.message || "Could not load your listings.");
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (isLoggedIn && user?.role === "artisan") loadProducts();
    else setLoading(false);
  }, [isLoggedIn, user?.id, user?.role]);

  const startEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name || "", description: product.description || "", category: product.category || "",
      price: String(product.price ?? ""), stock: String(product.stock ?? 0),
      material: product.material || "", origin: product.origin || ""
    });
    setNewImage(null);
    setImagePreview("");
    setNotice("");
  };

  const closeEdit = () => {
    setEditing(null);
    setForm(blankForm);
    setNewImage(null);
    setImagePreview("");
  };

  const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const chooseImage = (event) => {
    const file = event.target.files?.[0] || null;
    if (file && !allowedImages.includes(file.type)) {
      setNewImage(null); setImagePreview(""); event.target.value = "";
      setNotice("Choose a JPG, PNG, WEBP, or GIF image.");
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      setNewImage(null); setImagePreview(""); event.target.value = "";
      setNotice("Image must be smaller than 5 MB.");
      return;
    }
    setNewImage(file);
    setImagePreview(file ? URL.createObjectURL(file) : "");
    setNotice("");
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editing) return;
    const price = String(form.price).trim().replace(/[₹,\s]/g, "");
    const stock = Number(form.stock);
    if (!form.name.trim() || !form.description.trim() || !form.category.trim()) {
      setNotice("Name, description, and category are required."); return;
    }
    if (!price || !Number.isFinite(Number(price)) || Number(price) < 0) {
      setNotice("Enter a valid non-negative price."); return;
    }
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setNotice("Stock must be a whole number of zero or more."); return;
    }
    const payload = new FormData();
    for (const field of ["name", "description", "category", "material", "origin"]) payload.append(field, form[field].trim());
    payload.append("price", price);
    payload.append("stock", String(stock));
    if (newImage) payload.append("image", newImage);

    setBusyId(editing._id);
    setNotice("");
    try {
      const { data } = await api.put(`/products/${editing._id}`, payload);
      setProducts((current) => current.map((item) => item._id === data._id ? { ...item, ...data } : item));
      setNotice("Product updated successfully.");
      closeEdit();
    } catch (error) {
      setNotice(error.response?.data?.message || "Could not update this product.");
    } finally { setBusyId(""); }
  };

  const removeProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setBusyId(product._id);
    try {
      await api.delete(`/products/${product._id}`);
      setProducts((current) => current.filter((item) => item._id !== product._id));
      if (editing?._id === product._id) closeEdit();
      setNotice("Product deleted.");
    } catch (error) {
      setNotice(error.response?.data?.message || "Could not delete this product.");
    } finally { setBusyId(""); }
  };

  if (!isLoggedIn || user?.role !== "artisan") return <section className="page-section"><div className="empty-state"><h1>Seller access required</h1><p>Log in with an approved seller account to manage your products.</p><Link className="primary-button" to="/login">Log in</Link></div></section>;

  return <section className="seller-workspace-page">
    <ArtisanSidebar />
    <main className="seller-workspace-content page-section">
      <div className="section-heading left"><span className="eyebrow">YOUR STOREFRONT</span><h1>My products</h1><p>View, edit, and manage all the products you have listed for sale.</p></div>
      <div className="seller-products-toolbar"><strong>{products.length} listed {products.length === 1 ? "product" : "products"}</strong><Link to="/dashboard#add-product" className="primary-button">Add a product</Link></div>
      {notice && <p className="notice" role="status">{notice}</p>}
      {loading && <p>Loading your products…</p>}
      {!loading && !products.length && <div className="empty-state"><Package size={30}/><h2>No products listed yet</h2><p>Publish your first handmade product to start selling.</p><Link to="/dashboard#add-product" className="primary-button">Create a listing</Link></div>}
      <div className="seller-products-grid">{products.map((product) => <article className="seller-product-card" key={product._id}>
        <Link to={`/products/${product._id}`} className="seller-product-image"><img src={imageUrl(product.image)} alt={product.name}/></Link>
        <div className="seller-product-info"><span>{product.category || "Handmade"}</span><h2><Link to={`/products/${product._id}`}>{product.name}</Link></h2><strong>₹{Number(product.price).toLocaleString("en-IN")}</strong><small>{Number(product.stock)} in stock</small></div>
        <div className="seller-product-actions"><Link to={`/products/${product._id}`} className="secondary-button"><ExternalLink size={15}/> View</Link><button type="button" className="secondary-button" disabled={busyId === product._id} onClick={() => startEdit(product)}><Pencil size={15}/> Edit</button><button type="button" className="secondary-button" disabled={busyId === product._id} onClick={() => removeProduct(product)}><Trash2 size={15}/> Delete</button></div>
      </article>)}</div>

      {editing && <div className="seller-edit-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyId) closeEdit(); }}>
        <section className="seller-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="seller-edit-title">
          <div className="seller-edit-heading"><div><span className="eyebrow">UPDATE LISTING</span><h2 id="seller-edit-title">Edit product</h2><p>Change the details of your existing listing.</p></div><button type="button" className="icon-button" aria-label="Close editor" onClick={closeEdit} disabled={Boolean(busyId)}><X size={20}/></button></div>
          <form className="seller-edit-form" onSubmit={saveEdit}>
            <label>Product name<input name="name" value={form.name} onChange={updateField} maxLength="120" required/></label>
            <div className="seller-edit-two-col"><label>Category<input name="category" value={form.category} onChange={updateField} maxLength="100" required/></label><label>Price (INR)<input name="price" type="text" inputMode="decimal" value={form.price} onChange={updateField} required/></label></div>
            <div className="seller-edit-two-col"><label>Available quantity<input name="stock" type="number" min="0" step="1" value={form.stock} onChange={updateField} required/></label><label>Material<input name="material" value={form.material} onChange={updateField} maxLength="100"/></label></div>
            <label>Made in / Origin<input name="origin" value={form.origin} onChange={updateField} maxLength="120"/></label>
            <label>Product description<textarea name="description" value={form.description} onChange={updateField} rows="4" maxLength="2000" required/></label>
            <label className="seller-edit-photo"><span>Product photo (optional)</span>{imagePreview ? <img src={imagePreview} alt="New product preview"/> : <small>Current photo will be kept unless you choose a replacement.</small>}<span className="seller-edit-file"><ImagePlus size={16}/> Choose a new image<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={chooseImage}/></span></label>
            <div className="seller-edit-actions"><button type="button" className="secondary-button" onClick={closeEdit} disabled={Boolean(busyId)}>Cancel</button><button type="submit" className="primary-button" disabled={Boolean(busyId)}><Save size={16}/> {busyId ? "Saving changes…" : "Save changes"}</button></div>
          </form>
        </section>
      </div>}
    </main>
  </section>;
};

export default SellerProducts;
