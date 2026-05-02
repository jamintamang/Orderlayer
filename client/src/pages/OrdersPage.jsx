import { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag, Search, Filter, Eye, RefreshCw,
  Clock, CheckCircle, XCircle, ChefHat, BadgeCheck, DollarSign
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const STATUS_CONFIG = {
  pending:   { label: 'Pending',   bg: 'bg-yellow-100', text: 'text-yellow-800', icon: Clock },
  preparing: { label: 'Preparing', bg: 'bg-orange-100', text: 'text-orange-700', icon: ChefHat },
  ready:     { label: 'Ready',     bg: 'bg-blue-100',   text: 'text-blue-700',   icon: BadgeCheck },
  served:    { label: 'Served',    bg: 'bg-green-100',  text: 'text-green-700',  icon: CheckCircle },
  paid:      { label: 'Paid',      bg: 'bg-emerald-100', text: 'text-emerald-700', icon: DollarSign },
  cancelled: { label: 'Cancelled', bg: 'bg-red-100',    text: 'text-red-700',    icon: XCircle },
};

const Badge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      <cfg.icon className="w-3 h-3" /> {cfg.label}
    </span>
  );
};

const OrderDetailModal = ({ order, onClose, onStatusChange }) => {
  if (!order) return null;
  const nextStatuses = {
    pending: ['preparing', 'cancelled'],
    preparing: ['ready', 'cancelled'],
    ready: ['served'],
    served: ['paid'],
    paid: [],
    cancelled: [],
  };
  const actions = nextStatuses[order.status] || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="bg-slate-900 text-white px-6 py-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Order #ORD-{order.id.toString().padStart(3, '0')}</h2>
            <p className="text-slate-400 text-sm capitalize">{order.order_type} · {order.table_number ? `Table ${order.table_number}` : 'No table'}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><XCircle className="w-6 h-6" /></button>
        </div>
        <div className="p-6">
          <div className="mb-4">
            <Badge status={order.status} />
          </div>
          <h3 className="font-semibold text-slate-700 mb-3 text-sm uppercase tracking-wide">Items</h3>
          <div className="space-y-2 mb-6">
            {(order.items || []).length === 0 ? (
              <p className="text-slate-400 text-sm">No items</p>
            ) : (
              order.items.map((item, i) => (
                <div key={i} className="flex justify-between items-center bg-slate-50 px-4 py-2.5 rounded-lg">
                  <span className="font-medium text-slate-700">{item.item_name}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-slate-500 text-sm">x{item.quantity}</span>
                    <span className="font-semibold text-slate-800">${(parseFloat(item.price_at_time) * item.quantity).toFixed(2)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="border-t pt-4 flex justify-between items-center mb-6">
            <span className="text-slate-600 font-medium">Total</span>
            <span className="text-2xl font-bold text-slate-900">${parseFloat(order.total_amount).toFixed(2)}</span>
          </div>
          {actions.length > 0 && (
            <div className="flex gap-2">
              {actions.map(s => (
                <button
                  key={s}
                  onClick={() => { onStatusChange(order.id, s); onClose(); }}
                  className={`flex-1 py-2.5 rounded-xl font-semibold text-sm transition-colors ${
                    s === 'cancelled' ? 'bg-red-100 text-red-700 hover:bg-red-200'
                    : 'bg-primary-600 text-white hover:bg-primary-700'
                  }`}
                >
                  Mark {STATUS_CONFIG[s]?.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/orders');
      setOrders(res.data);
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: newStatus });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      toast.success(`Order marked as ${newStatus}`);
    } catch {
      toast.error('Failed to update order status');
    }
  };

  const filtered = orders.filter(o => {
    const matchSearch = `#ORD-${o.id}`.includes(searchTerm) || (o.table_number || '').includes(searchTerm);
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusChange={handleStatusChange}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Orders</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage and track all restaurant orders</p>
        </div>
        <button onClick={fetchOrders} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors shadow-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-center shadow-sm">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by order ID or table..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
        <span className="text-sm text-slate-500 ml-auto">{filtered.length} order{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <RefreshCw className="w-5 h-5 animate-spin mr-2" /> Loading orders...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <ShoppingBag className="w-12 h-12 mb-3 opacity-30" />
            <p className="font-medium">No orders found</p>
            <p className="text-sm mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Order ID</th>
                <th className="px-6 py-4 font-semibold">Type / Table</th>
                <th className="px-6 py-4 font-semibold">Items</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Total</th>
                <th className="px-6 py-4 font-semibold">Time</th>
                <th className="px-6 py-4 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(order => (
                <tr key={order.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-800 font-mono">#ORD-{order.id.toString().padStart(3, '0')}</td>
                  <td className="px-6 py-4 text-slate-600 capitalize">{order.table_number ? `Table ${order.table_number}` : order.order_type}</td>
                  <td className="px-6 py-4 text-slate-600">{(order.items || []).length} item{(order.items || []).length !== 1 ? 's' : ''}</td>
                  <td className="px-6 py-4"><Badge status={order.status} /></td>
                  <td className="px-6 py-4 font-semibold text-slate-800">${parseFloat(order.total_amount).toFixed(2)}</td>
                  <td className="px-6 py-4 text-slate-500 text-sm">{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-800 font-medium"
                    >
                      <Eye className="w-4 h-4" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default OrdersPage;
