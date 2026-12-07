import { createContext, useContext, useMemo, useState } from "react";

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [buyNowItem, setBuyNowItem] = useState(null);

  const addToCart = (product) => {
    if (!product || Number(product.stock) <= 0) return;
    setBuyNowItem(null);
    setItems((current) => {
      const existing = current.find((item) => item._id === product._id);
      if (existing) return current.map((item) => item._id === product._id ? { ...item, quantity: Math.min(100, item.quantity + 1) } : item);
      return [...current, { ...product, quantity: 1 }];
    });
  };
  const buyNow = (product) => {
    if (!product || Number(product.stock) <= 0) return;
    setBuyNowItem({ ...product, quantity: 1 });
  };
  const clearBuyNow = () => setBuyNowItem(null);
  const removeFromCart = (id) => setItems((current) => current.filter((item) => item._id !== id));
  const updateQuantity = (id, quantity) => setItems((current) => current.map((item) => item._id === id ? { ...item, quantity: Math.max(1, Math.min(100, quantity)) } : item));
  const clearCart = () => setItems([]);
  const value = useMemo(() => {
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    return { items, total, count, addToCart, buyNow, buyNowItem, clearBuyNow, removeFromCart, updateQuantity, clearCart };
  }, [items, buyNowItem]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
