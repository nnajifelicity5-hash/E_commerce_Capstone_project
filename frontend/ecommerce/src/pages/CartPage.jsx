import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, resolveMediaUrl } from '../api/client';
import { EmptyState, InlineMessage, LoadingState } from '../components/StateMessage';
import { useAuth } from '../context/useAuth';
import { useCart } from '../context/useCart';
import { formatCurrency } from '../utils/format';

export default function CartPage() {
  const { user } = useAuth();
  const { cart, loading, updateItemQuantity, removeItem, clearCart, refreshCart } = useCart();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [notes, setNotes] = useState('');
  const [busyItemId, setBusyItemId] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState('');

  const handleQtyChange = async (item, nextQty) => {
    if (nextQty < 1 || nextQty > item.stock_quantity) return;
    setError('');
    setBusyItemId(item.id);
    try {
      await updateItemQuantity(item.id, nextQty);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId) => {
    setError('');
    setBusyItemId(itemId);
    try {
      await removeItem(itemId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyItemId(null);
    }
  };

  const handleClear = async () => {
    setError('');
    try {
      await clearCart();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');

    if (shippingAddress.trim().length < 5) {
      setError('Please provide a valid shipping address (at least 5 characters).');
      return;
    }

    setPlacingOrder(true);
    try {
      const res = await api.post('/orders', {
        shippingAddress: shippingAddress.trim(),
        notes: notes.trim() || undefined,
      });
      await refreshCart();
      navigate(`/orders/${res.data.id}`, {
        state: { justPlaced: true },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) return <LoadingState message="Loading your shopping cart..." />;

  return (
    <div>
      <div className="page-header">
        <h1>Shopping Cart</h1>
        {cart.items.length > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleClear}>
            Clear Cart
          </button>
        )}
      </div>

      <InlineMessage type="error" message={error} />

      {cart.items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Browse our catalog and add items to begin checkout."
          action={
            <Link to="/" className="btn btn-primary">
              Browse Products
            </Link>
          }
        />
      ) : (
        <div className="split-layout">
          <div className="card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Subtotal</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {cart.items.map((item) => {
                  const thumb = resolveMediaUrl(item.image_url);
                  const isBusy = busyItemId === item.id;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {thumb && (
                            <img
                              src={thumb}
                              alt={item.name}
                              style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px' }}
                            />
                          )}
                          <div>
                            <Link to={`/products/${item.product_id}`} style={{ fontWeight: 600 }}>
                              {item.name}
                            </Link>
                            <div className="muted" style={{ fontSize: '0.8rem' }}>
                              {item.category_name} &middot; {item.stock_quantity} in stock
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{formatCurrency(item.price)}</td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy || item.quantity <= 1}
                            onClick={() => handleQtyChange(item, item.quantity - 1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                          >
                            -
                          </button>
                          <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: 600 }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isBusy || item.quantity >= item.stock_quantity}
                            onClick={() => handleQtyChange(item, item.quantity + 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{formatCurrency(item.subtotal)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isBusy}
                          onClick={() => handleRemove(item.id)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <form className="card form-stack" onSubmit={handleCheckout}>
            <h2 style={{ margin: 0 }}>Order Summary</h2>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">Total Items</span>
              <strong>{cart.totalQuantity}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border)' }}>
              <span>Total Amount</span>
              <strong>{formatCurrency(cart.totalAmount)}</strong>
            </div>

            <div className="field">
              <label htmlFor="checkout-address">Shipping Address</label>
              <textarea
                id="checkout-address"
                className="textarea"
                required
                minLength={5}
                placeholder="Street address, apartment, city..."
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="checkout-notes">Delivery Notes (Optional)</label>
              <input
                id="checkout-notes"
                type="text"
                className="input"
                placeholder="Gate code, drop-off preference..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={placingOrder}>
              {placingOrder ? 'Placing Order...' : `Place Order (${formatCurrency(cart.totalAmount)})`}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
