import { useMemo, useState } from 'react';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import RiderAccessGate from '@/features/dashboard/shared/RiderAccessGate';
import useRiderDashboardData from '@/features/dashboard/shared/useRiderDashboardData';
import { formatCurrency, formatDate } from '@/features/dashboard/shared/riderUtils';
import { RiderEarningsLoader } from '@/shared/ui';

const MIN_WITHDRAWAL = 100;

const RiderEarnings = () => {
    const axiosSecure = useAxiosSecure();
    const { user, completedTasks, transactions, paymentMethods, stats, loading, refetch } = useRiderDashboardData();
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [withdrawNumber, setWithdrawNumber] = useState('');
    const [selectedMethod, setSelectedMethod] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [activeTab, setActiveTab] = useState('earnings'); // 'earnings' | 'ledger'
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [toast, setToast] = useState({ show: false, type: '', message: '' });

    const showToast = (type, message) => {
        setToast({ show: true, type, message });
        setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
    };

    const paymentLogs = useMemo(() => completedTasks.map((parcel) => ({
        id: parcel._id,
        date: parcel.deliveredAt || parcel.updatedAt || parcel.pickupDate,
        parcelId: parcel._id?.slice(-6),
        parcelName: parcel.parcelName || 'Parcel Delivery',
        receiverName: parcel.receiverName || 'Unknown receiver',
        receiverPhone: parcel.receiverPhone || '',
        route: `${parcel.senderDistrict || 'Pickup'} → ${parcel.receiverDistrict || 'Drop-off'}`,
        paymentStatus: parcel.paymentStatus || 'earned',
        amount: parcel.riderReward,
    })), [completedTasks]);

    const handleWithdraw = async (e) => {
        e.preventDefault();
        const amount = parseFloat(withdrawAmount);

        if (!withdrawNumber.trim() && !selectedMethod) {
            showToast('error', 'Enter a mobile banking number or choose a saved method.');
            return;
        }
        if (!amount || amount < MIN_WITHDRAWAL) {
            showToast('error', `Minimum withdrawal is ৳${MIN_WITHDRAWAL}.`);
            return;
        }
        if (amount > stats.currentBalance) {
            showToast('error', 'Amount exceeds your available balance.');
            return;
        }

        setSubmitting(true);

        try {
            await axiosSecure.post('/withdraw', {
                email: user?.email,
                amount,
                number: withdrawNumber,
                methodId: selectedMethod || undefined,
                channel: selectedMethod ? undefined : 'mobile',
            });

            setWithdrawAmount('');
            setWithdrawNumber('');
            showToast('success', 'Withdrawal request submitted.');
            refetch();
        } catch (err) {
            console.error('Failed to request rider withdrawal:', err);
            showToast('error', 'Failed to submit withdrawal request.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <RiderAccessGate><RiderEarningsLoader /></RiderAccessGate>;
    }

    return (
        <RiderAccessGate>
            <div className="space-y-5">
                {toast.show && (
                    <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                        toast.type === 'success'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                    }`}>
                        {toast.message}
                    </div>
                )}

                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold text-gray-900">My Earnings</h1>
                        <p className="mt-0.5 text-sm text-gray-500">Track balance, withdrawals, and delivery payment logs.</p>
                    </div>
                    <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                        {paymentLogs.length} logs
                    </div>
                </div>

                {/* KPI Strip (2-col compact on mobile) */}
                <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                    <div className="rounded-xl bg-[#03373D] p-4 text-white">
                        <p className="text-xs font-medium text-white/75">Current Balance</p>
                        <p className="mt-1 text-xl sm:text-2xl font-semibold tabular-nums">{formatCurrency(stats.currentBalance)}</p>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-white p-4">
                        <p className="text-xs font-medium text-gray-500">Total Earnings</p>
                        <p className="mt-1 text-xl sm:text-2xl font-semibold text-emerald-600 tabular-nums">{formatCurrency(stats.totalEarnings)}</p>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-white p-4">
                        <p className="text-xs font-medium text-gray-500">Delivered Jobs</p>
                        <p className="mt-1 text-xl sm:text-2xl font-semibold text-gray-900 tabular-nums">{stats.completedCount}</p>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-white p-4">
                        <p className="text-xs font-medium text-gray-500">Ledger Entries</p>
                        <p className="mt-1 text-xl sm:text-2xl font-semibold text-gray-900 tabular-nums">{transactions.length}</p>
                    </div>
                </div>

                {/* Withdraw Form */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex flex-col gap-1 border-b border-gray-100 pb-3.5 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-gray-900">Withdraw Earnings</h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Minimum ৳{MIN_WITHDRAWAL} · Available {formatCurrency(stats.currentBalance)}
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleWithdraw} className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-[1fr_0.9fr_1fr_auto] lg:items-end">
                        <label className="block">
                            <span className="mb-1.5 block text-xs font-medium text-gray-600">Mobile Banking Number</span>
                            <input
                                type="tel"
                                value={withdrawNumber}
                                onChange={(e) => setWithdrawNumber(e.target.value)}
                                placeholder="01XXXXXXXXX"
                                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-1.5 block text-xs font-medium text-gray-600">Amount</span>
                            <div className="relative">
                                <input
                                    type="number"
                                    value={withdrawAmount}
                                    onChange={(e) => setWithdrawAmount(e.target.value)}
                                    min={MIN_WITHDRAWAL}
                                    max={stats.currentBalance}
                                    placeholder={`Min ৳${MIN_WITHDRAWAL}`}
                                    className="w-full rounded-xl border border-gray-200 bg-white pl-3.5 pr-14 py-2.5 text-sm text-gray-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                                />
                                {stats.currentBalance >= MIN_WITHDRAWAL && (
                                    <button
                                        type="button"
                                        onClick={() => setWithdrawAmount(String(Math.floor(stats.currentBalance)))}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-gray-100 px-2 py-1 text-[11px] font-semibold text-[#03373D] hover:bg-gray-200 cursor-pointer"
                                    >
                                        Max
                                    </button>
                                )}
                            </div>
                        </label>

                        {paymentMethods.length > 0 ? (
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Saved Method</span>
                                <select
                                    value={selectedMethod}
                                    onChange={(e) => setSelectedMethod(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D] cursor-pointer"
                                >
                                    <option value="">Use typed number</option>
                                    {paymentMethods.map((method) => (
                                        <option key={method.id} value={method.id}>{method.name} - {method.details}</option>
                                    ))}
                                </select>
                            </label>
                        ) : (
                            <div className="hidden lg:block" />
                        )}

                        <button
                            type="submit"
                            disabled={submitting || (!withdrawNumber.trim() && !selectedMethod) || !withdrawAmount}
                            className="rounded-xl bg-[#03373D] px-5 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#025a63] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                        >
                            {submitting ? 'Submitting...' : 'Withdraw'}
                        </button>
                    </form>
                </div>

                {/* History Toolbar: Earnings vs Ledger + Desktop Table/Card Toggle */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-start">
                        <button
                            type="button"
                            onClick={() => setActiveTab('earnings')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                activeTab === 'earnings' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Delivery Earnings ({paymentLogs.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('ledger')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                activeTab === 'ledger' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Wallet Ledger ({transactions.length})
                        </button>
                    </div>

                    <div className="hidden lg:inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-end">
                        <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                viewMode === 'table' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Table
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('card')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                viewMode === 'card' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Cards
                        </button>
                    </div>
                </div>

                {/* Tab 1: Delivery Earnings */}
                {activeTab === 'earnings' && (
                    paymentLogs.length === 0 ? (
                        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                            <h3 className="text-base font-semibold text-gray-900">No payment logs yet</h3>
                            <p className="mt-1 text-sm text-gray-500">Each delivered parcel will create an earning record here.</p>
                        </div>
                    ) : (
                        <>
                            {/* Mobile Card View + Desktop Card Toggle */}
                            <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 gap-4`}>
                                {paymentLogs.map((log) => (
                                    <div key={log.id} className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-mono text-gray-400">#{log.parcelId || 'N/A'}</span>
                                                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 capitalize">
                                                        {log.paymentStatus}
                                                    </span>
                                                </div>
                                                <h3 className="mt-1.5 truncate text-base font-semibold text-gray-900">{log.parcelName}</h3>
                                            </div>
                                            <span className="text-base font-bold text-emerald-600 tabular-nums shrink-0">
                                                +{formatCurrency(log.amount)}
                                            </span>
                                        </div>

                                        <p className="text-xs font-medium text-gray-600 truncate">{log.route}</p>

                                        <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs">
                                            <div className="min-w-0">
                                                <p className="font-medium text-gray-900 truncate">{log.receiverName}</p>
                                                {log.receiverPhone && (
                                                    <a href={`tel:${log.receiverPhone}`} className="text-[#03373D] hover:underline tabular-nums">
                                                        {log.receiverPhone}
                                                    </a>
                                                )}
                                            </div>
                                            <span className="text-gray-500 tabular-nums shrink-0">{formatDate(log.date)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Desktop Table View */}
                            {viewMode === 'table' && (
                                <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                                    <div className="grid grid-cols-[0.85fr_1.2fr_1.1fr_1.15fr_0.75fr_0.75fr] gap-4 px-5 py-3 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                        <div>Date</div>
                                        <div>Parcel</div>
                                        <div>Receiver</div>
                                        <div>Route</div>
                                        <div>Status</div>
                                        <div className="text-right">Earned</div>
                                    </div>
                                    <div className="divide-y divide-gray-100">
                                        {paymentLogs.map((log) => (
                                            <div key={log.id} className="grid grid-cols-[0.85fr_1.2fr_1.1fr_1.15fr_0.75fr_0.75fr] gap-4 px-5 py-3.5 items-center hover:bg-gray-50 transition-colors duration-150 text-sm">
                                                <div className="text-xs text-gray-600 tabular-nums">{formatDate(log.date)}</div>
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-gray-900 truncate">{log.parcelName}</p>
                                                    <p className="text-xs text-gray-400 font-mono">#{log.parcelId || 'N/A'}</p>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-medium text-gray-900 truncate">{log.receiverName}</p>
                                                    {log.receiverPhone && (
                                                        <a href={`tel:${log.receiverPhone}`} className="text-xs text-[#03373D] hover:underline tabular-nums">
                                                            {log.receiverPhone}
                                                        </a>
                                                    )}
                                                </div>
                                                <div className="text-xs font-medium text-gray-700 truncate">{log.route}</div>
                                                <div>
                                                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 capitalize">
                                                        {log.paymentStatus}
                                                    </span>
                                                </div>
                                                <div className="text-right font-semibold text-emerald-600 tabular-nums">
                                                    +{formatCurrency(log.amount)}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )
                )}

                {/* Tab 2: Wallet Ledger */}
                {activeTab === 'ledger' && (
                    transactions.length === 0 ? (
                        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                            <h3 className="text-base font-semibold text-gray-900">No ledger entries yet</h3>
                            <p className="mt-1 text-sm text-gray-500">Withdrawals and wallet adjustments will appear here.</p>
                        </div>
                    ) : (
                        <>
                            <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 gap-4`}>
                                {transactions.map((tx, idx) => (
                                    <div key={tx._id || idx} className="rounded-2xl border border-gray-200 bg-white p-5 space-y-2.5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-gray-900 capitalize truncate">
                                                    {tx.type || tx.category || 'Withdrawal'}
                                                </p>
                                                <p className="text-xs text-gray-500 truncate mt-0.5">
                                                    {tx.description || tx.number || tx.method || 'Wallet transaction'}
                                                </p>
                                            </div>
                                            <span className="text-base font-bold text-gray-900 tabular-nums shrink-0">
                                                {formatCurrency(tx.amount)}
                                            </span>
                                        </div>
                                        <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                                            <span className="capitalize">{tx.status || 'completed'}</span>
                                            <span className="tabular-nums">{formatDate(tx.createdAt || tx.date)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {viewMode === 'table' && (
                                <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                                    <div className="grid grid-cols-[1fr_1.2fr_1.4fr_0.9fr_0.9fr] gap-4 px-5 py-3 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                        <div>Date</div>
                                        <div>Type</div>
                                        <div>Details</div>
                                        <div>Status</div>
                                        <div className="text-right">Amount</div>
                                    </div>
                                    <div className="divide-y divide-gray-100">
                                        {transactions.map((tx, idx) => (
                                            <div key={tx._id || idx} className="grid grid-cols-[1fr_1.2fr_1.4fr_0.9fr_0.9fr] gap-4 px-5 py-3.5 items-center hover:bg-gray-50 transition-colors duration-150 text-sm">
                                                <div className="text-xs text-gray-600 tabular-nums">{formatDate(tx.createdAt || tx.date)}</div>
                                                <div className="font-medium text-gray-900 capitalize truncate">{tx.type || tx.category || 'Withdrawal'}</div>
                                                <div className="text-xs text-gray-600 truncate">{tx.description || tx.number || tx.method || 'Wallet transaction'}</div>
                                                <div>
                                                    <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-gray-700 capitalize">
                                                        {tx.status || 'completed'}
                                                    </span>
                                                </div>
                                                <div className="text-right font-semibold text-gray-900 tabular-nums">{formatCurrency(tx.amount)}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )
                )}
            </div>
        </RiderAccessGate>
    );
};

export default RiderEarnings;
