import { Link } from 'react-router-dom';

const BecomeMerchant = () => {
    return (
        <section className="bg-white py-16 lg:py-20 border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Merchants & Senders */}
                    <div className="bg-[#03373D] text-white rounded-2xl p-8 lg:p-10 flex flex-col justify-between">
                        <div>
                            <p className="text-xs font-medium text-emerald-300 mb-2">For businesses &amp; senders</p>
                            <h2 className="text-2xl lg:text-3xl font-semibold mb-3">
                                Ship daily orders without logistics overhead
                            </h2>
                            <p className="text-sm text-white/75 leading-relaxed mb-8 max-w-md">
                                Book single parcels or manage merchant dispatches from your dashboard with live status tracking and payment history.
                            </p>
                        </div>
                        <div>
                            <Link
                                to="/add-parcel"
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#03373D] text-sm font-semibold hover:bg-gray-100 transition-colors duration-150"
                            >
                                Book a parcel
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </Link>
                        </div>
                    </div>

                    {/* Riders */}
                    <div className="bg-[#F6F7F7] border border-gray-200 rounded-2xl p-8 lg:p-10 flex flex-col justify-between">
                        <div>
                            <p className="text-xs font-medium text-[#0d9051] mb-2">For delivery riders</p>
                            <h2 className="text-2xl lg:text-3xl font-semibold text-gray-900 mb-3">
                                Deliver in your district on your own schedule
                            </h2>
                            <p className="text-sm text-gray-600 leading-relaxed mb-8 max-w-md">
                                Apply with your NID and bike details, accept parcel pickups in your area, and track completed earnings in real time.
                            </p>
                        </div>
                        <div>
                            <Link
                                to="/rider"
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#03373D] text-white text-sm font-semibold hover:bg-[#025a63] transition-colors duration-150"
                            >
                                Apply as a rider
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default BecomeMerchant;
