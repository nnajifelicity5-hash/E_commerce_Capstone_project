import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { CartContext } from './contexts';
import { useAuth } from './useAuth';

const EMPTY_CART = {
  id: null,
  items: [],
  itemCount: 0,
  totalQuantity: 0,
  totalAmount: 0,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }

    setLoading(true);
    try {
      const res = await api.get('/cart');
      setCart(res.data || EMPTY_CART);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      Promise.resolve().then(() => {
        if (active) {
          setCart(EMPTY_CART);
          setLoading(false);
        }
      });
      return () => {
        active = false;
      };
    }

    api.get('/cart')
      .then((res) => {
        if (active) setCart(res.data || EMPTY_CART);
      })
      .catch(() => {
        if (active) setCart(EMPTY_CART);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const addToCart = async (productId, quantity = 1) => {
    const res = await api.post('/cart/items', { productId, quantity });
    setCart(res.data);
    return res.data;
  };

  const updateItemQuantity = async (itemId, quantity) => {
    const res = await api.patch(`/cart/items/${itemId}`, { quantity });
    setCart(res.data);
    return res.data;
  };

  const removeItem = async (itemId) => {
    const res = await api.delete(`/cart/items/${itemId}`);
    setCart(res.data);
    return res.data;
  };

  const clearCart = async () => {
    const res = await api.delete('/cart');
    setCart(res.data || EMPTY_CART);
    return res.data;
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        refreshCart,
        addToCart,
        updateItemQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
