import { Outlet } from 'react-router-dom';
import { useToast } from '../context/useToast';
import Navbar from './Navbar';

export default function Layout() {
  const { toasts, dismissToast } = useToast();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="container main-content">
        <Outlet />
      </main>
      {toasts.length > 0 && (
        <aside className="toast-stack" aria-live="polite" aria-label="Notifications">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast toast-${toast.type}`}>
              <span>{toast.message}</span>
              <button
                type="button"
                className="toast-close"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
              >
                &times;
              </button>
            </div>
          ))}
        </aside>
      )}
      <footer className="footer">
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
          <span>Oderra&apos;sCraft — Mini E-commerce Management System</span>
          <span>TECH4YOUTH Full-Stack Capstone Project</span>
        </div>
      </footer>
    </div>
  );
}
