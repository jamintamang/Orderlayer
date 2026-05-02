import { useState, useEffect } from 'react';
import { Building2, Bell, Shield, Palette, Save, Loader2, Check, RefreshCw } from 'lucide-react';
import useAuthStore from '../store/authStore';
import api from '../services/api';
import toast from 'react-hot-toast';

const Section = ({ icon: Icon, title, description, children }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
    <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-4 bg-slate-50/50">
      <div className="w-10 h-10 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center border border-primary-100 shadow-sm">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <h2 className="font-bold text-slate-900 text-base">{title}</h2>
        {description && <p className="text-xs text-slate-500 mt-0.5 font-medium">{description}</p>}
      </div>
    </div>
    <div className="p-6">{children}</div>
  </div>
);

const Field = ({ label, sublabel, children }) => (
  <div className="flex flex-col sm:flex-row sm:items-center gap-4 py-6 border-b border-slate-50 last:border-0">
    <div className="sm:w-64 shrink-0">
      <label className="block text-sm font-bold text-slate-700">{label}</label>
      {sublabel && <p className="text-xs text-slate-400 mt-1 leading-relaxed">{sublabel}</p>}
    </div>
    <div className="flex-1">{children}</div>
  </div>
);

const SettingsPage = () => {
  const { user } = useAuthStore();
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [savedSection, setSavedSection] = useState(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    currency: 'USD',
    timezone: 'UTC',
    settings: {
      new_order_sound: true,
      email_daily_summary: false,
      low_stock_alert: true,
      theme: 'Light',
      sidebar: 'Full'
    }
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await api.get('/tenant/settings');
        setForm({
          ...res.data,
          settings: {
            ...form.settings,
            ...(res.data.settings || {})
          }
        });
      } catch (err) {
        toast.error('Failed to load settings');
      } finally {
        setIsLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const saveSettings = async (section) => {
    setIsSaving(true);
    setSavedSection(section);
    try {
      const res = await api.put('/tenant/settings', form);
      setForm(res.data);
      toast.success('Settings updated successfully!');
    } catch (err) {
      toast.error('Failed to save settings');
    } finally {
      setIsSaving(false);
      setTimeout(() => setSavedSection(null), 2000);
    }
  };

  const updateSetting = (key, value) => {
    setForm(prev => ({
      ...prev,
      settings: { ...prev.settings, [key]: value }
    }));
  };

  const SaveBtn = ({ section }) => (
    <div className="flex justify-end pt-6 border-t border-slate-100 mt-6">
      <button 
        onClick={() => saveSettings(section)} 
        disabled={isSaving}
        className="flex items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-primary-200 active:scale-95"
      >
        {isSaving && savedSection === section ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : savedSection === section ? (
          <Check className="w-4 h-4" />
        ) : (
          <Save className="w-4 h-4" />
        )}
        {savedSection === section ? 'Changes Saved' : 'Save Settings'}
      </button>
    </div>
  );

  const Toggle = ({ checked, onChange }) => (
    <button type="button" onClick={() => onChange(!checked)}
      className={`relative w-12 h-6 rounded-full transition-all duration-200 ${checked ? 'bg-primary-600' : 'bg-slate-200'}`}>
      <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-md transition-transform ${checked ? 'translate-x-7' : 'translate-x-1'}`} />
    </button>
  );

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400">
        <RefreshCw className="w-10 h-10 animate-spin mb-4 opacity-20" />
        <p className="font-bold text-sm tracking-widest uppercase">Loading Preferences...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 max-w-4xl pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Settings</h1>
        <p className="text-slate-500 mt-1 font-medium italic">Configure your OrderLayer experience and restaurant profile</p>
      </div>

      {/* Account Info (read-only) */}
      <Section icon={Shield} title="Your Profile" description="Personal details and security context">
        <Field label="Operator">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold">
              {user?.first_name?.charAt(0)}
            </div>
            <div>
               <p className="text-sm font-bold text-slate-800">{user?.first_name} {user?.last_name}</p>
               <p className="text-xs text-slate-400 font-medium">{user?.email}</p>
            </div>
          </div>
        </Field>
        <Field label="Access Level">
          <span className="px-3 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-black uppercase tracking-widest border border-primary-100">{user?.role}</span>
        </Field>
        <Field label="System Context" sublabel="Your unique multi-tenant instance ID">
          <code className="text-xs font-black bg-slate-100 text-slate-600 px-2 py-1 rounded">TENANT_ID: {user?.tenant_id}</code>
        </Field>
      </Section>

      {/* Restaurant Settings */}
      <Section icon={Building2} title="Restaurant Profile" description="Public-facing details used for invoices and receipts">
        <Field label="Business Name">
          <input value={form.name} onChange={e => setForm({...form, name: e.target.value})}
            className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary-500 focus:border-transparent focus:outline-none transition-all shadow-sm" />
        </Field>
        <Field label="Phone Contact">
          <input value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})}
            className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary-500 focus:border-transparent focus:outline-none transition-all shadow-sm" placeholder="+1 (555) 000-0000" />
        </Field>
        <Field label="Physical Address" sublabel="Appears on digital and printed orders">
          <textarea value={form.address || ''} onChange={e => setForm({...form, address: e.target.value})}
            rows={3} className="w-full border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary-500 focus:border-transparent focus:outline-none resize-none shadow-sm" placeholder="123 Main St, City, Country" />
        </Field>
        <Field label="Local Currency">
          <select value={form.currency} onChange={e => setForm({...form, currency: e.target.value})}
            className="w-full sm:w-48 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-primary-500 focus:border-transparent focus:outline-none bg-white shadow-sm">
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="NPR">NPR (₨)</option>
            <option value="INR">INR (₹)</option>
          </select>
        </Field>
        <SaveBtn section="restaurant" />
      </Section>

      {/* Notifications */}
      <Section icon={Bell} title="Alert Preferences" description="Configure how the system notifies you of events">
        <Field label="New Order Alert" sublabel="Play an audible chime when the kitchen receives a ticket">
          <Toggle checked={form.settings.new_order_sound} onChange={v => updateSetting('new_order_sound', v)} />
        </Field>
        <Field label="Inventory Watchdog" sublabel="Receive alerts when items fall below threshold">
          <Toggle checked={form.settings.low_stock_alert} onChange={v => updateSetting('low_stock_alert', v)} />
        </Field>
        <SaveBtn section="notifications" />
      </Section>

      {/* Appearance */}
      <Section icon={Palette} title="Interface Aesthetics" description="Customize your personal dashboard appearance">
        <Field label="UI Theme">
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl w-fit">
            {['Light', 'Dark'].map(t => (
              <button 
                key={t} 
                onClick={() => updateSetting('theme', t)}
                className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${form.settings.theme === t ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Sidebar Mode">
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl w-fit">
            {['Compact', 'Full'].map(s => (
              <button 
                key={s} 
                onClick={() => updateSetting('sidebar', s)}
                className={`px-6 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${form.settings.sidebar === s ? 'bg-white text-primary-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </Field>
        <SaveBtn section="appearance" />
      </Section>
    </div>
  );
};

export default SettingsPage;
