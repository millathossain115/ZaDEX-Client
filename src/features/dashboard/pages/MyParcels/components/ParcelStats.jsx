const ParcelStats = ({ parcels, activeFilter = 'all', onFilterChange }) => {
    const stats = [
        {
            id: 'all',
            label: 'Total',
            count: parcels.length,
            icon: (
                <svg className="w-5 h-5 text-[#03373D]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
            ),
            bg: 'bg-[#03373D]/10'
        },
        {
            id: 'pending',
            label: 'Pending',
            count: parcels.filter(p => p.status?.toLowerCase() === 'pending').length,
            icon: (
                <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            bg: 'bg-amber-50'
        },
        {
            id: 'shipped',
            label: 'Shipped',
            count: parcels.filter(p => p.status?.toLowerCase() === 'shipped').length,
            icon: (
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
            ),
            bg: 'bg-blue-50'
        },
        {
            id: 'delivered',
            label: 'Delivered',
            count: parcels.filter(p => p.status?.toLowerCase() === 'delivered').length,
            icon: (
                <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
                </svg>
            ),
            bg: 'bg-emerald-50'
        }
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mb-4 sm:mb-6">
            {stats.map(stat => {
                const isActive = activeFilter === stat.id;
                return (
                    <button
                        key={stat.id}
                        type="button"
                        onClick={() => onFilterChange && onFilterChange(stat.id)}
                        className={`rounded-xl border p-3 sm:p-4 text-left cursor-pointer transition-colors duration-150 ${
                            isActive
                                ? 'bg-[#03373D]/5 border-[#03373D]'
                                : 'bg-white border-gray-200 hover:border-gray-300'
                        }`}
                    >
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${stat.bg}`}>
                                {stat.icon}
                            </div>
                            <div>
                                <p className="text-2xl font-semibold text-gray-900 tabular-nums leading-none">{stat.count}</p>
                                <p className="text-xs text-gray-500 font-medium mt-1">{stat.label}</p>
                            </div>
                        </div>
                    </button>
                );
            })}
        </div>
    );
};

export default ParcelStats;
