import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import ManagerDashboard from './pages/ManagerDashboard';
import KitchenDashboard from './pages/KitchenDashboard';
import WaiterDashboard from './pages/WaiterDashboard';
import CashierDashboard from './pages/CashierDashboard';
import OrdersPage from './pages/OrdersPage';
import MenuPage from './pages/MenuPage';
import StaffPage from './pages/StaffPage';
import SettingsPage from './pages/SettingsPage';
import InventoryPage from './pages/InventoryPage';
import useAuthStore from './store/authStore';
import { Toaster } from 'react-hot-toast';

const RoleProtectedRoute = ({ allowedRoles }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={`/${user?.role || 'login'}`} replace />;
  }
  return <Outlet />;
};

function App() {
  const { isAuthenticated, user } = useAuthStore();
  const role = user?.role || 'login';

  return (
    <Router>
      <Routes>
        <Route path="/login" element={isAuthenticated ? <Navigate to={`/${role}`} /> : <Login />} />
        <Route path="/register" element={isAuthenticated ? <Navigate to={`/${role}`} /> : <Register />} />

        {/* Protected layout */}
        <Route path="/" element={isAuthenticated ? <DashboardLayout /> : <Navigate to="/login" />}>
          <Route index element={<Navigate to={`/${role}`} replace />} />

          {/* Owner / Manager / Admin routes */}
          <Route element={<RoleProtectedRoute allowedRoles={['owner', 'manager', 'admin']} />}>
            <Route path="owner" element={<ManagerDashboard />} />
            <Route path="owner/orders" element={<OrdersPage />} />
            <Route path="owner/menu" element={<MenuPage />} />
            <Route path="owner/inventory" element={<InventoryPage />} />
            <Route path="owner/staff" element={<StaffPage />} />
            <Route path="owner/settings" element={<SettingsPage />} />

            <Route path="manager" element={<ManagerDashboard />} />
            <Route path="manager/orders" element={<OrdersPage />} />
            <Route path="manager/menu" element={<MenuPage />} />
            <Route path="manager/inventory" element={<InventoryPage />} />
            <Route path="manager/staff" element={<StaffPage />} />
            <Route path="manager/settings" element={<SettingsPage />} />

            <Route path="admin" element={<ManagerDashboard />} />
            <Route path="admin/orders" element={<OrdersPage />} />
            <Route path="admin/menu" element={<MenuPage />} />
            <Route path="admin/inventory" element={<InventoryPage />} />
            <Route path="admin/staff" element={<StaffPage />} />
            <Route path="admin/settings" element={<SettingsPage />} />
          </Route>

          {/* Chef / Kitchen */}
          <Route element={<RoleProtectedRoute allowedRoles={['owner', 'manager', 'admin', 'chef', 'kitchen']} />}>
            <Route path="chef" element={<KitchenDashboard />} />
            <Route path="kitchen" element={<Navigate to="/chef" replace />} />
          </Route>

          {/* Waiter */}
          <Route element={<RoleProtectedRoute allowedRoles={['owner', 'manager', 'admin', 'waiter']} />}>
            <Route path="waiter" element={<WaiterDashboard />} />
          </Route>

          {/* Cashier */}
          <Route element={<RoleProtectedRoute allowedRoles={['owner', 'manager', 'admin', 'cashier']} />}>
            <Route path="cashier" element={<CashierDashboard />} /> 
          </Route>
        </Route>
      </Routes>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#fff',
            color: '#334155',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            borderRadius: '0.75rem',
            border: '1px solid #f1f5f9',
            fontSize: '14px',
          },
        }}
      />
    </Router>
  );
}

export default App;
