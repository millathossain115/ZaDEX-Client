import { useEffect, useState } from 'react';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import { ManageRidersLoader } from '@/shared/ui';

const ManageRiders = () => {
    const axiosSecure = useAxiosSecure();
    const [tab, setTab] = useState('pending');
    const [applications, setApplications] = useState([]);
    const [activeRiders, setActiveRiders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [actingId, setActingId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('table'); // desktop toggle: 'table' | 'card'
    const [toast, setToast] = useState({ show: false, type: '', message: '' });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [appsRes, usersRes] = await Promise.all([
                    axiosSecure.get('/rider-applications'),
                    axiosSecure.get('/users'),
                ]);

                setApplications(appsRes.data.filter((a) => a.status === 'pending'));
                setActiveRiders(usersRes.data.filter((u) => u.role === 'rider' && u.status === 'active'));
            } catch (err) {
                console.error('Failed to fetch rider data:', err);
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

    const handleApprove = async (application) => {
        setActingId(application._id);
        try {
            await axiosSecure.patch(`/rider-applications/${application._id}`, { status: 'active' });
            setApplications((prev) => prev.filter((a) => a._id !== application._id));
            setActiveRiders((prev) => [...prev, { ...application, role: 'rider', status: 'active' }]);
            setToast({ show: true, type: 'success', message: `${application.name || application.email} approved as a rider.` });
        } catch (err) {
            console.error('Failed to approve rider:', err);
            setToast({ show: true, type: 'error', message: 'Failed to approve rider.' });
        } finally {
            setActingId('');
        }
    };

    const handleReject = async (application) => {
        setActingId(application._id);
        try {
            await axiosSecure.patch(`/rider-applications/${application._id}`, { status: 'rejected' });
            setApplications((prev) => prev.filter((a) => a._id !== application._id));
            setToast({ show: true, type: 'success', message: 'Application rejected.' });
        } catch (err) {
            console.error('Failed to reject rider:', err);
            setToast({ show: true, type: 'error', message: 'Failed to reject application.' });
        } finally {
            setActingId('');
        }
    };

    if (loading) {
        return <ManageRidersLoader />;
    }

    const q = searchQuery.trim().toLowerCase();
    const filterList = (list) => list.filter((item) => {
        if (!q) return true;
        return [item.name, item.email, item.phone, item.district]
            .some((v) => String(v || '').toLowerCase().includes(q));
    });

    const filteredApplications = filterList(applications);
    const filteredRiders = filterList(activeRiders);

    return (
        <div className="space-y-5">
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
                    <h1 className="text-2xl font-semibold text-gray-900">Manage Riders</h1>
                    <p className="mt-0.5 text-sm text-gray-500">Approve rider applications and track active fleet members.</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 tabular-nums">
                        {applications.length} pending
                    </span>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 tabular-nums">
                        {activeRiders.length} active
                    </span>
                </div>
            </div>

            {/* Toolbar: Tabs + Search + Desktop Table/Card Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row gap-3 flex-1">
                    <div className="inline-flex items-center bg-white border border-gray-200 rounded-xl p-1 self-start">
                        <button
                            type="button"
                            onClick={() => setTab('pending')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                tab === 'pending' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Pending ({applications.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('active')}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                tab === 'active' ? 'bg-[#03373D] text-white' : 'text-gray-600 hover:text-gray-900'
                            }`}
                        >
                            Active Riders ({activeRiders.length})
                        </button>
                    </div>

                    <div className="relative flex-1 max-w-md">
                        <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search by name, email, phone, or district"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 bg-white text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#03373D]/25 focus:border-[#03373D]"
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

            {/* Pending Applications Tab */}
            {tab === 'pending' && (
                filteredApplications.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <h3 className="text-base font-semibold text-gray-900">
                            {applications.length === 0 ? 'No Pending Applications' : 'No Matching Applications'}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            {applications.length === 0 ? 'All rider applications have been reviewed.' : 'Try changing your search query.'}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* Mobile/Tablet Always Card View; Desktop Card Toggle */}
                        <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 gap-3`}>
                            {filteredApplications.map((app) => (
                                <div key={app._id} className="rounded-xl border border-gray-200 bg-white p-4 flex flex-col justify-between gap-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-full bg-gray-100 text-[#03373D] flex items-center justify-center text-sm font-semibold shrink-0">
                                                {(app.name || app.email || '?').charAt(0).toUpperCase()}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-gray-900 truncate">{app.name || 'N/A'}</p>
                                                <p className="text-xs text-gray-400 truncate">{app.email}</p>
                                            </div>
                                        </div>
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-700 shrink-0">
                                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                            Pending
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500">
                                        {app.phone && (
                                            <a href={`tel:${app.phone}`} className="text-[#03373D] hover:underline font-medium tabular-nums">
                                                {app.phone}
                                            </a>
                                        )}
                                        {app.phone && (app.district || app.ageRange) && <span className="text-gray-300">·</span>}
                                        {app.district && <span>{app.district}</span>}
                                        {app.district && app.ageRange && <span className="text-gray-300">·</span>}
                                        {app.ageRange && <span>Age {app.ageRange}</span>}
                                    </div>

                                    <div className="flex items-center justify-end gap-2 pt-1">
                                        <button
                                            type="button"
                                            disabled={actingId === app._id}
                                            onClick={() => handleReject(app)}
                                            className="px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                                        >
                                            Reject
                                        </button>
                                        <button
                                            type="button"
                                            disabled={actingId === app._id}
                                            onClick={() => handleApprove(app)}
                                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#03373D] hover:bg-[#025a63] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                                        >
                                            Approve
                                        </button>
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
                                            <th className="py-3 pl-5">Applicant</th>
                                            <th className="py-3 px-4">Phone</th>
                                            <th className="py-3 px-4">District</th>
                                            <th className="py-3 px-4">Age</th>
                                            <th className="py-3 pr-5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 text-sm">
                                        {filteredApplications.map((app) => (
                                            <tr key={app._id} className="hover:bg-gray-50 transition-colors">
                                                <td className="py-3.5 pl-5">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-full bg-[#03373D] flex items-center justify-center text-white text-xs font-semibold shrink-0">
                                                            {(app.name || app.email || '?').charAt(0).toUpperCase()}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="font-semibold text-gray-900 truncate max-w-48">{app.name || 'N/A'}</p>
                                                            <p className="text-xs text-gray-400 truncate max-w-48">{app.email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-xs tabular-nums">
                                                    {app.phone ? (
                                                        <a href={`tel:${app.phone}`} className="text-[#03373D] hover:underline font-medium">{app.phone}</a>
                                                    ) : '—'}
                                                </td>
                                                <td className="py-3.5 px-4 text-xs text-gray-700">{app.district || '—'}</td>
                                                <td className="py-3.5 px-4 text-xs text-gray-600">{app.ageRange || '—'}</td>
                                                <td className="py-3.5 pr-5 text-right">
                                                    <div className="inline-flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            disabled={actingId === app._id}
                                                            onClick={() => handleReject(app)}
                                                            className="px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                                                        >
                                                            Reject
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={actingId === app._id}
                                                            onClick={() => handleApprove(app)}
                                                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                                        >
                                                            Approve
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </>
                )
            )}

            {/* Active Riders Tab */}
            {tab === 'active' && (
                filteredRiders.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
                        <h3 className="text-base font-semibold text-gray-900">
                            {activeRiders.length === 0 ? 'No Active Riders' : 'No Matching Riders'}
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            {activeRiders.length === 0 ? 'No riders are currently active on the platform.' : 'Try changing your search query.'}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className={`${viewMode === 'card' ? 'grid' : 'grid lg:hidden'} grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3`}>
                            {filteredRiders.map((rider) => (
                                <div key={rider._id} className="rounded-xl border border-gray-200 bg-white p-4 space-y-2.5">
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
                                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 shrink-0">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            Active
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-gray-500">
                                        {rider.phone ? (
                                            <a href={`tel:${rider.phone}`} className="font-medium text-[#03373D] hover:underline tabular-nums">
                                                {rider.phone}
                                            </a>
                                        ) : <span>No phone</span>}
                                        {rider.district && (
                                            <>
                                                <span className="text-gray-300">·</span>
                                                <span className="truncate">{rider.district}</span>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {viewMode === 'table' && (
                            <div className="hidden lg:block bg-white rounded-xl border border-gray-200 overflow-x-auto">
                                <table className="w-full text-left min-w-[720px]">
                                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
                                        <tr>
                                            <th className="py-3 pl-5">Rider</th>
                                            <th className="py-3 px-4">Phone</th>
                                            <th className="py-3 px-4">District</th>
                                            <th className="py-3 pr-5 text-right">Status</th>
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
                                                <td className="py-3.5 px-4 text-xs tabular-nums">
                                                    {rider.phone ? (
                                                        <a href={`tel:${rider.phone}`} className="text-[#03373D] hover:underline font-medium">{rider.phone}</a>
                                                    ) : '—'}
                                                </td>
                                                <td className="py-3.5 px-4 text-xs text-gray-700">{rider.district || '—'}</td>
                                                <td className="py-3.5 pr-5 text-right">
                                                    <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                                        Active
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </>
                )
            )}
        </div>
    );
};

export default ManageRiders;
