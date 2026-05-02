import { useState, useEffect, useCallback } from 'react';
import { 
  Clock, CheckCircle, ChefHat, AlertTriangle, 
  Filter, LayoutGrid, RefreshCw, Layers, BellRing
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';

const KDS_STATUS_CONFIG = {
  pending: { label: 'Pending', bg: 'bg-orange-500', text: 'text-white', icon: Clock },
  preparing: { label: 'Preparing', bg: 'bg-blue-500', text: 'text-white', icon: ChefHat },
  ready: { label: 'Ready', bg: 'bg-emerald-500', text: 'text-white', icon: CheckCircle },
};

const OrderCard = ({ order, onStatusUpdate }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = new Date(order.created_at).getTime();
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000 / 60));
    }, 10000);
    setElapsed(Math.floor((Date.now() - start) / 1000 / 60));
    return () => clearInterval(interval);
  }, [order.created_at]);

  const isLate = elapsed > 15;
  const cfg = KDS_STATUS_CONFIG[order.status] || KDS_STATUS_CONFIG.pending;

  return (
    <div className={`flex flex-col bg-white rounded-2xl border-2 overflow-hidden shadow-sm transition-all duration-300 ${
      order.status === 'preparing' ? 'border-blue-200' : 'border-slate-100'
    }`}>
      {/* Card Header */}
      <div className={`px-4 py-3 flex justify-between items-center ${cfg.bg}`}>
        <div className="flex items-center gap-2">
          <span className="font-black text-lg tracking-tighter">#ORD-{order.id.toString().slice(-3)}</span>
          <span className="text-[10px] font-black uppercase opacity-80 px-2 py-0.5 bg-black/10 rounded-full">
            {order.order_type}
          </span>
        </div>
        <div className="flex items-center gap-2">
           {isLate && <AlertTriangle className="w-4 h-4 animate-pulse text-white" />}
           <span className="text-sm font-black flex items-center gap-1">
             <Clock className="w-3.5 h-3.5" /> {elapsed}m
           </span>
        </div>
      </div>

      {/* Table / Location */}
      <div className="px-4 py-2 bg-slate-900 text-white flex justify-between items-center">
        <h3 className="text-xs font-black uppercase tracking-widest">
          {order.table_number ? `TABLE ${order.table_number}` : 'TAKEAWAY'}
        </h3>
        <span className="text-[10px] font-bold text-slate-400">
           {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>

      {/* Items List */}
      <div className="flex-1 p-4 space-y-3">
        {order.items?.map((item, idx) => (
          <div key={idx} className="flex justify-between items-start gap-4">
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-slate-100 text-slate-900 rounded font-black text-xs">
                {item.quantity}
              </span>
              <div>
                <p className="font-black text-slate-800 text-sm leading-tight uppercase italic">{item.item_name}</p>
                {item.notes && <p className="text-[10px] font-bold text-red-500 mt-0.5 leading-none">!! {item.notes}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="p-4 bg-slate-50 border-t border-slate-100 grid grid-cols-1 gap-2">
        {order.status === 'pending' && (
          <button 
            onClick={() => onStatusUpdate(order.id, 'preparing')}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-blue-200 transition-all active:scale-95"
          >
            <ChefHat className="w-5 h-5" /> Start Cooking
          </button>
        )}
        {order.status === 'preparing' && (
          <button 
            onClick={() => onStatusUpdate(order.id, 'ready')}
            className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-emerald-200 transition-all active:scale-95"
          >
            <CheckCircle className="w-5 h-5" /> Mark Ready
          </button>
        )}
        {order.status === 'ready' && (
           <div className="flex items-center justify-center gap-2 py-4 text-emerald-600 font-black uppercase tracking-widest text-xs">
             <CheckCircle className="w-5 h-5" /> Awaiting Pickup
           </div>
        )}
      </div>
    </div>
  );
};

const KitchenDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('active'); // active, ready
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders');
      // Filter out 'paid' and 'cancelled' and 'served'
      const activeStatuses = ['pending', 'preparing', 'ready'];
      setOrders(res.data.filter(o => activeStatuses.includes(o.status)));
    } catch {
      toast.error('Failed to sync kitchen feed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    
    // Socket for real-time updates
    const token = localStorage.getItem('token');
    const socket = io('http://localhost:5000', {
      auth: { token }
    });

    socket.on('new_order', () => {
      fetchOrders();
      new Audio('/notification.mp3').play().catch(() => {});
      toast('New Order Received!', { icon: '🔥', duration: 4000 });
    });

    socket.on('order_status_updated', fetchOrders);

    return () => socket.disconnect();
  }, [fetchOrders]);

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: newStatus });
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
      toast.success(`Order #${orderId.toString().slice(-3)} marked as ${newStatus}`);
    } catch {
      toast.error('Status update failed');
    }
  };

  const filteredOrders = orders.filter(o => {
    if (filter === 'active') return o.status === 'pending' || o.status === 'preparing';
    if (filter === 'ready') return o.status === 'ready';
    return true;
  });

  return (
    <div className="h-full flex flex-col gap-6 animate-in fade-in duration-700">
      
      {/* KDS Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 p-6 rounded-2xl shadow-xl border-b-4 border-primary-600">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary-600 rounded-xl shadow-lg">
            <ChefHat className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tighter uppercase">Kitchen Feed <span className="ml-2 px-2 py-0.5 bg-orange-500 text-[10px] rounded-full animate-pulse">LIVE</span></h1>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Active Tickets: {orders.length}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-black/30 p-1.5 rounded-xl border border-white/10">
          <button 
            onClick={() => setFilter('active')}
            className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${filter === 'active' ? 'bg-primary-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <Layers className="w-4 h-4 inline mr-2" /> Cooking
          </button>
          <button 
            onClick={() => setFilter('ready')}
            className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${filter === 'ready' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'}`}
          >
            <CheckCircle className="w-4 h-4 inline mr-2" /> Ready
          </button>
        </div>

        <div className="flex items-center gap-3">
           <button onClick={fetchOrders} className="p-2 text-slate-400 hover:text-white transition-colors">
             <RefreshCw className="w-5 h-5" />
           </button>
           <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-xl flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
             <div className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
             System Online
           </div>
        </div>
      </div>

      {/* Grid of Tickets */}
      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
          <RefreshCw className="w-12 h-12 animate-spin mb-4 opacity-20" />
          <p className="font-black text-sm tracking-widest uppercase">Syncing Kitchen Station...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
           <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mb-6">
             <CheckCircle className="w-12 h-12 text-slate-200" />
           </div>
           <h2 className="text-2xl font-black text-slate-400 uppercase tracking-widest">Kitchen is Clear</h2>
           <p className="text-sm font-medium mt-1">New orders will appear here automatically</p>
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 content-start pb-20">
          {filteredOrders.map(order => (
            <OrderCard 
              key={order.id} 
              order={order} 
              onStatusUpdate={handleStatusUpdate} 
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default KitchenDashboard;
