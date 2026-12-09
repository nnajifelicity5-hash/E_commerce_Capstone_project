import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { ErrorState, InlineMessage, LoadingState } from '../components/StateMessage';
import { OrderStatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatDate } from '../utils/format';

export default function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const justPlaced = Boolean(location.state?.justPlaced);

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    api.get(`/orders/${id}`)
      .then((res) => {
        if (active) {
          setOrder(res.data);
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

  const loadOrder = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  if (loading) return <LoadingState message="Loading order details..." />;
  if (error) {
    return (
      <div>
        <ErrorState message={error} onRetry={loadOrder} />
        <div style={{ marginTop: '1rem' }}>
          <Link to="/orders" className="btn btn-secondary">Back to Orders</Link>
        </div>
      </div>
    );
  }
  if (!order) return null;

  return (
    <div>
      <p style={{ marginTop: 0 }}>
        <Link to="/orders" className="muted" style={{ fontSize: '0.92rem' }}>
          &larr; Back to Orders
        </Link>
      </p>

      {justPlaced && (
        <div style={{ marginBottom: '1rem' }}>
          <InlineMessage
            type="success"
            message={`Order ${order.order_number} has been placed successfully.`}
          />
        </div>
      )}

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="page-header" style={{ marginBottom: '0.75rem' }}>
          <div>
            <h1 style={{ fontSize: '1.45rem' }}>{order.order_number}</h1>
            <p className="muted" style={{ margin: '0.2rem 0 0', fontSize: '0.9rem' }}>
              Placed on {formatDate(order.created_at)}
            </p>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <div className="form-grid-2">
          <div>
            <div className="muted" style={{ fontSize: '0.82rem', fontWeight: 600 }}>SHIPPING ADDRESS</div>
            <p style={{ margin: '0.25rem 0 0' }}>{order.shipping_address}</p>
          </div>
          <div>
            <div className="muted" style={{ fontSize: '0.82rem', fontWeight: 600 }}>CUSTOMER</div>
            <p style={{ margin: '0.25rem 0 0' }}>
              {order.customer_name} ({order.customer_email})
            </p>
          </div>
        </div>

        {order.notes && (
          <p className="muted" style={{ marginBottom: 0, marginTop: '0.75rem' }}>
            <strong>Notes:</strong> {order.notes}
          </p>
        )}
      </div>

      <div className="card table-wrap">
        <h2 style={{ marginTop: 0 }}>Order Items</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Unit Price</th>
              <th>Quantity</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {(order.items || []).map((item) => (
              <tr key={item.id}>
                <td style={{ fontWeight: 600 }}>{item.product_name}</td>
                <td>{formatCurrency(item.unit_price)}</td>
                <td>{item.quantity}</td>
                <td style={{ fontWeight: 600 }}>{formatCurrency(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', fontSize: '1.2rem' }}>
          <strong>Total: {formatCurrency(order.total_amount)}</strong>
        </div>
      </div>
    </div>
  );
}
