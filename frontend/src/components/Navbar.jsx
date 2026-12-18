import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Store, Package, LayoutDashboard, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-indigo-600">
          <Store className="w-6 h-6" />
          <span>MarketHub</span>
        </Link>

        <nav className="flex items-center gap-3 sm:gap-5 text-sm font-medium">
          <Link to="/" className="text-slate-600 hover:text-indigo-600">
            Products
          </Link>

          {user?.role === 'customer' && (
            <>
              <Link to="/orders" className="text-slate-600 hover:text-indigo-600 flex items-center gap-1">
                <Package className="w-4 h-4" />
                <span className="hidden sm:inline">My Orders</span>
              </Link>
              <Link
                to="/cart"
                className="relative flex items-center gap-1 text-slate-700 hover:text-indigo-600 bg-slate-100 px-3 py-1.5 rounded-lg"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Cart</span>
                {cart.totalQuantity > 0 && (
                  <span className="ml-1 bg-indigo-600 text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {cart.totalQuantity}
                  </span>
                )}
              </Link>
            </>
          )}

          {user?.role === 'vendor' && (
            <Link to="/vendor" className="text-slate-600 hover:text-indigo-600 flex items-center gap-1">
              <LayoutDashboard className="w-4 h-4" />
              <span>Vendor Portal</span>
            </Link>
          )}

          {user?.role === 'admin' && (
            <Link to="/admin" className="text-slate-600 hover:text-indigo-600 flex items-center gap-1">
              <LayoutDashboard className="w-4 h-4" />
              <span>Admin Panel</span>
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="hidden md:flex items-center gap-1.5 text-slate-700">
                <User className="w-4 h-4 text-slate-400" />
                <span>{user.name}</span>
                <span className="text-xs uppercase bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-semibold">
                  {user.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 text-rose-600 hover:text-rose-700"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="px-3 py-1.5 text-slate-700 hover:text-indigo-600">
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
