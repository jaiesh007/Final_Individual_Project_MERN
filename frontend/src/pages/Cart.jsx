import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Minus, Plus, Trash2, ShieldCheck, CreditCard, Truck, MapPin, LoaderCircle, ChevronLeft, ChevronRight, ShoppingBag, CheckCircle2, Smartphone } from "lucide-react";
import api from "../api/axios.js";
import { imageUrl } from "../api/assets.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";

const DELIVERY_FEE = 80;

const Cart = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { items, buyNowItem, clearBuyNow, total: cartTotal, updateQuantity, removeFromCart, clearCart } = useCart();
  const { isLoggedIn, user } = useAuth();
  const isBuyNow = Boolean(buyNowItem);
  const checkoutItems = isBuyNow ? [buyNowItem] : items;
  const subtotal = checkoutItems.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const step = location.pathname.endsWith("/location") ? 1 : location.pathname.endsWith("/payment") ? 2 : 0;
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [demoUpiId, setDemoUpiId] = useState("");
  const [demoCardName, setDemoCardName] = useState("");
  const [demoCardLast4, setDemoCardLast4] = useState("");
  const [address, setAddress] = useState(() => ({
    fullName: user?.name || "", phone: user?.phone || "", address: user?.address || "",
    city: user?.city || "", pincode: user?.pincode || ""
  }));
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const updateAddress = (event) => setAddress((current) => ({ ...current, [event.target.name]: event.target.value }));

  const updateItemQuantity = (id, quantity) => {
    if (isBuyNow) {
      // Buy Now is a one-item checkout; keep its quantity in this page's state.
      setBuyNowQuantity(Math.max(1, Math.min(100, quantity)));
    } else updateQuantity(id, quantity);
  };
  const [buyNowQuantity, setBuyNowQuantity] = useState(buyNowItem?.quantity || 1);
  const finalItems = isBuyNow ? [{ ...buyNowItem, quantity: buyNowQuantity }] : checkoutItems;
  const finalSubtotal = finalItems.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  const total = finalSubtotal + DELIVERY_FEE;
  const unavailableItems = finalItems.filter((item) => Number(item.stock) <= 0 || item.quantity > Number(item.stock));
  const hasUnavailableItems = unavailableItems.length > 0;

  const useCurrentLocation = () => {
    if (!navigator.geolocation) { setLocationMessage("Location detection is not supported. Enter your address manually."); return; }
    setLocationBusy(true); setLocationMessage("Requesting location permission…");
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(coords.latitude)}&lon=${encodeURIComponent(coords.longitude)}`);
        if (!response.ok) throw new Error("Address lookup failed");
        const result = await response.json();
        const parts = result.address || {};
        setAddress((current) => ({
          ...current,
          address: [parts.house_number, parts.road, parts.neighbourhood || parts.suburb].filter(Boolean).join(" ") || result.display_name || current.address,
          city: parts.city || parts.town || parts.village || parts.county || current.city,
          pincode: parts.postcode || current.pincode
        }));
        setLocationMessage("Location found. Check the address before continuing.");
      } catch { setLocationMessage("Could not look up this location. Please enter the address manually."); }
      finally { setLocationBusy(false); }
    }, (error) => {
      setLocationBusy(false);
      setLocationMessage(error.code === 1 ? "Location permission was denied. Enter your address manually." : "Could not detect your location. Enter your address manually.");
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  };

  const finishOrder = (order, paid) => {
    if (isBuyNow) clearBuyNow(); else clearCart();
    navigate("/order-success", { replace: true, state: { order, paid } });
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    if (!isLoggedIn) { navigate("/login"); return; }
    if (!["customer", "artisan"].includes(user?.role)) { setMessage("Shopping is available to customer and approved seller accounts."); return; }
    if (hasUnavailableItems) { setMessage("One or more items are out of stock or have insufficient stock. Remove them or adjust the quantity before ordering."); return; }
    setBusy(true); setMessage("");
    const payloadItems = finalItems.map((item) => ({ product: item._id, quantity: item.quantity }));
    try {
      const method = paymentMethod === "cod" ? "Cash on Delivery" : paymentMethod === "upi" ? "Demo UPI" : "Demo Card";
      const { data: order } = await api.post("/orders", {
        items: payloadItems,
        shippingAddress: address,
        paymentMethod: method
      });
      finishOrder(order, paymentMethod !== "cod");
      return;
    } catch (error) {
      setMessage(error.response?.data?.message || error.message || "Could not start checkout.");
      setBusy(false);
    }
  };

  const steps = ["Quantity", "Location", "Payment"];
  if (!checkoutItems.length) return <section className="page-section checkout-page"><div className="empty-state"><ShoppingBag size={30}/><h2>Your cart is empty</h2><p>Add a product or use Buy Now to start checkout.</p><Link to="/shop" className="primary-button">Explore products</Link></div></section>;

  return <section className="page-section checkout-page">
    <div className="section-heading left"><span className="eyebrow">Secure checkout</span><h1>{isBuyNow ? "Buy now" : "Checkout"}</h1><p>{step===0?"Review your products and quantities.":step===1?"Enter the delivery location for your order.":"Choose a demo payment method or cash on delivery."}</p></div>
    <div className="checkout-steps" aria-label="Checkout progress">{steps.map((label,index)=><div key={label} aria-current={index===step?"step":undefined} className={index===step?"checkout-step active":index<step?"checkout-step complete":"checkout-step"}><span>{index<step?<CheckCircle2 size={17}/>:index+1}</span><strong>{label}</strong></div>)}</div>
    {message && <p className="notice" role="alert">{message}</p>}
    <div className="checkout-wizard-layout">
      <div className="checkout-wizard-main">
        {step===0 && <section className="checkout-panel"><h2>1. Review products and quantity</h2><p>Adjust the quantity for each product before continuing.</p>
          <div className="cart-list">{finalItems.map(item=><article className="cart-row" key={item._id}><Link to={`/products/${item._id}`}><img src={imageUrl(item.image)} alt={item.name}/></Link><div><h3><Link to={`/products/${item._id}`}>{item.name}</Link></h3><span>₹{Number(item.price).toLocaleString("en-IN")} each</span>{(Number(item.stock) <= 0 || item.quantity > Number(item.stock)) && <small className="cart-stock-warning">{Number(item.stock) <= 0 ? "Out of stock — remove this item to continue" : `Only ${item.stock} left in stock`}</small>}</div><div className="quantity-control"><button type="button" aria-label={`Decrease ${item.name}`} disabled={item.quantity<=1} onClick={()=>updateItemQuantity(item._id,item.quantity-1)}><Minus size={15}/></button><strong>{item.quantity}</strong><button type="button" aria-label={`Increase ${item.name}`} disabled={item.quantity>=100 || item.quantity>=Number(item.stock)} onClick={()=>updateItemQuantity(item._id,item.quantity+1)}><Plus size={15}/></button></div>{!isBuyNow && <button type="button" className="icon-danger" aria-label={`Remove ${item.name}`} onClick={()=>removeFromCart(item._id)}><Trash2 size={18}/></button>}</article>)}</div>
          <button className="primary-button" type="button" disabled={hasUnavailableItems} onClick={()=>{setMessage("");navigate("/checkout/location");}}>Continue to location <ChevronRight size={17}/></button>
        </section>}
        {step===1 && <section className="checkout-panel"><h2>2. Delivery address</h2><p>Enter where your order should be delivered.</p>
          <div className="delivery-location-heading"><h3>Delivery details</h3><button type="button" className="secondary-button location-button" onClick={useCurrentLocation} disabled={locationBusy}><MapPin size={16}/>{locationBusy?"Finding location…":"Use my current location"}</button></div>
          <p className="location-privacy-note">Your browser will ask permission. Coordinates are sent to OpenStreetMap for address lookup. Review the result before ordering.</p>
          {locationMessage && <p className="location-feedback" role="status">{locationBusy&&<LoaderCircle size={15}/>} {locationMessage}</p>}
          <form className="checkout-form" onSubmit={(event)=>{event.preventDefault();setMessage("");navigate("/checkout/payment");}}>
            <label>Full name<input name="fullName" value={address.fullName} onChange={updateAddress} autoComplete="name" maxLength={100} required/></label>
            <label>Phone number<input name="phone" value={address.phone} onChange={updateAddress} type="tel" autoComplete="tel" pattern="[0-9+() -]{8,20}" maxLength={20} required/></label>
            <label>Street address<textarea name="address" value={address.address} onChange={updateAddress} autoComplete="street-address" maxLength={300} rows={2} required/></label>
            <div className="checkout-address-grid"><label>City<input name="city" value={address.city} onChange={updateAddress} autoComplete="address-level2" maxLength={100} required/></label><label>PIN code<input name="pincode" value={address.pincode} onChange={updateAddress} autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{4,10}" maxLength={10} required/></label></div>
            <div className="checkout-wizard-actions"><button type="button" className="secondary-button" onClick={()=>navigate("/checkout/quantity")}><ChevronLeft size={17}/> Back</button><button type="submit" className="primary-button">Continue to payment <ChevronRight size={17}/></button></div>
          </form>
        </section>}
        {step===2 && <section className="checkout-panel"><h2>3. Payment</h2><p>Choose how you would like to pay.</p>
          <label className={paymentMethod==="upi"?"payment-choice selected":"payment-choice"}><input type="radio" name="paymentMethod" checked={paymentMethod==="upi"} onChange={()=>setPaymentMethod("upi")}/><Smartphone size={19}/><span><strong>UPI (Demo)</strong><small>Simulated payment only — no money is transferred</small></span></label>
          <label className={paymentMethod==="card"?"payment-choice selected":"payment-choice"}><input type="radio" name="paymentMethod" checked={paymentMethod==="card"} onChange={()=>setPaymentMethod("card")}/><CreditCard size={19}/><span><strong>Debit / Credit Card (Demo)</strong><small>Simulated card payment — do not enter real card details</small></span></label>
          <label className={paymentMethod==="cod"?"payment-choice selected":"payment-choice"}><input type="radio" name="paymentMethod" checked={paymentMethod==="cod"} onChange={()=>setPaymentMethod("cod")}/><Truck size={19}/><span><strong>Cash on Delivery</strong><small>Pay when your order arrives</small></span></label>
          {paymentMethod==="upi" && <label className="demo-payment-field">Demo UPI ID (optional)<input value={demoUpiId} onChange={(event)=>setDemoUpiId(event.target.value)} placeholder="example@upi" maxLength={80}/></label>}
          {paymentMethod==="card" && <div className="checkout-form"><label>Cardholder name<input value={demoCardName} onChange={(event)=>setDemoCardName(event.target.value)} placeholder="Demo User" maxLength={80}/></label><label>Demo card last 4 digits<input value={demoCardLast4} onChange={(event)=>setDemoCardLast4(event.target.value.replace(/\\D/g,"").slice(0,4))} inputMode="numeric" placeholder="1234" maxLength={4}/></label></div>}
          <p className="checkout-security-note"><ShieldCheck size={16}/> Demo mode: UPI and card payments are simulated. No real payment is processed and no card or UPI credentials are stored.</p>
          <div className="checkout-wizard-actions"><button type="button" className="secondary-button" onClick={()=>navigate("/checkout/location")}><ChevronLeft size={17}/> Back</button><button type="button" className="primary-button" disabled={busy || hasUnavailableItems || (paymentMethod==="card" && (!demoCardName.trim() || demoCardLast4.length!==4))} onClick={placeOrder}>{busy?"Processing…":paymentMethod==="cod"?"Place order":"Simulate payment ₹"+total.toLocaleString("en-IN")}</button></div>
        </section>}
      </div>
      <aside className="order-summary checkout-summary"><h2>Order summary</h2>{finalItems.map(item=><div key={item._id}><span>{item.name} × {item.quantity}</span><strong>₹{(Number(item.price)*item.quantity).toLocaleString("en-IN")}</strong></div>)}<div><span>Delivery</span><strong>₹{DELIVERY_FEE}</strong></div><div className="grand-total"><span>Total</span><strong>₹{total.toLocaleString("en-IN")}</strong></div></aside>
    </div>
  </section>;
};
export default Cart;
