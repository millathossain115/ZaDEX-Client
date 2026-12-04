import { useEffect, useState } from 'react';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import CountUp from 'react-countup';
import { AdminPaymentLogsLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const getPaymentMethodInfo = (method) => {
    const lowerMethod = method?.toLowerCase() || '';
    if (lowerMethod.includes('bkash')) return { key: 'bkash', label: 'bKash', badge: 'bg-pink-50 text-pink-700 border-pink-200' };
    if (lowerMethod.includes('nagad')) return { key: 'nagad', label: 'Nagad', badge: 'bg-orange-50 text-orange-700 border-orange-200' };
    if (lowerMethod.includes('bank')) return { key: 'bank', label: 'Bank', badge: 'bg-sky-50 text-sky-700 border-sky-200' };
    return { key: 'card', label: method || 'Card', badge: 'bg-gray-50 text-gray-700 border-gray-200' };
};

const AdminPaymentLogs = () => {
    const axiosSecure = useAxiosSecure();
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [methodFilter, setMethodFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('all');
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);

    useEffect(() => {
        axiosSecure.get('/all-parcels')
            .then((res) => {
                const paidParcels = res.data.filter((p) => p.paymentStatus === 'paid');
                paidParcels.sort((a, b) => {
                    const timeA = a.paymentDate ? new Date(a.paymentDate).getTime() : (a._id ? parseInt(a._id.substring(0, 8), 16) * 1000 : 0);
                    const timeB = b.paymentDate ? new Date(b.paymentDate).getTime() : (b._id ? parseInt(b._id.substring(0, 8), 16) * 1000 : 0);
                    return timeB - timeA;
                });
                setPayments(paidParcels);
                setLoading(false);
            })
            .catch((err) => {
                console.error('[AdminPaymentLogs] Error fetching payments:', err);
                setLoading(false);
            });
    }, [axiosSecure]);

    const getPaymentAmount = (payment) => parseFloat(payment.totalCost || payment.price || 0) || 0;

    const getPaymentDate = (payment) => {
        const fallbackTime = payment._id ? parseInt(payment._id.substring(0, 8), 16) * 1000 : 0;
        const date = new Date(payment.paymentDate || fallbackTime || 0);
        return Number.isNaN(date.getTime()) ? null : date;
    };

    const isWithinDateFilter = (payment) => {
        if (dateFilter === 'all') return true;
        const paymentDate = getPaymentDate(payment);
        if (!paymentDate) return false;

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (dateFilter === 'today') return paymentDate >= startOfToday;

        const days = dateFilter === '7d' ? 7 : 30;
        const startDate = new Date(startOfToday);
        startDate.setDate(startDate.getDate() - (days - 1));
        return paymentDate >= startDate;
    };

    const q = searchQuery.trim().toLowerCase();
    const filteredPayments = payments.filter((payment) => {
        const methodKey = getPaymentMethodInfo(payment.paymentMethod || payment.paymentType).key;
        if (methodFilter !== 'all' && methodKey !== methodFilter) return false;
        if (!isWithinDateFilter(payment)) return false;
        if (!q) return true;
        return [
            payment.transactionId,
            payment._id,
            payment.senderName,
            payment.senderEmail,
            payment.receiverName,
            payment.receiverPhone,
            payment.parcelName,
            payment.name,
        ].some((value) => String(value || '').toLowerCase().includes(q));
    });

    const totalRevenue = payments.reduce((sum, p) => sum + getPaymentAmount(p), 0);
    const filteredRevenue = filteredPayments.reduce((sum, p) => sum + getPaymentAmount(p), 0);
    const averagePayment = payments.length ? Math.round(totalRevenue / payments.length) : 0;
    const latestPaymentDate = payments[0] ? getPaymentDate(payments[0]) : null;

    if (loading) {
        return <AdminPaymentLogsLoader />;
    }

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-900">Payment Logs</h1>
                    <p className="mt-0.5 text-sm text-gray-500">Review all successful transactions across the platform.</p>
                </div>
                <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                    {filteredPayments.length} of {payments.length} records
                </div>
            </div>

            {/* KPI Strip (2-col compact on mobile) */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                <div className="rounded-2xl bg-[#03373D] p-4 sm:p-5 text-white">
                    <p className="text-xs font-medium text-white/75">Total Revenue</p>
                    <p className="mt-1 text-xl sm:text-2xl font-semibold tabular-nums">
                        ৳<CountUp end={totalRevenue} separator="," duration={1.2} />
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs text-white/60 tabular-nums">{payments.length} paid</p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                    <p className="text-xs font-medium text-gray-500">Filtered</p>
                    <p className="mt-1 text-xl sm:text-2xl font-semibold text-emerald-600 tabular-nums">
                        ৳<CountUp end={filteredRevenue} separator="," duration={1.2} />
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs text-gray-400 tabular-nums">{filteredPayments.length} shown</p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                    <p className="text-xs font-medium text-gray-500">Average</p>
                    <p className="mt-1 text-xl sm:text-2xl font-semibold text-gray-900 tabular-nums">
                        ৳<CountUp end={averagePayment} separator="," duration={1.2} />
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs text-gray-400">Per parcel</p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                    <p className="text-xs font-medium text-gray-500">Latest</p>
                    <p className="mt-1 text-lg sm:text-2xl font-semibold text-gray-900 tabular-nums">
                        {latestPaymentDate ? latestPaymentDate.toLocaleDateString() : '—'}
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs text-gray-400 tabular-nums">
                        {latestPaymentDate ? latestPaymentDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'No records'}
                    </p>
                </div>
            </div>

            {/* Toolbar: Search + Mobile Filter Popup + Desktop Filters & Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                    <div className="flex items-center gap-2 flex-1 max-w-md">
                        <div className="relative flex-1">
                            <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search transaction, sender, receiver, or parcel"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                            />
                        </div>
                        <FilterTriggerButton
                            onClick={() => setFilterOpen(true)}
                            activeCount={(methodFilter !== 'all' ? 1 : 0) + (dateFilter !== 'all' ? 1 : 0)}
                        />
                    </div>

                    <div className="hidden lg:flex flex-wrap gap-2">
                        <select
                            value={methodFilter}
                            onChange={(e) => setMethodFilter(e.target.value)}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer"
                        >
                            <option value="all">All methods</option>
                            <option value="bkash">bKash</option>
                            <option value="nagad">Nagad</option>
                            <option value="bank">Bank</option>
                            <option value="card">Card / Other</option>
                        </select>

                        <select
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer"
                        >
                            <option value="all">All dates</option>
                            <option value="today">Today</option>
                            <option value="7d">Last 7 days</option>
                            <option value="30d">Last 30 days</option>
                        </select>
                    </div>
                </div>

                {/* Desktop Table / Card Toggle */}
                <div className="hidden lg:inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-end">
                    <button
                        type="button"
                        onClick={() => setViewMode('table')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                            viewMode === 'table' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Table
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('card')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                            viewMode === 'card' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                        }`}
                    >
                        Cards
                    </button>
                </div>
            </div>

            {/* Content */}
            {filteredPayments.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                    <h3 className="text-base font-semibold text-gray-900">No transactions found</h3>
                    <p className="mt-1 text-sm text-gray-500">
                        {searchQuery || methodFilter !== 'all' || dateFilter !== 'all'
                            ? 'Try changing your search or filters.'
                            : 'No paid parcels recorded yet.'}
                    </p>
                </div>
            ) : (
                <>
                    {/* Mobile & Tablet: Always Card View; Desktop: Card View when toggled */}
                    <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 gap-4`}>
                        {filteredPayments.map((payment) => {
                            const method = getPaymentMethodInfo(payment.paymentMethod || payment.paymentType);
                            const accNumber = payment.paymentNumber || payment.accountNumber || payment.senderNumber;
                            const pDate = getPaymentDate(payment);

                            return (
                                <div key={payment._id} className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${method.badge}`}>
                                                    {method.label}
                                                </span>
                                                {accNumber && (
                                                    <span className="text-[11px] font-mono text-gray-400">{accNumber}</span>
                                                )}
                                            </div>
                                            <h3 className="mt-1.5 font-semibold text-gray-900 truncate">
                                                {payment.parcelName || payment.name || 'Parcel Delivery'}
                                            </h3>
                                            <p className="text-xs text-gray-500 truncate">{payment.senderName || 'N/A'}</p>
                                        </div>
                                        <span className="text-base font-bold text-emerald-600 tabular-nums shrink-0">
                                            ৳{getPaymentAmount(payment)}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-gray-100">
                                        <div className="min-w-0">
                                            <p className="text-gray-400">Receiver</p>
                                            <p className="font-medium text-gray-800 truncate">{payment.receiverName || 'N/A'}</p>
                                            {payment.receiverPhone && (
                                                <a href={`tel:${payment.receiverPhone}`} className="text-[#03373D] hover:underline tabular-nums">
                                                    {payment.receiverPhone}
                                                </a>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <p className="text-gray-400">Paid on</p>
                                            <p className="font-medium text-gray-800 tabular-nums">
                                                {pDate ? pDate.toLocaleDateString() : '—'}
                                            </p>
                                            <p className="text-gray-400 tabular-nums">
                                                {pDate ? pDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px]">
                                        <span className="text-gray-400">Transaction ID</span>
                                        <span className="font-mono text-gray-600 truncate max-w-[190px]">
                                            {payment.transactionId || payment._id}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Desktop Default Table View */}
                    {viewMode === 'table' && (
                        <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-x-auto">
                            <table className="w-full text-left min-w-[900px]">
                                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                    <tr>
                                        <th className="py-3 pl-5">Sender & Parcel</th>
                                        <th className="py-3 px-4">Receiver</th>
                                        <th className="py-3 px-4">Date</th>
                                        <th className="py-3 px-4">Method</th>
                                        <th className="py-3 px-4">Amount</th>
                                        <th className="py-3 pr-5 text-right">Transaction ID</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 text-sm">
                                    {filteredPayments.map((payment) => {
                                        const method = getPaymentMethodInfo(payment.paymentMethod || payment.paymentType);
                                        const accNumber = payment.paymentNumber || payment.accountNumber || payment.senderNumber;
                                        const pDate = getPaymentDate(payment);

                                        return (
                                            <tr key={payment._id} className="hover:bg-gray-50 transition-colors">
                                                <td className="py-3.5 pl-5">
                                                    <p className="font-semibold text-gray-900 truncate max-w-48">{payment.senderName || 'N/A'}</p>
                                                    <p className="text-xs text-[#03373D] truncate max-w-48">{payment.parcelName || payment.name}</p>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <p className="text-xs font-medium text-gray-900 truncate max-w-40">{payment.receiverName || 'N/A'}</p>
                                                    <p className="text-xs text-gray-400 tabular-nums">{payment.receiverPhone || '—'}</p>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs tabular-nums">
                                                    <p className="font-medium text-gray-800">{pDate ? pDate.toLocaleDateString() : '—'}</p>
                                                    <p className="text-gray-400">{pDate ? pDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</p>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${method.badge}`}>
                                                        {method.label}
                                                    </span>
                                                    {accNumber && <p className="text-[11px] font-mono text-gray-400 mt-0.5">{accNumber}</p>}
                                                </td>
                                                <td className="py-3.5 px-4 font-semibold text-emerald-600 tabular-nums">
                                                    ৳{getPaymentAmount(payment)}
                                                </td>
                                                <td className="py-3.5 pr-5 text-right">
                                                    <span className="font-mono text-[11px] px-2.5 py-1 bg-gray-100 text-gray-600 rounded-lg border border-gray-200 inline-block max-w-44 truncate">
                                                        {payment.transactionId || payment._id}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Payment Logs"
                activeCount={(methodFilter !== 'all' ? 1 : 0) + (dateFilter !== 'all' ? 1 : 0)}
                onReset={() => { setMethodFilter('all'); setDateFilter('all'); }}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Payment Method</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { id: 'all', label: 'All methods' },
                            { id: 'bkash', label: 'bKash' },
                            { id: 'nagad', label: 'Nagad' },
                            { id: 'bank', label: 'Bank' },
                            { id: 'card', label: 'Card / Other' },
                        ].map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => setMethodFilter(m.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    methodFilter === m.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                </div>
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Date Range</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { id: 'all', label: 'All dates' },
                            { id: 'today', label: 'Today' },
                            { id: '7d', label: 'Last 7 days' },
                            { id: '30d', label: 'Last 30 days' },
                        ].map((d) => (
                            <button
                                key={d.id}
                                type="button"
                                onClick={() => setDateFilter(d.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    dateFilter === d.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {d.label}
                            </button>
                        ))}
                    </div>
                </div>
            </MobileFilterSheet>
        </div>
    );
};

export default AdminPaymentLogs;
