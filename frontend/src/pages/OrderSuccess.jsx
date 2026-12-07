import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, Package, Truck } from "lucide-react";

const OrderSuccess = () => {
  const { state } = useLocation();
  const order = state?.order;
  const paid = Boolean(state?.paid);
  if (!order) return <section className="page-section"><div className="empty-state"><h1>Order confirmation</h1><p>We could not load the confirmation details on this page. Check your order history for the latest status.</p><Link className="primary-button" to="/orders">View my orders</Link></div></section>;
  return <section className="page-section order-success-page"><div className="order-success-card">
    <CheckCircle2 size={58} className="success-icon"/>
    <span className="eyebrow">{paid ? "PAYMENT SUCCESSFUL" : "ORDER PLACED"}</span>
    <h1>{paid ? "Your payment was successful!" : "Your order has been placed!"}</h1>
    <p>{paid ? "This is a simulated demo payment. No real money was charged. Your purchase is confirmed for this project demo." : "Your Cash on Delivery order has been received."}</p>
    <div className="success-order-reference"><span>Order ID</span><strong>#{String(order._id).toUpperCase()}</strong><span>Total amount</span><strong>₹{Number(order.totalAmount).toLocaleString("en-IN")}</strong><span>Payment</span><strong>{order.paymentMethod} · {order.paymentStatus || "Pending"}</strong></div>
    <div className="success-actions"><Link className="primary-button" to="/orders"><Truck size={17}/> Track your order</Link><Link className="secondary-button" to="/shop"><Package size={17}/> Continue shopping</Link></div>
  </div></section>;
};
export default OrderSuccess;
