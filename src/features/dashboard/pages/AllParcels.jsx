import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import { calculateRiderReward } from '@/features/dashboard/shared/riderUtils';
import { AllParcelsLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const ITEMS_PER_PAGE = 10;

const BASE_PRICES = {
    document: 50, small: 80, medium: 120, large: 180,
    fragile: 150, liquid: 160, electronics: 200,
};

const weightMultiplier = (weight) => {
    if (weight <= 0.5) return 1;
    if (weight <= 1) return 1.2;
    if (weight <= 3) return 1.5;
    if (weight <= 5) return 1.8;
    if (weight <= 10) return 2.2;
    return 2.8;
};

const calculateDeliveryCost = (parcelType, senderDistrict, receiverDistrict, weight) => {
    const base = BASE_PRICES[parcelType] || 80;
    const distanceMultiplier = senderDistrict === receiverDistrict ? 1 : 1.6;
    return Math.ceil(base * weightMultiplier(weight) * distanceMultiplier);
};

const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
        case 'assigned': return 'bg-violet-50 text-violet-700 border-violet-200';
        case 'accepted': return 'bg-cyan-50 text-cyan-700 border-cyan-200';
        case 'pending': return 'bg-amber-50 text-amber-700 border-amber-200';
        case 'shipped':
        case 'out_for_delivery': return 'bg-sky-50 text-sky-700 border-sky-200';
        case 'delivered': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        case 'cancelled': return 'bg-red-50 text-red-700 border-red-200';
        default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
};

