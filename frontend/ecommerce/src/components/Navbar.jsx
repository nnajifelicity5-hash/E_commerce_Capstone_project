import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useCart } from '../context/useCart';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark" aria-hidden="true">OC</span>
          <span>Oderra&apos;sCraft</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav
          id="primary-navigation"
          aria-label="Primary Navigation"
          className={`nav-links ${menuOpen ? 'open' : ''}`}
        >
          <NavLink to="/" end className="nav-link" onClick={closeMenu}>
            Storefront
          </NavLink>

          {isAuthenticated && (
            <>
              <NavLink to="/cart" className="nav-link" onClick={closeMenu}>
                Cart
                <span className="badge-count" aria-label={`${cart.totalQuantity} items in cart`}>
                  {cart.totalQuantity || 0}
                </span>
              </NavLink>
              <NavLink to="/orders" className="nav-link" onClick={closeMenu}>
                Orders
              </NavLink>
              <NavLink to="/profile" className="nav-link" onClick={closeMenu}>
                {user.fullName.split(' ')[0]}
              </NavLink>
            </>
          )}

          {isAdmin && (
            <NavLink to="/admin" className="nav-link" onClick={closeMenu}>
              Admin
            </NavLink>
          )}

          {isAuthenticated ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Log Out
            </button>
          ) : (
            <>
              <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                Log In
              </NavLink>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMenu}>
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
