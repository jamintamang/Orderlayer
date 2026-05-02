import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, ShoppingBag, Users, Settings, LogOut, Coffee, UtensilsCrossed, Package } from 'lucide-react';
import useAuthStore from '../store/authStore';

const NavLink = ({ to, icon: Icon, children, exact }) => {
  const { pathname } = useLocation();
  const isActive = exact ? pathname === to : (pathname === to || pathname.startsWith(to + '/'));
  return (
    <Link
      to={to}
      className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-150 ${
        isActive
          ? 'bg-primary-600 text-white shadow-md shadow-primary-900/20'
          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`}
    >
      <Icon className="w-5 h-5 shrink-0" />
      <span className="font-medium">{children}</span>
    </Link>
  );
};

const DashboardLayout = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const role = user?.role;
  const { pathname } = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initial = user?.first_name ? user.first_name.charAt(0).toUpperCase() : 'U';

  const titleMap = {
    [`/${role}`]: 'Dashboard',
    [`/${role}/orders`]: 'Orders',
    [`/${role}/menu`]: 'Menu Management',
    [`/${role}/inventory`]: 'Inventory',
    [`/${role}/staff`]: 'Staff',
    [`/${role}/settings`]: 'Settings',
    '/waiter': 'Take Order',
    '/chef': 'Kitchen Display System',
    '/cashier': 'Billing & Payments',
  };
  const pageTitle = titleMap[pathname] || 'Dashboard';

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0">
        <div className="p-6 flex items-center space-x-3 text-white border-b border-slate-800">
          <Coffee className="w-8 h-8 text-primary-500" />
          <span className="text-xl font-bold tracking-wider">OrderLayer</span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {(role === 'owner' || role === 'manager') && (
            <>
              <NavLink to={`/${role}`} icon={LayoutDashboard} exact>Dashboard</NavLink>
              <NavLink to={`/${role}/orders`} icon={ShoppingBag}>Orders</NavLink>
              <NavLink to={`/${role}/menu`} icon={UtensilsCrossed}>Menu</NavLink>
              <NavLink to={`/${role}/inventory`} icon={Package}>Inventory</NavLink>
              <NavLink to={`/${role}/staff`} icon={Users}>Staff</NavLink>
              <NavLink to={`/${role}/settings`} icon={Settings}>Settings</NavLink>
            </>
          )}
          {role === 'waiter' && (
            <NavLink to="/waiter" icon={Coffee} exact>Take Order</NavLink>
          )}
          {(role === 'chef' || role === 'kitchen') && (
            <NavLink to="/chef" icon={LayoutDashboard} exact>Live KDS Feed</NavLink>
          )}
          {role === 'cashier' && (
            <NavLink to="/cashier" icon={ShoppingBag} exact>Checkout</NavLink>
          )}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-primary-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.first_name} {user?.last_name}</p>
              <p className="text-xs text-slate-500 capitalize">{role}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="flex items-center space-x-3 px-4 py-2.5 w-full hover:bg-red-900/30 rounded-lg transition-colors text-red-400 hover:text-red-300">
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white shadow-sm border-b border-slate-200 z-10 px-8 py-4 flex items-center justify-between shrink-0">
          <h1 className="text-xl font-bold text-slate-800">{pageTitle}</h1>
        </header>
        <div className="flex-1 overflow-auto p-8 bg-slate-50">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