const getPaymentStatusColor = (paymentStatus) => {
    switch (paymentStatus?.toLowerCase()) {
        case 'paid': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        case 'pending': return 'bg-amber-50 text-amber-700 border-amber-200';
        case 'failed': return 'bg-red-50 text-red-700 border-red-200';
        default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
};

const AllParcels = () => {
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();

    const [parcels, setParcels] = useState([]);
    const [riders, setRiders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);

    const [viewModal, setViewModal] = useState(false);
    const [editModal, setEditModal] = useState(false);
    const [bulkAssignModal, setBulkAssignModal] = useState(false);
    const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
    const [selectedParcel, setSelectedParcel] = useState(null);
    const [editData, setEditData] = useState({ weight: '', parcelName: '' });
    const [selectedRider, setSelectedRider] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [toast, setToast] = useState({ show: false, type: '', message: '' });

    const showToast = (type, message) => {
        setToast({ show: true, type, message });
        setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
    };

    const fetchRiders = useCallback(async () => {
        try {
            const usersRes = await axiosSecure.get('/users');
            setRiders(usersRes.data.filter((u) => u.role === 'rider' && u.status === 'active'));
        } catch (err) {
            console.error('Failed to fetch riders:', err);
        }
    }, [axiosSecure]);

    const fetchParcels = useCallback(async () => {
        try {
            const res = await axiosSecure.get(`/all-parcels?search=${search}`);
            const sorted = [...res.data].sort((a, b) => {
                const timeA = a.bookedAt ? new Date(a.bookedAt).getTime() : (a._id ? parseInt(a._id.substring(0, 8), 16) * 1000 : 0);
                const timeB = b.bookedAt ? new Date(b.bookedAt).getTime() : (b._id ? parseInt(b._id.substring(0, 8), 16) * 1000 : 0);
                return timeB - timeA;
            });
            setParcels(sorted);
        } catch (err) {
            console.error('Failed to fetch parcels:', err);
        } finally {
            setLoading(false);
        }
    }, [axiosSecure, search]);

    useEffect(() => { fetchRiders(); }, [fetchRiders]);
    useEffect(() => { fetchParcels(); }, [fetchParcels]);

    useEffect(() => {
        setCurrentPage(1);
        setSelectedIds([]);
        setConfirmBulkDelete(false);
    }, [filter, dateFilter, search]);

    const matchesDateFilter = (parcel) => {
        if (dateFilter === 'all') return true;
        const dateStr = parcel.createdAt || parcel.bookingDate || parcel.pickupDate;
        if (!dateStr) return false;
        const d = new Date(dateStr);
        const now = new Date();
        if (dateFilter === 'today') {
            return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
        }
        if (dateFilter === '7days') {
            const diff = (now - d) / (1000 * 60 * 60 * 24);
            return diff >= 0 && diff <= 7;
        }
        if (dateFilter === 'month') {
            return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
        }
        return true;
    };

    const filteredParcels = parcels.filter((p) => {
        const matchesStatus = filter === 'all' || p.status?.toLowerCase() === filter;
        return matchesStatus && matchesDateFilter(p);
    });

    const totalPages = Math.ceil(filteredParcels.length / ITEMS_PER_PAGE);
    const paginatedParcels = filteredParcels.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    const getPageNumbers = () => {
        const pages = [];
        const maxVisible = 5;
        let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        let end = Math.min(totalPages, start + maxVisible - 1);
        if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        return pages;
    };

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedIds(paginatedParcels.map((p) => p._id));
        } else {
            setSelectedIds([]);
            setConfirmBulkDelete(false);
        }
    };

    const handleSelectRow = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
    };

    const handleBulkCancel = async () => {
        try {
            await Promise.all(selectedIds.map((id) => axiosSecure.delete(`/parcels/${id}`)));
            setSelectedIds([]);
            setConfirmBulkDelete(false);
            showToast('success', 'Selected parcels removed.');
            fetchParcels();
        } catch (err) {
            console.error('Bulk delete failed:', err);
            showToast('error', 'Bulk action failed.');
        }
    };

    const handleBulkAssign = async (e) => {
        e.preventDefault();
        if (!selectedRider || selectedIds.length === 0) return;
        const rider = riders.find((r) => r.email === selectedRider);
        if (!rider) return;

        try {
            await Promise.all(
                selectedIds.map((id) =>
                    axiosSecure.put(`/parcels/${id}`, {
                        assignedRider: rider.email,
                        assignedRiderName: rider.name || rider.displayName,
                        riderReward: calculateRiderReward(parcels.find((parcel) => parcel._id === id) || {}),
                        riderDecision: 'pending',
                        status: 'assigned',
                        assignedAt: new Date().toISOString(),
                    })
                )
            );
            setBulkAssignModal(false);
            setSelectedIds([]);
            showToast('success', `Assigned ${selectedIds.length} parcel(s) to ${rider.name || rider.displayName}.`);
            fetchParcels();
        } catch (err) {
            console.error('Bulk assign failed:', err);
            showToast('error', 'Bulk assignment failed.');
        }
    };

    const handleUpdateParcel = async (e) => {
        e.preventDefault();
        const weight = parseFloat(editData.weight);
        if (Number.isNaN(weight) || weight <= 0) {
            showToast('error', 'Enter a valid parcel weight.');
            return;
        }
        const newCost = calculateDeliveryCost(
            selectedParcel.parcelType || 'small',
            selectedParcel.senderDistrict,
            selectedParcel.receiverDistrict,
            weight
        );
        try {
            await axiosSecure.put(`/parcels/${selectedParcel._id}`, {
                parcelName: editData.parcelName,
                parcelWeight: weight,
                totalCost: newCost,
                price: newCost,
            });
            setEditModal(false);
            showToast('success', 'Parcel updated.');
            fetchParcels();
        } catch (err) {
            console.error(err);
            showToast('error', 'Failed to update parcel.');
        }
    };

    const handleConfirmCodPayment = async (parcelId) => {
        try {
            await axiosSecure.patch(`/parcels/${parcelId}/cod-payment`);
            showToast('success', 'COD payment confirmed.');
            fetchParcels();
        } catch (err) {
            console.error('Failed to confirm COD payment:', err);
            showToast('error', 'Failed to confirm COD payment.');
        }
    };

    const statusCards = [
        { key: 'all', label: 'All Parcels', count: parcels.length, activeClass: 'bg-[#03373D] text-white border-[#03373D]' },
        { key: 'pending', label: 'Pending', count: parcels.filter((p) => p.status?.toLowerCase() === 'pending').length, activeClass: 'bg-amber-500 text-white border-amber-500' },
        { key: 'shipped', label: 'Shipped', count: parcels.filter((p) => p.status?.toLowerCase() === 'shipped').length, activeClass: 'bg-sky-600 text-white border-sky-600' },
        { key: 'delivered', label: 'Delivered', count: parcels.filter((p) => p.status?.toLowerCase() === 'delivered').length, activeClass: 'bg-emerald-600 text-white border-emerald-600' },
    ];

    if (loading) {
        return <AllParcelsLoader />;
    }

    return (
        <div className="space-y-5 relative">
            {toast.show && (
                <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                    toast.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                    {toast.message}
                </div>
            )}

            {/* Bulk Action Bar */}
            {selectedIds.length > 0 && (
                <div className="fixed bottom-20 lg:bottom-8 left-1/2 -translate-x-1/2 z-40 bg-[#03373D] text-white px-4 py-3 rounded-2xl shadow-xl flex flex-wrap items-center justify-center gap-3 w-[94%] sm:w-auto max-w-xl">
                    <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center font-semibold text-xs tabular-nums">
                            {selectedIds.length}
                        </span>
                        <span className="text-xs font-medium text-white/80">selected</span>
                    </div>
                    <div className="h-5 w-px bg-white/15 hidden sm:block" />
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => { setSelectedRider(''); setBulkAssignModal(true); }}
                            className="bg-emerald-400 text-[#03373D] px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-emerald-300 cursor-pointer"
                        >
                            Assign Rider
                        </button>
                        {confirmBulkDelete ? (
                            <>
                                <button
                                    type="button"
                                    onClick={handleBulkCancel}
                                    className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-700 cursor-pointer"
                                >
                                    Confirm Remove
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setConfirmBulkDelete(false)}
                                    className="bg-white/10 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-white/20 cursor-pointer"
                                >
                                    Keep
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setConfirmBulkDelete(true)}
                                className="bg-red-500/20 text-red-200 border border-red-400/30 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-600 hover:text-white cursor-pointer"
                            >
                                Remove
                            </button>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => { setSelectedIds([]); setConfirmBulkDelete(false); }}
                        className="p-1.5 text-white/60 hover:text-white cursor-pointer"
                        title="Clear selection"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-900">All Parcels</h1>
                    <p className="mt-0.5 text-sm text-gray-500">Manage every parcel, rider assignment, and COD confirmation.</p>
                </div>
                <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                    {filteredParcels.length} of {parcels.length} shown
                </div>
            </div>

            {/* Status Filter Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {statusCards.map((card) => {
                    const isActive = filter === card.key;
                    return (
                        <button
                            key={card.key}
                            type="button"
                            onClick={() => setFilter(card.key)}
                            className={`rounded-xl border p-4 text-left transition-colors duration-150 cursor-pointer ${
                                isActive ? card.activeClass : 'bg-white border-gray-200 hover:border-gray-300'
                            }`}
                        >
                            <p className={`text-xs font-medium ${isActive ? 'text-white/80' : 'text-gray-500'}`}>{card.label}</p>
                            <p className={`mt-1 text-2xl font-semibold tabular-nums ${isActive ? 'text-white' : 'text-gray-900'}`}>{card.count}</p>
                        </button>
                    );
                })}
            </div>

            {/* Toolbar: Search + Mobile Filter Popup + Desktop Time Range & Table/Card Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                    <div className="flex items-center gap-2 flex-1 max-w-md">
                        <div className="relative flex-1">
                            <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search by parcel, sender, ID, or phone"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                            />
                        </div>
                        <FilterTriggerButton
                            onClick={() => setFilterOpen(true)}
                            activeCount={(filter !== 'all' ? 1 : 0) + (dateFilter !== 'all' ? 1 : 0)}
                        />
                    </div>

                    <div className="hidden lg:inline-flex flex-wrap items-center bg-white border border-gray-200 rounded-xl p-1 self-start">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'today', label: 'Today' },
                            { id: '7days', label: '7 Days' },
                            { id: 'month', label: 'Month' },
                        ].map((range) => (
                            <button
                                key={range.id}
                                type="button"
                                onClick={() => setDateFilter(range.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                    dateFilter === range.id ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                {range.label}
                            </button>
                        ))}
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

            {paginatedParcels.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                    <p className="text-sm font-medium text-gray-700">No matching parcels found</p>
                </div>
            ) : (
                <>
                    {/* Mobile & Tablet: Always Card View; Desktop: Card View when toggled */}
                    <div className={`${viewMode === 'card' ? 'block' : 'block lg:hidden'} space-y-3`}>
                        <div className="flex items-center justify-between px-4 py-2.5 bg-white border border-gray-200 rounded-xl">
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-gray-700">
                                <input
                                    type="checkbox"
                                    onChange={handleSelectAll}
                                    checked={paginatedParcels.length > 0 && paginatedParcels.every((p) => selectedIds.includes(p._id))}
                                    className="w-4 h-4 rounded accent-[#03373D] cursor-pointer"
                                />
                                Select all on page
                            </label>
                            <span className="text-xs text-gray-500 tabular-nums">{filteredParcels.length} parcels</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {paginatedParcels.map((parcel) => (
                                <div
                                    key={parcel._id}
                                    className={`rounded-2xl border p-4 space-y-3 bg-white transition-colors ${
                                        selectedIds.includes(parcel._id) ? 'border-[#03373D] bg-[#03373D]/[0.02]' : 'border-gray-200'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-2.5 min-w-0">
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.includes(parcel._id)}
                                                onChange={() => handleSelectRow(parcel._id)}
                                                className="w-4 h-4 mt-1 rounded accent-[#03373D] cursor-pointer shrink-0"
                                            />
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <span className="text-xs font-mono text-gray-400">#{parcel._id.slice(-6)}</span>
                                                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${getStatusColor(parcel.status)}`}>
                                                        {parcel.status || 'Pending'}
                                                    </span>
                                                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${getPaymentStatusColor(parcel.paymentStatus)}`}>
                                                        {parcel.paymentStatus || 'Unpaid'}
                                                    </span>
                                                </div>
                                                <p className="mt-1 font-semibold text-gray-900 truncate">{parcel.parcelName || parcel.senderName}</p>
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-sm font-bold text-gray-900 tabular-nums">৳{parcel.totalCost || parcel.price}</p>
                                            <p className="text-[11px] text-gray-400 tabular-nums">{parcel.parcelWeight || parcel.weight} kg</p>
                                        </div>
                                    </div>

                                    <div className="rounded-xl bg-gray-50 border border-gray-100 px-3 py-2 flex items-center justify-between text-xs">
                                        <span className="font-medium text-gray-800 truncate">{parcel.senderDistrict}</span>
                                        <span className="text-gray-400 px-2">→</span>
                                        <span className="font-medium text-gray-800 truncate">{parcel.receiverDistrict}</span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div className="min-w-0">
                                            <p className="text-gray-400">Sender</p>
                                            <p className="font-medium text-gray-800 truncate">{parcel.senderName}</p>
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-gray-400">Receiver</p>
                                            <p className="font-medium text-gray-800 truncate">{parcel.receiverName}</p>
                                            {parcel.receiverPhone && (
                                                <a href={`tel:${parcel.receiverPhone}`} className="text-[#03373D] hover:underline tabular-nums">
                                                    {parcel.receiverPhone}
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    <div className="pt-2.5 border-t border-gray-100 flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => { setSelectedParcel(parcel); setViewModal(true); }}
                                            className="flex-1 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                        >
                                            Details
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => { setSelectedParcel(parcel); setEditData({ parcelName: parcel.parcelName, weight: parcel.parcelWeight }); setEditModal(true); }}
                                            className="flex-1 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-[#03373D] hover:bg-gray-50 cursor-pointer"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => navigate('/dashboard/assign-parcels')}
                                            disabled={parcel.status === 'delivered' || !!parcel.assignedRider}
                                            className="flex-1 py-1.5 rounded-lg bg-[#03373D] text-xs font-medium text-white hover:bg-[#025a63] disabled:opacity-35 cursor-pointer"
                                        >
                                            Assign
                                        </button>
                                        {parcel.status?.toLowerCase() === 'delivered' &&
                                            parcel.paymentStatus?.toLowerCase() !== 'paid' &&
                                            parcel.riderCodStatus === 'collected' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleConfirmCodPayment(parcel._id)}
                                                    className="w-full py-1.5 rounded-lg bg-amber-500 text-xs font-semibold text-white hover:bg-amber-600 cursor-pointer"
                                                >
                                                    Confirm COD Payment
                                                </button>
                                            )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Desktop Default Table View */}
                    {viewMode === 'table' && (
                        <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-x-auto">
                            <table className="w-full text-left min-w-[980px]">
                                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                    <tr>
                                        <th className="py-3 pl-5 w-10">
                                            <input
                                                type="checkbox"
                                                onChange={handleSelectAll}
                                                checked={paginatedParcels.length > 0 && paginatedParcels.every((p) => selectedIds.includes(p._id))}
                                                className="w-4 h-4 rounded accent-[#03373D] cursor-pointer"
                                            />
                                        </th>
                                        <th className="py-3 px-4">Sender</th>
                                        <th className="py-3 px-4">Receiver</th>
                                        <th className="py-3 px-4">Route</th>
                                        <th className="py-3 px-4">Cost & Weight</th>
                                        <th className="py-3 px-4">Payment</th>
                                        <th className="py-3 px-4">Status</th>
                                        <th className="py-3 pr-5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 text-sm">
                                    {paginatedParcels.map((parcel) => (
                                        <tr
                                            key={parcel._id}
                                            className={`transition-colors ${selectedIds.includes(parcel._id) ? 'bg-[#03373D]/[0.03]' : 'hover:bg-gray-50'}`}
                                        >
                                            <td className="py-3.5 pl-5">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(parcel._id)}
                                                    onChange={() => handleSelectRow(parcel._id)}
                                                    className="w-4 h-4 rounded accent-[#03373D] cursor-pointer"
                                                />
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="font-semibold text-gray-900 truncate max-w-40">{parcel.senderName}</p>
                                                <p className="text-xs text-gray-400 truncate max-w-40">{parcel.email}</p>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="font-medium text-gray-900 truncate max-w-40">{parcel.receiverName}</p>
                                                <p className="text-xs text-gray-400 tabular-nums">{parcel.receiverPhone}</p>
                                            </td>
                                            <td className="py-3.5 px-4 text-xs font-medium text-gray-800 whitespace-nowrap">
                                                {parcel.senderDistrict} → {parcel.receiverDistrict}
                                            </td>
                                            <td className="py-3.5 px-4 tabular-nums">
                                                <p className="font-semibold text-gray-900">৳{parcel.totalCost || parcel.price}</p>
                                                <p className="text-xs text-gray-400">{parcel.parcelWeight || parcel.weight} kg</p>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getPaymentStatusColor(parcel.paymentStatus)}`}>
                                                    {parcel.paymentStatus || 'Unpaid'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusColor(parcel.status)}`}>
                                                    {parcel.status || 'Pending'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 pr-5 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => { setSelectedParcel(parcel); setViewModal(true); }}
                                                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                                    >
                                                        Details
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setSelectedParcel(parcel); setEditData({ parcelName: parcel.parcelName, weight: parcel.parcelWeight }); setEditModal(true); }}
                                                        className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-[#03373D] hover:bg-gray-50 cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate('/dashboard/assign-parcels')}
                                                        disabled={parcel.status === 'delivered' || !!parcel.assignedRider}
                                                        className="px-2.5 py-1.5 rounded-lg bg-[#03373D] text-xs font-medium text-white hover:bg-[#025a63] disabled:opacity-35 cursor-pointer"
                                                    >
                                                        Assign
                                                    </button>
                                                    {parcel.status?.toLowerCase() === 'delivered' &&
                                                        parcel.paymentStatus?.toLowerCase() !== 'paid' &&
                                                        parcel.riderCodStatus === 'collected' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleConfirmCodPayment(parcel._id)}
                                                                className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-xs font-semibold text-white hover:bg-amber-600 cursor-pointer"
                                                            >
                                                                COD
                                                            </button>
                                                        )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between px-4 py-3 bg-white border border-gray-200 rounded-xl">
                            <p className="text-xs text-gray-500 font-medium tabular-nums">Page {currentPage} of {totalPages}</p>
                            <div className="flex items-center gap-1">
                                {getPageNumbers().map((page) => (
                                    <button
                                        key={page}
                                        type="button"
                                        onClick={() => setCurrentPage(page)}
                                        className={`w-8 h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                                            page === currentPage ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:bg-gray-100'
                                        }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Bulk Assign Modal */}
            {bulkAssignModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl border border-gray-200">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-semibold text-gray-900">Bulk Rider Dispatch</h2>
                                <p className="text-xs text-gray-500">Assigning {selectedIds.length} parcels to one rider</p>
                            </div>
                            <button type="button" onClick={() => setBulkAssignModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <form onSubmit={handleBulkAssign} className="p-6 space-y-4">
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Select Rider</span>
                                <select
                                    value={selectedRider}
                                    onChange={(e) => setSelectedRider(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer"
                                >
                                    <option value="">Choose rider...</option>
                                    {riders.map((r) => (
                                        <option key={r._id} value={r.email}>{r.name || r.displayName}</option>
                                    ))}
                                </select>
                            </label>
                            <div className="flex gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setBulkAssignModal(false)}
                                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!selectedRider}
                                    className="flex-1 py-2.5 rounded-xl bg-[#03373D] text-xs font-semibold text-white hover:bg-[#025a63] disabled:opacity-50 cursor-pointer"
                                >
                                    Dispatch
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* View Parcel Modal */}
            {viewModal && selectedParcel && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-xl overflow-hidden shadow-xl border border-gray-200 flex flex-col max-h-[90vh]">
                        <div className="bg-[#03373D] px-6 py-4 text-white flex items-center justify-between gap-4">
                            <div className="min-w-0">
                                <h2 className="text-lg font-semibold truncate">{selectedParcel.parcelName || 'Parcel Details'}</h2>
                                <p className="text-xs text-white/70 font-mono truncate">ID: {selectedParcel._id}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setViewModal(false)}
                                className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center hover:bg-white/20 cursor-pointer shrink-0"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5 overflow-y-auto text-sm">
                            <div className="space-y-4">
                                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                                    <p className="text-xs text-emerald-700 font-medium">Delivery Charge</p>
                                    <p className="text-2xl font-bold text-[#03373D] tabular-nums mt-0.5">৳{selectedParcel.totalCost || selectedParcel.price}</p>
                                    <p className="text-xs text-emerald-700 capitalize mt-1">Payment: {selectedParcel.paymentStatus || 'Unpaid'}</p>
                                </div>
                                <div className="rounded-xl bg-gray-50 border border-gray-100 p-3.5 flex items-center justify-between text-xs">
                                    <div>
                                        <p className="text-gray-400">Origin</p>
                                        <p className="font-semibold text-gray-900">{selectedParcel.senderDistrict}</p>
                                    </div>
                                    <span className="text-gray-400">→</span>
                                    <div className="text-right">
                                        <p className="text-gray-400">Destination</p>
                                        <p className="font-semibold text-gray-900">{selectedParcel.receiverDistrict}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="rounded-xl bg-gray-50 border border-gray-100 p-4 space-y-3">
                                    <div>
                                        <p className="text-xs text-gray-400">Sender</p>
                                        <p className="font-medium text-gray-900">{selectedParcel.senderName}</p>
                                        <p className="text-xs text-gray-500">{selectedParcel.email}</p>
                                    </div>
                                    <div className="pt-2 border-t border-gray-200">
                                        <p className="text-xs text-gray-400">Receiver</p>
                                        <p className="font-medium text-gray-900">{selectedParcel.receiverName}</p>
                                        <p className="text-xs text-gray-500 tabular-nums">{selectedParcel.receiverPhone}</p>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between pt-1">
                                    <span className="text-xs text-gray-500">Status</span>
                                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusColor(selectedParcel.status)}`}>
                                        {selectedParcel.status || 'Pending'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {editModal && selectedParcel && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl border border-gray-200">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-gray-900">Edit Parcel</h2>
                            <button type="button" onClick={() => setEditModal(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <form onSubmit={handleUpdateParcel} className="p-6 space-y-4">
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Parcel Name</span>
                                <input
                                    type="text"
                                    value={editData.parcelName}
                                    onChange={(e) => setEditData({ ...editData, parcelName: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Weight (kg)</span>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={editData.weight}
                                    onChange={(e) => setEditData({ ...editData, weight: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25"
                                />
                            </label>
                            <p className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                                Delivery cost will recalculate automatically on save.
                            </p>
                            <div className="flex gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditModal(false)}
                                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-2.5 rounded-xl bg-[#03373D] text-xs font-semibold text-white hover:bg-[#025a63] cursor-pointer"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Parcels"
                activeCount={(filter !== 'all' ? 1 : 0) + (dateFilter !== 'all' ? 1 : 0)}
                onReset={() => { setFilter('all'); setDateFilter('all'); }}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Parcel Status</p>
                    <div className="grid grid-cols-2 gap-2">
                        {statusCards.map((c) => (
                            <button
                                key={c.key}
                                type="button"
                                onClick={() => setFilter(c.key)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    filter === c.key ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {c.label} ({c.count})
                            </button>
                        ))}
                    </div>
                </div>
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Time Range</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'today', label: 'Today' },
                            { id: '7days', label: 'Last 7 Days' },
                            { id: 'month', label: 'This Month' },
                        ].map((r) => (
                            <button
                                key={r.id}
                                type="button"
                                onClick={() => setDateFilter(r.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    dateFilter === r.id ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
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

export default AllParcels;
