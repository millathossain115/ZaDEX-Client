import { useState } from 'react';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import RiderAccessGate from '@/features/dashboard/shared/RiderAccessGate';
import useRiderDashboardData from '@/features/dashboard/shared/useRiderDashboardData';
import { formatCurrency, formatDate, getStatusBadgeClass, getStatusLabel, normalizeStatus } from '@/features/dashboard/shared/riderUtils';
import { RiderOngoingTasksLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const statusConfig = {
    accepted: { label: 'Mark Picked Up', btn: 'bg-[#03373D] hover:bg-[#025a63]', stepIndex: 1 },
    shipped: { label: 'Out for Delivery', btn: 'bg-sky-600 hover:bg-sky-700', stepIndex: 2 },
    out_for_delivery: { label: 'Mark Delivered', btn: 'bg-emerald-600 hover:bg-emerald-700', stepIndex: 3 },
};

const STEP_LABELS = ['Accepted', 'Picked Up', 'In Transit', 'Delivered'];

const RiderOngoingTasks = () => {
    const axiosSecure = useAxiosSecure();
    const { ongoingTasks, loading, refetch } = useRiderDashboardData();
    const [actingId, setActingId] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);
    const [toast, setToast] = useState({ show: false, type: '', message: '' });

    const showToast = (type, message) => {
        setToast({ show: true, type, message });
        setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
    };

    const handleStatusUpdate = async (parcel) => {
        setActingId(parcel._id);

        const currentStatus = normalizeStatus(parcel.status);
        let nextPayload;
        if (currentStatus === 'accepted') {
            nextPayload = { status: 'shipped', pickedUpAt: new Date().toISOString() };
        } else if (currentStatus === 'shipped') {
            nextPayload = { status: 'out_for_delivery', outForDeliveryAt: new Date().toISOString() };
        } else if (currentStatus === 'out_for_delivery') {
            nextPayload = { status: 'delivered', deliveredAt: new Date().toISOString() };
        } else {
            setActingId('');
            return;
        }

        try {
            await axiosSecure.put(`/parcels/${parcel._id}`, nextPayload);
            showToast('success', 'Task status updated.');
            refetch();
        } catch (err) {
            console.error('Failed to update rider task status:', err);
            showToast('error', 'Failed to update task status.');
        } finally {
            setActingId('');
        }
    };

    const handleCodCollected = async (parcel) => {
        setActingId(parcel._id + '_cod');
        try {
            await axiosSecure.patch(`/parcels/${parcel._id}/cod-collected`);
            showToast('success', 'Marked COD as collected.');
            refetch();
        } catch (err) {
            console.error('Failed to mark COD collected:', err);
            showToast('error', 'Failed to mark COD collected.');
        } finally {
            setActingId('');
        }
    };

    if (loading) {
        return <RiderAccessGate><RiderOngoingTasksLoader /></RiderAccessGate>;
    }

    const q = searchQuery.trim().toLowerCase();
    const filteredTasks = ongoingTasks.filter((parcel) => {
        const st = normalizeStatus(parcel.status);
        const matchesStatus = statusFilter === 'all' || st === statusFilter;
        if (!matchesStatus) return false;
        if (!q) return true;
        return [
            parcel.parcelName,
            parcel.senderName,
            parcel.receiverName,
            parcel.receiverPhone,
            parcel.senderDistrict,
            parcel.receiverDistrict,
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
                        <h1 className="text-2xl font-semibold text-gray-900">Ongoing Tasks</h1>
                        <p className="mt-0.5 text-sm text-gray-500">Accepted and in-transit parcels waiting for your next update.</p>
                    </div>
                    <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                        {ongoingTasks.length} active
                    </div>
                </div>

                {/* Toolbar: Search + Status Filter + Desktop Table/Card Toggle */}
                {ongoingTasks.length > 0 && (
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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
                                        placeholder="Search by parcel, receiver, phone, or district"
                                        className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D] transition-colors duration-150"
                                    />
                                </div>
                                <FilterTriggerButton
                                    onClick={() => setFilterOpen(true)}
                                    activeCount={statusFilter !== 'all' ? 1 : 0}
                                />
                            </div>

                            <div className="hidden lg:inline-flex flex-wrap items-center bg-white border border-gray-200 rounded-xl p-1 self-start">
                                {[
                                    { id: 'all', label: 'All' },
                                    { id: 'accepted', label: 'Accepted' },
                                    { id: 'shipped', label: 'Picked Up' },
                                    { id: 'out_for_delivery', label: 'Out for Delivery' },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setStatusFilter(tab.id)}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                            statusFilter === tab.id ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Desktop-only Table / Card Toggle */}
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
                )}

                {ongoingTasks.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <h2 className="text-base font-semibold text-gray-900">No active deliveries</h2>
                        <p className="mt-1 text-sm text-gray-500">Accepted parcels and in-transit jobs will appear here.</p>
                    </div>
                ) : filteredTasks.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <p className="text-sm font-medium text-gray-700 mb-3">No matching tasks</p>
                        <button
                            type="button"
                            onClick={() => { setStatusFilter('all'); setSearchQuery(''); }}
                            className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-medium text-gray-700 hover:bg-gray-200 cursor-pointer"
                        >
                            Reset filters
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Mobile & Tablet: Always Card View; Desktop: Card View when toggled */}
                        <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 xl:grid-cols-2 gap-4`}>
                            {filteredTasks.map((parcel) => {
                                const currentStatus = normalizeStatus(parcel.status);
                                const config = statusConfig[currentStatus] || statusConfig.accepted;

                                return (
                                    <div key={parcel._id} className="rounded-2xl border border-gray-200 bg-white overflow-hidden flex flex-col">
                                        {/* Top Header Band */}
                                        <div className="px-5 pt-4 pb-3.5 border-b border-gray-100 flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="text-xs font-mono text-gray-400">#{parcel._id?.slice(-6)}</span>
                                                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStatusBadgeClass(parcel.status)}`}>
                                                        {getStatusLabel(parcel.status)}
                                                    </span>
                                                    {parcel.parcelWeight && (
                                                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 tabular-nums">
                                                            {parcel.parcelWeight} kg
                                                        </span>
                                                    )}
                                                    {parcel.paymentStatus === 'paid' ? (
                                                        <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                                                            Prepaid
                                                        </span>
                                                    ) : (
                                                        <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-700 tabular-nums">
                                                            {parcel.codCollected ? 'COD Collected' : `COD · ${formatCurrency(parcel.cost)}`}
                                                        </span>
                                                    )}
                                                </div>
                                                <h2 className="mt-1.5 truncate text-base font-semibold text-gray-900">
                                                    {parcel.parcelName || 'Delivery Parcel'}
                                                </h2>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <p className="text-[11px] font-medium text-gray-400">Your earn</p>
                                                <p className="text-lg font-bold text-emerald-600 tabular-nums leading-tight">
                                                    {formatCurrency(parcel.riderReward)}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Connected Milestone Stepper */}
                                        <div className="px-5 py-3 bg-gray-50/70 border-b border-gray-100">
                                            <div className="relative">
                                                {/* Base Track */}
                                                <div className="absolute left-3 right-3 top-2.5 h-0.5 bg-gray-200 rounded-full" />
                                                {/* Active Track */}
                                                <div
                                                    className="absolute left-3 top-2.5 h-0.5 bg-emerald-500 rounded-full transition-all duration-300"
                                                    style={{
                                                        width: `calc((100% - 1.5rem) * ${(config.stepIndex - 1) / (STEP_LABELS.length - 1)})`,
                                                    }}
                                                />
                                                <div className="relative flex items-start justify-between">
                                                    {STEP_LABELS.map((stepLabel, idx) => {
                                                        const isCompleted = idx < config.stepIndex - 1;
                                                        const isCurrent = idx === config.stepIndex - 1;
                                                        return (
                                                            <div
                                                                key={stepLabel}
                                                                className={`flex flex-col ${
                                                                    idx === 0
                                                                        ? 'items-start'
                                                                        : idx === STEP_LABELS.length - 1
                                                                            ? 'items-end'
                                                                            : 'items-center'
                                                                }`}
                                                            >
                                                                <span
                                                                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold transition-all duration-200 ${
                                                                        isCompleted
                                                                            ? 'bg-emerald-500 text-white'
                                                                            : isCurrent
                                                                                ? 'bg-[#03373D] text-white ring-4 ring-[#03373D]/15'
                                                                                : 'border-2 border-gray-300 bg-white text-gray-400'
                                                                    }`}
                                                                >
                                                                    {isCompleted ? (
                                                                        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                                                        </svg>
                                                                    ) : (
                                                                        idx + 1
                                                                    )}
                                                                </span>
                                                                <span
                                                                    className={`mt-1.5 text-[11px] font-medium whitespace-nowrap ${
                                                                        isCompleted || isCurrent ? 'text-gray-900' : 'text-gray-400'
                                                                    }`}
                                                                >
                                                                    {stepLabel}
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Vertical Route Timeline */}
                                        <div className="px-5 py-4 flex-1">
                                            <div className="relative pl-5 space-y-4">
                                                <div className="absolute left-[5px] top-2 bottom-2 w-px bg-gray-200" />

                                                {/* Pickup */}
                                                <div className="relative flex items-start justify-between gap-3">
                                                    <span className="absolute -left-5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#03373D] bg-white" />
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                                            Pickup · {parcel.senderDistrict || '—'}
                                                        </p>
                                                        <p className="text-sm font-medium text-gray-900 truncate">
                                                            {parcel.senderName || '—'}
                                                        </p>
                                                        {parcel.senderAddress && (
                                                            <p className="text-xs text-gray-500 truncate">{parcel.senderAddress}</p>
                                                        )}
                                                    </div>
                                                    {parcel.senderPhone && (
                                                        <a
                                                            href={`tel:${parcel.senderPhone}`}
                                                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#03373D] hover:bg-gray-50 shrink-0"
                                                        >
                                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                                            </svg>
                                                            Call
                                                        </a>
                                                    )}
                                                </div>

                                                {/* Drop-off */}
                                                <div className="relative flex items-start justify-between gap-3">
                                                    <span className="absolute -left-5 top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                                    <div className="min-w-0">
                                                        <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                                            Drop-off · {parcel.receiverDistrict || '—'}
                                                        </p>
                                                        <p className="text-sm font-medium text-gray-900 truncate">
                                                            {parcel.receiverName || '—'}
                                                        </p>
                                                        {parcel.receiverAddress && (
                                                            <p className="text-xs text-gray-500 truncate">{parcel.receiverAddress}</p>
                                                        )}
                                                    </div>
                                                    {parcel.receiverPhone && (
                                                        <a
                                                            href={`tel:${parcel.receiverPhone}`}
                                                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#03373D] hover:bg-gray-50 shrink-0"
                                                        >
                                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                                            </svg>
                                                            Call
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Footer Actions */}
                                        <div className="px-5 py-3.5 bg-gray-50/60 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2.5">
                                            <span className="text-xs text-gray-500 tabular-nums">
                                                Pickup: {formatDate(parcel.pickupDate)}
                                            </span>
                                            <div className="flex flex-wrap items-center gap-2">
                                                {parcel.paymentStatus !== 'paid' && !parcel.codCollected && (
                                                    <button
                                                        type="button"
                                                        disabled={actingId === parcel._id + '_cod'}
                                                        onClick={() => handleCodCollected(parcel)}
                                                        className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-600 transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                                                    >
                                                        {actingId === parcel._id + '_cod' ? 'Saving...' : 'COD Collected'}
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    disabled={actingId === parcel._id}
                                                    onClick={() => handleStatusUpdate(parcel)}
                                                    className={`rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 disabled:opacity-50 cursor-pointer ${config.btn}`}
                                                >
                                                    {actingId === parcel._id ? 'Updating...' : config.label}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Desktop Table View */}
                        {viewMode === 'table' && (
                            <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                                <div className="grid grid-cols-[1.2fr_1.3fr_1.1fr_0.8fr_0.8fr_1.5fr] gap-4 px-5 py-3.5 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                    <div>Parcel</div>
                                    <div>Route</div>
                                    <div>Receiver</div>
                                    <div>Status</div>
                                    <div>Reward</div>
                                    <div className="text-right">Action</div>
                                </div>
                                <div className="divide-y divide-gray-100">
                                    {filteredTasks.map((parcel) => {
                                        const currentStatus = normalizeStatus(parcel.status);
                                        const config = statusConfig[currentStatus] || statusConfig.accepted;
                                        return (
                                            <div key={parcel._id} className="grid grid-cols-[1.2fr_1.3fr_1.1fr_0.8fr_0.8fr_1.5fr] gap-4 px-5 py-4 items-center hover:bg-gray-50 transition-colors duration-150 text-sm">
                                                <div className="min-w-0">
                                                    <p className="font-semibold text-gray-900 truncate">{parcel.parcelName || 'Delivery Parcel'}</p>
                                                    <p className="text-xs text-gray-500 font-mono">#{parcel._id?.slice(-6)}</p>
                                                </div>
                                                <div className="min-w-0 text-xs font-medium text-gray-800 truncate">
                                                    {parcel.senderDistrict || '—'} → {parcel.receiverDistrict || '—'}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-medium text-gray-900 truncate">{parcel.receiverName || '—'}</p>
                                                    {parcel.receiverPhone && (
                                                        <a href={`tel:${parcel.receiverPhone}`} className="text-xs text-[#03373D] hover:underline tabular-nums">
                                                            {parcel.receiverPhone}
                                                        </a>
                                                    )}
                                                </div>
                                                <div>
                                                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusBadgeClass(parcel.status)}`}>
                                                        {getStatusLabel(parcel.status)}
                                                    </span>
                                                </div>
                                                <div className="font-semibold text-emerald-600 tabular-nums">
                                                    {formatCurrency(parcel.riderReward)}
                                                </div>
                                                <div className="flex items-center justify-end gap-2">
                                                    {parcel.paymentStatus !== 'paid' && !parcel.codCollected && (
                                                        <button
                                                            type="button"
                                                            disabled={actingId === parcel._id + '_cod'}
                                                            onClick={() => handleCodCollected(parcel)}
                                                            className="px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 cursor-pointer disabled:opacity-50"
                                                        >
                                                            COD
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={actingId === parcel._id}
                                                        onClick={() => handleStatusUpdate(parcel)}
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 ${config.btn}`}
                                                    >
                                                        {actingId === parcel._id ? '...' : config.label}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Ongoing Tasks"
                activeCount={statusFilter !== 'all' ? 1 : 0}
                onReset={() => setStatusFilter('all')}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Task Status</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'accepted', label: 'Accepted' },
                            { id: 'shipped', label: 'Picked Up' },
                            { id: 'out_for_delivery', label: 'Out for Delivery' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setStatusFilter(tab.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    statusFilter === tab.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>
            </MobileFilterSheet>
        </RiderAccessGate>
    );
};

export default RiderOngoingTasks;
