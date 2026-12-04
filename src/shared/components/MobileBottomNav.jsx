import { NavLink } from 'react-router-dom';

const BottomTab = ({ to, end = false, label, icon }) => (
    <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 flex-1 min-w-0 text-[11px] font-medium transition-colors ${
                isActive ? 'text-[#03373D]' : 'text-gray-500 hover:text-gray-800'
            }`
        }
    >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d={icon} />
        </svg>
        <span className="truncate">{label}</span>
    </NavLink>
);

const ICONS = {
    home: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    coverage: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z',
    pricing: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
    book: 'M12 4v16m8-8H4',
    stats: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    parcels: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
    assign: 'M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4',
    users: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
    overview: 'M3 13h8V3H3v10zm10 8h8V3h-8v18zm-10 0h8v-6H3v6z',
    tasks: 'M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2V9m-7-4h6m0 0v6m0-6L10 14',
    ongoing: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    earnings: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 1v8m0 0v1m0-1a9 9 0 100-18 9 9 0 000 18z',
    payments: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
};

const MobileBottomNav = ({ isGuest = false, isAdmin = false, isRider = false, menuOpen = false, onOpenMenu }) => {
    const tabs = isGuest
        ? [
              { to: '/', end: true, label: 'Home', icon: ICONS.home },
              { to: '/coverage', label: 'Coverage', icon: ICONS.coverage },
              { to: '/pricing', label: 'Pricing', icon: ICONS.pricing },
              { to: '/add-parcel', label: 'Book', icon: ICONS.book },
          ]
        : isAdmin
        ? [
              { to: '/dashboard', end: true, label: 'Stats', icon: ICONS.stats },
              { to: '/dashboard/all-parcels', label: 'Parcels', icon: ICONS.parcels },
              { to: '/dashboard/assign-parcels', label: 'Assign', icon: ICONS.assign },
              { to: '/dashboard/manage-users', label: 'Users', icon: ICONS.users },
          ]
        : isRider
        ? [
              { to: '/dashboard/rider-overview', label: 'Overview', icon: ICONS.overview },
              { to: '/dashboard/delivery-list', label: 'Tasks', icon: ICONS.tasks },
              { to: '/dashboard/ongoing-tasks', label: 'Ongoing', icon: ICONS.ongoing },
              { to: '/dashboard/earnings', label: 'Earnings', icon: ICONS.earnings },
          ]
        : [
              { to: '/dashboard', end: true, label: 'Parcels', icon: ICONS.parcels },
              { to: '/dashboard/add-parcel', label: 'Book', icon: ICONS.book },
              { to: '/dashboard/track', label: 'Track', icon: ICONS.coverage },
              { to: '/dashboard/payment-history', label: 'Payments', icon: ICONS.payments },
          ];

    return (
        <nav
            aria-label="Mobile Navigation"
            className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-gray-200 pb-[env(safe-area-inset-bottom)]"
        >
            <div className="flex items-stretch justify-around h-14 px-1">
                {tabs.map((tab) => (
                    <BottomTab key={tab.to} {...tab} />
                ))}
                <button
                    type="button"
                    onClick={onOpenMenu}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 flex-1 min-w-0 text-[11px] font-medium cursor-pointer ${
                        menuOpen ? 'text-[#03373D]' : 'text-gray-500 hover:text-gray-800'
                    }`}
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                    <span>Menu</span>
                </button>
            </div>
        </nav>
    );
};

export default MobileBottomNav;
