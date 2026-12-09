import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/useAuth';
import { useCart } from '../context/useCart';
import { useToast } from '../context/useToast';
import { formatCurrency } from '../utils/format';
import { StockStatusBadge } from './StatusBadge';

export default function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const imageSrc = resolveMediaUrl(product.image_url);

  const handleAdd = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/products/${product.id}` } });
      return;
    }

    setAdding(true);
    try {
      await addToCart(product.id, 1);
      showToast(`Added "${product.name}" to your cart.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-thumb">
        {imageSrc ? (
          <img src={imageSrc} alt={product.name} loading="lazy" />
        ) : (
          <span className="muted" style={{ fontSize: '0.88rem', padding: '1rem', textAlign: 'center' }}>
            {product.category_name}
          </span>
        )}
      </Link>

      <div className="product-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
          <span className="muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
            {product.category_name}
          </span>
          <StockStatusBadge stockQuantity={product.stock_quantity} />
        </div>

        <Link to={`/products/${product.id}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>

        <div className="product-price">{formatCurrency(product.price)}</div>

        <div className="product-actions">
          <Link to={`/products/${product.id}`} className="btn btn-secondary btn-sm">
            Details
          </Link>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={adding || product.stock_quantity <= 0}
            onClick={handleAdd}
          >
            {adding ? 'Adding...' : product.stock_quantity <= 0 ? 'Sold Out' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  );
}
