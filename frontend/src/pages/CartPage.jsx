import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Minus, Plus, AlertTriangle } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { cart, fetchCart, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleQtyChange = async (productId, newQty) => {
    if (newQty <= 0) return;
    setError('');
    try {
      await updateQuantity(productId, newQty);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update quantity');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Shopping Cart</h1>

      {cart.warnings?.length > 0 && (
        <div className="mb-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4" /> Stock Notice
          </div>
          {cart.warnings.map((w, idx) => (
            <p key={idx}>{w}</p>
          ))}
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {cart.items.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <p className="text-slate-500 mb-4">Your cart is empty.</p>
          <Link to="/" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {cart.items.map(({ product, quantity, unitPrice, lineTotal, inStock }) => (
              <div
                key={product._id}
                className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="w-20 h-20 rounded-lg bg-slate-100 overflow-hidden shrink-0">
                  {product.imageUrl && (
                    <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <Link to={`/products/${product._id}`} className="font-semibold text-slate-900 hover:text-indigo-600">
                    {product.name}
                  </Link>
                  <p className="text-xs text-slate-500">
                    Latest DB price: ₹{unitPrice.toLocaleString('en-IN')} · Stock: {product.stock}
                  </p>
                  {!inStock && (
                    <p className="text-xs text-rose-600 font-semibold mt-1">
                      Exceeds available stock — reduce quantity to checkout.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-slate-300 rounded-lg">
                    <button
                      onClick={() => handleQtyChange(product._id, quantity - 1)}
                      disabled={quantity <= 1}
                      className="p-1.5 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-semibold">{quantity}</span>
                    <button
                      onClick={() => handleQtyChange(product._id, quantity + 1)}
                      disabled={quantity >= product.stock}
                      className="p-1.5 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="w-24 text-right font-bold text-slate-900">
                    ₹{lineTotal.toLocaleString('en-IN')}
                  </div>
                  <button
                    onClick={() => removeFromCart(product._id)}
                    className="p-1.5 text-rose-500 hover:text-rose-700"
                    title="Remove"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 h-fit shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>₹{cart.subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-emerald-600 font-medium">Free</span>
              </div>
              <div className="pt-3 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
                <span>Total</span>
                <span>₹{cart.total.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-3">
              Final total is verified on the server using live database prices.
            </p>
            <button
              onClick={() => navigate('/checkout')}
              className="mt-5 w-full py-2.5 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
