import { useState } from 'react';
import { Link } from 'react-router-dom';
import RiderAccessGate from '@/features/dashboard/shared/RiderAccessGate';
import { RiderDashboardLoader } from '@/shared/ui';
import useRiderDashboardData from '@/features/dashboard/shared/useRiderDashboardData';
import { formatCurrency } from '@/features/dashboard/shared/riderUtils';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';

const RiderOverview = () => {
    const { stats, deliveryList, ongoingTasks, completedTasks, loading, error, refetch } = useRiderDashboardData();
    const axiosSecure = useAxiosSecure();
    const [actionLoading, setActionLoading] = useState(null);
    const [toast, setToast] = useState({ show: false, type: '', message: '' });

    const showToast = (type, message) => {
        setToast({ show: true, type, message });
        setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
    };

    const handleUpdateStatus = async (parcel, actionType) => {
        try {
            setActionLoading(parcel._id);
            let updates = {};
            if (actionType === 'accept') {
                updates = { status: 'accepted', riderDecision: 'accepted' };
            } else if (actionType === 'decline') {
                updates = { assignedRider: null, riderDecision: 'declined', status: 'pending' };
            } else if (actionType === 'pickedUp') {
                updates = { status: 'shipped' };
            } else if (actionType === 'delivered') {
                updates = { status: 'delivered', deliveredAt: new Date().toISOString() };
            }

            if (actionType === 'pickedUp' || actionType === 'delivered') {
                await axiosSecure.put(`/parcels/status/${parcel._id}`, { status: updates.status });
                if (updates.deliveredAt) {
                    await axiosSecure.put(`/parcels/${parcel._id}`, { deliveredAt: updates.deliveredAt });
                }
            } else {
                await axiosSecure.put(`/parcels/${parcel._id}`, updates);
            }

            showToast('success', 'Parcel status updated.');
            refetch();
        } catch (err) {
            console.error('Failed to update status', err);
            showToast('error', 'Failed to update parcel status.');
        } finally {
            setActionLoading(null);
        }
    };

    if (loading) {
        return (
            <RiderAccessGate>
                <RiderDashboardLoader />
            </RiderAccessGate>
        );
    }

    if (error) {
        return (
            <RiderAccessGate>
                <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-xl text-center text-sm font-medium">
                    {error}
                </div>
            </RiderAccessGate>
        );
    }

    const previewAssignments = deliveryList.slice(0, 3);
    const previewOngoing = ongoingTasks.slice(0, 3);
    const previewCompleted = completedTasks.slice(0, 4);

    return (
        <RiderAccessGate>
            <div className="space-y-6 pb-6">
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
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                    <div>
                        <h1 className="text-2xl font-semibold text-gray-900">Rider Overview</h1>
                        <p className="text-sm text-gray-500 mt-0.5">Active assignments, in-transit tasks, and earnings summary.</p>
                    </div>
                    <span className="text-xs font-medium text-gray-500 tabular-nums">
                        {stats.totalAssigned} assigned jobs
                    </span>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-[#03373D] rounded-xl p-4 sm:p-5 text-white">
                        <p className="text-xs font-medium text-white/75">Today&apos;s earnings</p>
                        <p className="text-2xl sm:text-3xl font-semibold tabular-nums mt-1">{formatCurrency(stats.todaysEarnings)}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
                        <p className="text-xs font-medium text-gray-500">Active tasks</p>
                        <p className="text-2xl sm:text-3xl font-semibold text-gray-900 tabular-nums mt-1">{stats.ongoingCount}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
                        <p className="text-xs font-medium text-gray-500">Total deliveries</p>
                        <p className="text-2xl sm:text-3xl font-semibold text-gray-900 tabular-nums mt-1">{stats.completedCount}</p>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
                        <p className="text-xs font-medium text-gray-500">Average rating</p>
                        <p className="text-2xl sm:text-3xl font-semibold text-gray-900 tabular-nums mt-1">{stats.averageRating}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                    {/* Left: Queues */}
                    <div className="xl:col-span-8 space-y-5">
                        {/* New Assignments */}
                        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            <div className="flex items-center justify-between px-5 py-3.5 bg-gray-50 border-b border-gray-200">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-sm font-semibold text-gray-900">New Assignments</h2>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold tabular-nums">
                                        {deliveryList.length}
                                    </span>
                                </div>
                                <Link to="/dashboard/delivery-list" className="text-xs font-medium text-[#03373D] hover:underline">
                                    View all
                                </Link>
                            </div>

                            {previewAssignments.length === 0 ? (
                                <div className="p-6 text-center text-sm text-gray-500">
                                    No new assignments waiting right now.
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {previewAssignments.map((parcel) => (
                                        <div key={parcel._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-semibold text-sm text-gray-900 tabular-nums">
                                                        {formatCurrency(parcel.riderReward)}
                                                    </span>
                                                    <span className="text-xs text-gray-400 font-mono">#{parcel._id.slice(-6)}</span>
                                                    <span className="px-2 py-0.5 rounded bg-gray-100 text-xs font-medium text-gray-600 tabular-nums">
                                                        {parcel.parcelWeight || 0} kg
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-600 truncate">
                                                    {parcel.senderDistrict} → {parcel.receiverDistrict}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    disabled={actionLoading === parcel._id}
                                                    onClick={() => handleUpdateStatus(parcel, 'accept')}
                                                    className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-[#03373D] text-white text-xs font-semibold hover:bg-[#025a63] transition-colors duration-150 disabled:opacity-60 cursor-pointer"
                                                >
                                                    {actionLoading === parcel._id ? 'Updating...' : 'Accept'}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={actionLoading === parcel._id}
                                                    onClick={() => handleUpdateStatus(parcel, 'decline')}
                                                    className="px-3.5 py-2 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 transition-colors duration-150 disabled:opacity-60 cursor-pointer"
                                                >
                                                    Decline
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Ongoing Tasks */}
                        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            <div className="flex items-center justify-between px-5 py-3.5 bg-gray-50 border-b border-gray-200">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-sm font-semibold text-gray-900">Ongoing Tasks</h2>
                                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold tabular-nums">
                                        {ongoingTasks.length}
                                    </span>
                                </div>
                                <Link to="/dashboard/ongoing-tasks" className="text-xs font-medium text-[#03373D] hover:underline">
                                    View all
                                </Link>
                            </div>

                            {previewOngoing.length === 0 ? (
                                <div className="p-6 text-center text-sm text-gray-500">
                                    No active deliveries right now.
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {previewOngoing.map((parcel) => {
                                        const isShipped = parcel.status?.toLowerCase() === 'shipped';
                                        return (
                                            <div key={parcel._id} className="p-4 space-y-3">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-semibold text-sm text-gray-900 tabular-nums">
                                                            {formatCurrency(parcel.riderReward)}
                                                        </span>
                                                        <span className="px-2 py-0.5 rounded bg-[#03373D]/10 text-[#03373D] text-xs font-medium capitalize">
                                                            {parcel.status?.replaceAll('_', ' ')}
                                                        </span>
                                                    </div>
                                                    <span className="text-xs text-gray-500 font-mono">#{parcel._id.slice(-6)}</span>
                                                </div>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 flex items-center justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-gray-500">Pickup · {parcel.senderDistrict}</p>
                                                            <p className="font-medium text-gray-900 truncate">{parcel.senderName}</p>
                                                        </div>
                                                        {parcel.senderPhone && (
                                                            <a href={`tel:${parcel.senderPhone}`} className="px-2.5 py-1 rounded bg-white border border-gray-200 text-xs font-medium text-[#03373D] hover:bg-gray-100 shrink-0">
                                                                Call
                                                            </a>
                                                        )}
                                                    </div>
                                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 flex items-center justify-between gap-2">
                                                        <div className="min-w-0">
                                                            <p className="text-gray-500">Drop-off · {parcel.receiverDistrict}</p>
                                                            <p className="font-medium text-gray-900 truncate">{parcel.receiverName}</p>
                                                        </div>
                                                        {parcel.receiverPhone && (
                                                            <a href={`tel:${parcel.receiverPhone}`} className="px-2.5 py-1 rounded bg-white border border-gray-200 text-xs font-medium text-[#03373D] hover:bg-gray-100 shrink-0">
                                                                Call
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex justify-end">
                                                    {!isShipped ? (
                                                        <button
                                                            type="button"
                                                            disabled={actionLoading === parcel._id}
                                                            onClick={() => handleUpdateStatus(parcel, 'pickedUp')}
                                                            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 transition-colors duration-150 disabled:opacity-60 cursor-pointer"
                                                        >
                                                            {actionLoading === parcel._id ? 'Updating...' : 'Mark Picked Up'}
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            disabled={actionLoading === parcel._id}
                                                            onClick={() => handleUpdateStatus(parcel, 'delivered')}
                                                            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-[#03373D] text-white text-xs font-semibold hover:bg-[#025a63] transition-colors duration-150 disabled:opacity-60 cursor-pointer"
                                                        >
                                                            {actionLoading === parcel._id ? 'Updating...' : 'Mark Delivered'}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>
                    </div>

                    {/* Right: Wallet & Recent Completions */}
                    <div className="xl:col-span-4 space-y-5">
                        <section className="bg-[#03373D] rounded-xl p-5 text-white">
                            <p className="text-xs font-medium text-white/75">Available balance</p>
                            <p className="text-3xl font-semibold tabular-nums mt-1">{formatCurrency(stats.currentBalance)}</p>
                            <Link
                                to="/dashboard/earnings"
                                className="mt-4 inline-flex items-center justify-center w-full py-2.5 rounded-lg bg-white text-[#03373D] text-xs font-semibold hover:bg-gray-100 transition-colors duration-150"
                            >
                                Withdraw Earnings
                            </Link>
                        </section>

                        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            <div className="flex items-center justify-between px-5 py-3.5 bg-gray-50 border-b border-gray-200">
                                <h2 className="text-sm font-semibold text-gray-900">Recent Deliveries</h2>
                                <Link to="/dashboard/completed" className="text-xs font-medium text-[#03373D] hover:underline">
                                    View all
                                </Link>
                            </div>
                            {previewCompleted.length === 0 ? (
                                <p className="p-5 text-xs text-gray-500 text-center">No completed deliveries yet.</p>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {previewCompleted.map((parcel) => (
                                        <div key={parcel._id} className="px-5 py-3 flex items-center justify-between gap-2 text-xs">
                                            <div className="min-w-0">
                                                <p className="font-medium text-gray-900 truncate">{parcel.parcelName || 'Delivery'}</p>
                                                <p className="text-gray-500 truncate">{parcel.receiverDistrict}</p>
                                            </div>
                                            <span className="font-semibold text-emerald-600 tabular-nums shrink-0">
                                                +{formatCurrency(parcel.riderReward)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </div>
        </RiderAccessGate>
    );
};

export default RiderOverview;
