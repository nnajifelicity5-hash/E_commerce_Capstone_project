import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ProductCard from '../components/ProductCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateMessage';

export default function HomeCatalogPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    inStock: false,
    sort: 'newest',
    page: 1,
  });

  const [reloadTick, setReloadTick] = useState(0);

  const updateFilters = (updater) => {
    setLoading(true);
    setFilters((prev) => (typeof updater === 'function' ? updater(prev) : updater));
  };

  useEffect(() => {
    api.get('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.category) params.set('category', filters.category);
    if (filters.minPrice !== '') params.set('minPrice', filters.minPrice);
    if (filters.maxPrice !== '') params.set('maxPrice', filters.maxPrice);
    if (filters.inStock) params.set('inStock', 'true');
    if (filters.sort) params.set('sort', filters.sort);
    params.set('page', String(filters.page));
    params.set('limit', '12');

    api.get(`/products?${params.toString()}`, { auth: false })
      .then((res) => {
        if (!active) return;
        setProducts(res.data || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
        setError('');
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
  }, [filters, reloadTick]);

  const fetchProducts = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const reupdateFilters = () => {
    setSearchInput('');
    updateFilters({
      search: '',
      category: '',
      minPrice: '',
      maxPrice: '',
      inStock: false,
      sort: 'newest',
      page: 1,
    });
  };

  return (
    <div>
      <section className="hero">
        <h1>Discover Everyday Essentials</h1>
        <p>
          Browse curated electronics, apparel, workspace gear, and stationery—backed by live MySQL
          inventory and instant order tracking.
        </p>
      </section>

      <form className="card filters-bar" onSubmit={handleSearchSubmit}>
        <div className="field">
          <label htmlFor="catalog-search">Search Products</label>
          <input
            id="catalog-search"
            type="search"
            className="input"
            placeholder="Search by name or description..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="min-price">Min Price (₦)</label>
          <input
            id="min-price"
            type="number"
            min="0"
            step="0.01"
            className="input"
            placeholder="0"
            value={filters.minPrice}
            onChange={(e) => updateFilters((prev) => ({ ...prev, minPrice: e.target.value, page: 1 }))}
          />
        </div>

        <div className="field">
          <label htmlFor="max-price">Max Price (₦)</label>
          <input
            id="max-price"
            type="number"
            min="0"
            step="0.01"
            className="input"
            placeholder="Any"
            value={filters.maxPrice}
            onChange={(e) => updateFilters((prev) => ({ ...prev, maxPrice: e.target.value, page: 1 }))}
          />
        </div>

        <div className="field">
          <label htmlFor="sort-select">Sort By</label>
          <select
            id="sort-select"
            className="select"
            value={filters.sort}
            onChange={(e) => updateFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))}
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit" className="btn btn-primary">
            Search
          </button>
          <button type="button" className="btn btn-secondary" onClick={reupdateFilters}>
            Reset
          </button>
        </div>
      </form>

      <div className="category-pills" role="group" aria-label="Filter by category">
        <button
          type="button"
          className={`pill ${filters.category === '' ? 'active' : ''}`}
          onClick={() => updateFilters((prev) => ({ ...prev, category: '', page: 1 }))}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`pill ${filters.category === cat.slug ? 'active' : ''}`}
            onClick={() => updateFilters((prev) => ({ ...prev, category: cat.slug, page: 1 }))}
          >
            {cat.name} ({cat.productCount})
          </button>
        ))}
        <label className="pill" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(e) => updateFilters((prev) => ({ ...prev, inStock: e.target.checked, page: 1 }))}
          />
          In Stock Only
        </label>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={fetchProducts} />
      ) : loading ? (
        <LoadingState message="Loading product catalog..." />
      ) : products.length === 0 ? (
        <EmptyState
          title="No matching products found"
          description="Try clearing your search or adjusting your price and category filters."
          action={
            <button type="button" className="btn btn-secondary" onClick={reupdateFilters}>
              Clear All Filters
            </button>
          }
        />
      ) : (
        <>
          <p className="muted" style={{ marginTop: 0, marginBottom: '1rem', fontSize: '0.9rem' }}>
            Showing {products.length} of {pagination.total} product(s)
          </p>

          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => updateFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
              >
                Previous
              </button>
              <span className="muted" style={{ fontSize: '0.9rem' }}>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => updateFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
