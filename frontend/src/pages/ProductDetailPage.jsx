import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Store } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    api
      .get(`/products/${id}`)
      .then((res) => setProduct(res.data.product))
      .catch(() => setMessage({ type: 'error', text: 'Product not found' }))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAdd = async () => {
    if (!user) return navigate('/login');
    if (user.role !== 'customer') {
      setMessage({ type: 'error', text: 'Sign in as a customer to place items in a cart.' });
      return;
    }
    try {
      await addToCart(product._id, quantity);
      setMessage({ type: 'success', text: `Added ${quantity} unit(s) to your cart.` });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to add item' });
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-500">Loading product...</div>;
  if (!product) return <div className="p-10 text-center text-rose-600">{message.text || 'Not found'}</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-indigo-600 mb-6">
        <ArrowLeft className="w-4 h-4" />
        Back to marketplace
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-sm">
        <div className="bg-slate-100 min-h-[300px]">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">No Image</div>
          )}
        </div>

        <div className="p-6 sm:p-8 flex flex-col">
          <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            {product.category}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{product.name}</h1>

          <div className="flex items-center gap-2 text-sm text-slate-500 mt-2">
            <Store className="w-4 h-4" />
            <span>Sold by {product.vendor?.storeName || product.vendor?.name}</span>
          </div>

          <p className="text-3xl font-bold text-slate-900 mt-6">
            ₹{product.price.toLocaleString('en-IN')}
          </p>

          <p className="text-slate-600 mt-4 leading-relaxed">{product.description}</p>

          <div className="mt-6">
            <span
              className={`inline-block text-sm font-semibold px-3 py-1 rounded-full ${
                product.stock === 0
                  ? 'bg-rose-100 text-rose-700'
                  : product.stock <= 5
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {product.stock === 0 ? 'Out of stock' : `${product.stock} available in stock`}
            </span>
          </div>

          {message.text && (
            <div
              className={`mt-4 p-3 rounded-lg text-sm border ${
                message.type === 'error'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="mt-auto pt-6 flex items-center gap-3">
            <input
              type="number"
              min={1}
              max={Math.max(1, product.stock)}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Math.min(product.stock || 1, Number(e.target.value))))}
              disabled={product.stock === 0}
              className="w-20 px-3 py-2.5 border border-slate-300 rounded-lg text-center font-semibold"
            />
            <button
              disabled={product.stock === 0}
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 disabled:bg-slate-300"
            >
              <ShoppingCart className="w-4 h-4" />
              {product.stock === 0 ? 'Unavailable' : 'Add to Cart'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
