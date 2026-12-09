const ORDER_VARIANT = {
  pending: 'status-warning',
  processing: 'status-info',
  shipped: 'status-info',
  delivered: 'status-success',
  cancelled: 'status-danger',
};

export function OrderStatusBadge({ status }) {
  const variant = ORDER_VARIANT[status] || 'status-info';
  return <span className={`status-badge ${variant}`}>{status}</span>;
}

export function StockStatusBadge({ stockQuantity }) {
  if (stockQuantity <= 0) {
    return <span className="status-badge status-danger">Out of stock</span>;
  }
  if (stockQuantity <= 5) {
    return <span className="status-badge status-warning">Only {stockQuantity} left</span>;
  }
  return <span className="status-badge status-success">In stock ({stockQuantity})</span>;
}
