import { useContext, useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import logo from '@/assets/logos/Zadex-fav.svg';
import { AuthContext } from '@/app/providers/AuthContext';
import useUserRole from '@/shared/hooks/useUserRole';
import MobileBottomNav from '@/shared/components/MobileBottomNav';

const Navbar = () => {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [isVisible, setIsVisible] = useState(true);
    const lastScrollY = useRef(0);
    const navigate = useNavigate();
    const { user, logOut } = useContext(AuthContext);
    const [userData] = useUserRole();

    const closeDrawer = () => setDrawerOpen(false);

    const handleLogout = () => {
        closeDrawer();
        logOut()
            .then(() => navigate('/'))
            .catch((err) => console.error('Logout failed:', err));
    };

    useEffect(() => {
        const handleScroll = () => {
            if (drawerOpen) return;
            const currentScrollY = window.scrollY;
            if (currentScrollY > lastScrollY.current && currentScrollY > 100) {
                setIsVisible(false);
            } else {
                setIsVisible(true);
            }
            lastScrollY.current = currentScrollY;
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [drawerOpen]);

    const navLinkClass = ({ isActive }) =>
        `px-3 py-1.5 rounded-lg font-medium text-sm whitespace-nowrap transition-colors duration-150 ${
            isActive
                ? 'bg-[#03373D]/10 text-[#03373D]'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        }`;

    const drawerLinkClass = ({ isActive }) =>
        `flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium text-sm transition-colors duration-150 ${
            isActive
                ? 'bg-[#03373D] text-white'
                : 'text-gray-700 hover:bg-gray-100 hover:text-[#03373D]'
        }`;

    const isAdmin = userData?.role === 'admin';
    const isRider = userData?.role === 'rider';
    const isCustomerOrGuest = !userData?.role || userData?.role === 'user';

    return (
        <>
            <nav className={`sticky top-0 z-40 bg-white border-b border-gray-200 transition-transform duration-200 ${isVisible ? 'translate-y-0' : '-translate-y-full'}`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-14 lg:h-16">
                        {/* Logo */}
                        <Link to="/" className="flex items-center gap-2 shrink-0">
                            <img src={logo} alt="Zadex" className="h-7" />
                            <span className="text-xl font-semibold tracking-tight text-gray-900">Za<span className="text-[#0d9051]">DEX</span></span>
                        </Link>

                        {/* Desktop Menu */}
                        <div className="hidden lg:flex items-center space-x-2">
                            <NavLink to="/about" className={navLinkClass}>About Us</NavLink>
                            <NavLink to="/coverage" className={navLinkClass}>Coverage</NavLink>
                            <NavLink to="/pricing" className={navLinkClass}>Pricing</NavLink>
                            {isCustomerOrGuest && (
                                <NavLink to="/rider" className={navLinkClass}>Be a rider</NavLink>
                            )}
                            {isCustomerOrGuest && (
                                <NavLink to="/add-parcel" className={navLinkClass}>Add Parcel</NavLink>
                            )}
                            {user && (
                                <NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink>
                            )}
                        </div>

                        {/* Auth Actions (Desktop & Compact Mobile) */}
                        <div className="flex items-center gap-2.5">
                            {user ? (
                                <>
                                    <Link to="/dashboard" className="lg:hidden px-3 py-1.5 rounded-lg bg-[#03373D]/10 text-[#03373D] text-xs font-semibold">
                                        Dashboard
                                    </Link>
                                    <Link to="/dashboard/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                                        <div className="w-8 h-8 rounded-full bg-[#03373D] flex items-center justify-center text-white font-semibold text-xs overflow-hidden">
                                            {user.photoURL ? (
                                                <img src={user.photoURL} alt="avatar" className="w-full h-full object-cover" />
                                            ) : (
                                                user.displayName?.charAt(0)?.toUpperCase() || 'U'
                                            )}
                                        </div>
                                        <span className="hidden lg:inline text-sm font-medium text-gray-700 max-w-25 truncate">
                                            {user.displayName || 'User'}
                                        </span>
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="hidden lg:inline-block text-gray-500 hover:text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-colors font-medium text-sm cursor-pointer"
                                    >
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link to="/login" className="text-gray-600 hover:text-gray-900 px-2.5 py-1.5 transition-colors font-medium text-xs lg:text-sm">
                                        Sign In
                                    </Link>
                                    <Link to="/register" className="bg-[#03373D] text-white px-3.5 py-1.5 rounded-lg hover:bg-[#025a63] transition-colors font-medium text-xs lg:text-sm">
                                        Sign Up
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </nav>

            {/* Mobile Side Drawer (opened from Bottom Navbar "Menu") */}
            {drawerOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="fixed inset-0 bg-black/45" onClick={closeDrawer} />
                    <aside className="relative z-10 w-72 max-w-[82vw] bg-white h-full shadow-2xl flex flex-col p-5 overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100">
                            <Link to="/" onClick={closeDrawer} className="flex items-center gap-2">
                                <img src={logo} alt="Zadex" className="h-7" />
                                <span className="text-lg font-semibold text-gray-900">Za<span className="text-[#0d9051]">DEX</span></span>
                            </Link>
                            <button
                                type="button"
                                onClick={closeDrawer}
                                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                                aria-label="Close menu"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="flex-1 space-y-1">
                            <p className="px-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Explore</p>
                            <NavLink to="/" end className={drawerLinkClass} onClick={closeDrawer}>Home</NavLink>
                            <NavLink to="/coverage" className={drawerLinkClass} onClick={closeDrawer}>Coverage</NavLink>
                            <NavLink to="/pricing" className={drawerLinkClass} onClick={closeDrawer}>Pricing</NavLink>
                            <NavLink to="/about" className={drawerLinkClass} onClick={closeDrawer}>About Us</NavLink>
                            {isCustomerOrGuest && (
                                <>
                                    <NavLink to="/add-parcel" className={drawerLinkClass} onClick={closeDrawer}>Book a Parcel</NavLink>
                                    <NavLink to="/rider" className={drawerLinkClass} onClick={closeDrawer}>Be a Rider</NavLink>
                                </>
                            )}
                            {user && (
                                <>
                                    <div className="my-3 border-t border-gray-100" />
                                    <p className="px-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                                        {isAdmin ? 'Admin' : isRider ? 'Rider' : 'Account'}
                                    </p>
                                    <NavLink to={isRider ? '/dashboard/rider-overview' : '/dashboard'} end={!isRider} className={drawerLinkClass} onClick={closeDrawer}>
                                        Dashboard
                                    </NavLink>
                                    {isCustomerOrGuest && (
                                        <NavLink to="/dashboard/track" className={drawerLinkClass} onClick={closeDrawer}>Track Parcel</NavLink>
                                    )}
                                    <NavLink to="/dashboard/profile" className={drawerLinkClass} onClick={closeDrawer}>My Profile</NavLink>
                                </>
                            )}
                        </div>

                        <div className="pt-4 border-t border-gray-100">
                            {user ? (
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="w-full py-2.5 rounded-xl bg-red-50 text-red-600 text-sm font-semibold hover:bg-red-100 cursor-pointer"
                                >
                                    Logout
                                </button>
                            ) : (
                                <div className="grid grid-cols-2 gap-2">
                                    <Link to="/login" onClick={closeDrawer} className="py-2.5 text-center rounded-xl border border-gray-200 text-xs font-semibold text-gray-700">
                                        Sign In
                                    </Link>
                                    <Link to="/register" onClick={closeDrawer} className="py-2.5 text-center rounded-xl bg-[#03373D] text-xs font-semibold text-white">
                                        Sign Up
                                    </Link>
                                </div>
                            )}
                        </div>
                    </aside>
                </div>
            )}

            {/* Mobile Bottom Navigation Bar (Fixed user/role-wise) */}
            <MobileBottomNav
                isGuest={!user}
                isAdmin={isAdmin}
                isRider={isRider}
                menuOpen={drawerOpen}
                onOpenMenu={() => setDrawerOpen(true)}
            />
        </>
    );
};

export default Navbar;
