import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import useAuth from '@/shared/hooks/useAuth';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';

const POLL_INTERVAL_MS = 15000;

const Trackparcel = () => {
    const { user } = useAuth();
    const axiosSecure = useAxiosSecure();
    const location = useLocation();

    const [searchId, setSearchId] = useState('');
    const [trackingResult, setTrackingResult] = useState(null);
    const [recentParcels, setRecentParcels] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [lastUpdated, setLastUpdated] = useState(null);
    const pollRef = useRef(null);

    const formatTs = (ts) => {
        if (!ts) return null;
        const d = new Date(ts);
        if (isNaN(d.getTime())) return null;
        return d.toLocaleString('en-US', {
            month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    };

    const extractId = (raw = '') => {
        let id = raw.trim();
        try {
            if (id.includes('http://') || id.includes('https://')) {
                if (id.includes('id=')) {
                    id = id.split('id=')[1].trim();
                } else {
                    const url = new URL(id);
                    id = url.pathname.split('/').pop() || id;
                }
            }
        } catch { /* not a URL */ }
        return decodeURIComponent(id).replace(/^.*[\\/]/, '');
    };

    const fetchTracking = useCallback(async (id, silent = false) => {
        if (!id) return;
        if (!silent) setLoading(true);
        if (!silent) setError('');
        try {
            const res = await axiosSecure.get(`/parcels/track/${encodeURIComponent(id)}`);
            setTrackingResult(res.data);
            setLastUpdated(new Date());
            setError('');
        } catch (err) {
            if (!silent) {
                setTrackingResult(null);
                setError(
                    err.response?.data?.message ||
                    'No parcel found with that Tracking ID. Check the ID and try again.'
                );
            }
        } finally {
            if (!silent) setLoading(false);
        }
    }, [axiosSecure]);

    // Fetch recent user parcels for 1-click tracking
    useEffect(() => {
        if (!user?.email) return;
        axiosSecure.get(`/parcels?email=${user.email}`)
            .then((res) => {
                const list = Array.isArray(res.data) ? res.data : [];
                setRecentParcels(list.slice(0, 4));
            })
            .catch(() => {});
    }, [user?.email, axiosSecure]);

    // Auto-poll while parcel is in transit
    useEffect(() => {
        clearInterval(pollRef.current);
        const s = trackingResult?.status?.toLowerCase();
        if (trackingResult && s !== 'delivered' && s !== 'cancelled') {
            const id = trackingResult.trackingId || trackingResult._id;
            pollRef.current = setInterval(() => fetchTracking(id, true), POLL_INTERVAL_MS);
        }
        return () => clearInterval(pollRef.current);
    }, [trackingResult, fetchTracking]);

    // Auto-load from URL query
    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const idFromUrl = queryParams.get('id');
        if (idFromUrl) {
            const cleaned = extractId(idFromUrl);
            setSearchId(cleaned);
            fetchTracking(cleaned);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.search, user]);

    const handleSearch = (e) => {
        e?.preventDefault();
        clearInterval(pollRef.current);
        const cleaned = extractId(searchId);
        if (!cleaned) { setError('Please enter a valid tracking ID.'); return; }
        setSearchId(cleaned);
        setError('');
        setTrackingResult(null);
        fetchTracking(cleaned);
    };

    const handleQuickPick = (parcel) => {
        const id = parcel.trackingId || parcel._id;
        setSearchId(id);
        setError('');
        fetchTracking(id);
    };

    const STATUS_ORDER = {
        pending:          0,
        assigned:         1,
        accepted:         2,
        shipped:          3,
        out_for_delivery: 4,
        delivered:        5,
        cancelled:        -1,
    };

    const STEPS = [
        {
            label: 'Booked',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 4H7a2 2 0 01-2-2V6a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V18a2 2 0 01-2 2z" /></svg>,
            getDate: (p) => formatTs(p.requestedDate || p.createdAt || p.bookingDate || p.bookedAt),
        },
        {
            label: 'Rider Assigned',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
            getDate: (p) => formatTs(p.assignedAt),
        },
        {
            label: 'Rider Accepted',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
            getDate: (p) => formatTs(p.acceptedAt),
        },
        {
            label: 'Picked Up',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>,
            getDate: (p) => formatTs(p.pickedUpAt),
        },
        {
            label: 'Out for Delivery',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>,
            getDate: (p) => formatTs(p.outForDeliveryAt),
        },
        {
            label: 'Delivered',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>,
            getDate: (p) => formatTs(p.deliveredAt),
        },
    ];

    const normalizedStatus = (trackingResult?.status || 'pending').toLowerCase().replace(/ /g, '_');
    const statusIndex = STATUS_ORDER[normalizedStatus] ?? 0;
    const isCancelled = statusIndex === -1;
    const isDelivered = statusIndex === 5;
    const progressPct = isCancelled ? 0 : Math.round((statusIndex / (STEPS.length - 1)) * 100);

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-semibold text-gray-900">Track Parcel</h1>
                <p className="text-sm text-gray-500 mt-0.5">Enter a Tracking ID or pick a recent booking below</p>
            </div>

            {/* Search Card */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200">
                <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1 relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                        <input
                            type="text"
                            value={searchId}
                            onChange={(e) => setSearchId(e.target.value)}
                            placeholder="Enter Tracking ID or paste URL"
                            className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-200 bg-gray-50/70 text-sm text-gray-900 font-mono placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/30 focus:border-[#03373D] focus:bg-white transition-colors duration-150"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-3 bg-[#03373D] text-white text-sm font-semibold rounded-xl hover:bg-[#025a63] transition-colors duration-150 active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
                    >
                        {loading ? 'Tracking...' : 'Track'}
                    </button>
                </form>

                {/* Quick Pick Recent Parcels */}
                {recentParcels.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-gray-500 mr-1">Recent:</span>
                        {recentParcels.map((p) => (
                            <button
                                key={p._id}
                                type="button"
                                onClick={() => handleQuickPick(p)}
                                className="px-3 py-1 rounded-lg border border-gray-200 bg-gray-50 hover:border-[#03373D] hover:bg-white text-xs font-medium text-gray-700 transition-colors duration-150 cursor-pointer"
                            >
                                {p.parcelName || p.name || 'Parcel'} · {p.receiverDistrict}
                            </button>
                        ))}
                    </div>
                )}

                {error && (
                    <div className="mt-4 p-3.5 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-200 flex items-center gap-2">
                        <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                    </div>
                )}
            </div>

            {/* Loading Spinner */}
            {loading && !trackingResult && (
                <div className="flex justify-center py-12">
                    <div className="w-8 h-8 border-2 border-gray-200 border-t-[#03373D] rounded-full animate-spin" />
                </div>
            )}

            {/* Results */}
            {trackingResult && !loading && (
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                    {/* Header */}
                    <div className="p-6 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div>
                            <p className="text-gray-500 font-medium text-xs mb-1">Shipment status</p>
                            <div className="flex items-center gap-3 flex-wrap">
                                <h2 className={`text-2xl font-semibold ${isCancelled ? 'text-red-600' : isDelivered ? 'text-emerald-600' : 'text-gray-900'}`}>
                                    {isCancelled ? 'Cancelled' : STEPS[statusIndex]?.label || 'Pending'}
                                </h2>
                                {!isCancelled && !isDelivered && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full text-xs font-medium">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        Auto-updating
                                    </span>
                                )}
                            </div>
                            {lastUpdated && (
                                <p className="text-xs text-gray-500 mt-1 tabular-nums">
                                    Last refreshed: {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                    {!isCancelled && !isDelivered && <span className="ml-1">· every 15s</span>}
                                </p>
                            )}
                        </div>
                        <div className="text-left sm:text-right shrink-0">
                            <p className="text-gray-500 text-xs font-medium mb-1">Route</p>
                            <p className="text-base font-semibold text-[#03373D]">
                                {trackingResult.senderDistrict} → {trackingResult.receiverDistrict}
                            </p>
                            {trackingResult.assignedRiderName && (
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Rider: <span className="font-medium text-gray-800">{trackingResult.assignedRiderName}</span>
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Timeline body */}
                    <div className="p-6 bg-gray-50/50">
                        {isCancelled ? (
                            <div className="text-center py-8">
                                <div className="w-14 h-14 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
                                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-1">Delivery Cancelled</h3>
                                <p className="text-sm text-gray-500">This parcel has been cancelled. Contact support for assistance.</p>
                            </div>
                        ) : (
                            <div>
                                {/* Progress bar */}
                                <div className="relative h-2 bg-gray-200 rounded-full mb-6 overflow-hidden">
                                    <div
                                        className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ${
                                            isDelivered ? 'bg-emerald-600' : 'bg-[#03373D]'
                                        }`}
                                        style={{ width: `${progressPct}%` }}
                                    />
                                </div>

                                {/* Step cards */}
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                                    {STEPS.map((step, i) => {
                                        const done = statusIndex > i;
                                        const active = statusIndex === i;
                                        const dateStr = step.getDate(trackingResult);
                                        return (
                                            <div key={step.label} className={`flex flex-col items-center text-center p-3.5 rounded-xl border ${
                                                active ? 'bg-[#03373D]/5 border-[#03373D]' :
                                                done  ? 'bg-emerald-50/70 border-emerald-200' : 'bg-white border-gray-200'
                                            }`}>
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2.5 ${
                                                    done   ? 'bg-emerald-600 text-white' :
                                                    active ? 'bg-[#03373D] text-white' :
                                                             'bg-gray-100 text-gray-400'
                                                }`}>
                                                    {done ? (
                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                        </svg>
                                                    ) : step.icon}
                                                </div>
                                                <p className={`text-xs font-semibold leading-tight mb-1 ${
                                                    active ? 'text-[#03373D]' : done ? 'text-emerald-700' : 'text-gray-400'
                                                }`}>{step.label}</p>
                                                {active && (
                                                    <span className="text-[10px] font-medium bg-[#03373D] text-white px-2 py-0.5 rounded-full mb-1">Now</span>
                                                )}
                                                <p className={`text-[11px] tabular-nums leading-snug ${done || active ? 'text-gray-500' : 'text-gray-300'}`}>
                                                    {dateStr || (done || active ? '—' : 'Pending')}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>

                                {isDelivered && (
                                    <div className="mt-6 text-center p-5 bg-emerald-50 rounded-xl border border-emerald-200">
                                        <h3 className="text-base font-semibold text-emerald-700">Package Delivered</h3>
                                        <p className="text-xs text-emerald-600 mt-1 tabular-nums">
                                            Delivered on {formatTs(trackingResult.deliveredAt) || 'recently'}.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Footer meta */}
                    <div className="border-t border-gray-200 px-6 py-4 flex flex-col sm:flex-row gap-3 sm:gap-8 bg-white">
                        {[
                            { label: 'Tracking ID', value: trackingResult.trackingId || trackingResult._id?.slice(-8)?.toUpperCase() || '—' },
                            { label: 'Parcel',      value: trackingResult.parcelName || trackingResult.name || '—' },
                            { label: 'Payment',     value: trackingResult.paymentStatus || 'Pending' },
                        ].map(({ label, value }) => (
                            <div key={label}>
                                <p className="text-xs font-medium text-gray-500">{label}</p>
                                <p className="text-sm font-semibold text-gray-900 mt-0.5 capitalize">{value}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Trackparcel;
