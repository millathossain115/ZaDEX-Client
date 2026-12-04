import { useCallback, useEffect, useState } from 'react';
import useAuth from '@/shared/hooks/useAuth';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import { BalanceLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const BankIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M3 10h18M5 10V7l7-4 7 4v3M9 21v-5a1 1 0 011-1h4a1 1 0 011 1v5" />
    </svg>
);

const MobileIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
);

const CardIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1M3 6h18a1 1 0 011 1v10a1 1 0 01-1 1H3a1 1 0 01-1-1V7a1 1 0 011-1z" />
    </svg>
);

const MIN_WITHDRAWAL = 100;

const Toast = ({ toasts, dismiss }) => (
    <div className="fixed top-6 right-6 z-50 space-y-2 pointer-events-none">
        {toasts.map((t) => (
            <div
                key={t.id}
                className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium pointer-events-auto ${
                    t.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : t.type === 'error'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : 'bg-white text-gray-800 border-gray-200'
                }`}
            >
                <span>{t.message}</span>
                <button type="button" onClick={() => dismiss(t.id)} className="ml-1 opacity-60 hover:opacity-100 cursor-pointer">
                    ✕
                </button>
            </div>
        ))}
    </div>
);

const useToast = () => {
    const [toasts, setToasts] = useState([]);
    const show = (message, type = 'info') => {
        const id = Date.now();
        setToasts((prev) => [...prev, { id, message, type }]);
        setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
    };
    const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));
    return { toasts, dismiss, success: (m) => show(m, 'success'), error: (m) => show(m, 'error') };
};

const Balance = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const toast = useToast();

    const [balance, setBalance] = useState(0);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [selectedMethod, setSelectedMethod] = useState('');
    const [newMethod, setNewMethod] = useState({ type: 'bank', name: '', details: '' });
    const [showAddMethod, setShowAddMethod] = useState(false);
    const [confirmWithdraw, setConfirmWithdraw] = useState(false);
    const [withdrawing, setWithdrawing] = useState(false);
    const [txFilter, setTxFilter] = useState('all');
    const [txVisible, setTxVisible] = useState(6);
    const [filterOpen, setFilterOpen] = useState(false);
    const [isDemoData, setIsDemoData] = useState(false);

    const fetchBalanceData = useCallback(async () => {
        if (!user?.email) return;

        setLoading(true);
        try {
            const [balanceRes, transactionsRes, methodsRes] = await Promise.all([
                axiosSecure.get(`/balance?email=${user.email}`),
                axiosSecure.get(`/transactions?email=${user.email}`),
                axiosSecure.get(`/payment-methods?email=${user.email}`),
            ]);
            setBalance(balanceRes.data.balance || 0);
            setTransactions(transactionsRes.data || []);
            setPaymentMethods(methodsRes.data || []);
            if (methodsRes.data.length > 0) setSelectedMethod(methodsRes.data[0].id);
            setIsDemoData(false);
        } catch {
            setIsDemoData(true);
            setBalance(1250.75);
            setTransactions([
                { id: 1, date: '2026-04-01', description: 'Parcel Delivery Fee', amount: 150.00, type: 'credit' },
                { id: 2, date: '2026-04-10', description: 'Withdrawal to Bank', amount: -500.00, type: 'debit' },
                { id: 3, date: '2026-03-05', description: 'Parcel Delivery Fee', amount: 200.00, type: 'credit' },
                { id: 4, date: '2026-03-01', description: 'Service Charge', amount: -25.00, type: 'debit' },
                { id: 5, date: '2026-02-28', description: 'Parcel Delivery Fee', amount: 175.50, type: 'credit' },
                { id: 6, date: '2026-02-20', description: 'Parcel Delivery Fee', amount: 300.00, type: 'credit' },
                { id: 7, date: '2026-02-15', description: 'Service Charge', amount: -15.00, type: 'debit' },
            ]);
            setPaymentMethods([
                { id: '1', type: 'bank', name: 'DBBL Bank', details: 'Account ****1234' },
                { id: '2', type: 'mobile', name: 'bKash', details: '017********' },
            ]);
            setSelectedMethod('1');
        } finally {
            setLoading(false);
        }
    }, [axiosSecure, user?.email]);

    useEffect(() => {
        fetchBalanceData();
    }, [fetchBalanceData]);

    const now = new Date();
    const thisMonthCredits = transactions
        .filter((t) => {
            const d = new Date(t.date);
            return t.type === 'credit' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .reduce((sum, t) => sum + t.amount, 0);

    const totalCredits = transactions
        .filter((t) => t.type === 'credit')
        .reduce((sum, t) => sum + t.amount, 0);

    const totalWithdrawn = Math.abs(
        transactions.filter((t) => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0)
    );

    const handleWithdrawSubmit = (e) => {
        e.preventDefault();
        const amount = parseFloat(withdrawAmount);
        if (!withdrawAmount || amount <= 0) return toast.error('Please enter a valid amount');
        if (amount < MIN_WITHDRAWAL) return toast.error(`Minimum withdrawal is ৳${MIN_WITHDRAWAL}`);
        if (amount > balance) return toast.error('Insufficient balance');
        if (!selectedMethod) return toast.error('Please select a payment method');
        setConfirmWithdraw(true);
    };

    const handleWithdrawConfirm = async () => {
        setWithdrawing(true);
        try {
            const response = await axiosSecure.post('/withdraw', {
                email: user.email,
                amount: parseFloat(withdrawAmount),
                methodId: selectedMethod,
            });
            if (response.data.success) {
                toast.success('Withdrawal request submitted.');
                setWithdrawAmount('');
                setConfirmWithdraw(false);
                fetchBalanceData();
            }
        } catch {
            toast.error('Withdrawal failed. Please try again.');
        } finally {
            setWithdrawing(false);
            setConfirmWithdraw(false);
        }
    };

    const handleAddPaymentMethod = async (e) => {
        e.preventDefault();
        if (!newMethod.name.trim()) return toast.error('Enter a payment method name');
        if (!newMethod.details.trim()) return toast.error('Enter account or mobile number');
        try {
            const response = await axiosSecure.post('/payment-methods', {
                email: user.email,
                type: newMethod.type,
                name: newMethod.name,
                details: newMethod.details,
            });
            if (response.data.success) {
                toast.success('Payment method added.');
                setNewMethod({ type: 'bank', name: '', details: '' });
                setShowAddMethod(false);
                fetchBalanceData();
            }
        } catch {
            toast.error('Failed to add payment method.');
        }
    };

    const handleRemoveMethod = async (methodId) => {
        try {
            await axiosSecure.delete(`/payment-methods/${methodId}?email=${user.email}`);
            toast.success('Payment method removed.');
            const remaining = paymentMethods.filter((m) => m.id !== methodId);
            setPaymentMethods(remaining);
            if (selectedMethod === methodId) {
                setSelectedMethod(remaining.length > 0 ? remaining[0].id : '');
            }
        } catch {
            toast.error('Failed to remove payment method.');
        }
    };

    const filteredTransactions = transactions.filter((t) => (txFilter === 'all' ? true : t.type === txFilter));
    const methodForWithdraw = paymentMethods.find((m) => m.id === selectedMethod);
    const parsedAmount = parseFloat(withdrawAmount);

    if (loading) {
        return <BalanceLoader />;
    }

    return (
        <>
            <Toast toasts={toast.toasts} dismiss={toast.dismiss} />

            {/* Withdrawal Confirmation Modal */}
            {confirmWithdraw && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-6 w-full max-w-sm">
                        <h3 className="text-base font-semibold text-gray-900">Confirm Withdrawal</h3>
                        <p className="text-xs text-gray-500 mt-0.5 mb-4">Review payout details before submitting.</p>
                        <div className="bg-gray-50 rounded-xl border border-gray-100 p-3.5 space-y-2 text-xs mb-4">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Amount</span>
                                <span className="font-semibold text-gray-900 tabular-nums">৳{parsedAmount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Processing fee (1%)</span>
                                <span className="font-medium text-gray-700 tabular-nums">-৳{(parsedAmount * 0.01).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between border-t border-gray-200 pt-2">
                                <span className="text-gray-700 font-medium">You receive</span>
                                <span className="font-bold text-emerald-600 tabular-nums">৳{(parsedAmount * 0.99).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Destination</span>
                                <span className="font-medium text-gray-800">{methodForWithdraw?.name} · {methodForWithdraw?.details}</span>
                            </div>
                        </div>
                        <div className="flex gap-2.5">
                            <button
                                type="button"
                                onClick={() => setConfirmWithdraw(false)}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleWithdrawConfirm}
                                disabled={withdrawing}
                                className="flex-1 py-2.5 rounded-xl bg-[#03373D] text-white text-xs font-semibold hover:bg-[#025a63] disabled:opacity-60 cursor-pointer"
                            >
                                {withdrawing ? 'Processing...' : 'Confirm'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="space-y-5">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-semibold text-gray-900">My Balance</h1>
                        <p className="text-sm text-gray-500 mt-0.5">Manage earnings, withdrawals, and payout methods.</p>
                    </div>
                    {isDemoData && (
                        <span className="w-fit inline-flex items-center px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
                            Sample data (balance API unavailable)
                        </span>
                    )}
                </div>

                {/* Balanced 3-Card KPI Strip (2-col compact on mobile) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                    <div className="col-span-2 sm:col-span-1 rounded-2xl bg-[#03373D] p-4 sm:p-5 text-white">
                        <p className="text-xs font-medium text-white/75">Available Balance</p>
                        <p className="mt-1 text-2xl sm:text-3xl font-semibold tabular-nums">৳{balance.toFixed(2)}</p>
                        <p className="mt-1 text-xs text-white/60">Ready to withdraw</p>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                        <p className="text-xs font-medium text-gray-500">This Month</p>
                        <p className="mt-1 text-xl sm:text-3xl font-semibold text-gray-900 tabular-nums">৳{thisMonthCredits.toFixed(2)}</p>
                        <p className="mt-1 text-[11px] sm:text-xs text-gray-400">Credited</p>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                        <p className="text-xs font-medium text-gray-500">Withdrawn</p>
                        <p className="mt-1 text-xl sm:text-3xl font-semibold text-gray-900 tabular-nums">৳{totalWithdrawn.toFixed(2)}</p>
                        <p className="mt-1 text-[11px] sm:text-xs text-gray-400">All-time payouts</p>
                    </div>
                </div>

                {/* Main Split */}
                <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.15fr] gap-5 items-start">
                    {/* Left Column: Withdraw + Saved Methods */}
                    <div className="space-y-5">
                        {/* Withdraw Funds */}
                        <div className="rounded-2xl border border-gray-200 bg-white p-5">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-base font-semibold text-gray-900">Withdraw Funds</h2>
                                <span className="text-xs text-gray-400 tabular-nums">Min ৳{MIN_WITHDRAWAL}</span>
                            </div>

                            <form onSubmit={handleWithdrawSubmit} className="space-y-4">
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                        <label className="text-xs font-medium text-gray-600">Amount</label>
                                        <div className="flex items-center gap-1.5">
                                            {[500, 1000].map((preset) => (
                                                <button
                                                    key={preset}
                                                    type="button"
                                                    disabled={balance < preset}
                                                    onClick={() => setWithdrawAmount(String(preset))}
                                                    className="px-2 py-0.5 rounded-md bg-gray-100 text-[11px] font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer tabular-nums"
                                                >
                                                    ৳{preset}
                                                </button>
                                            ))}
                                            <button
                                                type="button"
                                                disabled={balance < MIN_WITHDRAWAL}
                                                onClick={() => setWithdrawAmount(balance.toFixed(2))}
                                                className="px-2 py-0.5 rounded-md bg-[#03373D]/10 text-[11px] font-semibold text-[#03373D] hover:bg-[#03373D]/15 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                            >
                                                Max
                                            </button>
                                        </div>
                                    </div>
                                    <div className="relative">
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">৳</span>
                                        <input
                                            type="number"
                                            value={withdrawAmount}
                                            onChange={(e) => setWithdrawAmount(e.target.value)}
                                            placeholder="0.00"
                                            className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 placeholder-gray-400 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                                            min={MIN_WITHDRAWAL}
                                            max={balance}
                                            step="0.01"
                                        />
                                    </div>
                                    {parsedAmount >= MIN_WITHDRAWAL && (
                                        <div className="mt-2 px-3 py-2 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between text-xs tabular-nums">
                                            <span className="text-gray-500">1% fee: -৳{(parsedAmount * 0.01).toFixed(2)}</span>
                                            <span className="font-semibold text-emerald-700">Receive: ৳{(parsedAmount * 0.99).toFixed(2)}</span>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-gray-600 mb-1.5">Payout Method</label>
                                    {paymentMethods.length > 0 ? (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                            {paymentMethods.map((method) => {
                                                const active = selectedMethod === method.id;
                                                return (
                                                    <button
                                                        key={method.id}
                                                        type="button"
                                                        onClick={() => setSelectedMethod(method.id)}
                                                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                                                            active
                                                                ? 'border-[#03373D] bg-[#03373D]/[0.04]'
                                                                : 'border-gray-200 bg-white hover:border-gray-300'
                                                        }`}
                                                    >
                                                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                                            active ? 'bg-[#03373D] text-white' : 'bg-gray-100 text-gray-600'
                                                        }`}>
                                                            {method.type === 'bank' ? <BankIcon /> : method.type === 'mobile' ? <MobileIcon /> : <CardIcon />}
                                                        </span>
                                                        <span className="min-w-0">
                                                            <span className="block text-xs font-semibold text-gray-900 truncate">{method.name}</span>
                                                            <span className="block text-[11px] text-gray-500 truncate">{method.details}</span>
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-gray-500">No payout methods yet. Add one below.</p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={!withdrawAmount || parsedAmount < MIN_WITHDRAWAL || paymentMethods.length === 0}
                                    className="w-full py-2.5 bg-[#03373D] text-white text-xs font-semibold rounded-xl hover:bg-[#025a63] transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    Request Withdrawal
                                </button>
                            </form>

                            <p className="mt-3 text-[11px] text-gray-400">
                                Processed within 1–3 business days · 1% processing fee applies.
                            </p>
                        </div>

                        {/* Payment Methods */}
                        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
                                <h2 className="text-base font-semibold text-gray-900">Payment Methods</h2>
                                <button
                                    type="button"
                                    onClick={() => setShowAddMethod(!showAddMethod)}
                                    className="px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-medium rounded-lg hover:bg-gray-200 cursor-pointer"
                                >
                                    {showAddMethod ? 'Cancel' : 'Add New'}
                                </button>
                            </div>

                            {showAddMethod && (
                                <form onSubmit={handleAddPaymentMethod} className="p-5 bg-gray-50/70 border-b border-gray-100 space-y-3">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <label className="block">
                                            <span className="block text-xs font-medium text-gray-600 mb-1">Type</span>
                                            <select
                                                value={newMethod.type}
                                                onChange={(e) => setNewMethod({ ...newMethod, type: e.target.value })}
                                                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer"
                                            >
                                                <option value="bank">Bank Account</option>
                                                <option value="mobile">Mobile Banking</option>
                                                <option value="card">Card</option>
                                            </select>
                                        </label>
                                        <label className="block">
                                            <span className="block text-xs font-medium text-gray-600 mb-1">Provider Name</span>
                                            <input
                                                type="text"
                                                value={newMethod.name}
                                                onChange={(e) => setNewMethod({ ...newMethod, name: e.target.value })}
                                                placeholder="e.g., DBBL Bank, bKash"
                                                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25"
                                            />
                                        </label>
                                    </div>
                                    <label className="block">
                                        <span className="block text-xs font-medium text-gray-600 mb-1">Account / Number</span>
                                        <input
                                            type="text"
                                            value={newMethod.details}
                                            onChange={(e) => setNewMethod({ ...newMethod, details: e.target.value })}
                                            placeholder="e.g., Account ****1234 or 017XXXXXXXX"
                                            className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25"
                                        />
                                    </label>
                                    <button
                                        type="submit"
                                        className="w-full py-2.5 bg-[#03373D] text-white text-xs font-semibold rounded-xl hover:bg-[#025a63] cursor-pointer"
                                    >
                                        Save Payment Method
                                    </button>
                                </form>
                            )}

                            {paymentMethods.length > 0 ? (
                                <div className="divide-y divide-gray-100">
                                    {paymentMethods.map((method) => (
                                        <div key={method.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-lg bg-gray-100 text-[#03373D] flex items-center justify-center shrink-0">
                                                    {method.type === 'bank' ? <BankIcon /> : method.type === 'mobile' ? <MobileIcon /> : <CardIcon />}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-sm text-gray-900 truncate">{method.name}</p>
                                                    <p className="text-xs text-gray-500 truncate">{method.details}</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveMethod(method.id)}
                                                className="text-red-600 hover:bg-red-50 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-8 text-center text-xs text-gray-500">
                                    No payment methods added yet.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Transaction History Ledger */}
                    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3">
                            <h2 className="text-base font-semibold text-gray-900">Transaction History</h2>
                            <FilterTriggerButton
                                onClick={() => setFilterOpen(true)}
                                activeCount={txFilter !== 'all' ? 1 : 0}
                            />
                            <div className="hidden lg:inline-flex items-center bg-gray-50 border border-gray-200 rounded-xl p-1">
                                {[
                                    { id: 'all', label: 'All' },
                                    { id: 'credit', label: 'Credits' },
                                    { id: 'debit', label: 'Debits' },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => { setTxFilter(tab.id); setTxVisible(6); }}
                                        className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                                            txFilter === tab.id ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {filteredTransactions.length > 0 ? (
                            <>
                                <div className="divide-y divide-gray-100">
                                    {filteredTransactions.slice(0, txVisible).map((transaction) => {
                                        const isCredit = transaction.type === 'credit';
                                        return (
                                            <div key={transaction.id} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-gray-50/70 transition-colors">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                                        isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                                                    }`}>
                                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d={isCredit ? 'M19 14l-7 7m0 0l-7-7m7 7V3' : 'M5 10l7-7m0 0l7 7m-7-7v18'}
                                                            />
                                                        </svg>
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="font-medium text-sm text-gray-900 truncate">{transaction.description}</p>
                                                        <p className="text-xs text-gray-400 tabular-nums">
                                                            {new Date(transaction.date).toLocaleDateString('en-US', {
                                                                year: 'numeric',
                                                                month: 'short',
                                                                day: 'numeric',
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <p className={`font-semibold text-sm tabular-nums ${isCredit ? 'text-emerald-600' : 'text-red-600'}`}>
                                                        {isCredit ? '+' : '-'}৳{Math.abs(transaction.amount).toFixed(2)}
                                                    </p>
                                                    <p className="text-[11px] text-gray-400">{isCredit ? 'Credit' : 'Debit'}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {filteredTransactions.length > txVisible && (
                                    <div className="px-5 py-3 border-t border-gray-100">
                                        <button
                                            type="button"
                                            onClick={() => setTxVisible((v) => v + 6)}
                                            className="w-full py-2 text-xs font-semibold text-[#03373D] border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer"
                                        >
                                            Show more ({filteredTransactions.length - txVisible} remaining)
                                        </button>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="p-10 text-center text-sm text-gray-500">
                                No transactions found.
                            </div>
                        )}

                        <div className="px-5 py-3.5 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between text-xs">
                            <div>
                                <span className="text-gray-500">Total Credits: </span>
                                <span className="font-semibold text-emerald-600 tabular-nums">+৳{totalCredits.toFixed(2)}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">Total Debits: </span>
                                <span className="font-semibold text-red-600 tabular-nums">-৳{totalWithdrawn.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Transactions"
                activeCount={txFilter !== 'all' ? 1 : 0}
                onReset={() => { setTxFilter('all'); setTxVisible(6); }}
            >
                <div className="grid grid-cols-3 gap-2">
                    {[
                        { id: 'all', label: 'All' },
                        { id: 'credit', label: 'Credits' },
                        { id: 'debit', label: 'Debits' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => { setTxFilter(tab.id); setTxVisible(6); }}
                            className={`py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer ${
                                txFilter === tab.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </MobileFilterSheet>
        </>
    );
};

export default Balance;
