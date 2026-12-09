import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { EmptyState, ErrorState, LoadingState } from '../components/StateMessage';
import { OrderStatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatDate } from '../utils/format';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    api.get('/orders/my')
      .then((res) => {
        if (active) {
          setOrders(res.data || []);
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
  }, [reloadTick]);

  const loadOrders = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  return (
    <div>
      <div className="page-header">
        <h1>My Order History</h1>
        <Link to="/" className="btn btn-secondary btn-sm">
          Continue Shopping
        </Link>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : loading ? (
        <LoadingState message="Loading your orders..." />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders placed yet"
          description="Once you check out from your cart, your orders will appear here."
          action={
            <Link to="/" className="btn btn-primary">
              Explore Products
            </Link>
          }
        />
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Date</th>
                <th>Items</th>
                <th>Status</th>
                <th>Total</th>
                <th aria-label="Details" />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td style={{ fontWeight: 600 }}>{order.order_number}</td>
                  <td className="muted">{formatDate(order.created_at)}</td>
                  <td>{order.totalUnits} unit(s)</td>
                  <td><OrderStatusBadge status={order.status} /></td>
                  <td style={{ fontWeight: 600 }}>{formatCurrency(order.total_amount)}</td>
                  <td>
                    <Link to={`/orders/${order.id}`} className="btn btn-secondary btn-sm">
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
