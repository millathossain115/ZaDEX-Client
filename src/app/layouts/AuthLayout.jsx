import { Link, Outlet } from 'react-router-dom';
import authImage from '@/assets/authentication.png';
import logo from '@/assets/logos/Zadex-fav.svg';
import RouteTitle from '@/shared/components/RouteTitle';

const AuthLayout = () => {
    return (
        <div className="min-h-screen flex bg-white">
            <RouteTitle />
            {/* Left Side - Illustration */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-[#F6F7F7] border-r border-gray-200">
                <div className="relative z-10 flex flex-col items-center justify-center w-full px-12">
                    {/* Logo */}
                    <Link to="/" className="absolute top-8 left-8 flex items-center gap-2">
                        <img src={logo} alt="Zadex" className="h-8" />
                        <span className="text-2xl font-semibold tracking-tight text-gray-900">
                            Za<span className="text-[#0d9051]">DEX</span>
                        </span>
                    </Link>

                    {/* Auth Image */}
                    <img
                        src={authImage}
                        alt="Authentication illustration"
                        className="w-full max-w-md object-contain"
                    />

                    {/* Tagline */}
                    <div className="mt-8 text-center">
                        <h2 className="text-xl font-semibold text-gray-900 mb-2">
                            Fast &amp; Reliable Parcel Delivery
                        </h2>
                        <p className="text-gray-500 text-sm max-w-sm leading-relaxed">
                            Book deliveries, assign riders, and track parcels across 64 districts with ZaDex.
                        </p>
                    </div>
                </div>
            </div>

            {/* Right Side - Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12 relative">
                {/* Mobile Logo */}
                <div className="lg:hidden absolute top-6 left-6">
                    <Link to="/" className="flex items-center gap-2">
                        <img src={logo} alt="Zadex" className="h-7" />
                        <span className="text-xl font-semibold tracking-tight text-gray-900">
                            Za<span className="text-[#0d9051]">DEX</span>
                        </span>
                    </Link>
                </div>

                <Outlet />
            </div>
        </div>
    );
};

export default AuthLayout;
