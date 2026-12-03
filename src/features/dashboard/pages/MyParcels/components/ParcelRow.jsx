import { Link } from 'react-router-dom';

const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
        case 'pending': return 'bg-amber-50 text-amber-700 border-amber-200';
        case 'shipped': return 'bg-blue-50 text-blue-700 border-blue-200';
        case 'delivered': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        case 'cancelled': return 'bg-red-50 text-red-700 border-red-200';
        default: return 'bg-gray-50 text-gray-700 border-gray-200';
    }
};

const ParcelRow = ({
    parcel,
    index,
    variant = 'table',
    isOpen,
    onToggle,
    openEditModal,
    openDeleteModal,
}) => {
    const isPaid = parcel.paymentStatus?.toLowerCase() === 'paid';
    const cost = parcel.totalCost || parcel.price || 0;
    const weight = parcel.parcelWeight || parcel.weight || 0;
    const trackId = parcel.trackingId || parcel._id;

    const actionMenu = (
        <div className="relative">
            <button
                type="button"
                aria-label="Parcel actions"
                onClick={(e) => {
                    e.stopPropagation();
                    onToggle();
                }}
                className={`p-1.5 rounded-lg transition-colors duration-150 cursor-pointer ${
                    isOpen
                        ? 'bg-gray-100 text-[#03373D]'
                        : 'text-gray-400 hover:bg-gray-100 hover:text-gray-700'
                }`}
            >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5h.01M12 12h.01M12 19h.01" />
                </svg>
            </button>

            {isOpen && (
                <div
                    className="absolute right-0 top-full mt-1.5 w-44 bg-white rounded-xl shadow-lg border border-gray-200 py-1.5 z-50"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Link
                        to={`/dashboard/view/${parcel._id}`}
                        className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-[#03373D] transition-colors duration-150"
                    >
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View Details
                    </Link>

                    <button
                        type="button"
                        onClick={() => openEditModal(parcel)}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-[#03373D] transition-colors duration-150 cursor-pointer"
                    >
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        Edit Parcel
                    </button>

                    <div className="my-1 border-t border-gray-100" />

                    <button
                        type="button"
                        onClick={() => openDeleteModal(parcel)}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors duration-150 cursor-pointer"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Delete Parcel
                    </button>
                </div>
            )}
        </div>
    );

    const primaryAction = !isPaid ? (
        <Link
            to={`/dashboard/payment/${parcel._id}`}
            className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-white bg-[#03373D] rounded-lg hover:bg-[#025a63] transition-colors duration-150"
        >
            Pay Now
        </Link>
    ) : (
        <Link
            to={`/dashboard/track?id=${trackId}`}
            className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold text-[#03373D] bg-[#03373D]/10 rounded-lg hover:bg-[#03373D]/15 transition-colors duration-150"
        >
            Track
        </Link>
    );

    if (variant === 'card') {
        return (
            <div className={`relative bg-white rounded-xl border border-gray-200 p-5 flex flex-col justify-between gap-4 ${isOpen ? 'z-30' : 'z-0'}`}>
                {/* Top: Title + Type + Menu */}
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="font-semibold text-gray-900 text-base truncate">
                            {parcel.parcelName || parcel.name || 'Unnamed'}
                        </p>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-gray-100 text-xs font-medium text-gray-600 capitalize">
                            {parcel.parcelTypeName || parcel.parcelType}
                        </span>
                    </div>
                    {actionMenu}
                </div>

                {/* Route */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <div className="min-w-0">
                        <p className="text-gray-500">From</p>
                        <p className="font-semibold text-gray-900 truncate">{parcel.senderDistrict || '—'}</p>
                    </div>
                    <svg className="w-4 h-4 text-gray-400 shrink-0 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                    <div className="min-w-0 text-right">
                        <p className="text-gray-500">To</p>
                        <p className="font-semibold text-gray-900 truncate">{parcel.receiverDistrict || '—'}</p>
                    </div>
                </div>

                {/* Meta Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                        <p className="text-gray-500">Receiver</p>
                        <p className="font-medium text-gray-900 truncate mt-0.5">{parcel.receiverName}</p>
                        <p className="text-gray-500 tabular-nums">{parcel.receiverPhone}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-gray-500">Cost &amp; weight</p>
                        <p className="font-semibold text-gray-900 tabular-nums mt-0.5">৳{cost}</p>
                        <p className="text-gray-500 tabular-nums">{weight} kg</p>
                    </div>
                </div>

                {/* Footer: Badges + Primary Action */}
                <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border capitalize ${getStatusColor(parcel.status)}`}>
                            {parcel.status || 'Pending'}
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${
                            isPaid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                            {isPaid ? 'Paid' : 'Unpaid'}
                        </span>
                    </div>
                    {primaryAction}
                </div>
            </div>
        );
    }

    return (
        <div className={`relative grid grid-cols-8 gap-5 px-6 py-4 items-center border-b border-gray-100 hover:bg-gray-50 transition-colors duration-150 last:border-b-0 last:rounded-b-xl ${index % 2 === 0 ? '' : 'bg-gray-50/40'} ${isOpen ? 'z-50' : 'z-0'}`}>
            {/* 1. Parcel & Type */}
            <div className="col-span-1 min-w-0">
                <p className="font-semibold text-gray-900 text-sm truncate">{parcel.parcelName || parcel.name || 'Unnamed'}</p>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-gray-100 text-xs font-medium text-gray-600 capitalize">
                    {parcel.parcelTypeName || parcel.parcelType}
                </span>
            </div>

            {/* 2. Route */}
            <div className="min-w-0">
                <p className="text-xs font-semibold text-gray-900 truncate">
                    {parcel.senderDistrict || '—'} → {parcel.receiverDistrict || '—'}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">Route</p>
            </div>

            {/* 3. Receiver */}
            <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{parcel.receiverName}</p>
                <p className="text-xs text-gray-500 tabular-nums">{parcel.receiverPhone}</p>
            </div>

            {/* 4. Details (Weight + Cost) */}
            <div>
                <p className="text-sm font-semibold text-gray-900 tabular-nums">৳{cost}</p>
                <p className="text-xs text-gray-500 tabular-nums">{weight} kg</p>
            </div>

            {/* 5. Delivery Status */}
            <div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border capitalize ${getStatusColor(parcel.status)}`}>
                    {parcel.status || 'Pending'}
                </span>
            </div>

            {/* 6. Payment Status */}
            <div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                    isPaid ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isPaid ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    {isPaid ? 'Paid' : 'Unpaid'}
                </span>
            </div>

            {/* 7. Date */}
            <div>
                <p className="text-xs font-medium text-gray-900 tabular-nums">{parcel.pickupDate || parcel.requestedDate}</p>
                <p className="text-xs text-gray-500 truncate">{parcel.pickupTimeSlot || 'Anytime'}</p>
            </div>

            {/* 8. Actions */}
            <div className="flex items-center gap-2 justify-end">
                {primaryAction}
                {actionMenu}
            </div>
        </div>
    );
};

export default ParcelRow;
