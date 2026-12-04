import { useState } from 'react';
import RiderAccessGate from '@/features/dashboard/shared/RiderAccessGate';
import useRiderDashboardData from '@/features/dashboard/shared/useRiderDashboardData';
import { formatCurrency, formatDate } from '@/features/dashboard/shared/riderUtils';
import { RiderCompletedLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const RiderCompleted = () => {
    const { completedTasks, loading } = useRiderDashboardData();
    const [searchQuery, setSearchQuery] = useState('');
    const [dateFilter, setDateFilter] = useState('all');
    const [routeFilter, setRouteFilter] = useState('all');
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);

    if (loading) {
        return <RiderAccessGate><RiderCompletedLoader /></RiderAccessGate>;
    }

    const getDeliveryDate = (parcel) => {
        const date = new Date(parcel.deliveredAt || parcel.updatedAt || parcel.pickupDate || 0);
        return Number.isNaN(date.getTime()) ? null : date;
    };

    const matchesDateFilter = (parcel) => {
        if (dateFilter === 'all') return true;
        const deliveryDate = getDeliveryDate(parcel);
        if (!deliveryDate) return false;

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (dateFilter === 'today') return deliveryDate >= startOfToday;

        const days = dateFilter === '7d' ? 7 : 30;
        const startDate = new Date(startOfToday);
        startDate.setDate(startDate.getDate() - (days - 1));
        return deliveryDate >= startDate;
    };

    const q = searchQuery.trim().toLowerCase();
    const filteredTasks = completedTasks.filter((parcel) => {
        const matchesSearch = !q || [
            parcel._id,
            parcel.parcelName,
            parcel.name,
            parcel.senderDistrict,
            parcel.receiverDistrict,
            parcel.receiverName,
            parcel.receiverPhone,
        ].some((value) => String(value || '').toLowerCase().includes(q));

        const isSameDistrict = parcel.senderDistrict && parcel.receiverDistrict && parcel.senderDistrict === parcel.receiverDistrict;
        const matchesRoute = routeFilter === 'all' || (routeFilter === 'same' ? isSameDistrict : !isSameDistrict);

        return matchesSearch && matchesDateFilter(parcel) && matchesRoute;
    });

    const totalEarned = completedTasks.reduce((sum, parcel) => sum + Number(parcel.riderReward || 0), 0);
    const averageEarned = completedTasks.length ? totalEarned / completedTasks.length : 0;
    const latestDelivered = completedTasks.reduce((latest, parcel) => {
        const value = parcel.deliveredAt || parcel.updatedAt || parcel.pickupDate;
        const time = new Date(value || 0).getTime();
        return time > latest.time ? { time, value } : latest;
    }, { time: 0, value: '' });

    return (
        <RiderAccessGate>
            <div className="space-y-5">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold text-gray-900">Completed</h1>
                        <p className="mt-0.5 text-sm text-gray-500">Delivered parcels and completed rider earnings.</p>
                    </div>
                    <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                        {completedTasks.length} delivered
                    </div>
                </div>

                {completedTasks.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <h2 className="text-base font-semibold text-gray-900">No completed deliveries yet</h2>
                        <p className="mt-1 text-sm text-gray-500">Delivered parcels will start building your history here.</p>
                    </div>
                ) : (
                    <>
                        {/* KPI Strip */}
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                            <div className="col-span-2 sm:col-span-1 rounded-xl border border-gray-200 bg-white p-4">
                                <p className="text-xs font-medium text-gray-500">Total Earned</p>
                                <p className="mt-1 text-2xl font-semibold text-emerald-600 tabular-nums">{formatCurrency(totalEarned)}</p>
                            </div>
                            <div className="rounded-xl border border-gray-200 bg-white p-4">
                                <p className="text-xs font-medium text-gray-500">Avg / Delivery</p>
                                <p className="mt-1 text-xl sm:text-2xl font-semibold text-gray-900 tabular-nums">{formatCurrency(averageEarned)}</p>
                            </div>
                            <div className="rounded-xl border border-gray-200 bg-white p-4">
                                <p className="text-xs font-medium text-gray-500">Latest</p>
                                <p className="mt-1 text-lg sm:text-2xl font-semibold text-gray-900 tabular-nums">
                                    {latestDelivered.value ? formatDate(latestDelivered.value) : '—'}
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
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search parcel, receiver, phone, route, or ID"
                                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D] transition-colors duration-150"
                                        />
                                    </div>
                                    <FilterTriggerButton
                                        onClick={() => setFilterOpen(true)}
                                        activeCount={(dateFilter !== 'all' ? 1 : 0) + (routeFilter !== 'all' ? 1 : 0)}
                                    />
                                </div>

                                <div className="hidden lg:flex flex-wrap gap-2">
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
                                    <select
                                        value={routeFilter}
                                        onChange={(e) => setRouteFilter(e.target.value)}
                                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer"
                                    >
                                        <option value="all">All routes</option>
                                        <option value="same">Same district</option>
                                        <option value="cross">Inter district</option>
                                    </select>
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

                        {filteredTasks.length === 0 ? (
                            <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                                <p className="text-sm font-medium text-gray-700 mb-3">No matching deliveries</p>
                                <button
                                    type="button"
                                    onClick={() => { setSearchQuery(''); setDateFilter('all'); setRouteFilter('all'); }}
                                    className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-medium text-gray-700 hover:bg-gray-200 cursor-pointer"
                                >
                                    Reset filters
                                </button>
                            </div>
                        ) : (
                            <>
                                {/* Mobile & Tablet: Always Card View; Desktop: Card View when toggled */}
                                <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 gap-4`}>
                                    {filteredTasks.map((parcel) => (
                                        <div key={parcel._id} className="rounded-2xl border border-gray-200 bg-white p-5 flex flex-col justify-between gap-4">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        <span className="text-xs font-mono text-gray-400">#{parcel._id?.slice(-6) || 'N/A'}</span>
                                                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                                                            Delivered
                                                        </span>
                                                    </div>
                                                    <h2 className="mt-1.5 truncate text-base font-semibold text-gray-900">
                                                        {parcel.parcelName || 'Delivery Parcel'}
                                                    </h2>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <p className="text-[11px] font-medium text-gray-400">Earned</p>
                                                    <p className="text-base font-bold text-emerald-600 tabular-nums">
                                                        {formatCurrency(parcel.riderReward)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="rounded-xl bg-gray-50 border border-gray-100 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                                                <span className="font-medium text-gray-800 truncate">{parcel.senderDistrict || 'Pickup'}</span>
                                                <span className="text-gray-400 shrink-0">→</span>
                                                <span className="font-medium text-gray-800 truncate">{parcel.receiverDistrict || 'Drop-off'}</span>
                                            </div>

                                            <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs">
                                                <div className="min-w-0">
                                                    <p className="font-medium text-gray-900 truncate">{parcel.receiverName || 'Unknown receiver'}</p>
                                                    {parcel.receiverPhone && (
                                                        <a href={`tel:${parcel.receiverPhone}`} className="text-[#03373D] hover:underline tabular-nums">
                                                            {parcel.receiverPhone}
                                                        </a>
                                                    )}
                                                </div>
                                                <span className="text-gray-500 tabular-nums shrink-0">
                                                    {formatDate(parcel.deliveredAt || parcel.updatedAt || parcel.pickupDate)}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Desktop Table View */}
                                {viewMode === 'table' && (
                                    <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-hidden">
                                        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 text-xs text-gray-500">
                                            <span>Delivery records</span>
                                            <span className="font-medium tabular-nums">{filteredTasks.length} of {completedTasks.length} shown</span>
                                        </div>
                                        <div className="grid grid-cols-[1.2fr_1.3fr_1.1fr_0.9fr_0.8fr] gap-4 px-5 py-3 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                            <div>Parcel</div>
                                            <div>Route</div>
                                            <div>Receiver</div>
                                            <div>Delivered</div>
                                            <div className="text-right">Earned</div>
                                        </div>
                                        <div className="divide-y divide-gray-100">
                                            {filteredTasks.map((parcel) => (
                                                <div key={parcel._id} className="grid grid-cols-[1.2fr_1.3fr_1.1fr_0.9fr_0.8fr] gap-4 px-5 py-3.5 items-center hover:bg-gray-50 transition-colors duration-150 text-sm">
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-gray-900 truncate">{parcel.parcelName || 'Delivery Parcel'}</p>
                                                        <p className="text-xs text-gray-400 font-mono">#{parcel._id?.slice(-6) || 'N/A'}</p>
                                                    </div>
                                                    <div className="min-w-0 text-xs font-medium text-gray-800 truncate">
                                                        {parcel.senderDistrict || 'Pickup'} → {parcel.receiverDistrict || 'Drop-off'}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-medium text-gray-900 truncate">{parcel.receiverName || 'Unknown receiver'}</p>
                                                        {parcel.receiverPhone && (
                                                            <a href={`tel:${parcel.receiverPhone}`} className="text-xs text-[#03373D] hover:underline tabular-nums">
                                                                {parcel.receiverPhone}
                                                            </a>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-gray-600 tabular-nums">
                                                        {formatDate(parcel.deliveredAt || parcel.updatedAt || parcel.pickupDate)}
                                                    </div>
                                                    <div className="text-right font-semibold text-emerald-600 tabular-nums">
                                                        {formatCurrency(parcel.riderReward)}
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
            </div>

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Completed"
                activeCount={(dateFilter !== 'all' ? 1 : 0) + (routeFilter !== 'all' ? 1 : 0)}
                onReset={() => { setDateFilter('all'); setRouteFilter('all'); }}
            >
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
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Route Type</p>
                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'same', label: 'Same' },
                            { id: 'cross', label: 'Inter' },
                        ].map((r) => (
                            <button
                                key={r.id}
                                type="button"
                                onClick={() => setRouteFilter(r.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer ${
                                    routeFilter === r.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {r.label}
                            </button>
                        ))}
                    </div>
                </div>
            </MobileFilterSheet>
        </RiderAccessGate>
    );
};

export default RiderCompleted;
