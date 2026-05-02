import { useState, useEffect, useCallback } from 'react';
import { 
  ShoppingBag, Search, Plus, Minus, X, CheckCircle, 
  UtensilsCrossed, LayoutGrid, Clock, ChevronRight,
  User, Hash, RefreshCw, Layers
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const WaiterDashboard = () => {
  const [activeTab, setActiveTab] = useState('tables'); // tables, menu, orders
  const [tables, setTables] = useState([]);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [selectedTable, setSelectedTable] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [tRes, cRes, mRes, oRes] = await Promise.all([
        api.get('/tables'),
        api.get('/menu/categories'),
        api.get('/menu/items'),
        api.get('/orders')
      ]);
      setTables(tRes.data);
      setCategories([{ id: 'all', name: 'All' }, ...cRes.data]);
      setMenuItems(mRes.data);
      // Filter orders to show only pending/preparing for this waiter if needed
      // For now show all active ones
      setOrders(oRes.data.filter(o => ['pending', 'preparing', 'ready'].includes(o.status)));
    } catch {
      toast.error('Failed to sync data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const addToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    toast.success(`${item.name} added`, { duration: 1000, position: 'bottom-center' });
  };

  const updateCartQty = (itemId, delta) => {
    setCart(prev => prev.map(i => 
      i.id === itemId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i
    ));
  };

  const removeFromCart = (itemId) => {
    setCart(prev => prev.filter(i => i.id !== itemId));
  };

  const handleCreateOrder = async () => {
    if (!selectedTable && cart.length > 0) {
      return toast.error('Please select a table first');
    }
    try {
      await api.post('/orders', {
        table_id: selectedTable.id,
        order_type: 'dine-in',
        items: cart.map(i => ({ menu_item_id: i.id, quantity: i.quantity }))
      });
      toast.success('Order sent to kitchen!');
      setCart([]);
      setSelectedTable(null);
      setActiveTab('orders');
      fetchData();
    } catch {
      toast.error('Failed to create order');
    }
  };

  const filteredMenu = activeCategory === 'All' 
    ? menuItems 
    : menuItems.filter(item => item.category_name === activeCategory);

  const cartTotal = cart.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] -m-8 bg-slate-50 relative overflow-hidden">
      
      {/* Top Tabs */}
      <div className="bg-white border-b border-slate-200 flex px-4 pt-4 shrink-0">
        {[
          { id: 'tables', label: 'Tables', icon: LayoutGrid },
          { id: 'menu', label: 'New Order', icon: UtensilsCrossed },
          { id: 'orders', label: 'Active', icon: Clock }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex flex-col items-center gap-1 pb-3 transition-all relative ${
              activeTab === tab.id ? 'text-primary-600 font-black' : 'text-slate-400 font-bold'
            }`}
          >
            <tab.icon className="w-5 h-5" />
            <span className="text-[10px] uppercase tracking-widest">{tab.label}</span>
            {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary-600 rounded-t-full" />}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-24">
        {/* Tab 1: Tables */}
        {activeTab === 'tables' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 animate-in fade-in slide-in-from-bottom-4">
            {tables.map(table => (
              <button
                key={table.id}
                onClick={() => { setSelectedTable(table); setActiveTab('menu'); }}
                className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 ${
                  table.status === 'occupied' 
                    ? 'bg-orange-50 border-orange-200 text-orange-600' 
                    : 'bg-white border-slate-100 text-slate-400 hover:border-primary-200'
                }`}
              >
                <div className={`p-3 rounded-full ${table.status === 'occupied' ? 'bg-orange-100' : 'bg-slate-50'}`}>
                  <Hash className="w-6 h-6" />
                </div>
                <span className="text-xl font-black">{table.table_number}</span>
                <span className="text-[10px] font-black uppercase tracking-widest opacity-60">{table.status}</span>
              </button>
            ))}
          </div>
        )}

        {/* Tab 2: Menu / Order Taking */}
        {activeTab === 'menu' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4">
            {/* Selected Table Info */}
            <div className="flex items-center justify-between bg-primary-600 text-white p-4 rounded-2xl shadow-lg">
              <div className="flex items-center gap-3">
                 <div className="bg-white/20 p-2 rounded-lg"><LayoutGrid className="w-5 h-5" /></div>
                 <div>
                   <p className="text-[10px] font-black uppercase tracking-tighter opacity-70">Seating</p>
                   <p className="font-black text-lg">{selectedTable ? `Table ${selectedTable.table_number}` : 'Select a Table'}</p>
                 </div>
              </div>
              <button onClick={() => setActiveTab('tables')} className="bg-white/20 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest">Change</button>
            </div>

            {/* Categories */}
            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.name)}
                  className={`px-6 py-2.5 rounded-full text-xs font-black uppercase tracking-widest shrink-0 transition-all ${
                    activeCategory === cat.name ? 'bg-slate-900 text-white shadow-lg' : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Items Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredMenu.map(item => (
                <button
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className="flex items-center gap-4 bg-white p-3 rounded-2xl border border-slate-100 shadow-sm active:bg-slate-50 transition-all text-left"
                >
                  <div className="w-16 h-16 bg-slate-100 rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
                    {item.image_url ? <img src={item.image_url} className="w-full h-full object-cover" /> : <UtensilsCrossed className="text-slate-300" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-black text-slate-800 text-sm leading-tight uppercase italic">{item.name}</h4>
                    <p className="text-primary-600 font-black text-sm mt-1">${parseFloat(item.price).toFixed(2)}</p>
                  </div>
                  <div className="bg-primary-50 text-primary-600 p-2 rounded-xl">
                    <Plus className="w-5 h-5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Active Orders */}
        {activeTab === 'orders' && (
          <div className="space-y-4 animate-in fade-in slide-in-from-left-4">
            {orders.map(order => (
              <div key={order.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 font-black">
                    {order.table_number || '??'}
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 text-sm uppercase">Order #ORD-{order.id.toString().slice(-3)}</h4>
                    <div className="flex items-center gap-2 mt-1">
                       <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                         order.status === 'ready' ? 'bg-emerald-100 text-emerald-600' : 'bg-orange-100 text-orange-600'
                       }`}>
                         {order.status}
                       </span>
                       <span className="text-[10px] text-slate-400 font-bold">{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                   <p className="font-black text-slate-900">${parseFloat(order.total_amount).toFixed(2)}</p>
                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{order.items?.length || 0} items</p>
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <div className="py-20 text-center">
                 <ShoppingBag className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                 <p className="text-slate-400 font-bold uppercase tracking-widest text-sm">No Active Orders</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Cart Button / Bar */}
      {cart.length > 0 && activeTab === 'menu' && (
        <div className="absolute bottom-6 left-6 right-6 z-40">
           <button 
             onClick={() => setActiveTab('cart_view')} // temp state to show cart modal
             className="w-full bg-slate-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in slide-in-from-bottom-10"
           >
             <div className="flex items-center gap-3">
                <div className="bg-primary-600 px-2 py-1 rounded text-xs font-black">{cart.length}</div>
                <span className="font-black uppercase tracking-widest text-sm italic">Review Order</span>
             </div>
             <span className="text-lg font-black tracking-tighter">${cartTotal.toFixed(2)}</span>
           </button>
        </div>
      )}

      {/* Cart Modal Overlay */}
      {activeTab === 'cart_view' && (
        <div className="absolute inset-0 z-50 bg-slate-900/90 backdrop-blur-md flex flex-col p-6 animate-in fade-in duration-300">
           <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">Your Tray</h2>
              <button onClick={() => setActiveTab('menu')} className="bg-white/10 p-2 rounded-full text-white"><X className="w-6 h-6" /></button>
           </div>
           
           <div className="flex-1 overflow-y-auto space-y-4">
             {cart.map(item => (
               <div key={item.id} className="flex items-center gap-4 bg-white/5 p-4 rounded-2xl border border-white/10">
                 <div className="flex-1">
                   <h4 className="text-white font-black uppercase text-sm leading-none italic">{item.name}</h4>
                   <p className="text-primary-400 font-bold text-xs mt-1">${item.price}</p>
                 </div>
                 <div className="flex items-center gap-3 bg-white/10 p-1 rounded-xl">
                   <button onClick={() => updateCartQty(item.id, -1)} className="p-2 text-white"><Minus className="w-4 h-4" /></button>
                   <span className="text-white font-black w-4 text-center">{item.quantity}</span>
                   <button onClick={() => updateCartQty(item.id, 1)} className="p-2 text-white"><Plus className="w-4 h-4" /></button>
                 </div>
                 <button onClick={() => removeFromCart(item.id)} className="text-red-400 p-2"><X className="w-5 h-5" /></button>
               </div>
             ))}
           </div>

           <div className="mt-8 space-y-4">
              <div className="flex justify-between text-white/50 text-xs font-black uppercase tracking-widest">
                 <span>Subtotal</span>
                 <span>${cartTotal.toFixed(2)}</span>
              </div>
              <button 
                onClick={handleCreateOrder}
                className="w-full bg-primary-600 text-white py-5 rounded-2xl font-black uppercase tracking-widest text-lg shadow-xl shadow-primary-900/40 active:scale-[0.98] transition-all"
              >
                Send to Kitchen
              </button>
           </div>
        </div>
      )}

    </div>
  );
};

export default WaiterDashboard;
