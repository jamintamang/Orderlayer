import { useState, useEffect } from 'react';
import { 
  DollarSign, ShoppingBag, Users, TrendingUp, 
  Clock, CheckCircle, AlertTriangle, ArrowRight,
  TrendingDown, Package, RefreshCw
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import useAuthStore from '../store/authStore';

const StatCard = ({ title, value, icon: Icon, trend, trendType, color }) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300">
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-xl ${color} shadow-sm`}>
        <Icon className="w-6 h-6" />
      </div>
      {trend && (
        <span className={`flex items-center text-xs font-black px-2 py-1 rounded-lg ${
          trendType === 'up' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
        }`}>
          {trendType === 'up' ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
          {trend}
        </span>
      )}
    </div>
    <p className="text-slate-500 text-xs font-bold uppercase tracking-widest">{title}</p>
    <h3 className="text-3xl font-black text-slate-900 mt-1 tracking-tight">{value}</h3>
  </div>
);

const ManagerDashboard = () => {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/dashboard/stats');
        setStats(res.data);
      } catch (err) {
        console.error('Failed to fetch dashboard stats');
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400">
        <RefreshCw className="w-10 h-10 animate-spin mb-4 opacity-20" />
        <p className="font-bold text-sm tracking-widest uppercase">Analyzing Data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Overview</h1>
          <p className="text-slate-500 font-medium mt-1">Welcome back, {user?.first_name}. Here's what's happening today.</p>
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-200 p-1.5 rounded-xl shadow-sm">
           <span className="px-4 py-1.5 bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest rounded-lg">Real-Time</span>
           <span className="px-4 py-1.5 text-slate-500 text-[10px] font-black uppercase tracking-widest">History</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Today's Revenue" 
          value={`$${stats.revenue.toFixed(2)}`}
          icon={DollarSign} 
          trend="+12.5%" 
          trendType="up"
          color="bg-emerald-50 text-emerald-600"
        />
        <StatCard 
          title="Orders Today" 
          value={stats.totalOrders}
          icon={ShoppingBag} 
          trend="+8.2%" 
          trendType="up"
          color="bg-primary-50 text-primary-600"
        />
        <StatCard 
          title="Active Tables" 
          value={stats.activeTables}
          icon={Users} 
          trend="-2.4%" 
          trendType="down"
          color="bg-orange-50 text-orange-600"
        />
        <StatCard 
          title="Low Stock" 
          value={stats.lowStockCount}
          icon={Package} 
          trend={stats.lowStockCount > 0 ? "Alert" : "Safe"}
          trendType={stats.lowStockCount > 0 ? "down" : "up"}
          color={stats.lowStockCount > 0 ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h2 className="font-black text-slate-900 text-sm uppercase tracking-widest">Recent Activity</h2>
            <Link to={`/${user?.role}/orders`} className="text-primary-600 text-xs font-black uppercase tracking-widest hover:underline flex items-center">
              View All <ArrowRight className="w-3 h-3 ml-1" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {stats.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-700 text-sm">#{order.id.toString().slice(-4)}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                        order.status === 'ready' ? 'bg-emerald-100 text-emerald-700' : 
                        order.status === 'pending' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-black text-slate-900 text-sm">${parseFloat(order.total_amount).toFixed(2)}</td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-400">
                      {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Popular Items */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 bg-slate-50/50">
            <h2 className="font-black text-slate-900 text-sm uppercase tracking-widest">Popular Dishes</h2>
          </div>
          <div className="p-6 space-y-6">
            {stats.popularItems.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-black text-slate-400 text-xs shrink-0">
                    {idx + 1}
                  </div>
                  <p className="font-bold text-slate-800 text-sm truncate uppercase tracking-tight italic">{item.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-primary-600">{item.total_sold} Sold</p>
                </div>
              </div>
            ))}
            {stats.popularItems.length === 0 && (
              <div className="py-10 text-center text-slate-300 italic text-sm">
                No sales data yet
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboard;
