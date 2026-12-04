import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import CountUp from 'react-countup';
import { AdminStatisticsLoader } from '@/shared/ui';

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

const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
        case 'delivered': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        case 'shipped':
        case 'out_for_delivery': return 'bg-sky-50 text-sky-700 border-sky-200';
        case 'pending': return 'bg-amber-50 text-amber-700 border-amber-200';
        case 'assigned':
        case 'accepted': return 'bg-violet-50 text-violet-700 border-violet-200';
        default: return 'bg-gray-50 text-gray-600 border-gray-200';
    }
};

const AdminStatistics = () => {
    const axiosSecure = useAxiosSecure();
    const [stats, setStats] = useState({
        totalParcels: 0,
        todayParcels: 0,
        activeRiders: 0,
        totalUsers: 0,
        totalEarnings: 0,
        deliveredCount: 0,
        pendingCount: 0,
        shippedCount: 0,
    });
    const [recentParcels, setRecentParcels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [selectedParcel, setSelectedParcel] = useState(null);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editData, setEditData] = useState({ weight: '', parcelName: '' });
    const [toast, setToast] = useState({ show: false, type: '', message: '' });

    const showToast = (type, message) => {
        setToast({ show: true, type, message });
        setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
    };

    const fetchStats = useCallback(async () => {
        try {
            const [parcelsRes, usersRes] = await Promise.all([
                axiosSecure.get('/all-parcels'),
                axiosSecure.get('/users'),
            ]);

            const parcels = parcelsRes.data;
            const users = usersRes.data;

            const today = new Date().toISOString().split('T')[0];
            const todayParcels = parcels.filter((p) => p.createdAt?.startsWith(today) || p.bookingDate?.startsWith(today));
            const delivered = parcels.filter((p) => p.status?.toLowerCase() === 'delivered');
            const pending = parcels.filter((p) => p.status?.toLowerCase() === 'pending');
            const shipped = parcels.filter((p) => p.status?.toLowerCase() === 'shipped');
            const activeRiders = users.filter((u) => u.role === 'rider' && u.status === 'active');

            const totalEarnings = parcels
                .filter((p) => p.paymentStatus === 'paid')
                .reduce((sum, p) => sum + (parseFloat(p.totalCost) || parseFloat(p.price) || 0), 0);

            setStats({
                totalParcels: parcels.length,
                todayParcels: todayParcels.length,
                activeRiders: activeRiders.length,
                totalUsers: users.length,
                totalEarnings,
                deliveredCount: delivered.length,
                pendingCount: pending.length,
                shippedCount: shipped.length,
            });

            const sorted = [...parcels].sort(
                (a, b) => new Date(b.createdAt || b.bookingDate || 0) - new Date(a.createdAt || a.bookingDate || 0)
            );
            setRecentParcels(sorted.slice(0, 5));
        } catch (err) {
            console.error('Failed to fetch admin stats:', err);
        } finally {
            setLoading(false);
        }
    }, [axiosSecure]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    const handleUpdateParcel = async (e) => {
        e.preventDefault();
        if (!selectedParcel) return;

        const weight = parseFloat(editData.weight);
        if (Number.isNaN(weight) || weight <= 0) {
            showToast('error', 'Please enter a valid weight.');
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
            setIsEditModalOpen(false);
            showToast('success', 'Parcel updated.');
            fetchStats();
        } catch (err) {
            console.error('Failed to update parcel:', err);
            showToast('error', 'Failed to update parcel.');
        }
    };

    const deliveryRate = stats.totalParcels > 0 ? Math.round((stats.deliveredCount / stats.totalParcels) * 100) : 0;

    if (loading) {
        return <AdminStatisticsLoader />;
    }

    return (
        <div className="space-y-6">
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
                    <h1 className="text-2xl font-semibold text-gray-900">Dashboard Overview</h1>
                    <p className="mt-0.5 text-sm text-gray-500">Platform volume, fleet status, and recent shipping activity.</p>
                </div>
                <Link
                    to="/dashboard/assign-parcels"
                    className="w-fit rounded-xl bg-[#03373D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#025a63] transition-colors duration-150"
                >
                    Dispatch Queue
                </Link>
            </div>

            {/* Primary KPI Cards (2-col compact on mobile) */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl bg-[#03373D] p-4 sm:p-5 text-white">
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                        <span className="text-xs font-medium text-white/75">Total Revenue</span>
                        <span className="text-[11px] font-medium bg-emerald-400 text-[#03373D] px-2 py-0.5 rounded-md">Paid</span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-semibold tabular-nums leading-tight">
                        ৳<CountUp end={stats.totalEarnings} separator="," duration={1.2} />
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                        <span className="text-xs font-medium text-gray-500">Parcels</span>
                        <span className="text-[11px] font-medium text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md tabular-nums">
                            +{stats.todayParcels}
                        </span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-semibold text-gray-900 tabular-nums leading-tight">
                        <CountUp end={stats.totalParcels} duration={1.2} />
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                        <span className="text-xs font-medium text-gray-500">Active Riders</span>
                        <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">Online</span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-semibold text-gray-900 tabular-nums leading-tight">
                        <CountUp end={stats.activeRiders} duration={1.2} />
                    </p>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-2 sm:mb-3">
                        <span className="text-xs font-medium text-gray-500">Delivery Rate</span>
                        <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">Rate</span>
                    </div>
                    <p className="text-2xl sm:text-3xl font-semibold text-gray-900 tabular-nums leading-tight">
                        <CountUp end={deliveryRate} duration={1.2} />%
                    </p>
                </div>
            </div>

            {/* Operational Quick Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Link to="/dashboard/manage-users" className="rounded-xl border border-gray-200 bg-white p-4 flex items-center justify-between gap-3 hover:border-[#03373D]/40 transition-colors">
                    <div>
                        <p className="text-xs font-medium text-gray-500">Registered Users</p>
                        <p className="mt-1 text-xl font-semibold text-gray-900 tabular-nums"><CountUp end={stats.totalUsers} duration={1.2} /></p>
                    </div>
                    <span className="h-9 w-9 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                    </span>
                </Link>

                <Link to="/dashboard/all-parcels" className="rounded-xl border border-gray-200 bg-white p-4 flex items-center justify-between gap-3 hover:border-[#03373D]/40 transition-colors">
                    <div>
                        <p className="text-xs font-medium text-gray-500">Pending Orders</p>
                        <p className="mt-1 text-xl font-semibold text-amber-600 tabular-nums"><CountUp end={stats.pendingCount} duration={1.2} /></p>
                    </div>
                    <span className="h-9 w-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </span>
                </Link>

                <Link to="/dashboard/all-parcels" className="rounded-xl border border-gray-200 bg-white p-4 flex items-center justify-between gap-3 hover:border-[#03373D]/40 transition-colors">
                    <div>
                        <p className="text-xs font-medium text-gray-500">In Transit</p>
                        <p className="mt-1 text-xl font-semibold text-sky-600 tabular-nums"><CountUp end={stats.shippedCount} duration={1.2} /></p>
                    </div>
                    <span className="h-9 w-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                    </span>
                </Link>

                <Link to="/dashboard/all-parcels" className="rounded-xl border border-gray-200 bg-white p-4 flex items-center justify-between gap-3 hover:border-[#03373D]/40 transition-colors">
                    <div>
                        <p className="text-xs font-medium text-gray-500">Delivered</p>
                        <p className="mt-1 text-xl font-semibold text-emerald-600 tabular-nums"><CountUp end={stats.deliveredCount} duration={1.2} /></p>
                    </div>
                    <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
                        </svg>
                    </span>
                </Link>
            </div>

            {/* Recent Shipping Activity */}
            <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold text-gray-900">Recent Shipping Activity</h2>
                        <p className="text-xs text-gray-500 mt-0.5">Latest 5 booked parcels across the platform</p>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                        <div className="hidden lg:inline-flex items-center bg-gray-50 border border-gray-200 rounded-xl p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode('table')}
                                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                                    viewMode === 'table' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Table
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('card')}
                                className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                                    viewMode === 'card' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Cards
                            </button>
                        </div>
                        <Link
                            to="/dashboard/all-parcels"
                            className="rounded-xl border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#03373D] hover:bg-gray-50 transition-colors"
                        >
                            View all
                        </Link>
                    </div>
                </div>

                {recentParcels.length === 0 ? (
                    <div className="p-10 text-center">
                        <p className="text-sm text-gray-500">Waiting for incoming parcels...</p>
                    </div>
                ) : (
                    <>
                        {/* Desktop Default Table View */}
                        {viewMode === 'table' && (
                            <div className="hidden lg:block overflow-x-auto">
                                <table className="w-full text-left min-w-[840px]">
                                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                        <tr>
                                            <th className="py-3 px-5">Parcel</th>
                                            <th className="py-3 px-4">Route</th>
                                            <th className="py-3 px-4">Cost & Weight</th>
                                            <th className="py-3 px-4">Payment</th>
                                            <th className="py-3 px-4">Rider</th>
                                            <th className="py-3 px-4">Status</th>
                                            <th className="py-3 px-5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 text-sm">
                                        {recentParcels.map((parcel) => (
                                            <tr key={parcel._id} className="hover:bg-gray-50 transition-colors">
                                                <td className="py-3.5 px-5">
                                                    <p className="font-semibold text-gray-900 truncate max-w-44">{parcel.parcelName || parcel.name || 'Unnamed'}</p>
                                                    <p className="text-xs text-gray-400 font-mono">#{parcel._id.slice(-6)}</p>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <p className="text-xs font-medium text-gray-800">{parcel.senderDistrict} → {parcel.receiverDistrict}</p>
                                                    <p className="text-xs text-gray-400 truncate max-w-44">{parcel.senderName} → {parcel.receiverName}</p>
                                                </td>
                                                <td className="py-3.5 px-4 tabular-nums">
                                                    <p className="font-semibold text-gray-900">৳{parcel.totalCost || parcel.price || 0}</p>
                                                    <p className="text-xs text-gray-400">{parcel.parcelWeight || parcel.weight || 0} kg</p>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                                                        parcel.paymentStatus === 'paid'
                                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                            : 'bg-amber-50 text-amber-700 border-amber-200'
                                                    }`}>
                                                        {parcel.paymentStatus || 'Unpaid'}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs">
                                                    {parcel.assignedRider ? (
                                                        <span className="font-medium text-gray-800 truncate block max-w-32">
                                                            {parcel.assignedRiderName || parcel.assignedRider}
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-400">Unassigned</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadge(parcel.status)}`}>
                                                        {parcel.status || 'Pending'}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => { setSelectedParcel(parcel); setIsDetailModalOpen(true); }}
                                                            className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                                        >
                                                            Details
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedParcel(parcel);
                                                                setEditData({
                                                                    parcelName: parcel.parcelName || parcel.name || '',
                                                                    weight: parcel.parcelWeight || parcel.weight || '',
                                                                });
                                                                setIsEditModalOpen(true);
                                                            }}
                                                            className="px-2.5 py-1.5 rounded-lg bg-[#03373D] text-xs font-medium text-white hover:bg-[#025a63] cursor-pointer"
                                                        >
                                                            Edit
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Mobile/Tablet Always Card View; Desktop Card Toggle */}
                        <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 gap-4 p-4`}>
                            {recentParcels.map((parcel) => (
                                <div key={parcel._id} className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="text-xs font-mono text-gray-400">#{parcel._id.slice(-6)}</span>
                                                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${getStatusBadge(parcel.status)}`}>
                                                    {parcel.status || 'Pending'}
                                                </span>
                                            </div>
                                            <p className="mt-1 font-semibold text-gray-900 truncate">{parcel.parcelName || parcel.name || 'Unnamed'}</p>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <p className="text-sm font-bold text-gray-900 tabular-nums">৳{parcel.totalCost || parcel.price || 0}</p>
                                            <p className="text-[11px] text-gray-400 tabular-nums">{parcel.parcelWeight || parcel.weight || 0} kg</p>
                                        </div>
                                    </div>

                                    <div className="rounded-lg bg-gray-50 px-3 py-2 flex items-center justify-between text-xs">
                                        <span className="font-medium text-gray-800 truncate">{parcel.senderDistrict}</span>
                                        <span className="text-gray-400 px-2">→</span>
                                        <span className="font-medium text-gray-800 truncate">{parcel.receiverDistrict}</span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                                        <span className="truncate">Rider: {parcel.assignedRiderName || parcel.assignedRider || 'Unassigned'}</span>
                                        <span className={`capitalize font-medium ${parcel.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                            {parcel.paymentStatus || 'Unpaid'}
                                        </span>
                                    </div>

                                    <div className="pt-2 border-t border-gray-100 flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => { setSelectedParcel(parcel); setIsDetailModalOpen(true); }}
                                            className="flex-1 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                        >
                                            Details
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedParcel(parcel);
                                                setEditData({
                                                    parcelName: parcel.parcelName || parcel.name || '',
                                                    weight: parcel.parcelWeight || parcel.weight || '',
                                                });
                                                setIsEditModalOpen(true);
                                            }}
                                            className="flex-1 py-1.5 rounded-lg bg-[#03373D] text-xs font-medium text-white hover:bg-[#025a63] cursor-pointer"
                                        >
                                            Edit
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>

            {/* Detail Modal */}
            {isDetailModalOpen && selectedParcel && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-xl overflow-hidden shadow-xl border border-gray-200 flex flex-col max-h-[90vh]">
                        <div className="bg-[#03373D] px-6 py-4 text-white flex items-center justify-between gap-4">
                            <div className="min-w-0">
                                <h2 className="text-lg font-semibold truncate">Parcel Details</h2>
                                <p className="text-xs text-white/70 font-mono truncate">ID: {selectedParcel._id}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsDetailModalOpen(false)}
                                className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center hover:bg-white/20 cursor-pointer shrink-0"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5 overflow-y-auto text-sm">
                            <div className="space-y-4">
                                <div>
                                    <p className="text-xs text-gray-400">Parcel Contents</p>
                                    <p className="font-semibold text-gray-900 mt-0.5">{selectedParcel.parcelName || selectedParcel.name}</p>
                                    <p className="text-xs text-gray-500 capitalize">{selectedParcel.parcelType}</p>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="rounded-xl bg-gray-50 p-3 border border-gray-100">
                                        <p className="text-xs text-gray-400">Weight</p>
                                        <p className="font-semibold text-gray-900 tabular-nums">{selectedParcel.parcelWeight || selectedParcel.weight} kg</p>
                                    </div>
                                    <div className="rounded-xl bg-gray-50 p-3 border border-gray-100">
                                        <p className="text-xs text-gray-400">Cost</p>
                                        <p className="font-semibold text-[#03373D] tabular-nums">৳{selectedParcel.totalCost || selectedParcel.price}</p>
                                    </div>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-3.5 border border-gray-100 flex items-center justify-between text-xs">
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
                                <div className="rounded-xl bg-gray-50 p-3.5 border border-gray-100 space-y-3">
                                    <div>
                                        <p className="text-xs text-gray-400">Sender</p>
                                        <p className="font-medium text-gray-900">{selectedParcel.senderName}</p>
                                        <p className="text-xs text-gray-500 tabular-nums">{selectedParcel.senderPhone}</p>
                                    </div>
                                    <div className="pt-2 border-t border-gray-200">
                                        <p className="text-xs text-gray-400">Receiver</p>
                                        <p className="font-medium text-gray-900">{selectedParcel.receiverName}</p>
                                        <p className="text-xs text-gray-500 tabular-nums">{selectedParcel.receiverPhone}</p>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between pt-2">
                                    <span className="text-xs text-gray-500">Status</span>
                                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadge(selectedParcel.status)}`}>
                                        {selectedParcel.status || 'Pending'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {isEditModalOpen && selectedParcel && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-xl border border-gray-200 flex flex-col max-h-[90vh]">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-gray-900">Edit Parcel</h2>
                            <button type="button" onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <form onSubmit={handleUpdateParcel} className="p-6 space-y-4 overflow-y-auto">
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Parcel Name</span>
                                <input
                                    type="text"
                                    value={editData.parcelName}
                                    onChange={(e) => setEditData({ ...editData, parcelName: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Weight (kg)</span>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={editData.weight}
                                    onChange={(e) => setEditData({ ...editData, weight: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                                />
                            </label>
                            <p className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-lg border border-amber-200">
                                Delivery cost will be recalculated automatically from weight.
                            </p>
                            <div className="pt-2 flex gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setIsEditModalOpen(false)}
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
        </div>
    );
};

export default AdminStatistics;
