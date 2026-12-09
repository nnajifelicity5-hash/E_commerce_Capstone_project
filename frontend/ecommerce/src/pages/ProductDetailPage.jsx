import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, resolveMediaUrl } from '../api/client';
import { ErrorState, InlineMessage, LoadingState } from '../components/StateMessage';
import { StockStatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/useAuth';
import { useCart } from '../context/useCart';
import { useToast } from '../context/useToast';
import { formatCurrency } from '../utils/format';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [adding, setAdding] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    api.get(`/products/${id}`, { auth: false })
      .then((res) => {
        if (active) {
          setProduct(res.data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, reloadTick]);

  const loadProduct = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }

    setAdding(true);
    setFormError('');
    try {
      await addToCart(product.id, quantity);
      showToast(`Added ${quantity} × "${product.name}" to your cart.`, 'success');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <LoadingState message="Loading product details..." />;
  if (error) {
    return (
      <div>
        <ErrorState message={error} onRetry={loadProduct} />
        <div style={{ marginTop: '1rem' }}>
          <Link to="/" className="btn btn-secondary">Back to Storefront</Link>
        </div>
      </div>
    );
  }
  if (!product) return null;

  const imageSrc = resolveMediaUrl(product.image_url);

  return (
    <div>
      <p style={{ marginTop: 0 }}>
        <Link to="/" className="muted" style={{ fontSize: '0.92rem' }}>
          &larr; Back to Storefront
        </Link>
      </p>

      <div className="card detail-layout">
        <div className="product-thumb" style={{ borderRadius: '10px', border: '1px solid var(--border)' }}>
          {imageSrc ? (
            <img src={imageSrc} alt={product.name} />
          ) : (
            <span className="muted">{product.category_name}</span>
          )}
        </div>

        <div className="form-stack">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span className="pill active" style={{ cursor: 'default' }}>{product.category_name}</span>
            <StockStatusBadge stockQuantity={product.stock_quantity} />
          </div>

          <h1 style={{ margin: 0 }}>{product.name}</h1>

          <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>
            {formatCurrency(product.price)}
          </div>

          <p className="muted" style={{ margin: 0 }}>
            {product.description || 'No description provided for this product.'}
          </p>

          <form onSubmit={handleAddToCart} style={{ display: 'flex', gap: '0.75rem', alignItems: 'end', flexWrap: 'wrap', marginTop: '0.5rem' }}>
            <div className="field" style={{ width: '110px' }}>
              <label htmlFor="product-qty">Quantity</label>
              <input
                id="product-qty"
                type="number"
                className="input"
                min="1"
                max={Math.max(1, product.stock_quantity)}
                value={quantity}
                disabled={product.stock_quantity <= 0}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={adding || product.stock_quantity <= 0}
            >
              {adding ? 'Adding...' : product.stock_quantity <= 0 ? 'Out of Stock' : 'Add to Cart'}
            </button>

            {isAuthenticated && (
              <Link to="/cart" className="btn btn-secondary">
                Go to Cart
              </Link>
            )}
          </form>
          <InlineMessage type="error" message={formError} />
        </div>
      </div>
    </div>
  );
}
