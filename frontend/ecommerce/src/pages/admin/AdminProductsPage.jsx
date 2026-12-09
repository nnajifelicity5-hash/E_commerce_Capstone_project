import { useEffect, useState } from 'react';
import { api, resolveMediaUrl } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import { EmptyState, InlineMessage, LoadingState } from '../../components/StateMessage';
import { StockStatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/useToast';
import { formatCurrency } from '../../utils/format';

const INITIAL_FORM = {
  name: '',
  categoryId: '',
  price: '',
  stockQuantity: '0',
  description: '',
  imageUrl: '',
  isActive: true,
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/products?includeInactive=true&limit=100'),
      api.get('/categories'),
    ])
      .then(([prodRes, catRes]) => {
        if (!active) return;
        setProducts(prodRes.data || []);
        const cats = catRes.data || [];
        setCategories(cats);
        setForm((prev) => ({
          ...prev,
          categoryId: prev.categoryId || (cats[0] ? String(cats[0].id) : ''),
        }));
      })
      .catch((err) => {
        if (active) setFormError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const loadData = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const resetForm = () => {
    setEditingId(null);
    setImageFile(null);
    setForm({
      ...INITIAL_FORM,
      categoryId: categories[0] ? String(categories[0].id) : '',
    });
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setImageFile(null);
    setForm({
      name: product.name,
      categoryId: String(product.category_id),
      price: String(product.price),
      stockQuantity: String(product.stock_quantity),
      description: product.description || '',
      imageUrl: product.image_url || '',
      isActive: Boolean(product.is_active),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.name.trim() || !form.categoryId || form.price === '') {
      setFormError('Name, category, and price are required.');
      return;
    }

    const payload = new FormData();
    payload.append('name', form.name.trim());
    payload.append('categoryId', form.categoryId);
    payload.append('price', form.price);
    payload.append('stockQuantity', form.stockQuantity || '0');
    payload.append('description', form.description.trim());
    payload.append('isActive', String(form.isActive));
    if (imageFile) {
      payload.append('image', imageFile);
    } else if (form.imageUrl.trim()) {
      payload.append('imageUrl', form.imageUrl.trim());
    }

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated successfully.', 'success');
      } else {
        await api.post('/products', payload);
        showToast('Product created successfully.', 'success');
      }
      resetForm();
      loadData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    setFormError('');
    try {
      await api.delete(`/products/${product.id}`);
      setConfirmDeleteId(null);
      showToast(`Deleted "${product.name}".`, 'success');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Manage Products</h1>
      </div>

      <AdminNav />

      <div className="split-layout">
        <div className="card table-wrap">
          <h2 style={{ marginTop: 0 }}>Product Inventory ({products.length})</h2>
          {loading ? (
            <LoadingState message="Loading products..." />
          ) : products.length === 0 ? (
            <EmptyState title="No products yet" description="Create your first product using the form." />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const thumb = resolveMediaUrl(p.image_url);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          {thumb && (
                            <img
                              src={thumb}
                              alt={p.name}
                              style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px' }}
                            />
                          )}
                          <span style={{ fontWeight: 600 }}>{p.name}</span>
                        </div>
                      </td>
                      <td>{p.category_name}</td>
                      <td>{formatCurrency(p.price)}</td>
                      <td><StockStatusBadge stockQuantity={p.stock_quantity} /></td>
                      <td>
                        <span className={`status-badge ${p.is_active ? 'status-success' : 'status-danger'}`}>
                          {p.is_active ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {confirmDeleteId === p.id ? (
                            <>
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(p)}>
                                Confirm
                              </button>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setConfirmDeleteId(null)}>
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(p)}>
                                Edit
                              </button>
                              <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmDeleteId(p.id)}>
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <form className="card form-stack" onSubmit={handleSubmit}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0 }}>{editingId ? 'Edit Product' : 'Add Product'}</h2>
            {editingId && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>

          <InlineMessage type="error" message={formError} />

          <div className="field">
            <label htmlFor="prod-name">Product Name</label>
            <input
              id="prod-name"
              type="text"
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>

          <div className="field">
            <label htmlFor="prod-category">Category</label>
            <select
              id="prod-category"
              className="select"
              required
              value={form.categoryId}
              onChange={(e) => setForm((prev) => ({ ...prev, categoryId: e.target.value }))}
            >
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="prod-price">Price (₦)</label>
              <input
                id="prod-price"
                type="number"
                min="0"
                step="0.01"
                className="input"
                required
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="prod-stock">Stock Quantity</label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                step="1"
                className="input"
                required
                value={form.stockQuantity}
                onChange={(e) => setForm((prev) => ({ ...prev, stockQuantity: e.target.value }))}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="prod-desc">Description</label>
            <textarea
              id="prod-desc"
              className="textarea"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <div className="field">
            <label htmlFor="prod-image">Upload Product Image (JPEG, PNG, WebP, GIF)</label>
            <input
              id="prod-image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="input"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="field">
            <label htmlFor="prod-image-url">Or Image URL</label>
            <input
              id="prod-image-url"
              type="text"
              className="input"
              placeholder="https://... or /uploads/products/..."
              value={form.imageUrl}
              onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
            />
            Visible in public storefront
          </label>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
          </button>
        </form>
      </div>
    </div>
  );
}
