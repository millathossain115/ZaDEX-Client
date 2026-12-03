import { Link } from 'react-router-dom';
import logo from '@/assets/logos/fav-icon.svg';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-[#03373D] text-white border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-8 border-b border-white/15">
                    {/* Brand */}
                    <div className="max-w-sm">
                        <Link to="/" className="inline-flex items-center gap-2.5 text-xl font-semibold text-white mb-3">
                            <img src={logo} alt="Zadex" className="h-7" />
                            <span>Za<span className="text-emerald-300">DEX</span></span>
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
                        <Link to="/rider" className="hover:text-white transition-colors duration-150">
                            Be a Rider
                        </Link>
                    </div>
                </div>

                <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-white/60 text-xs">
                        &copy; {currentYear} ZaDex. All rights reserved.
                    </p>

                    <div className="flex items-center gap-3">
                        <a
                            href="https://facebook.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Facebook"
                            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors duration-150"
                        >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                            </svg>
                        </a>
                        <a
                            href="https://linkedin.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="LinkedIn"
                            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/80 hover:text-white transition-colors duration-150"
                        >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z"/>
                            </svg>
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
