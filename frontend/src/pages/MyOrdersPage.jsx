import { useEffect, useState } from 'react';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchOrders = async () => {
    try {
      const res = await api.get('/orders/my-orders');
      setOrders(res.data.orders);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleCancel = async (orderId) => {
    if (!window.confirm('Cancel this order and restore product stock?')) return;
    try {
      await api.patch(`/orders/${orderId}/status`, { status: 'CANCELLED' });
      fetchOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel order');
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-500">Loading your orders...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">My Orders</h1>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 text-rose-700 text-sm border border-rose-200">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500">
          You haven't placed any orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">
                    Order ID: <span className="font-mono text-slate-700">{order._id}</span>
                  </p>
                  <p className="text-xs text-slate-400">
                    Placed on {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={order.status} />
                  {order.status === 'PENDING' && (
                    <button
                      onClick={() => handleCancel(order._id)}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 space-y-2 text-sm">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>
                      {item.name} × {item.quantity}{' '}
                      <span className="text-xs text-slate-400">
                        (₹{item.priceAtPurchase.toLocaleString('en-IN')} each)
                      </span>
                    </span>
                    <span className="font-medium">₹{item.lineTotal.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between text-sm">
                <span className="text-slate-500">
                  Ship to: {order.shippingAddress.city}, {order.shippingAddress.postalCode}
                </span>
                <span className="font-bold text-slate-900">
                  Total: ₹{order.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
