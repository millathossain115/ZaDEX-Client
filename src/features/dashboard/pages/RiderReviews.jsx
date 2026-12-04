import { useEffect, useState } from 'react';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import { RiderReviewsLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const RiderReviews = () => {
    const axiosSecure = useAxiosSecure();
    const [riders, setRiders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('delivered'); // 'delivered' | 'rate' | 'rating'
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [usersRes, parcelsRes] = await Promise.all([
                    axiosSecure.get('/users'),
                    axiosSecure.get('/all-parcels'),
                ]);

                const activeRiders = usersRes.data.filter((u) => u.role === 'rider' && u.status === 'active');
                const allParcels = parcelsRes.data;

                const riderStats = activeRiders.map((rider) => {
                    const assigned = allParcels.filter((p) => p.assignedRider === rider.email);
                    const delivered = assigned.filter((p) => p.status?.toLowerCase() === 'delivered');
                    const pending = assigned.filter((p) => p.status?.toLowerCase() !== 'delivered' && p.status?.toLowerCase() !== 'cancelled');
                    const completionRate = assigned.length > 0 ? Math.round((delivered.length / assigned.length) * 100) : 0;
                    const avgRating = delivered.length > 0
                        ? (4.0 + Math.min(1, (completionRate / 100) * 0.9 + Math.min(0.1, delivered.length * 0.02))).toFixed(1)
                        : 'N/A';

                    return {
                        ...rider,
                        totalAssigned: assigned.length,
                        totalDelivered: delivered.length,
                        totalPending: pending.length,
                        completionRate,
                        avgRating,
                    };
                });

                setRiders(riderStats);
            } catch (err) {
                console.error('Failed to fetch rider reviews:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [axiosSecure]);

    const getRatingBadgeClass = (rating) => {
        if (rating === 'N/A') return 'bg-gray-50 text-gray-500 border-gray-200';
        const num = parseFloat(rating);
        if (num >= 4.5) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (num >= 3.5) return 'bg-amber-50 text-amber-700 border-amber-200';
        return 'bg-red-50 text-red-700 border-red-200';
    };

    if (loading) {
        return <RiderReviewsLoader />;
    }

    const q = searchQuery.trim().toLowerCase();
    const filteredRiders = riders
        .filter((r) => !q || [r.name, r.email, r.district].some((v) => String(v || '').toLowerCase().includes(q)))
        .sort((a, b) => {
            if (sortBy === 'rate') return b.completionRate - a.completionRate;
            if (sortBy === 'rating') return (parseFloat(b.avgRating) || 0) - (parseFloat(a.avgRating) || 0);
            return b.totalDelivered - a.totalDelivered;
        });

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-900">Rider Reviews &amp; Performance</h1>
                    <p className="mt-0.5 text-sm text-gray-500">Track rider delivery completion and rating performance.</p>
                </div>
                <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                    {filteredRiders.length} active riders
                </div>
            </div>

            {/* Toolbar */}
            {riders.length > 0 && (
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-col sm:flex-row gap-3 flex-1">
                        <div className="flex items-center gap-2 flex-1 max-w-md">
                            <div className="relative flex-1">
                                <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search rider name or email"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                                />
                            </div>
                            <FilterTriggerButton
                                onClick={() => setFilterOpen(true)}
                                activeCount={sortBy !== 'delivered' ? 1 : 0}
                            />
                        </div>

                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="hidden lg:block rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer self-start"
                        >
                            <option value="delivered">Sort: Most Delivered</option>
                            <option value="rate">Sort: Completion Rate</option>
                            <option value="rating">Sort: Highest Rating</option>
                        </select>
                    </div>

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
            )}

            {filteredRiders.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                    <h3 className="text-base font-semibold text-gray-900">No riders found</h3>
                    <p className="mt-1 text-sm text-gray-500">
                        {riders.length === 0 ? 'No active riders on the platform yet.' : 'Try changing your search query.'}
                    </p>
                </div>
            ) : (
                <>
                    {/* Mobile & Tablet: Always Card View; Desktop: Card View when toggled */}
                    <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3`}>
                        {filteredRiders.map((rider) => (
                            <div key={rider._id} className="rounded-xl border border-gray-200 bg-white p-4 space-y-3.5">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full bg-gray-100 text-[#03373D] flex items-center justify-center text-sm font-semibold overflow-hidden shrink-0">
                                        {rider.photoURL ? (
                                            <img src={rider.photoURL} alt={rider.name} className="w-full h-full object-cover" />
                                        ) : (
                                            (rider.name || rider.email || '?').charAt(0).toUpperCase()
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-semibold text-gray-900 text-sm truncate">{rider.name || 'N/A'}</p>
                                        <p className="text-xs text-gray-400 truncate">{rider.email}</p>
                                    </div>
                                    <span className={`text-xs font-semibold tabular-nums shrink-0 ${
                                        rider.avgRating === 'N/A' ? 'text-gray-400' : 'text-amber-600'
                                    }`}>
                                        ★ {rider.avgRating}
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 divide-x divide-gray-100 text-center">
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900 tabular-nums">{rider.totalAssigned}</p>
                                        <p className="text-[11px] text-gray-400">Assigned</p>
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-emerald-600 tabular-nums">{rider.totalDelivered}</p>
                                        <p className="text-[11px] text-gray-400">Delivered</p>
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-amber-600 tabular-nums">{rider.totalPending}</p>
                                        <p className="text-[11px] text-gray-400">Pending</p>
                                    </div>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                                        <span>Completion</span>
                                        <span className="font-semibold text-gray-800 tabular-nums">{rider.completionRate}%</span>
                                    </div>
                                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                                        <div
                                            className={`h-1.5 rounded-full transition-all duration-300 ${
                                                rider.completionRate >= 80 ? 'bg-emerald-500' :
                                                rider.completionRate >= 50 ? 'bg-amber-500' : 'bg-red-500'
                                            }`}
                                            style={{ width: `${rider.completionRate}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Desktop Default Table View */}
                    {viewMode === 'table' && (
                        <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-x-auto">
                            <table className="w-full text-left min-w-[780px]">
                                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                    <tr>
                                        <th className="py-3 pl-5">Rider</th>
                                        <th className="py-3 px-4">Assigned</th>
                                        <th className="py-3 px-4">Delivered</th>
                                        <th className="py-3 px-4">Pending</th>
                                        <th className="py-3 px-4">Completion Rate</th>
                                        <th className="py-3 pr-5 text-right">Rating</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 text-sm">
                                    {filteredRiders.map((rider) => (
                                        <tr key={rider._id} className="hover:bg-gray-50 transition-colors">
                                            <td className="py-3.5 pl-5">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-full bg-[#03373D] flex items-center justify-center text-white text-xs font-semibold overflow-hidden shrink-0">
                                                        {rider.photoURL ? (
                                                            <img src={rider.photoURL} alt={rider.name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            (rider.name || rider.email || '?').charAt(0).toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-gray-900 truncate max-w-48">{rider.name || 'N/A'}</p>
                                                        <p className="text-xs text-gray-400 truncate max-w-48">{rider.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-medium text-gray-800 tabular-nums">{rider.totalAssigned}</td>
                                            <td className="py-3.5 px-4 font-semibold text-emerald-600 tabular-nums">{rider.totalDelivered}</td>
                                            <td className="py-3.5 px-4 font-medium text-amber-600 tabular-nums">{rider.totalPending}</td>
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-2.5 w-36">
                                                    <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                                                        <div
                                                            className={`h-1.5 rounded-full ${
                                                                rider.completionRate >= 80 ? 'bg-emerald-500' :
                                                                rider.completionRate >= 50 ? 'bg-amber-500' : 'bg-red-500'
                                                            }`}
                                                            style={{ width: `${rider.completionRate}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-xs font-semibold text-gray-700 tabular-nums w-9 text-right">{rider.completionRate}%</span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 pr-5 text-right">
                                                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${getRatingBadgeClass(rider.avgRating)}`}>
                                                    ★ {rider.avgRating}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Sort Riders"
                activeCount={sortBy !== 'delivered' ? 1 : 0}
                onReset={() => setSortBy('delivered')}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Sort By</p>
                    <div className="grid grid-cols-1 gap-2">
                        {[
                            { id: 'delivered', label: 'Most Delivered' },
                            { id: 'rate', label: 'Completion Rate' },
                            { id: 'rating', label: 'Highest Rating' },
                        ].map((s) => (
                            <button
                                key={s.id}
                                type="button"
                                onClick={() => setSortBy(s.id)}
                                className={`py-2.5 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    sortBy === s.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {s.label}
                            </button>
                        ))}
                    </div>
                </div>
            </MobileFilterSheet>
        </div>
    );
};

export default RiderReviews;
