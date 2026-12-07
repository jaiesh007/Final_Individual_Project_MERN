import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, Trash2, ExternalLink } from "lucide-react";
import api from "../api/axios.js";
import { imageUrl } from "../api/assets.js";
import { useAuth } from "../context/AuthContext.jsx";
import ArtisanSidebar from "../components/ArtisanSidebar.jsx";

const SellerProducts = () => {
  const { user, isLoggedIn } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");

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

  const removeProduct = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setBusyId(product._id);
    try {
      await api.delete(`/products/${product._id}`);
      setProducts((current) => current.filter((item) => item._id !== product._id));
      setNotice("Product deleted.");
    } catch (error) {
      setNotice(error.response?.data?.message || "Could not delete this product.");
    } finally { setBusyId(""); }
  };

  if (!isLoggedIn || user?.role !== "artisan") return <section className="page-section"><div className="empty-state"><h1>Seller access required</h1><p>Log in with an approved seller account to manage your products.</p><Link className="primary-button" to="/login">Log in</Link></div></section>;

  return <section className="seller-workspace-page">
    <ArtisanSidebar />
    <main className="seller-workspace-content page-section">
      <div className="section-heading left"><span className="eyebrow">YOUR STOREFRONT</span><h1>My products</h1><p>All the products you have listed for sale, in one place.</p></div>
      <div className="seller-products-toolbar"><strong>{products.length} listed {products.length === 1 ? "product" : "products"}</strong><Link to="/dashboard#add-product" className="primary-button">Add a product</Link></div>
      {notice && <p className="notice" role="status">{notice}</p>}
      {loading && <p>Loading your products…</p>}
      {!loading && !products.length && <div className="empty-state"><Package size={30}/><h2>No products listed yet</h2><p>Publish your first handmade product to start selling.</p><Link to="/dashboard#add-product" className="primary-button">Create a listing</Link></div>}
      <div className="seller-products-grid">{products.map((product) => <article className="seller-product-card" key={product._id}>
        <Link to={`/products/${product._id}`} className="seller-product-image"><img src={imageUrl(product.image)} alt={product.name}/></Link>
        <div className="seller-product-info"><span>{product.category || "Handmade"}</span><h2><Link to={`/products/${product._id}`}>{product.name}</Link></h2><strong>₹{Number(product.price).toLocaleString("en-IN")}</strong><small>{Number(product.stock)} in stock</small></div>
        <div className="seller-product-actions"><Link to={`/products/${product._id}`} className="secondary-button"><ExternalLink size={15}/> View</Link><button type="button" className="secondary-button" disabled={busyId === product._id} onClick={() => removeProduct(product)}><Trash2 size={15}/> {busyId === product._id ? "Deleting…" : "Delete"}</button></div>
      </article>)}</div>
    </main>
  </section>;
};

export default SellerProducts;
