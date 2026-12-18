import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function ProductListPage() {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const res = await api.get('/products', {
          params: { search, category, sort },
        });
        setProducts(res.data.products);
        setCategories(['All', ...res.data.categories]);
      } finally {
        setLoading(false);
      }
    };
    const timer = setTimeout(fetchProducts, 200);
    return () => clearTimeout(timer);
  }, [search, category, sort]);

  const handleQuickAdd = async (product) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      setFeedback('Only customer accounts can add items to cart.');
      setTimeout(() => setFeedback(''), 3000);
      return;
    }
    try {
      await addToCart(product._id, 1);
      setFeedback(`Added "${product.name}" to cart.`);
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not add to cart');
    }
    setTimeout(() => setFeedback(''), 3000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Marketplace</h1>
          <p className="text-slate-500 mt-1">Browse products from verified vendors with real-time stock.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg bg-white text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="stock_desc">Highest Stock</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
              category === cat
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-indigo-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="mb-5 p-3 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-sm font-medium">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-slate-500">Loading products...</div>
      ) : products.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-xl border border-slate-200 text-slate-500">
          No products match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <div
              key={product._id}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
            >
              <Link to={`/products/${product._id}`} className="block aspect-[4/3] bg-slate-100 overflow-hidden">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover hover:scale-105 transition"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                    No Image
                  </div>
                )}
              </Link>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                  <span>{product.category}</span>
                  <span
                    className={`font-semibold ${
                      product.stock === 0
                        ? 'text-rose-600'
                        : product.stock <= 5
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {product.stock === 0 ? 'Out of stock' : `${product.stock} in stock`}
                  </span>
                </div>
                <Link
                  to={`/products/${product._id}`}
                  className="font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1"
                >
                  {product.name}
                </Link>
                <p className="text-xs text-slate-500 mt-0.5">
                  by {product.vendor?.storeName || product.vendor?.name || 'Vendor'}
                </p>
                <div className="mt-auto pt-4 flex items-center justify-between">
                  <span className="text-lg font-bold text-slate-900">₹{product.price.toLocaleString('en-IN')}</span>
                  <button
                    disabled={product.stock === 0}
                    onClick={() => handleQuickAdd(product)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
