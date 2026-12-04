import { useEffect, useState } from 'react';
import useAuth from '@/shared/hooks/useAuth';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PaymentHistoryLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const PaymentHistory = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const [payments, setPayments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [methodFilter, setMethodFilter] = useState('all');
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);

    useEffect(() => {
        if (user?.email) {
            axiosSecure.get(`/parcels?email=${user.email}`)
                .then(res => {
                    const paidParcels = res.data.filter(p => p.paymentStatus === 'paid');
                    paidParcels.sort((a, b) => {
                        const dateA = new Date(a.paymentDate || a.requestedDate || 0);
                        const dateB = new Date(b.paymentDate || b.requestedDate || 0);
                        return dateB - dateA;
                    });
                    setPayments(paidParcels);
                    setLoading(false);
                })
                .catch(err => {
                    console.error('[PaymentHistory] Failed to fetch payment history:', err.response || err.message || err);
                    setLoading(false);
                });
        }
    }, [user, axiosSecure]);

    if (loading) {
        return <PaymentHistoryLoader />;
    }

    const getPaymentAmount = (payment) => parseFloat(payment.totalCost || payment.price || 0) || 0;
    const formatCurrency = (amount) => amount.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
    const totalPaid = payments.reduce((sum, payment) => sum + getPaymentAmount(payment), 0);
    const latestPayment = payments[0];
    const latestPaymentDate = latestPayment?.paymentDate || latestPayment?.requestedDate;
    const latestPaymentLabel = latestPaymentDate
        ? new Date(latestPaymentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'No payments yet';

    const generateInvoice = (payment) => {
        const doc = new jsPDF();

        doc.setFontSize(22);
        doc.setTextColor(3, 55, 61);
        doc.text('ZaDEX', 14, 22);

        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.text('Invoice for Parcel Booking', 14, 30);
        doc.text(`Transaction ID: ${payment.transactionId || payment._id}`, 14, 36);
        doc.text(`Date: ${payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : new Date().toLocaleDateString()}`, 14, 42);

        autoTable(doc, {
            startY: 50,
            head: [['Sender Details', 'Receiver Details']],
            body: [
                [
                    `${payment.senderName || user?.displayName || 'N/A'}\n${payment.senderPhone || ''}\n${payment.senderDistrict || ''}`,
                    `${payment.receiverName || 'N/A'}\n${payment.receiverPhone || ''}\n${payment.receiverDistrict || ''}`
                ],
            ],
            theme: 'grid',
            headStyles: { fillColor: [3, 55, 61] }
        });

        autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 10,
            head: [['Description', 'Payment Method', 'Amount']],
            body: [
                [
                    payment.parcelName || payment.name || 'Parcel Booking',
                    `${payment.paymentMethod || 'Card'} ${payment.paymentNumber || payment.accountNumber || payment.senderNumber ? `(${payment.paymentNumber || payment.accountNumber || payment.senderNumber})` : ''}`,
                    `BDT ${payment.totalCost || payment.price || 0}`
                ],
            ],
            theme: 'striped',
            headStyles: { fillColor: [3, 55, 61] }
        });

        doc.setFontSize(10);
        doc.setTextColor(120);
        doc.text('Thank you for using ZaDEX Courier Service.', 14, doc.lastAutoTable.finalY + 20);

        doc.save(`ZaDEX-Invoice-${payment.transactionId || payment._id}.pdf`);
    };

    const getPaymentMethodUI = (method, accNumber) => {
        const m = method?.toLowerCase() || 'card';
        const ui = m === 'bkash'
            ? { label: 'bKash', colorClass: 'bg-pink-50 text-[#e2136e] border-pink-200' }
            : m === 'nagad'
            ? { label: 'Nagad', colorClass: 'bg-orange-50 text-[#f37021] border-orange-200' }
            : { label: 'Card', colorClass: 'bg-slate-50 text-[#03373D] border-slate-200' };

        return (
            <div className="flex flex-col">
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border w-fit ${ui.colorClass}`}>
                    {ui.label}
                </span>
                {accNumber && <span className="text-xs text-gray-500 mt-1 font-mono tabular-nums">{accNumber}</span>}
            </div>
        );
    };

    const q = searchQuery.trim().toLowerCase();
    const filteredPayments = payments.filter((p) => {
        const m = (p.paymentMethod || p.paymentType || 'card').toLowerCase();
        const matchesMethod = methodFilter === 'all' || m === methodFilter;
        if (!matchesMethod) return false;
        if (!q) return true;
        return [
            p.parcelName,
            p.name,
            p.transactionId,
            p._id,
            p.receiverName,
            p.receiverPhone,
            p.paymentNumber,
            p.accountNumber,
        ].some((v) => String(v || '').toLowerCase().includes(q));
    });

    return (
        <div>
            {/* Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-semibold text-gray-900">Payment History</h1>
                <p className="text-sm text-gray-500 mt-0.5">Review paid bookings and download PDF invoices</p>
            </div>

            {/* Summary KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-5">
                <div className="col-span-2 md:col-span-1 bg-[#03373D] rounded-xl p-4 sm:p-5 text-white">
                    <p className="text-xs font-medium text-white/75">Total paid</p>
                    <h2 className="text-2xl sm:text-3xl font-semibold tabular-nums mt-1">৳{formatCurrency(totalPaid)}</h2>
                </div>

                <div className="bg-white rounded-xl p-4 sm:p-5 border border-gray-200">
                    <p className="text-xs font-medium text-gray-500">Paid transactions</p>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-gray-900 tabular-nums mt-1">{payments.length}</h2>
                </div>

                <div className="bg-white rounded-xl p-4 sm:p-5 border border-gray-200">
                    <p className="text-xs font-medium text-gray-500">Latest payment</p>
                    <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 tabular-nums mt-1">
                        {latestPayment ? `৳${formatCurrency(getPaymentAmount(latestPayment))}` : '৳0'}
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">{latestPaymentLabel}</p>
                </div>
            </div>

            {payments.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">No Transactions Yet</h3>
                    <p className="text-sm text-gray-500">When you pay for a parcel, your receipt will appear here.</p>
                </div>
            ) : (
                <>
                    {/* Toolbar: Search + Mobile Filter Popup + Desktop Method Filter & View Toggle */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
                        <div className="flex flex-col sm:flex-row gap-3 flex-1">
                            <div className="flex items-center gap-2 flex-1 max-w-md">
                                <div className="relative flex-1">
                                    <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search by parcel, transaction ID, or receiver"
                                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D] transition-colors duration-150"
                                    />
                                </div>
                                <FilterTriggerButton
                                    onClick={() => setFilterOpen(true)}
                                    activeCount={methodFilter !== 'all' ? 1 : 0}
                                />
                            </div>

                            <div className="hidden lg:inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-start">
                                {[
                                    { id: 'all', label: 'All' },
                                    { id: 'card', label: 'Card' },
                                    { id: 'bkash', label: 'bKash' },
                                    { id: 'nagad', label: 'Nagad' },
                                ].map((m) => (
                                    <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => setMethodFilter(m.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                            methodFilter === m.id
                                                ? 'bg-[#03373D] text-white'
                                                : 'text-gray-600 hover:text-gray-900'
                                        }`}
                                    >
                                        {m.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Desktop-only Table / Card Toggle */}
                        <div className="hidden lg:inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-end">
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                    viewMode === 'table'
                                        ? 'bg-[#03373D] text-white'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Table
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('card')}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                    viewMode === 'card'
                                        ? 'bg-[#03373D] text-white'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Cards
                            </button>
                        </div>
                    </div>

                    {filteredPayments.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
                            <p className="text-sm font-medium text-gray-700 mb-3">No matching transactions</p>
                            <button
                                type="button"
                                onClick={() => { setSearchQuery(''); setMethodFilter('all'); }}
                                className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-medium text-gray-700 hover:bg-gray-200 transition-colors duration-150 cursor-pointer"
                            >
                                Reset filters
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Mobile & Tablet: Always Card View; Desktop: Card View when selected */}
                            <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4`}>
                                {filteredPayments.map((payment) => {
                                    const dateLabel = payment.paymentDate
                                        ? new Date(payment.paymentDate).toLocaleDateString()
                                        : new Date().toLocaleDateString();
                                    return (
                                        <div key={payment._id} className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col justify-between gap-4">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-gray-900 truncate">
                                                        {payment.parcelName || payment.name || 'Parcel Booking'}
                                                    </p>
                                                    <p className="text-xs font-mono text-gray-500 truncate mt-0.5">
                                                        {payment.transactionId || payment._id}
                                                    </p>
                                                </div>
                                                <p className="text-lg font-semibold text-gray-900 tabular-nums shrink-0">
                                                    ৳{formatCurrency(getPaymentAmount(payment))}
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-gray-100">
                                                <div>
                                                    <p className="text-gray-500">Receiver</p>
                                                    <p className="font-medium text-gray-900 truncate mt-0.5">{payment.receiverName || 'N/A'}</p>
                                                    <p className="text-gray-500 tabular-nums">{payment.receiverPhone || 'N/A'}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-gray-500">Date</p>
                                                    <p className="font-medium text-gray-900 tabular-nums mt-0.5">{dateLabel}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-100">
                                                {getPaymentMethodUI(
                                                    payment.paymentMethod || payment.paymentType,
                                                    payment.paymentNumber || payment.accountNumber || payment.senderNumber
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => generateInvoice(payment)}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#03373D] text-white text-xs font-semibold hover:bg-[#025a63] transition-colors duration-150 cursor-pointer"
                                                >
                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                    </svg>
                                                    Invoice
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Desktop Table View */}
                            {viewMode === 'table' && (
                                <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-x-auto">
                                    <div className="grid grid-cols-8 gap-x-5 px-6 py-3.5 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                        <div>Parcel</div>
                                        <div>Transaction ID</div>
                                        <div>Receiver</div>
                                        <div>Date</div>
                                        <div>Method</div>
                                        <div>Amount</div>
                                        <div>Status</div>
                                        <div className="text-right">Invoice</div>
                                    </div>

                                    <div className="divide-y divide-gray-100">
                                        {filteredPayments.map((payment) => (
                                            <div key={payment._id} className="grid grid-cols-8 gap-x-5 px-6 py-4 items-center hover:bg-gray-50 transition-colors duration-150">
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-sm text-gray-900 truncate">{payment.parcelName || payment.name || 'Parcel Booking'}</p>
                                                    <p className="text-xs font-mono text-gray-400 truncate">{payment._id}</p>
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="text-xs font-mono font-medium text-gray-700 truncate">{payment.transactionId || payment._id}</p>
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-gray-800 truncate">{payment.receiverName || 'N/A'}</p>
                                                    <p className="text-xs text-gray-500 tabular-nums">{payment.receiverPhone || 'N/A'}</p>
                                                </div>

                                                <div>
                                                    <p className="text-sm font-medium text-gray-800 tabular-nums">
                                                        {payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : new Date().toLocaleDateString()}
                                                    </p>
                                                    <p className="text-xs text-gray-500 tabular-nums">
                                                        {payment.paymentDate ? new Date(payment.paymentDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                                    </p>
                                                </div>

                                                <div>
                                                    {getPaymentMethodUI(
                                                        payment.paymentMethod || payment.paymentType,
                                                        payment.paymentNumber || payment.accountNumber || payment.senderNumber
                                                    )}
                                                </div>

                                                <div>
                                                    <p className="text-sm font-semibold text-gray-900 tabular-nums">৳{formatCurrency(getPaymentAmount(payment))}</p>
                                                </div>

                                                <div>
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        Paid
                                                    </span>
                                                </div>

                                                <div className="flex justify-end">
                                                    <button
                                                        type="button"
                                                        onClick={() => generateInvoice(payment)}
                                                        className="px-3 py-1.5 bg-[#03373D]/10 text-[#03373D] hover:bg-[#03373D] hover:text-white rounded-lg text-xs font-semibold transition-colors duration-150 inline-flex items-center gap-1.5 cursor-pointer"
                                                    >
                                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                        </svg>
                                                        PDF
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </>
            )}

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Payments"
                activeCount={methodFilter !== 'all' ? 1 : 0}
                onReset={() => setMethodFilter('all')}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Payment Method</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { id: 'all', label: 'All Methods' },
                            { id: 'card', label: 'Card' },
                            { id: 'bkash', label: 'bKash' },
                            { id: 'nagad', label: 'Nagad' },
                        ].map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => setMethodFilter(m.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    methodFilter === m.id
                                        ? 'bg-[#03373D] text-white border-[#03373D]'
                                        : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>
                </div>
            </MobileFilterSheet>
        </div>
    );
};

export default PaymentHistory;
