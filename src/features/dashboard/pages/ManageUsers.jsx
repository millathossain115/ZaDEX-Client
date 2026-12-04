import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import useAuth from '@/shared/hooks/useAuth';
import { ManageUsersLoader } from '@/shared/ui';
import MobileFilterSheet, { FilterTriggerButton } from '@/shared/components/MobileFilterSheet';

const ManageUsers = () => {
    const axiosSecure = useAxiosSecure();
    const { user: currentUser } = useAuth();

    const [activeTab, setActiveTab] = useState('all');
    const [search, setSearch] = useState('');
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [filterOpen, setFilterOpen] = useState(false);

    const [toast, setToast] = useState({ show: false, type: '', message: '' });
    const showToast = (type, message) => {
        setToast({ show: true, type, message });
        setTimeout(() => setToast({ show: false, type: '', message: '' }), 3000);
    };

    const [editModal, setEditModal] = useState({ show: false, user: null });
    const [deleteModal, setDeleteModal] = useState({ show: false, user: null });
    const [disableModal, setDisableModal] = useState({ show: false, user: null });
    const [editForm, setEditForm] = useState({ name: '', email: '', role: '' });
    const [isProcessing, setIsProcessing] = useState(false);

    const [openMenuId, setOpenMenuId] = useState(null);
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const { data: users = [], refetch, isLoading, isError } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axiosSecure.get('/users');
            return res.data;
        },
    });

    const { data: parcels = [] } = useQuery({
        queryKey: ['all-parcels-stats'],
        queryFn: async () => {
            const res = await axiosSecure.get('/all-parcels');
            return res.data;
        },
    });

    const getUserParcelStats = (userEmail) => {
        const userParcels = parcels.filter((p) => p.email === userEmail);
        const delivered = userParcels.filter((p) => p.status?.toLowerCase() === 'delivered');
        return { total: userParcels.length, delivered: delivered.length };
    };

    const getRiderDeliveryStats = (riderEmail) => {
        const assigned = parcels.filter((p) => p.assignedRider === riderEmail);
        const delivered = assigned.filter((p) => p.status?.toLowerCase() === 'delivered');
        return { total: assigned.length, delivered: delivered.length };
    };

    const getUserDistrict = (userEmail, role) => {
        if (role === 'admin') return 'Headquarters';
        if (role === 'rider') {
            const riderParcels = parcels.filter((p) => p.assignedRider === userEmail);
            if (riderParcels.length > 0) return riderParcels[0].senderDistrict || riderParcels[0].receiverDistrict;
        } else {
            const userParcels = parcels.filter((p) => p.email === userEmail);
            if (userParcels.length > 0) return userParcels[0].senderDistrict;
        }
        return null;
    };

    const isSelf = (user) => user.email === currentUser?.email;

    const handleRoleChange = (user, newRole) => {
        if (isSelf(user) || newRole === user.role) return;

        const endpoint = newRole === 'admin'
            ? `/users/make-admin/${user._id}`
            : newRole === 'rider'
                ? `/users/make-rider/${user._id}`
                : `/users/make-user/${user._id}`;

        axiosSecure.patch(endpoint)
            .then((res) => {
                if (res.data.modifiedCount > 0) {
                    showToast('success', `${user.name} is now a ${newRole}.`);
                    refetch();
                }
            })
            .catch(() => showToast('error', 'Failed to change role.'));
    };

    const handleDisableConfirm = () => {
        const user = disableModal.user;
        if (!user) return;
        setIsProcessing(true);
        const newDisabled = !user.disabled;
        axiosSecure.patch(`/users/disable/${user._id}`, { disabled: newDisabled })
            .then((res) => {
                if (res.data.modifiedCount > 0) {
                    showToast('success', `${user.name} has been ${newDisabled ? 'disabled' : 'enabled'}.`);
                    setDisableModal({ show: false, user: null });
                    refetch();
                }
            })
            .catch(() => showToast('error', 'Action failed. Try again.'))
            .finally(() => setIsProcessing(false));
    };

    const openEdit = (user) => {
        setEditForm({ name: user.name || '', email: user.email || '', role: user.role || 'user' });
        setEditModal({ show: true, user });
        setOpenMenuId(null);
    };

    const handleSaveEdit = async () => {
        setIsProcessing(true);
        try {
            const res = await axiosSecure.put(`/users/${editModal.user._id}`, editForm);
            if (res.data.modifiedCount > 0) {
                showToast('success', `${editForm.name}'s profile updated.`);
                setEditModal({ show: false, user: null });
                refetch();
            } else {
                showToast('success', 'No changes detected.');
                setEditModal({ show: false, user: null });
            }
        } catch {
            showToast('error', 'Failed to update user.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDelete = async () => {
        setIsProcessing(true);
        try {
            const res = await axiosSecure.delete(`/users/${deleteModal.user._id}`);
            if (res.data.deletedCount > 0) {
                showToast('success', `${deleteModal.user.name} removed.`);
                setDeleteModal({ show: false, user: null });
                refetch();
            }
        } catch {
            showToast('error', 'Failed to delete user.');
        } finally {
            setIsProcessing(false);
        }
    };

    const normalizedSearch = search.trim().toLowerCase();
    const filteredUsers = users.filter((u) => {
        if (activeTab === 'user' && (u.role || 'user') !== 'user') return false;
        if (activeTab === 'rider' && u.role !== 'rider') return false;
        if (activeTab === 'admin' && u.role !== 'admin') return false;
        if (activeTab === 'blocked' && !u.disabled) return false;

        if (normalizedSearch) {
            return [u.name, u.email, u.phone]
                .some((val) => String(val || '').toLowerCase().includes(normalizedSearch));
        }
        return true;
    });

    const tabs = [
        { key: 'all', label: 'All', count: users.length },
        { key: 'user', label: 'Users', count: users.filter((u) => (u.role || 'user') === 'user').length },
        { key: 'rider', label: 'Riders', count: users.filter((u) => u.role === 'rider').length },
        { key: 'admin', label: 'Admins', count: users.filter((u) => u.role === 'admin').length },
        { key: 'blocked', label: 'Blocked', count: users.filter((u) => u.disabled).length },
    ];

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    if (isLoading) return <ManageUsersLoader />;

    if (isError) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
                <p className="font-medium">Failed to load users.</p>
                <button type="button" onClick={() => refetch()} className="mt-4 px-5 py-2 bg-red-600 text-white rounded-xl text-xs font-semibold cursor-pointer">
                    Retry
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-5 relative">
            {toast.show && (
                <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
                    toast.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                    {toast.message}
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-900">Manage Users</h1>
                    <p className="mt-0.5 text-sm text-gray-500">Edit profiles, change roles, or disable accounts.</p>
                </div>
                <div className="w-fit rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 tabular-nums">
                    {filteredUsers.length} of {users.length} shown
                </div>
            </div>

            {/* Toolbar: Desktop Tabs + Search + Mobile Filter Popup + Desktop Table/Card Toggle */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-col md:flex-row gap-3 flex-1">
                    <div className="hidden lg:inline-flex flex-wrap items-center bg-white border border-gray-200 rounded-xl p-1 self-start">
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                    activeTab === tab.key ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                {tab.label} ({tab.count})
                            </button>
                        ))}
                    </div>

                    <div className="flex items-center gap-2 flex-1 max-w-md">
                        <div className="relative flex-1">
                            <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search by name, email, or phone"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
                            />
                        </div>
                        <FilterTriggerButton
                            onClick={() => setFilterOpen(true)}
                            activeCount={activeTab !== 'all' ? 1 : 0}
                        />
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

            {filteredUsers.length === 0 ? (
                <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                    <p className="text-sm font-medium text-gray-700">No users match your filters</p>
                </div>
            ) : (
                <>
                    {/* Mobile & Tablet: Always Card View; Desktop: Card View when toggled */}
                    <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 gap-3`}>
                        {filteredUsers.map((user) => {
                            const isAdmin = user.role === 'admin';
                            const stats = user.role === 'rider'
                                ? getRiderDeliveryStats(user.email)
                                : getUserParcelStats(user.email);
                            const district = getUserDistrict(user.email, user.role);
                            const self = isSelf(user);

                            return (
                                <div key={user._id} className={`rounded-xl border border-gray-200 bg-white p-4 space-y-3 ${user.disabled ? 'opacity-65' : ''}`}>
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-full bg-gray-100 text-[#03373D] flex items-center justify-center font-semibold text-sm shrink-0">
                                                {user.name?.charAt(0)?.toUpperCase() || '?'}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                                                    {self && <span className="text-[10px] font-medium bg-[#03373D] text-white px-1.5 py-0.5 rounded">You</span>}
                                                </div>
                                                <p className="text-xs text-gray-400 truncate">{user.email}</p>
                                            </div>
                                        </div>
                                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium shrink-0 ${
                                            user.disabled ? 'text-red-600' : 'text-emerald-700'
                                        }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${user.disabled ? 'bg-red-500' : 'bg-emerald-500'}`} />
                                            {user.disabled ? 'Blocked' : 'Active'}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                                        <span>{user.phone || 'No phone'}</span>
                                        <span className="text-gray-300">·</span>
                                        <span>{isAdmin ? 'System' : (district || 'No district')}</span>
                                        {!isAdmin && (
                                            <>
                                                <span className="text-gray-300">·</span>
                                                <span className="tabular-nums">{stats.total} parcels ({stats.delivered} done)</span>
                                            </>
                                        )}
                                    </div>

                                    <div className="pt-2.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                                        <select
                                            value={user.role || 'user'}
                                            onChange={(e) => handleRoleChange(user, e.target.value)}
                                            disabled={self}
                                            className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                                                self ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed' : 'bg-white text-gray-700 border-gray-200'
                                            }`}
                                        >
                                            <option value="user">User</option>
                                            <option value="rider">Rider</option>
                                            <option value="admin">Admin</option>
                                        </select>
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => openEdit(user)}
                                                className="px-2.5 py-1 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            {!self && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setDisableModal({ show: true, user }); setOpenMenuId(null); }}
                                                        className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                                                            user.disabled ? 'text-emerald-700 hover:bg-emerald-50' : 'text-amber-700 hover:bg-amber-50'
                                                        }`}
                                                    >
                                                        {user.disabled ? 'Enable' : 'Disable'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setDeleteModal({ show: true, user }); setOpenMenuId(null); }}
                                                        className="px-2.5 py-1 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                                                    >
                                                        Delete
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Desktop Default Table View */}
                    {viewMode === 'table' && (
                        <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-x-auto">
                            <table className="w-full text-left min-w-[960px]">
                                <thead className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                    <tr>
                                        <th className="py-3 pl-5">User</th>
                                        <th className="py-3 px-4">Phone</th>
                                        <th className="py-3 px-4">Joined</th>
                                        <th className="py-3 px-4">District</th>
                                        <th className="py-3 px-4">Parcels</th>
                                        <th className="py-3 px-4">Role</th>
                                        <th className="py-3 px-4">Status</th>
                                        <th className="py-3 pr-5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 text-sm">
                                    {filteredUsers.map((user, index) => {
                                        const isAdmin = user.role === 'admin';
                                        const stats = user.role === 'rider'
                                            ? getRiderDeliveryStats(user.email)
                                            : getUserParcelStats(user.email);
                                        const district = getUserDistrict(user.email, user.role);
                                        const self = isSelf(user);
                                        const isLastItem = index >= filteredUsers.length - 2 && filteredUsers.length > 3;

                                        return (
                                            <tr key={user._id} className={`transition-colors ${user.disabled ? 'bg-gray-50/70 opacity-65' : 'hover:bg-gray-50'}`}>
                                                <td className="py-3.5 pl-5">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-xs shrink-0 ${
                                                            user.role === 'admin' ? 'bg-violet-600' : user.role === 'rider' ? 'bg-emerald-600' : 'bg-[#03373D]'
                                                        }`}>
                                                            {user.name?.charAt(0)?.toUpperCase() || '?'}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5">
                                                                <p className="font-semibold text-gray-900 truncate max-w-44">{user.name}</p>
                                                                {self && <span className="text-[10px] font-medium bg-[#03373D] text-white px-1.5 py-0.5 rounded">You</span>}
                                                            </div>
                                                            <p className="text-xs text-gray-400 truncate max-w-44">{user.email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs text-gray-600 tabular-nums">{user.phone || '—'}</td>
                                                <td className="py-3.5 px-4 text-xs text-gray-600 tabular-nums">{formatDate(user.registrationDate)}</td>
                                                <td className="py-3.5 px-4 text-xs text-gray-700">{isAdmin ? 'System' : (district || '—')}</td>
                                                <td className="py-3.5 px-4 text-xs tabular-nums">
                                                    {!isAdmin ? (
                                                        <div>
                                                            <span className="font-semibold text-gray-900">{stats.total}</span>
                                                            <span className="text-emerald-600 ml-1">({stats.delivered} done)</span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-gray-400">—</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <select
                                                        value={user.role || 'user'}
                                                        onChange={(e) => handleRoleChange(user, e.target.value)}
                                                        disabled={self}
                                                        className={`px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                                                            self ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed' : 'bg-white text-gray-700 border-gray-200'
                                                        }`}
                                                    >
                                                        <option value="user">User</option>
                                                        <option value="rider">Rider</option>
                                                        <option value="admin">Admin</option>
                                                    </select>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                                        user.disabled ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                    }`}>
                                                        {user.disabled ? 'Blocked' : 'Active'}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 pr-5 text-right">
                                                    <div className="inline-block relative" ref={openMenuId === user._id ? menuRef : null}>
                                                        <button
                                                            type="button"
                                                            onClick={() => setOpenMenuId(openMenuId === user._id ? null : user._id)}
                                                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 cursor-pointer"
                                                        >
                                                            <svg className="w-4 h-4 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                                                                <circle cx="12" cy="5" r="1.5" />
                                                                <circle cx="12" cy="12" r="1.5" />
                                                                <circle cx="12" cy="19" r="1.5" />
                                                            </svg>
                                                        </button>

                                                        {openMenuId === user._id && (
                                                            <div className={`absolute ${isLastItem ? 'bottom-10' : 'top-10'} right-0 w-44 bg-white border border-gray-200 rounded-xl shadow-lg z-30 py-1.5 text-left`}>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openEdit(user)}
                                                                    className="w-full px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer text-left"
                                                                >
                                                                    Edit Profile
                                                                </button>
                                                                {!self && (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => { setDisableModal({ show: true, user }); setOpenMenuId(null); }}
                                                                            className={`w-full px-3.5 py-2 text-xs font-medium cursor-pointer text-left ${
                                                                                user.disabled ? 'text-emerald-600 hover:bg-emerald-50' : 'text-amber-600 hover:bg-amber-50'
                                                                            }`}
                                                                        >
                                                                            {user.disabled ? 'Enable User' : 'Disable User'}
                                                                        </button>
                                                                        <div className="border-t border-gray-100 my-1" />
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => { setDeleteModal({ show: true, user }); setOpenMenuId(null); }}
                                                                            className="w-full px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer text-left"
                                                                        >
                                                                            Delete User
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </>
            )}

            {/* Edit Modal */}
            {editModal.show && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900">Edit User</h3>
                                <p className="text-xs text-gray-400">{editModal.user?.email}</p>
                            </div>
                            <button type="button" onClick={() => setEditModal({ show: false, user: null })} className="text-gray-400 hover:text-gray-600 cursor-pointer">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Name</span>
                                <input
                                    type="text"
                                    value={editForm.name}
                                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Email</span>
                                <input
                                    type="email"
                                    value={editForm.email}
                                    onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25"
                                />
                            </label>
                            <label className="block">
                                <span className="mb-1.5 block text-xs font-medium text-gray-600">Role</span>
                                <select
                                    value={editForm.role}
                                    onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))}
                                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 cursor-pointer"
                                >
                                    <option value="user">User</option>
                                    <option value="rider">Rider</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </label>
                        </div>
                        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setEditModal({ show: false, user: null })}
                                disabled={isProcessing}
                                className="px-4 py-2 text-xs font-medium text-gray-700 border border-gray-200 bg-white rounded-xl hover:bg-gray-50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveEdit}
                                disabled={isProcessing}
                                className="px-5 py-2 text-xs font-semibold text-white bg-[#03373D] hover:bg-[#025a63] rounded-xl cursor-pointer disabled:opacity-50"
                            >
                                {isProcessing ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Disable/Enable Modal */}
            {disableModal.show && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-sm p-6 text-center space-y-4">
                        <h3 className="text-lg font-semibold text-gray-900">
                            {disableModal.user?.disabled ? 'Enable User?' : 'Disable User?'}
                        </h3>
                        <p className="text-sm text-gray-500">
                            {disableModal.user?.disabled
                                ? `Re-enable ${disableModal.user?.name}? They will regain access.`
                                : `Disable ${disableModal.user?.name}? They will lose platform access.`}
                        </p>
                        <div className="flex gap-2.5 pt-2">
                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => setDisableModal({ show: false, user: null })}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={handleDisableConfirm}
                                className={`flex-1 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50 ${
                                    disableModal.user?.disabled ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700'
                                }`}
                            >
                                {isProcessing ? 'Processing...' : disableModal.user?.disabled ? 'Enable' : 'Disable'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Modal */}
            {deleteModal.show && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-sm p-6 text-center space-y-4">
                        <h3 className="text-lg font-semibold text-gray-900">Delete User?</h3>
                        <p className="text-sm text-gray-500">
                            Permanently delete <span className="font-semibold text-gray-800">{deleteModal.user?.name}</span>? This cannot be undone.
                        </p>
                        <div className="flex gap-2.5 pt-2">
                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={() => setDeleteModal({ show: false, user: null })}
                                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isProcessing}
                                onClick={handleDelete}
                                className="flex-1 py-2.5 rounded-xl bg-red-600 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                            >
                                {isProcessing ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <MobileFilterSheet
                open={filterOpen}
                onClose={() => setFilterOpen(false)}
                title="Filter Users"
                activeCount={activeTab !== 'all' ? 1 : 0}
                onReset={() => setActiveTab('all')}
            >
                <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Role &amp; Status</p>
                    <div className="grid grid-cols-2 gap-2">
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setActiveTab(tab.key)}
                                className={`py-2 px-3 rounded-xl border text-xs font-medium text-left cursor-pointer ${
                                    activeTab === tab.key ? 'bg-[#03373D] text-white border-[#03373D]' : 'bg-white text-gray-700 border-gray-200'
                                }`}
                            >
                                {tab.label} ({tab.count})
                            </button>
                        ))}
                    </div>
                </div>
            </MobileFilterSheet>
        </div>
    );
};

export default ManageUsers;
