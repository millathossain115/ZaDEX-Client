import { useEffect, useState } from 'react';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import { calculateRiderReward } from '@/features/dashboard/shared/riderUtils';
import { AssignParcelsLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const AssignParcels = () => {
    const axiosSecure = useAxiosSecure();
    const [parcels, setParcels] = useState([]);
    const [riders, setRiders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [assigning, setAssigning] = useState(null);
    const [toast, setToast] = useState({ show: false, type: '', message: '' });
    const [parcelSearchQuery, setParcelSearchQuery] = useState('');
    const [paymentFilter, setPaymentFilter] = useState('all');
    const [routeFilter, setRouteFilter] = useState('all');
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);

    // Modal State
    const [selectedParcelForModal, setSelectedParcelForModal] = useState(null);
    const [riderSearchQuery, setRiderSearchQuery] = useState('');
    const [riderStatusFilter, setRiderStatusFilter] = useState('active');

    const filteredRiders = riders.filter((r) => {
        const matchesSearch =
            (r.name && r.name.toLowerCase().includes(riderSearchQuery.toLowerCase())) ||
            (r.phone && String(r.phone).toLowerCase().includes(riderSearchQuery.toLowerCase()));

        const rStatus = r.status?.toLowerCase() || 'active';
        const matchesStatus =
            riderStatusFilter === 'all' ? true :
            riderStatusFilter === 'active' ? rStatus === 'active' :
            riderStatusFilter === 'inactive' ? rStatus !== 'active' : true;

        return matchesSearch && matchesStatus;
    });

    const q = parcelSearchQuery.trim().toLowerCase();
    const filteredParcels = parcels.filter((parcel) => {
        const matchesSearch = !q || [
            parcel._id,
            parcel.parcelName,
            parcel.name,
            parcel.senderName,
            parcel.senderPhone,
            parcel.senderAddress,
            parcel.senderArea,
            parcel.senderDistrict,
            parcel.receiverName,
            parcel.receiverPhone,
            parcel.receiverAddress,
            parcel.receiverArea,
            parcel.receiverDistrict,
        ].some((value) => String(value || '').toLowerCase().includes(q));

        const normalizedPayment = parcel.paymentStatus?.toLowerCase() || 'unpaid';
        const matchesPayment = paymentFilter === 'all' || (
            paymentFilter === 'paid' ? normalizedPayment === 'paid' : normalizedPayment !== 'paid'
        );

        const isSameDistrict = parcel.senderDistrict && parcel.receiverDistrict && parcel.senderDistrict === parcel.receiverDistrict;
        const matchesRoute = routeFilter === 'all' || (
            routeFilter === 'same' ? isSameDistrict : !isSameDistrict
        );

        return matchesSearch && matchesPayment && matchesRoute;
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [parcelsRes, usersRes] = await Promise.all([
                    axiosSecure.get('/all-parcels'),
                    axiosSecure.get('/users'),
                ]);

                const unassigned = parcelsRes.data.filter((p) =>
                    !p.assignedRider &&
                    p.status?.toLowerCase() !== 'delivered' &&
                    p.status?.toLowerCase() !== 'cancelled' &&
                    p.status?.toLowerCase() !== 'assigned'
                );
                setParcels(unassigned);
                setRiders(usersRes.data.filter((u) => u.role === 'rider'));
            } catch (err) {
                console.error('Failed to fetch data:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [axiosSecure]);

    useEffect(() => {
        if (toast.show) {
            const timer = setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
            return () => clearTimeout(timer);
        }
    }, [toast.show]);

    const handleAssign = async (parcelId, riderEmail, riderName) => {
        setAssigning(parcelId);
        try {
            await axiosSecure.put(`/parcels/${parcelId}`, {
                assignedRider: riderEmail,
                assignedRiderName: riderName,
                riderReward: calculateRiderReward(parcels.find((p) => p._id === parcelId) || {}),
                riderDecision: 'assigned',
                status: 'assigned',
                assignedAt: new Date().toISOString(),
            });
            setParcels((prev) => prev.filter((p) => p._id !== parcelId));
            setToast({ show: true, type: 'success', message: `Parcel assigned to ${riderName}.` });
            setSelectedParcelForModal(null);
        } catch (err) {
            console.error('Failed to assign parcel:', err);
            setToast({ show: true, type: 'error', message: 'Failed to assign parcel. Try again.' });
        } finally {
            setAssigning(null);
        }
    };

    if (loading) {
        return <AssignParcelsLoader />;
    }

    return (
        <div className="relative space-y-5">
            {/* Select Rider Modal */}
            {selectedParcelForModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl w-full max-w-xl max-h-[86vh] flex flex-col shadow-xl border border-gray-200 overflow-hidden">
                        <div className="px-5 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <div className="min-w-0">
                                <h2 className="text-base font-semibold text-gray-900">Select Rider</h2>
                                <p className="text-xs text-gray-500 mt-0.5 truncate">
                                    Assigning <span className="font-semibold text-gray-800">{selectedParcelForModal.parcelName || 'Unnamed Parcel'}</span>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedParcelForModal(null)}
                                className="p-2 hover:bg-gray-200 bg-white border border-gray-200 rounded-lg transition cursor-pointer"
                            >
                                <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row gap-2 bg-white">
                            <div className="relative flex-1">
                                <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search rider or mobile..."
                                    value={riderSearchQuery}
                                    onChange={(e) => setRiderSearchQuery(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#03373D]/25"
                                />
                            </div>
                            <select
                                value={riderStatusFilter}
                                onChange={(e) => setRiderStatusFilter(e.target.value)}
                                className="w-full sm:w-auto px-3 py-2 rounded-xl border border-gray-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer"
                            >
                                <option value="all">All Riders</option>
                                <option value="active">Active Only</option>
                                <option value="inactive">Inactive Only</option>
                            </select>
                        </div>

                        <div className="p-3 overflow-y-auto flex-1 space-y-2 bg-white">
                            {filteredRiders.length === 0 ? (
                                <div className="text-center text-gray-500 py-8">
                                    <p className="text-sm font-semibold text-gray-700">No riders found</p>
                                    <p className="text-xs mt-1">Try modifying your search or filters.</p>
                                </div>
                            ) : (
                                filteredRiders.map((rider) => (
                                    <div key={rider._id} className="border border-gray-200 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-[#03373D]/40 transition">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 bg-gray-100 rounded-full overflow-hidden flex items-center justify-center shrink-0 border border-gray-200">
                                                {rider.photoURL || rider.image ? (
                                                    <img src={rider.photoURL || rider.image} alt={rider.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <span className="text-sm font-semibold text-gray-500">
                                                        {(rider.name || rider.displayName || 'R').charAt(0).toUpperCase()}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="font-semibold text-gray-900 text-sm truncate">{rider.name || rider.displayName || 'Unnamed Rider'}</h3>
                                                <p className="text-xs text-gray-500 truncate">{rider.email}</p>
                                                <p className="text-xs text-gray-500 tabular-nums">{rider.phone || 'Phone unavailable'}</p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={assigning === selectedParcelForModal._id}
                                            onClick={() => handleAssign(selectedParcelForModal._id, rider.email, rider.name || rider.email)}
                                            className="w-full sm:w-auto bg-[#03373D] text-white font-semibold px-4 py-2 rounded-xl text-xs hover:bg-[#025a63] disabled:opacity-60 cursor-pointer shrink-0"
                                        >
                                            {assigning === selectedParcelForModal._id ? 'Assigning...' : 'Assign Rider'}
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Toast */}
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
                    <h1 className="text-2xl font-semibold text-gray-900">Assign Parcels</h1>
                    <p className="mt-0.5 text-sm text-gray-500">Review pickup and delivery details, then dispatch to a rider.</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 tabular-nums">
                        {parcels.length} unassigned
                    </span>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 tabular-nums">
                        {riders.length} riders
                    </span>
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
                                placeholder="Search parcel, sender, receiver, phone, or district"
                                value={parcelSearchQuery}
                                onChange={(e) => setParcelSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                            />
                        </div>
                        <FilterTriggerButton
                            onClick={() => setFilterOpen(true)}
                            activeCount={(paymentFilter !== 'all' ? 1 : 0) + (routeFilter !== 'all' ? 1 : 0)}
                        />
                    </div>

                    <div className="hidden lg:flex flex-wrap gap-2">
                        <select
                            value={paymentFilter}
                            onChange={(e) => setPaymentFilter(e.target.value)}
                            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer"
                        >
                            <option value="all">All payments</option>
                            <option value="paid">Paid only</option>
                            <option value="unpaid">Unpaid only</option>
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

            {/* Empty / Filtered Empty */}
            {parcels.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                    <h2 className="text-base font-semibold text-gray-900">All caught up</h2>
                    <p className="mt-1 text-sm text-gray-500">No parcels need rider assignment right now.</p>
                </div>
            ) : filteredParcels.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                    <p className="text-sm font-medium text-gray-700 mb-3">No matching parcels</p>
                    <button
                        type="button"
                        onClick={() => { setParcelSearchQuery(''); setPaymentFilter('all'); setRouteFilter('all'); }}
                        className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-medium text-gray-700 hover:bg-gray-200 cursor-pointer"
                    >
                        Reset filters
                    </button>
                </div>
            ) : (
                <>
                    {/* Mobile & Tablet: Always Card View; Desktop: Card View when toggled */}
                    <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 gap-4`}>
                        {filteredParcels.map((parcel) => (
                            <div key={parcel._id} className="rounded-2xl border border-gray-200 bg-white overflow-hidden flex flex-col">
                                <div className="px-5 pt-4 pb-3 border-b border-gray-100 flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="text-xs font-mono text-gray-400">#{parcel._id.slice(-6)}</span>
                                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 tabular-nums">
                                                {parcel.parcelWeight || parcel.weight || 0} kg
                                            </span>
                                            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                                                parcel.paymentStatus?.toLowerCase() === 'paid'
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                            }`}>
                                                {parcel.paymentStatus || 'Unpaid'}
                                            </span>
                                        </div>
                                        <h3 className="mt-1.5 font-semibold text-gray-900 truncate">
                                            {parcel.parcelName || parcel.name || 'Unnamed Parcel'}
                                        </h3>
                                    </div>
                                    <span className="text-base font-bold text-[#03373D] tabular-nums shrink-0">
                                        ৳{parcel.totalCost || parcel.price || 0}
                                    </span>
                                </div>

                                <div className="px-5 py-4 flex-1">
                                    <div className="relative pl-5 space-y-3.5">
                                        <div className="absolute left-[5px] top-2 bottom-2 w-px bg-gray-200" />

                                        <div className="relative flex items-start justify-between gap-2">
                                            <span className="absolute -left-5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#03373D] bg-white" />
                                            <div className="min-w-0">
                                                <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                                    Pickup · {parcel.senderDistrict || '—'}
                                                </p>
                                                <p className="text-sm font-medium text-gray-900 truncate">{parcel.senderName}</p>
                                                <p className="text-xs text-gray-500 truncate">
                                                    {parcel.senderAddress}{parcel.senderArea && `, ${parcel.senderArea}`}
                                                </p>
                                            </div>
                                            {parcel.senderPhone && (
                                                <a href={`tel:${parcel.senderPhone}`} className="text-xs font-medium text-[#03373D] hover:underline shrink-0 tabular-nums">
                                                    {parcel.senderPhone}
                                                </a>
                                            )}
                                        </div>

                                        <div className="relative flex items-start justify-between gap-2">
                                            <span className="absolute -left-5 top-1.5 h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                            <div className="min-w-0">
                                                <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                                    Drop-off · {parcel.receiverDistrict || '—'}
                                                </p>
                                                <p className="text-sm font-medium text-gray-900 truncate">{parcel.receiverName}</p>
                                                <p className="text-xs text-gray-500 truncate">
                                                    {parcel.receiverAddress}{parcel.receiverArea && `, ${parcel.receiverArea}`}
                                                </p>
                                            </div>
                                            {parcel.receiverPhone && (
                                                <a href={`tel:${parcel.receiverPhone}`} className="text-xs font-medium text-[#03373D] hover:underline shrink-0 tabular-nums">
                                                    {parcel.receiverPhone}
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="px-5 py-3 bg-gray-50/60 border-t border-gray-100">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedParcelForModal(parcel)}
                                        className="w-full rounded-xl bg-[#03373D] py-2 text-xs font-semibold text-white hover:bg-[#025a63] transition-colors cursor-pointer"
                                    >
                                        Assign Rider
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Desktop Default Table View */}
                    {viewMode === 'table' && (
                        <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-x-auto">
                            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 text-xs text-gray-500">
                                <span>Dispatch queue</span>
                                <span className="font-medium tabular-nums">{filteredParcels.length} of {parcels.length} waiting</span>
                            </div>
                            <table className="w-full text-left min-w-[920px]">
                                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                    <tr>
                                        <th className="py-3 pl-5">Parcel</th>
                                        <th className="py-3 px-4">Pickup</th>
                                        <th className="py-3 px-4">Drop-off</th>
                                        <th className="py-3 px-4">Cost & Weight</th>
                                        <th className="py-3 px-4">Payment</th>
                                        <th className="py-3 pr-5 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 text-sm">
                                    {filteredParcels.map((parcel) => (
                                        <tr key={parcel._id} className="hover:bg-gray-50 transition-colors">
                                            <td className="py-3.5 pl-5">
                                                <p className="font-semibold text-gray-900 truncate max-w-44">{parcel.parcelName || parcel.name || 'Unnamed Parcel'}</p>
                                                <p className="text-xs text-gray-400 font-mono">#{parcel._id.slice(-6)}</p>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="text-xs font-medium text-gray-900 truncate max-w-44">{parcel.senderName}</p>
                                                <p className="text-xs text-gray-500 truncate max-w-44">{parcel.senderDistrict} · {parcel.senderPhone}</p>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="text-xs font-medium text-gray-900 truncate max-w-44">{parcel.receiverName}</p>
                                                <p className="text-xs text-gray-500 truncate max-w-44">{parcel.receiverDistrict} · {parcel.receiverPhone}</p>
                                            </td>
                                            <td className="py-3.5 px-4 tabular-nums">
                                                <p className="font-semibold text-gray-900">৳{parcel.totalCost || parcel.price || 0}</p>
                                                <p className="text-xs text-gray-400">{parcel.parcelWeight || parcel.weight || 0} kg</p>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                                                    parcel.paymentStatus?.toLowerCase() === 'paid'
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                        : 'bg-amber-50 text-amber-700 border-amber-200'
                                                }`}>
                                                    {parcel.paymentStatus || 'Unpaid'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 pr-5 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedParcelForModal(parcel)}
                                                    className="px-3.5 py-1.5 rounded-lg bg-[#03373D] text-xs font-semibold text-white hover:bg-[#025a63] cursor-pointer"
                                                >
                                                    Assign Rider
                                                </button>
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
                title="Filter Dispatch Queue"
                activeCount={(paymentFilter !== 'all' ? 1 : 0) + (routeFilter !== 'all' ? 1 : 0)}
                onReset={() => { setPaymentFilter('all'); setRouteFilter('all'); }}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Payment Status</p>
                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'paid', label: 'Paid' },
                            { id: 'unpaid', label: 'Unpaid' },
                        ].map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => setPaymentFilter(p.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer ${
                                    paymentFilter === p.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {p.label}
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
        </div>
    );
};

export default AssignParcels;
