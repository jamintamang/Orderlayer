import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Pencil, Trash2, Search, Loader2, X,
  AlertTriangle, Package, TrendingDown, TrendingUp, RefreshCw
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const UNITS = ['kg', 'g', 'liters', 'ml', 'units', 'pcs', 'bottles', 'boxes', 'bags'];

// ── Modal: Add / Edit Item ──────────────────────────────────────────────────
const ItemModal = ({ item, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: item?.name || '',
    unit: item?.unit || 'units',
    current_stock: item?.current_stock ?? 0,
    low_stock_threshold: item?.low_stock_threshold ?? 10,
  });
  const [isSaving, setIsSaving] = useState(false);
  const f = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name) return toast.error('Name is required');
    setIsSaving(true);
    try {
      if (item) {
        const res = await api.put(`/inventory/${item.id}`, form);
        onSave(res.data, 'update');
        toast.success('Item updated!');
      } else {
        const res = await api.post('/inventory', form);
        onSave(res.data, 'create');
        toast.success('Item added to inventory!');
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save item');
    } finally { setIsSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">{item ? 'Edit Item' : 'Add Inventory Item'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Item Name *</label>
            <input value={form.name} onChange={f('name')} placeholder="e.g. Tomatoes"
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Unit *</label>
              <select value={form.unit} onChange={f('unit')}
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none">
                {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Current Stock</label>
              <input type="number" min="0" step="0.01" value={form.current_stock} onChange={f('current_stock')}
                className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Low Stock Alert Threshold</label>
            <input type="number" min="0" step="0.01" value={form.low_stock_threshold} onChange={f('low_stock_threshold')}
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none" />
            <p className="text-xs text-slate-400 mt-1">Alert triggers when stock falls at or below this value</p>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={isSaving} className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center">
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : (item ? 'Save Changes' : 'Add Item')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── Modal: Quick Stock Adjust ───────────────────────────────────────────────
const AdjustModal = ({ item, onClose, onAdjusted }) => {
  const [amount, setAmount] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const adjust = async (direction) => {
    const val = parseFloat(amount);
    if (!val || val <= 0) return toast.error('Enter a positive amount');
    setIsSaving(true);
    try {
      const adjustment = direction === 'add' ? val : -val;
      const res = await api.patch(`/inventory/${item.id}/adjust`, { adjustment });
      onAdjusted(res.data);
      toast.success(`Stock ${direction === 'add' ? 'added' : 'removed'}: ${val} ${item.unit}`);
      onClose();
    } catch { toast.error('Failed to adjust stock'); }
    finally { setIsSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Adjust Stock</h2>
            <p className="text-sm text-slate-500">{item.name} · Current: <strong>{parseFloat(item.current_stock).toFixed(2)} {item.unit}</strong></p>
          </div>
          <button onClick={onClose}><X className="w-5 h-5 text-slate-400" /></button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Amount ({item.unit})</label>
            <input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)}
              placeholder="0.00" autoFocus
              className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => adjust('remove')} disabled={isSaving}
              className="flex items-center justify-center gap-2 py-2.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-sm font-semibold transition-colors border border-red-100">
              <TrendingDown className="w-4 h-4" /> Remove
            </button>
            <button onClick={() => adjust('add')} disabled={isSaving}
              className="flex items-center justify-center gap-2 py-2.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-xl text-sm font-semibold transition-colors border border-green-100">
              <TrendingUp className="w-4 h-4" /> Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Main Page ──────────────────────────────────────────────────────────────
const InventoryPage = () => {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | low
  const [editModal, setEditModal] = useState(undefined); // undefined=closed, null=new, obj=edit
  const [adjustItem, setAdjustItem] = useState(null);

  const fetchInventory = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/inventory');
      setItems(res.data);
    } catch { toast.error('Failed to load inventory'); }
    finally { setIsLoading(false); }
  }, []);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const handleSave = (saved, mode) => {
    if (mode === 'create') setItems(prev => [saved, ...prev]);
    else setItems(prev => prev.map(i => i.id === saved.id ? saved : i));
  };

  const handleAdjusted = (updated) => {
    setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this inventory item?')) return;
    try {
      await api.delete(`/inventory/${id}`);
      setItems(prev => prev.filter(i => i.id !== id));
      toast.success('Item deleted');
    } catch { toast.error('Failed to delete item'); }
  };

  const lowCount = items.filter(i => parseFloat(i.current_stock) <= parseFloat(i.low_stock_threshold)).length;

  const filtered = items.filter(i => {
    const matchSearch = i.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (filter === 'low' && parseFloat(i.current_stock) <= parseFloat(i.low_stock_threshold));
    return matchSearch && matchFilter;
  });

  const stockPct = (item) => {
    const pct = (parseFloat(item.current_stock) / (parseFloat(item.low_stock_threshold) * 3)) * 100;
    return Math.min(100, Math.max(0, pct));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {editModal !== undefined && (
        <ItemModal item={editModal} onClose={() => setEditModal(undefined)} onSave={handleSave} />
      )}
      {adjustItem && (
        <AdjustModal item={adjustItem} onClose={() => setAdjustItem(null)} onAdjusted={handleAdjusted} />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory</h1>
          <p className="text-sm text-slate-500 mt-0.5">{items.length} items tracked · {lowCount} low stock alert{lowCount !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchInventory} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 shadow-sm">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={() => setEditModal(null)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors">
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Items', value: items.length, icon: Package, color: 'text-blue-600 bg-blue-50' },
          { label: 'Low Stock', value: lowCount, icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
          { label: 'Healthy Stock', value: items.length - lowCount, icon: TrendingUp, color: 'text-green-600 bg-green-50' },
          { label: 'Categories', value: new Set(items.map(i => i.unit)).size, icon: RefreshCw, color: 'text-purple-600 bg-purple-50' },
        ].map(card => (
          <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${card.color}`}>
              <card.icon className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold text-slate-800">{card.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Low Stock Alert Banner */}
      {lowCount > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
          <div>
            <p className="font-semibold text-red-800 text-sm">{lowCount} item{lowCount !== 1 ? 's are' : ' is'} running low</p>
            <p className="text-xs text-red-600 mt-0.5">Restock soon to avoid service disruptions</p>
          </div>
          <button onClick={() => setFilter('low')} className="ml-auto text-xs font-semibold text-red-700 hover:text-red-900 underline">
            View low stock
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search inventory..."
            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none" />
        </div>
        <div className="flex gap-2">
          {['all', 'low'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${filter === f ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
              {f === 'all' ? 'All Items' : '⚠ Low Stock'}
            </button>
          ))}
        </div>
        <span className="text-sm text-slate-500 ml-auto self-center">{filtered.length} item{filtered.length !== 1 ? 's' : ''}</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading inventory...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <Package className="w-12 h-12 mb-3 opacity-30" />
            <p className="font-medium">{search ? 'No items match your search' : 'No inventory items yet'}</p>
            {!search && (
              <button onClick={() => setEditModal(null)} className="mt-4 text-primary-600 text-sm font-medium hover:underline">
                + Add your first item
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Item</th>
                <th className="px-6 py-4 font-semibold">Stock Level</th>
                <th className="px-6 py-4 font-semibold">Current / Alert</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(item => {
                const isLow = parseFloat(item.current_stock) <= parseFloat(item.low_stock_threshold);
                const pct = stockPct(item);
                return (
                  <tr key={item.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isLow ? 'bg-red-50' : 'bg-slate-100'}`}>
                          <Package className={`w-4 h-4 ${isLow ? 'text-red-500' : 'text-slate-400'}`} />
                        </div>
                        <p className="font-semibold text-slate-800">{item.name}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 w-48">
                      <div className="w-full bg-slate-100 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all ${isLow ? 'bg-red-500' : pct > 60 ? 'bg-green-500' : 'bg-yellow-400'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-bold text-slate-800">{parseFloat(item.current_stock).toFixed(2)}</span>
                      <span className="text-slate-400 text-sm"> {item.unit}</span>
                      <span className="text-slate-400 text-xs ml-1">/ {parseFloat(item.low_stock_threshold).toFixed(2)} alert</span>
                    </td>
                    <td className="px-6 py-4">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                          <AlertTriangle className="w-3 h-3" /> Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                          ✓ In Stock
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1">
                        <button onClick={() => setAdjustItem(item)}
                          className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-primary-50 hover:text-primary-700 text-slate-600 rounded-lg transition-colors">
                          Adjust
                        </button>
                        <button onClick={() => setEditModal(item)}
                          className="p-1.5 hover:bg-primary-50 text-primary-600 rounded-lg transition-colors">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(item.id)}
                          className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default InventoryPage;
