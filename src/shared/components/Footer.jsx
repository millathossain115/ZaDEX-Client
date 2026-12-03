import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import logo from '@/assets/logos/fav-icon.svg';

const PRIMARY_DEV_URL = 'https://www.millathossain.me/';
const FALLBACK_DEV_URL = 'https://millathossain.vercel.app/';

const Footer = () => {
    const currentYear = new Date().getFullYear();
    const [developerUrl, setDeveloperUrl] = useState(PRIMARY_DEV_URL);

    useEffect(() => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);

        fetch(PRIMARY_DEV_URL, { mode: 'no-cors', signal: controller.signal })
            .catch(() => {
                setDeveloperUrl(FALLBACK_DEV_URL);
            })
            .finally(() => clearTimeout(timeoutId));

        return () => {
            clearTimeout(timeoutId);
            controller.abort();
        };
    }, []);

    return (
        <footer className="bg-[#03373D] text-white border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-8 border-b border-white/15">
                    {/* Brand */}
                    <div className="max-w-sm">
                        <Link to="/" className="inline-flex items-center gap-2.5 text-xl font-semibold text-white mb-3">
                            <img src={logo} alt="ZaDex" className="h-7" />
                            <span>Za<span className="text-emerald-300">Dex</span></span>
                        </Link>
                        <p className="text-white/75 text-sm leading-relaxed">
                            Door-to-door parcel delivery and tracking across all 64 districts in Bangladesh.
                        </p>
                    </div>

                    {/* Navigation Links */}
                    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
                        <Link to="/coverage" className="hover:text-white transition-colors duration-150">
                            Coverage
                        </Link>
                        <Link to="/pricing" className="hover:text-white transition-colors duration-150">
                            Pricing
                        </Link>
                        <Link to="/about" className="hover:text-white transition-colors duration-150">
                            About Us
                        </Link>
                        <Link to="/add-parcel" className="hover:text-white transition-colors duration-150">
                            Book a Parcel
                        </Link>
                        <Link to="/dashboard/track" className="hover:text-white transition-colors duration-150">
                            Track Parcel
                        </Link>
                        <Link to="/rider" className="hover:text-white transition-colors duration-150">
                            Be a Rider
                        </Link>
                    </div>
                </div>

                <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
                    <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 text-center sm:text-left">
                        <p>&copy; {currentYear} ZaDex. All rights reserved.</p>
                        <span className="hidden sm:inline text-white/30">·</span>
                        <p>
                            Developed by{' '}
                            <a
                                href={developerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 transition-colors duration-150"
                            >
                                Millat Hossain
                            </a>
                        </p>
                    </div>

                    <a
                        href="mailto:support@zadex.com"
                        className="inline-flex items-center gap-1.5 text-white/75 hover:text-white transition-colors duration-150"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        support@zadex.com
                    </a>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
