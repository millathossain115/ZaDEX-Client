import { useState } from 'react';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import RiderAccessGate from '@/features/dashboard/shared/RiderAccessGate';
import useRiderDashboardData from '@/features/dashboard/shared/useRiderDashboardData';
import { formatCurrency, formatDate, getStatusBadgeClass, getStatusLabel } from '@/features/dashboard/shared/riderUtils';
import { RiderDeliveryListLoader } from '@/shared/ui';

const RiderDeliveryList = () => {
    const axiosSecure = useAxiosSecure();
    const { deliveryList, loading, refetch } = useRiderDashboardData();
    const [actingId, setActingId] = useState('');
    const [confirmDeclineId, setConfirmDeclineId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('card'); // desktop toggle: 'card' | 'table'
    const [toast, setToast] = useState({ show: false, type: '', message: '' });

    const showToast = (type, message) => {
        setToast({ show: true, type, message });
        setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
    };

    const updateDecision = async (parcel, type) => {
        setActingId(parcel._id);
        setConfirmDeclineId('');

        try {
            if (type === 'accept') {
                await axiosSecure.put(`/parcels/${parcel._id}`, {
                    riderDecision: 'accepted',
                    status: 'accepted',
                    acceptedAt: new Date().toISOString(),
                });
                showToast('success', 'Assignment accepted.');
            } else {
                await axiosSecure.put(`/parcels/${parcel._id}`, {
                    assignedRider: '',
                    assignedRiderName: '',
                    riderDecision: 'rejected',
                    status: 'pending',
                    rejectedAt: new Date().toISOString(),
                });
                showToast('success', 'Assignment declined.');
            }

            refetch();
        } catch (err) {
            console.error(`Failed to ${type} parcel:`, err);
            showToast('error', `Failed to ${type} assignment.`);
        } finally {
            setActingId('');
        }
    };

    if (loading) {
        return <RiderAccessGate><RiderDeliveryListLoader /></RiderAccessGate>;
    }

    const q = searchQuery.trim().toLowerCase();
    const filteredList = deliveryList.filter((parcel) => {
        if (!q) return true;
        return [
            parcel.parcelName,
            parcel.senderName,
            parcel.senderDistrict,
            parcel.receiverDistrict,
            parcel.receiverName,
            parcel._id,
        ].some((v) => String(v || '').toLowerCase().includes(q));
    });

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
                        <h1 className="text-2xl font-semibold text-gray-900">Delivery List</h1>
                        <p className="mt-0.5 text-sm text-gray-500">Review assigned parcels and accept routes you can take.</p>
                    </div>
                    <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                        {deliveryList.length} pending
                    </div>
                </div>

                {/* Toolbar */}
                {deliveryList.length > 0 && (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div className="relative flex-1 max-w-md">
                            <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by parcel, sender, district, or ID"
                                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D] transition-colors duration-150"
                            />
                        </div>

                        {/* Desktop-only Card / Table Toggle */}
                        <div className="hidden lg:inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-end">
                            <button
                                type="button"
                                onClick={() => setViewMode('card')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                    viewMode === 'card' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Cards
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                    viewMode === 'table' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Table
                            </button>
                        </div>
                    </div>
                )}

                {deliveryList.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <h2 className="text-base font-semibold text-gray-900">No fresh jobs right now</h2>
                        <p className="mt-1 text-sm text-gray-500">When admin assigns a parcel to you, it will appear here.</p>
                    </div>
                ) : filteredList.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <p className="text-sm font-medium text-gray-700 mb-3">No matching assignments</p>
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-medium text-gray-700 hover:bg-gray-200 cursor-pointer"
                        >
                            Clear search
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Mobile & Tablet: Always Card View; Desktop: Card View when selected */}
                        <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4`}>
                            {filteredList.map((parcel) => (
                                <div key={parcel._id} className="rounded-xl border border-gray-200 bg-white p-5 flex flex-col justify-between gap-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-xs text-gray-500">Sender</p>
                                            <h2 className="mt-0.5 truncate text-base font-semibold text-gray-900">
                                                {parcel.senderName || parcel.name || 'Unknown sender'}
                                            </h2>
                                            <p className="text-xs text-gray-500 truncate mt-0.5">
                                                {parcel.parcelName || 'Parcel'} · {parcel.parcelWeight || 0} kg
                                            </p>
                                        </div>
                                        <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(parcel.status)}`}>
                                            {getStatusLabel(parcel.status)}
                                        </span>
                                    </div>

                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 grid grid-cols-2 gap-3 text-xs">
                                        <div>
                                            <p className="text-gray-500">Route</p>
                                            <p className="font-semibold text-gray-900 mt-0.5 truncate">
                                                {parcel.senderDistrict || '—'} → {parcel.receiverDistrict || '—'}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-gray-500">Pickup</p>
                                            <p className="font-medium text-gray-900 mt-0.5 tabular-nums">{formatDate(parcel.pickupDate)}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between text-xs pt-1">
                                        <div>
                                            <p className="text-gray-500">Receiver</p>
                                            <p className="font-medium text-gray-900">{parcel.receiverName || '—'}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-gray-500">Reward</p>
                                            <p className="text-base font-semibold text-emerald-600 tabular-nums">{formatCurrency(parcel.riderReward)}</p>
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t border-gray-100 flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={actingId === parcel._id}
                                            onClick={() => updateDecision(parcel, 'accept')}
                                            className="flex-1 rounded-lg bg-[#03373D] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#025a63] disabled:opacity-50 cursor-pointer"
                                        >
                                            {actingId === parcel._id ? 'Updating...' : 'Accept'}
                                        </button>
                                        {confirmDeclineId === parcel._id ? (
                                            <>
                                                <button
                                                    type="button"
                                                    disabled={actingId === parcel._id}
                                                    onClick={() => updateDecision(parcel, 'decline')}
                                                    className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                                                >
                                                    Confirm
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDeclineId('')}
                                                    className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={actingId === parcel._id}
                                                onClick={() => setConfirmDeclineId(parcel._id)}
                                                className="rounded-lg border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 transition-colors duration-150 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                                            >
                                                Decline
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Desktop Table View */}
                        {viewMode === 'table' && (
                            <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                                <div className="grid grid-cols-[1.3fr_1.4fr_1.1fr_0.8fr_0.8fr_1.2fr] gap-4 px-5 py-3.5 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                    <div>Sender &amp; Parcel</div>
                                    <div>Route</div>
                                    <div>Receiver</div>
                                    <div>Pickup</div>
                                    <div>Reward</div>
                                    <div className="text-right">Decision</div>
                                </div>
                                <div className="divide-y divide-gray-100">
                                    {filteredList.map((parcel) => (
                                        <div key={parcel._id} className="grid grid-cols-[1.3fr_1.4fr_1.1fr_0.8fr_0.8fr_1.2fr] gap-4 px-5 py-4 items-center hover:bg-gray-50 transition-colors duration-150 text-sm">
                                            <div className="min-w-0">
                                                <p className="font-semibold text-gray-900 truncate">{parcel.senderName || parcel.name || 'Unknown'}</p>
                                                <p className="text-xs text-gray-500 truncate">{parcel.parcelName || 'Parcel'} · {parcel.parcelWeight || 0} kg</p>
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-medium text-gray-900 truncate">
                                                    {parcel.senderDistrict || '—'} → {parcel.receiverDistrict || '—'}
                                                </p>
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs font-medium text-gray-800 truncate">{parcel.receiverName || '—'}</p>
                                            </div>
                                            <div className="text-xs text-gray-600 tabular-nums">
                                                {formatDate(parcel.pickupDate)}
                                            </div>
                                            <div className="font-semibold text-emerald-600 tabular-nums">
                                                {formatCurrency(parcel.riderReward)}
                                            </div>
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    disabled={actingId === parcel._id}
                                                    onClick={() => updateDecision(parcel, 'accept')}
                                                    className="px-3 py-1.5 rounded-lg bg-[#03373D] text-white text-xs font-semibold hover:bg-[#025a63] cursor-pointer disabled:opacity-50"
                                                >
                                                    Accept
                                                </button>
                                                {confirmDeclineId === parcel._id ? (
                                                    <button
                                                        type="button"
                                                        disabled={actingId === parcel._id}
                                                        onClick={() => updateDecision(parcel, 'decline')}
                                                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
                                                    >
                                                        Confirm
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={actingId === parcel._id}
                                                        onClick={() => setConfirmDeclineId(parcel._id)}
                                                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                                                    >
                                                        Decline
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </RiderAccessGate>
    );
};

export default RiderDeliveryList;
