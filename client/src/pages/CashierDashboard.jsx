import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Search, CreditCard, Banknote, Smartphone, 
  Printer, Download, CheckCircle, Clock, 
  ChevronRight, Receipt, Tag, Percent, RefreshCw, X
} from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const CashierDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [taxRate] = useState(0.13); // 13% tax as example
  const [paymentMethod, setPaymentMethod] = useState('cash');

  const receiptRef = useRef();

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get('/orders');
      // Only show orders that are ready to be paid (served)
      setOrders(res.data.filter(o => o.status === 'served' || o.status === 'ready'));
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const subtotal = selectedOrder ? parseFloat(selectedOrder.total_amount) : 0;
  const discountAmount = subtotal * (discount / 100);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = taxableAmount * taxRate;
  const total = taxableAmount + taxAmount;

  const handleProcessPayment = async () => {
    if (!selectedOrder) return;
    setIsProcessing(true);
    try {
      await api.post('/transactions/pay', {
        order_id: selectedOrder.id,
        payment_method: paymentMethod,
        amount_paid: total,
        discount: discountAmount,
        tax: taxAmount
      });
      toast.success('Payment completed!');
      setShowReceipt(true);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredOrders = orders.filter(o => 
    `#ORD-${o.id}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (o.table_number && o.table_number.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex flex-col lg:flex-row h-full gap-6 animate-in fade-in duration-500">
      
      {/* Left: Orders List */}
      <div className="lg:w-1/3 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search Table or ID..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none transition-all"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
             <div className="flex flex-col items-center justify-center h-40 text-slate-400">
               <RefreshCw className="w-6 h-6 animate-spin mb-2 opacity-50" />
               <p className="text-xs font-bold uppercase tracking-widest">Loading Orders...</p>
             </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-10">
              <Clock className="w-10 h-10 text-slate-200 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-400">No pending bills</p>
            </div>
          ) : (
            filteredOrders.map(order => (
              <button
                key={order.id}
                onClick={() => setSelectedOrder(order)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  selectedOrder?.id === order.id 
                    ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500' 
                    : 'border-slate-100 hover:border-slate-300 bg-slate-50/30'
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-black text-slate-900">#ORD-{order.id.toString().slice(-3)}</h4>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-tighter">
                      {order.table_number ? `Table ${order.table_number}` : order.order_type}
                    </p>
                    <p className="text-[10px] font-medium text-slate-400">{order.items?.length || 0} items</p>
                  </div>
                  <p className="font-black text-primary-600 text-lg">${parseFloat(order.total_amount).toFixed(2)}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right: Bill Details & Payment */}
      <div className="lg:flex-1 flex flex-col gap-6">
        {selectedOrder ? (
          <>
            <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <Receipt className="w-5 h-5 text-primary-600" />
                  <h2 className="font-black text-slate-900 uppercase tracking-widest text-sm">Order Summary</h2>
                </div>
                <button onClick={() => setSelectedOrder(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <table className="w-full">
                  <thead>
                    <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">
                      <th className="text-left pb-4">Item</th>
                      <th className="text-center pb-4">Qty</th>
                      <th className="text-right pb-4">Price</th>
                      <th className="text-right pb-4">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {selectedOrder.items?.map((item, idx) => (
                      <tr key={idx} className="group">
                        <td className="py-4">
                          <p className="font-bold text-slate-800 text-sm italic">{item.item_name}</p>
                        </td>
                        <td className="py-4 text-center">
                          <span className="text-xs font-black text-slate-500 bg-slate-100 px-2 py-1 rounded-md">{item.quantity}</span>
                        </td>
                        <td className="py-4 text-right text-xs font-medium text-slate-500">${parseFloat(item.price_at_time).toFixed(2)}</td>
                        <td className="py-4 text-right font-black text-slate-900 text-sm">${(item.quantity * parseFloat(item.price_at_time)).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 font-medium">Subtotal</span>
                  <span className="text-slate-900 font-bold">${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 font-medium">Discount (%)</span>
                    <input 
                      type="number" 
                      min="0" max="100"
                      value={discount}
                      onChange={e => setDiscount(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="w-16 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-black text-center focus:ring-1 focus:ring-primary-500 outline-none"
                    />
                  </div>
                  <span className="text-red-500 font-bold">-${discountAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 font-medium">Service Tax (13%)</span>
                  <span className="text-slate-900 font-bold">${taxAmount.toFixed(2)}</span>
                </div>
                <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                  <span className="text-base font-black text-slate-900 uppercase tracking-widest">Amount to Pay</span>
                  <span className="text-3xl font-black text-primary-600 tracking-tighter">${total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Select Payment Method</h3>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { id: 'cash', label: 'Cash', icon: Banknote, color: 'text-emerald-600 bg-emerald-50' },
                  { id: 'card', label: 'Card', icon: CreditCard, color: 'text-blue-600 bg-blue-50' },
                  { id: 'wallet', label: 'Wallet', icon: Smartphone, color: 'text-orange-600 bg-orange-50' }
                ].map(method => (
                  <button
                    key={method.id}
                    onClick={() => setPaymentMethod(method.id)}
                    className={`flex flex-col items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all ${
                      paymentMethod === method.id 
                        ? 'border-primary-600 ring-4 ring-primary-50' 
                        : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <div className={`p-3 rounded-full ${method.color}`}>
                      <method.icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-widest">{method.label}</span>
                  </button>
                ))}
              </div>

              <button 
                onClick={handleProcessPayment}
                disabled={isProcessing}
                className="w-full mt-6 py-4 bg-slate-900 hover:bg-black text-white rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-3 shadow-xl transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {isProcessing ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Complete Transaction
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center p-12 text-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
              <Receipt className="w-10 h-10 text-slate-200" />
            </div>
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-widest mb-2">Checkout Terminal</h2>
            <p className="text-slate-500 max-w-xs mx-auto">Select an order from the left panel to begin processing payment and generating invoice.</p>
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {showReceipt && selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300">
            <div id="receipt-content" ref={receiptRef} className="p-8 print:p-0">
              <div className="text-center mb-8 border-b border-slate-100 pb-8">
                <h1 className="text-2xl font-black italic tracking-tighter">ORDERLAYER</h1>
                <p className="text-xs text-slate-500 font-medium mt-1">Gourmet Dining Experience</p>
                <div className="mt-4 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                  {new Date().toLocaleDateString()} · {new Date().toLocaleTimeString()}
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-black uppercase">Invoice #</span>
                  <span className="text-slate-900 font-bold">INV-{Date.now().toString().slice(-6)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-black uppercase">Table</span>
                  <span className="text-slate-900 font-bold">{selectedOrder.table_number || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-black uppercase">Payment</span>
                  <span className="text-slate-900 font-bold uppercase">{paymentMethod}</span>
                </div>
              </div>

              <table className="w-full text-xs mb-8">
                <thead className="border-b border-slate-900">
                  <tr className="font-black text-slate-900">
                    <th className="text-left py-2 uppercase tracking-tighter">Item</th>
                    <th className="text-center py-2">Qty</th>
                    <th className="text-right py-2">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedOrder.items?.map((item, i) => (
                    <tr key={i}>
                      <td className="py-3 font-medium text-slate-800">{item.item_name}</td>
                      <td className="py-3 text-center text-slate-500">{item.quantity}</td>
                      <td className="py-3 text-right font-bold text-slate-900">${(item.quantity * parseFloat(item.price_at_time)).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-2 border-t-2 border-dashed border-slate-200 pt-6">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="text-slate-900 font-bold">${subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-xs text-red-500">
                    <span>Discount ({discount}%)</span>
                    <span>-${discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs">
                  <span>Tax (13%)</span>
                  <span>${taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-black pt-2">
                  <span className="uppercase tracking-widest">Total</span>
                  <span className="tracking-tighter">${total.toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-12 text-center text-[10px] text-slate-400 font-black uppercase tracking-widest">
                Thank you for your visit!
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 grid grid-cols-2 gap-4">
              <button onClick={handlePrint} className="flex items-center justify-center gap-2 py-3 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-100 transition-all">
                <Printer className="w-4 h-4" /> Print
              </button>
              <button onClick={() => setShowReceipt(false)} className="flex items-center justify-center gap-2 py-3 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-black transition-all">
                <ChevronRight className="w-4 h-4" /> Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default CashierDashboard;
