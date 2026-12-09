import { NavLink } from 'react-router-dom';

export default function AdminNav() {
  return (
    <div className="admin-tabs" role="navigation" aria-label="Admin Navigation">
      <NavLink to="/admin" end className={({ isActive }) => `pill ${isActive ? 'active' : ''}`}>
        Sales Summary
      </NavLink>
      <NavLink to="/admin/products" className={({ isActive }) => `pill ${isActive ? 'active' : ''}`}>
        Manage Products
      </NavLink>
      <NavLink to="/admin/categories" className={({ isActive }) => `pill ${isActive ? 'active' : ''}`}>
        Manage Categories
      </NavLink>
      <NavLink to="/admin/orders" className={({ isActive }) => `pill ${isActive ? 'active' : ''}`}>
        Manage Orders
      </NavLink>
    </div>
  );
}
