import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, UserCheck, Loader2, X, Users, Shield } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

const ROLE_COLORS = {
  owner:   'bg-purple-100 text-purple-700',
  admin:   'bg-indigo-100 text-indigo-700',
  manager: 'bg-blue-100 text-blue-700',
  waiter:  'bg-green-100 text-green-700',
  chef:    'bg-orange-100 text-orange-700',
  kitchen: 'bg-orange-100 text-orange-700',
  cashier: 'bg-cyan-100 text-cyan-700',
};

const AddStaffModal = ({ onClose, onAdded }) => {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', password: '', role: 'waiter' });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.first_name || !form.email || !form.password) return toast.error('Name, email, and password are required');
    setIsSaving(true);
    try {
      const res = await api.post('/staff', form);
      onAdded(res.data);
      toast.success(`${res.data.first_name} added to staff!`);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add staff member');
    } finally { setIsSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-900">Add Staff Member</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">First Name *</label>
              <input value={form.first_name} onChange={e => setForm({...form, first_name: e.target.value})}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm" placeholder="Jane" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Last Name</label>
              <input value={form.last_name} onChange={e => setForm({...form, last_name: e.target.value})}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm" placeholder="Smith" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Email *</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm" placeholder="jane@restaurant.com" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Temporary Password *</label>
            <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm" placeholder="Min 8 characters" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Role *</label>
            <select value={form.role} onChange={e => setForm({...form, role: e.target.value})}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:outline-none text-sm">
              <option value="owner">Owner</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="waiter">Waiter</option>
              <option value="chef">Chef / Kitchen</option>
              <option value="cashier">Cashier</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={isSaving} className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center">
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add Staff'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const StaffPage = () => {
  const { user: currentUser } = useAuthStore();
  const [staff, setStaff] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchStaff = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/staff');
      setStaff(res.data);
    } catch { toast.error('Failed to load staff'); }
    finally { setIsLoading(false); }
  }, []);

  useEffect(() => { fetchStaff(); }, [fetchStaff]);

  const handleDelete = async (member) => {
    if (!confirm(`Remove ${member.first_name} ${member.last_name} from staff?`)) return;
    try {
      await api.delete(`/staff/${member.id}`);
      setStaff(prev => prev.filter(s => s.id !== member.id));
      toast.success(`${member.first_name} removed`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to remove staff member');
    }
  };

  const roleCount = staff.reduce((acc, s) => { acc[s.role] = (acc[s.role] || 0) + 1; return acc; }, {});

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {showModal && <AddStaffModal onClose={() => setShowModal(false)} onAdded={m => setStaff(prev => [m, ...prev])} />}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">{staff.length} team member{staff.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors">
          <Plus className="w-4 h-4" /> Add Staff
        </button>
      </div>

      {/* Role Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {['owner','admin','manager','waiter','chef','cashier'].map(role => (
          <div key={role} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${ROLE_COLORS[role]}`}>{role}</span>
              <Shield className="w-4 h-4 text-slate-300" />
            </div>
            <p className="text-2xl font-bold text-slate-800 mt-2">{roleCount[role] || 0}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading staff...
          </div>
        ) : staff.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-400">
            <Users className="w-12 h-12 mb-3 opacity-30" />
            <p className="font-medium">No staff yet</p>
            <button onClick={() => setShowModal(true)} className="mt-4 text-primary-600 text-sm font-medium hover:underline">+ Add your first team member</button>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-6 py-4 font-semibold">Name</th>
                <th className="px-6 py-4 font-semibold">Email</th>
                <th className="px-6 py-4 font-semibold">Role</th>
                <th className="px-6 py-4 font-semibold">Joined</th>
                <th className="px-6 py-4 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {staff.map(member => (
                <tr key={member.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-600 font-bold text-sm flex items-center justify-center shrink-0">
                        {member.first_name.charAt(0)}{member.last_name?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800">{member.first_name} {member.last_name}</p>
                        {member.id === currentUser?.id && <p className="text-xs text-primary-500 font-medium">You</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600 text-sm">{member.email}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${ROLE_COLORS[member.role] || 'bg-slate-100 text-slate-600'}`}>
                      {member.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-sm">{new Date(member.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4">
                    {member.id !== currentUser?.id && (
                      <button onClick={() => handleDelete(member)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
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

export default StaffPage;
