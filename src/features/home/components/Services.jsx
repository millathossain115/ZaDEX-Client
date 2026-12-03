import { Link } from 'react-router-dom';

const capabilities = [
    {
        title: 'Timestamped hub & rider tracking',
        description: 'Every pickup, hub arrival, and delivery scan updates your parcel timeline so you always know where a shipment stands.',
        iconPath: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z',
    },
    {
        title: 'bKash, Nagad & card payments',
        description: 'Pay parcel charges online or settle deliveries smoothly with built-in payment logs and downloadable PDF receipts.',
        iconPath: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z',
    },
    {
        title: 'Verified district rider network',
        description: 'Every rider application is reviewed with NID and license verification before they are assigned to active routes.',
        iconPath: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
    },
];

const baseRates = [
    { type: 'Document', rate: '৳50' },
    { type: 'Small Parcel (up to 1 kg)', rate: '৳80' },
    { type: 'Medium Parcel (1–5 kg)', rate: '৳120' },
    { type: 'Fragile / Liquid', rate: '৳150' },
    { type: 'Electronics', rate: '৳200' },
];

const Services = () => {
    return (
        <section id="services" className="bg-[#F6F7F7] py-16 lg:py-20 border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                    {/* Left: Capabilities */}
                    <div className="lg:col-span-7 space-y-8">
                        <div>
                            <p className="text-xs font-medium text-[#0d9051] mb-2">Built for reliability</p>
                            <h2 className="text-3xl font-semibold text-gray-900 tracking-tight">
                                Everything needed to ship and manage deliveries
                            </h2>
                        </div>

                        <div className="space-y-6">
                            {capabilities.map((item) => (
                                <div key={item.title} className="flex items-start gap-4 bg-white p-5 rounded-xl border border-gray-200">
                                    <div className="w-10 h-10 rounded-lg bg-[#03373D]/10 text-[#03373D] flex items-center justify-center shrink-0">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.iconPath} />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                                            {item.title}
                                        </h3>
                                        <p className="text-sm text-gray-600 leading-relaxed">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right: Coverage & Transparent Base Rates */}
                    <div className="lg:col-span-5">
                        <div className="bg-[#03373D] text-white rounded-2xl p-7 lg:p-8">
                            <p className="text-xs font-medium text-emerald-300 mb-2">Transparent pricing</p>
                            <h3 className="text-2xl font-semibold mb-2">
                                Nationwide coverage, upfront rates
                            </h3>
                            <p className="text-sm text-white/75 mb-6 leading-relaxed">
                                Base same-city rates across all 64 districts. Inter-city deliveries apply a 1.6× distance multiplier.
                            </p>

                            <div className="divide-y divide-white/15 border-t border-b border-white/15 mb-6">
                                {baseRates.map((item) => (
                                    <div key={item.type} className="py-3 flex items-center justify-between text-sm">
                                        <span className="text-white/85">{item.type}</span>
                                        <span className="font-semibold tabular-nums">{item.rate}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-wrap gap-3">
                                <Link
                                    to="/pricing"
                                    className="flex-1 text-center px-4 py-2.5 rounded-xl bg-white text-[#03373D] text-sm font-semibold hover:bg-gray-100 transition-colors duration-150"
                                >
                                    Estimate cost
                                </Link>
                                <Link
                                    to="/coverage"
                                    className="flex-1 text-center px-4 py-2.5 rounded-xl border border-white/30 text-white text-sm font-medium hover:bg-white/10 transition-colors duration-150"
                                >
                                    View 64 districts
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Services;
