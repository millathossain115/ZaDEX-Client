import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '@/shared/hooks/useAuth';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import ParcelStats from './components/ParcelStats';
import ParcelRow from './components/ParcelRow';
import EditParcelModal from './components/EditParcelModal';
import DeleteParcelModal from './components/DeleteParcelModal';
import { MyParcelsLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const MyParcels = () => {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth();
    const [parcels, setParcels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);

    // Edit modal state
    const [editModal, setEditModal] = useState(false);
    const [editParcel, setEditParcel] = useState(null);

    // Delete modal state
    const [deleteModal, setDeleteModal] = useState(false);
    const [deleteParcel, setDeleteParcel] = useState(null);

    // Dropdown state
    const [openMenuId, setOpenMenuId] = useState(null);

    // Toast
    const [toast, setToast] = useState({ show: false, type: '', message: '' });

    useEffect(() => {
        const handleClickOutside = () => setOpenMenuId(null);
        if (openMenuId) {
            window.addEventListener('click', handleClickOutside);
        }
        return () => window.removeEventListener('click', handleClickOutside);
    }, [openMenuId]);

    useEffect(() => {
        if (user?.email) {
            axiosSecure.get(`/parcels?email=${user.email}`)
                .then(res => {
                    const sorted = [...res.data].sort((a, b) => {
                        const timeA = a.bookedAt ? new Date(a.bookedAt).getTime() : (a._id ? parseInt(a._id.substring(0, 8), 16) * 1000 : 0);
                        const timeB = b.bookedAt ? new Date(b.bookedAt).getTime() : (b._id ? parseInt(b._id.substring(0, 8), 16) * 1000 : 0);
                        return timeB - timeA;
                    });
                    setParcels(sorted);
                    setLoading(false);
                })
                .catch(err => {
                    console.error('[MyParcels] Failed to fetch parcels:', err);
                    setLoading(false);
                });
        }
    }, [user, axiosSecure]);

    useEffect(() => {
        if (toast.show) {
            const timer = setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
            return () => clearTimeout(timer);
        }
    }, [toast.show]);

    const showToast = (type, message) => {
        setToast({ show: true, type, message });
    };

    const openEditModal = (parcel) => {
        setEditParcel(parcel);
        setEditModal(true);
        setOpenMenuId(null);
    };

    const openDeleteModal = (parcel) => {
        setDeleteParcel(parcel);
        setDeleteModal(true);
        setOpenMenuId(null);
    };

    const handleUpdateSuccess = (updatedParcel) => {
        setParcels(prev => prev.map(p => p._id === updatedParcel._id ? updatedParcel : p));
    };

    const handleDeleteSuccess = (deletedParcelId) => {
        setParcels(prev => prev.filter(p => p._id !== deletedParcelId));
    };

    const q = searchQuery.trim().toLowerCase();
    const displayedParcels = parcels.filter(parcel => {
        const matchesStatus = filterStatus === 'all' || parcel.status?.toLowerCase() === filterStatus;
        if (!matchesStatus) return false;
        if (!q) return true;
        return [
            parcel.parcelName,
            parcel.name,
            parcel.receiverName,
            parcel.receiverPhone,
            parcel.senderDistrict,
            parcel.receiverDistrict,
            parcel._id,
            parcel.trackingId,
        ].some(v => String(v || '').toLowerCase().includes(q));
    });

    if (loading) {
        return <MyParcelsLoader />;
    }

    return (
        <div>
            {/* Toast Notification */}
            {toast.show && (
                <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border ${
                    toast.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                    <p className="text-sm font-medium">{toast.message}</p>
                </div>
            )}

            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-900">My Parcels</h1>
                    <p className="text-sm text-gray-500 mt-0.5">Track and manage your parcel bookings</p>
                </div>
                <Link
                    to="/dashboard/add-parcel"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#03373D] text-white font-semibold text-sm rounded-xl hover:bg-[#025a63] transition-colors duration-150"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add New Parcel
                </Link>
            </div>

            {/* Stats Cards */}
            <ParcelStats parcels={parcels} activeFilter={filterStatus} onFilterChange={setFilterStatus} />

            {/* Toolbar: Search + Mobile Filter Popup + Desktop Card/Table Toggle */}
            {parcels.length > 0 && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-4 sm:mb-5">
                    <div className="flex items-center gap-2 flex-1 max-w-md">
                        <div className="relative flex-1">
                            <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by parcel, receiver, district, or ID"
                                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D] transition-colors duration-150"
                            />
                        </div>
                        <FilterTriggerButton
                            onClick={() => setFilterOpen(true)}
                            activeCount={filterStatus !== 'all' ? 1 : 0}
                        />
                    </div>

                    {/* Desktop-only view toggle (mobile always uses card view) */}
                    <div className="hidden lg:inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-end">
                        <button
                            type="button"
                            onClick={() => setViewMode('table')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                viewMode === 'table'
                                    ? 'bg-[#03373D] text-white'
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                            Table
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('card')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer ${
                                viewMode === 'card'
                                    ? 'bg-[#03373D] text-white'
                                    : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                            Cards
                        </button>
                    </div>
                </div>
            )}

            {/* Parcels List */}
            {parcels.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">No Parcels Yet</h3>
                    <p className="text-gray-500 text-sm mb-4">You haven&apos;t booked any parcels yet.</p>
                    <Link to="/dashboard/add-parcel" className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#03373D] text-white font-semibold text-sm rounded-xl hover:bg-[#025a63] transition-colors duration-150">
                        Book Your First Parcel
                    </Link>
                </div>
            ) : displayedParcels.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">No matching parcels</h3>
                    <p className="text-gray-500 text-sm mb-4">Try clearing your search or status filter.</p>
                    <button
                        type="button"
                        onClick={() => {
                            setFilterStatus('all');
                            setSearchQuery('');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 font-medium text-sm rounded-xl hover:bg-gray-200 transition-colors duration-150 cursor-pointer"
                    >
                        Reset filters
                    </button>
                </div>
            ) : (
                <>
                    {/* Mobile & Tablet: Always Card View; Desktop: Card View when selected */}
                    <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4`}>
                        {displayedParcels.map((parcel, index) => (
                            <ParcelRow
                                key={parcel._id || index}
                                parcel={parcel}
                                index={index}
                                variant="card"
                                isOpen={openMenuId === parcel._id}
                                onToggle={() => setOpenMenuId(openMenuId === parcel._id ? null : parcel._id)}
                                openEditModal={openEditModal}
                                openDeleteModal={openDeleteModal}
                            />
                        ))}
                    </div>

                    {/* Desktop Table View */}
                    {viewMode === 'table' && (
                        <div className="hidden lg:block bg-white rounded-xl border border-gray-200">
                            <div className="grid grid-cols-8 gap-5 px-6 py-3.5 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500 rounded-t-xl">
                                <div className="col-span-1">Parcel</div>
                                <div>Route</div>
                                <div>Receiver</div>
                                <div>Cost &amp; Weight</div>
                                <div>Status</div>
                                <div>Payment</div>
                                <div>Pickup</div>
                                <div className="text-right">Actions</div>
                            </div>

                            {displayedParcels.map((parcel, index) => (
                                <ParcelRow
                                    key={parcel._id || index}
                                    parcel={parcel}
                                    index={index}
                                    variant="table"
                                    isOpen={openMenuId === parcel._id}
                                    onToggle={() => setOpenMenuId(openMenuId === parcel._id ? null : parcel._id)}
                                    openEditModal={openEditModal}
                                    openDeleteModal={openDeleteModal}
                                />
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Modals */}
            {editModal && (
                <EditParcelModal
                    parcel={editParcel}
                    onClose={() => setEditModal(false)}
                    onUpdate={handleUpdateSuccess}
                    showToast={showToast}
                />
            )}

            {deleteModal && (
                <DeleteParcelModal
                    parcel={deleteParcel}
                    onClose={() => setDeleteModal(false)}
                    onDelete={handleDeleteSuccess}
                    showToast={showToast}
                />
            )}

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Parcels"
                activeCount={filterStatus !== 'all' ? 1 : 0}
                onReset={() => setFilterStatus('all')}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Parcel Status</p>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { id: 'all', label: 'All Parcels' },
                            { id: 'pending', label: 'Pending' },
                            { id: 'shipped', label: 'Shipped' },
                            { id: 'delivered', label: 'Delivered' },
                        ].map((s) => (
                            <button
                                key={s.id}
                                type="button"
                                onClick={() => setFilterStatus(s.id)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    filterStatus === s.id
                                        ? 'bg-[#03373D] text-white border-[#03373D]'
                                        : 'bg-white text-gray-700 border-gray-200'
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

export default MyParcels;
