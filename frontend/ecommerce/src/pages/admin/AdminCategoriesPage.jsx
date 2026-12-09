import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import AdminNav from '../../components/AdminNav';
import { EmptyState, InlineMessage, LoadingState } from '../../components/StateMessage';
import { useToast } from '../../context/useToast';

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    api.get('/categories')
      .then((res) => {
        if (active) setCategories(res.data || []);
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

  const loadCategories = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (name.trim().length < 2) {
      setFormError('Category name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, {
          name: name.trim(),
          description: description.trim() || null,
        });
        showToast('Category updated.', 'success');
      } else {
        await api.post('/categories', {
          name: name.trim(),
          description: description.trim() || null,
        });
        showToast('Category created.', 'success');
      }
      resetForm();
      loadCategories();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    setFormError('');
    try {
      await api.delete(`/categories/${cat.id}`);
      setConfirmDeleteId(null);
      showToast(`Deleted category "${cat.name}".`, 'success');
      loadCategories();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1>Manage Categories</h1>
      </div>

      <AdminNav />

      <div className="split-layout">
        <div className="card table-wrap">
          <h2 style={{ marginTop: 0 }}>Categories ({categories.length})</h2>
          {loading ? (
            <LoadingState message="Loading categories..." />
          ) : categories.length === 0 ? (
            <EmptyState title="No categories yet" description="Create your first product category." />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Slug</th>
                  <th>Active Products</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td style={{ fontWeight: 600 }}>{cat.name}</td>
                    <td className="muted">{cat.slug}</td>
                    <td>{cat.productCount}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {confirmDeleteId === cat.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(cat)}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setEditingId(cat.id);
                                setName(cat.name);
                                setDescription(cat.description || '');
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => setConfirmDeleteId(cat.id)}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <form className="card form-stack" onSubmit={handleSubmit}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0 }}>{editingId ? 'Edit Category' : 'Add Category'}</h2>
            {editingId && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>

          <InlineMessage type="error" message={formError} />

          <div className="field">
            <label htmlFor="cat-name">Category Name</label>
            <input
              id="cat-name"
              type="text"
              className="input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="cat-desc">Description</label>
            <textarea
              id="cat-desc"
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Save Category' : 'Create Category'}
          </button>
        </form>
      </div>
    </div>
  );
}
