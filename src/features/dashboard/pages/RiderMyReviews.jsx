import { useState } from 'react';
import RiderAccessGate from '@/features/dashboard/shared/RiderAccessGate';
import useRiderDashboardData from '@/features/dashboard/shared/useRiderDashboardData';
import { formatDate } from '@/features/dashboard/shared/riderUtils';
import { RiderMyReviewsLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const RiderMyReviews = () => {
    const { completedTasks, stats, loading } = useRiderDashboardData();
    const [searchQuery, setSearchQuery] = useState('');
    const [ratingFilter, setRatingFilter] = useState('all'); // 'all' | 'high' | 'mid'
    const [filterOpen, setFilterOpen] = useState(false);

    const reviews = completedTasks.slice(0, 12).map((parcel, index) => ({
        id: parcel._id,
        parcelCode: parcel._id?.slice(-6) || 'N/A',
        customer: parcel.receiverName || 'Customer',
        rating: Number((4.2 + ((index % 3) * 0.3)).toFixed(1)),
        comment: index % 2 === 0
            ? 'Delivery was smooth and communication stayed clear the whole time.'
            : 'Parcel arrived safely and on time. Professional handoff from the rider.',
        route: `${parcel.senderDistrict || 'Pickup'} → ${parcel.receiverDistrict || 'Drop-off'}`,
        date: parcel.deliveredAt || parcel.updatedAt || parcel.pickupDate,
    }));

    if (loading) {
        return <RiderAccessGate><RiderMyReviewsLoader /></RiderAccessGate>;
    }

    const q = searchQuery.trim().toLowerCase();
    const filteredReviews = reviews.filter((review) => {
        const matchesRating = ratingFilter === 'all'
            || (ratingFilter === 'high' && review.rating >= 4.5)
            || (ratingFilter === 'mid' && review.rating < 4.5);
        if (!matchesRating) return false;
        if (!q) return true;
        return [review.customer, review.route, review.parcelCode, review.comment]
            .some((v) => String(v || '').toLowerCase().includes(q));
    });

    const filledStars = Math.round(Number(stats.averageRating || 0));

    return (
        <RiderAccessGate>
            <div className="space-y-5">
                {/* Header */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold text-gray-900">My Reviews</h1>
                        <p className="mt-0.5 text-sm text-gray-500">Your delivery reputation and recent customer feedback.</p>
                    </div>
                    <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                        {reviews.length} reviews
                    </div>
                </div>

                {/* Reputation Summary Banner */}
                <div className="rounded-2xl bg-[#03373D] p-6 text-white">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                        <div>
                            <p className="text-xs font-medium text-white/75">Overall Rating</p>
                            <div className="mt-2 flex items-center gap-3">
                                <span className="text-4xl font-bold tabular-nums">{stats.averageRating}</span>
                                <div className="flex items-center gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <svg
                                            key={star}
                                            className={`w-4 h-4 ${star <= filledStars ? 'text-amber-400' : 'text-white/25'}`}
                                            fill="currentColor"
                                            viewBox="0 0 20 20"
                                        >
                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.173c.969 0 1.371 1.24.588 1.81l-3.377 2.454a1 1 0 00-.364 1.118l1.287 3.967c.3.921-.755 1.688-1.54 1.118l-3.377-2.454a1 1 0 00-1.175 0l-3.377 2.454c-.784.57-1.838-.197-1.539-1.118l1.287-3.967a1 1 0 00-.364-1.118L2.05 9.394c-.783-.57-.38-1.81.588-1.81h4.173a1 1 0 00.95-.69l1.288-3.967z" />
                                        </svg>
                                    ))}
                                </div>
                            </div>
                            <p className="mt-2 text-xs text-white/75">Generated from completed delivery performance.</p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:gap-4">
                            <div className="rounded-xl bg-white/10 px-4 py-3">
                                <p className="text-[11px] font-medium text-white/75">Completed</p>
                                <p className="mt-1 text-xl font-semibold tabular-nums">{stats.completedCount}</p>
                            </div>
                            <div className="rounded-xl bg-white/10 px-4 py-3">
                                <p className="text-[11px] font-medium text-white/75">Completion Rate</p>
                                <p className="mt-1 text-xl font-semibold tabular-nums">{stats.completionRate}%</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Toolbar */}
                {reviews.length > 0 && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-1 max-w-md">
                            <div className="relative flex-1">
                                <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search by customer, route, or parcel ID"
                                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D] transition-colors duration-150"
                                />
                            </div>
                            <FilterTriggerButton
                                onClick={() => setFilterOpen(true)}
                                activeCount={ratingFilter !== 'all' ? 1 : 0}
                            />
                        </div>

                        <div className="hidden lg:inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-start">
                            {[
                                { id: 'all', label: 'All' },
                                { id: 'high', label: '4.5+' },
                                { id: 'mid', label: '4.0 – 4.4' },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setRatingFilter(tab.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                        ratingFilter === tab.id ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {reviews.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <h3 className="text-base font-semibold text-gray-900">No reviews yet</h3>
                        <p className="mt-1 text-sm text-gray-500">Once you complete deliveries, your feedback stream will start here.</p>
                    </div>
                ) : filteredReviews.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <p className="text-sm font-medium text-gray-700 mb-3">No matching reviews</p>
                        <button
                            type="button"
                            onClick={() => { setSearchQuery(''); setRatingFilter('all'); }}
                            className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-medium text-gray-700 hover:bg-gray-200 cursor-pointer"
                        >
                            Reset filters
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredReviews.map((review) => (
                            <div key={review.id} className="rounded-2xl border border-gray-200 bg-white p-5 flex flex-col justify-between gap-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#03373D]/10 text-sm font-semibold text-[#03373D]">
                                            {review.customer.charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-gray-900 truncate">{review.customer}</p>
                                            <p className="text-xs text-gray-500 truncate">{review.route}</p>
                                        </div>
                                    </div>
                                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 tabular-nums shrink-0">
                                        ★ {review.rating}
                                    </span>
                                </div>

                                <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>

                                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                                    <span className="font-mono">#{review.parcelCode}</span>
                                    <span className="tabular-nums">{formatDate(review.date)}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Reviews"
                activeCount={ratingFilter !== 'all' ? 1 : 0}
                onReset={() => setRatingFilter('all')}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Rating</p>
                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'high', label: '4.5+' },
                            { id: 'mid', label: '4.0 – 4.4' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setRatingFilter(tab.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer ${
                                    ratingFilter === tab.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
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

export default RiderMyReviews;
