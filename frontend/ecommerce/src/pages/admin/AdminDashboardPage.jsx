import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import { ErrorState, LoadingState } from '../../components/StateMessage';
import { OrderStatusBadge, StockStatusBadge } from '../../components/StatusBadge';
import { formatCurrency } from '../../utils/format';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    api.get('/orders/summary')
      .then((res) => {
        if (active) {
          setSummary(res.data);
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

  const loadSummary = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  return (
    <div>
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <Link to="/admin/products" className="btn btn-primary btn-sm">
          + Add Product
        </Link>
      </div>

      <AdminNav />

      {error ? (
        <ErrorState message={error} onRetry={loadSummary} />
      ) : loading ? (
        <LoadingState message="Loading sales summary..." />
      ) : summary && (
        <>
          <div className="stats-grid">
            <div className="card">
              <div className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>TOTAL ORDERS</div>
              <div className="stat-value">{summary.overview.totalOrders}</div>
            </div>
            <div className="card">
              <div className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>TOTAL REVENUE</div>
              <div className="stat-value">{formatCurrency(summary.overview.totalRevenue)}</div>
            </div>
            <div className="card">
              <div className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>AVG ORDER VALUE</div>
              <div className="stat-value">{formatCurrency(summary.overview.averageOrderValue)}</div>
            </div>
            <div className="card">
              <div className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>LARGEST ORDER</div>
              <div className="stat-value">{formatCurrency(summary.overview.maxOrderValue)}</div>
            </div>
          </div>

          <div className="split-layout">
            <div className="card table-wrap">
              <h2 style={{ marginTop: 0 }}>Top Selling Products</h2>
              {summary.topProducts.length === 0 ? (
                <p className="muted">No completed sales recorded yet.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Units Sold</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.topProducts.map((item) => (
                      <tr key={item.product_id || item.product_name}>
                        <td style={{ fontWeight: 600 }}>{item.product_name}</td>
                        <td>{item.unitsSold}</td>
                        <td>{formatCurrency(item.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="card table-wrap">
              <h2 style={{ marginTop: 0 }}>Orders by Status</h2>
              {summary.ordersByStatus.length === 0 ? (
                <p className="muted">No orders yet.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Count</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.ordersByStatus.map((row) => (
                      <tr key={row.status}>
                        <td><OrderStatusBadge status={row.status} /></td>
                        <td>{row.count}</td>
                        <td>{formatCurrency(row.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="card table-wrap" style={{ marginTop: '1.5rem' }}>
            <h2 style={{ marginTop: 0 }}>Low-Stock Alerts (&le; 5 units)</h2>
            {summary.lowStockProducts.length === 0 ? (
              <p className="muted" style={{ marginBottom: 0 }}>All active products have healthy stock levels.</p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Stock Status</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.lowStockProducts.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }}>{p.name}</td>
                      <td>{formatCurrency(p.price)}</td>
                      <td><StockStatusBadge stockQuantity={p.stock_quantity} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
