import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateMessage';
import { OrderStatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/useToast';
import { formatCurrency, formatDate } from '../../utils/format';

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());

    api.get(`/orders?${params.toString()}`)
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
  }, [statusFilter, search, reloadTick]);

  const loadOrders = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      showToast(`Order #${orderId} status updated to "${nextStatus}".`, 'success');
      loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Manage Orders</h1>
      </div>

      <AdminNav />

      <div className="card" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        <div className="field" style={{ flex: '1 1 240px' }}>
          <label htmlFor="admin-order-search">Search Orders or Customers</label>
          <input
            id="admin-order-search"
            type="search"
            className="input"
            placeholder="Order number, customer name, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="field" style={{ width: '200px' }}>
          <label htmlFor="admin-order-status">Filter by Status</label>
          <select
            id="admin-order-status"
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} style={{ textTransform: 'capitalize' }}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="card table-wrap">
        {error ? (
          <ErrorState message={error} onRetry={loadOrders} />
        ) : loading ? (
          <LoadingState message="Loading orders..." />
        ) : orders.length === 0 ? (
          <EmptyState title="No orders found" description="No customer orders match your current filters." />
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
                <th>Update Status</th>
                <th aria-label="Details" />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td style={{ fontWeight: 600 }}>{order.order_number}</td>
                  <td>
                    <div>{order.customer_name}</div>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>{order.customer_email}</div>
                  </td>
                  <td className="muted">{formatDate(order.created_at)}</td>
                  <td style={{ fontWeight: 600 }}>{formatCurrency(order.total_amount)}</td>
                  <td><OrderStatusBadge status={order.status} /></td>
                  <td>
                    <select
                      aria-label={`Update status for ${order.order_number}`}
                      className="select"
                      style={{ minWidth: '130px' }}
                      disabled={updatingId === order.id || order.status === 'cancelled'}
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <Link to={`/orders/${order.id}`} className="btn btn-secondary btn-sm">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
