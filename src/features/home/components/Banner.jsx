import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Banner = () => {
    const [trackingId, setTrackingId] = useState('');
    const navigate = useNavigate();

    const handleTrack = (e) => {
        e.preventDefault();
        const trimmed = trackingId.trim();
        if (!trimmed) {
            navigate('/dashboard/track');
            return;
        }
        navigate(`/dashboard/track?id=${encodeURIComponent(trimmed)}`);
    };

    const previewSteps = [
        { label: 'Parcel booked', meta: 'Dhaka · 09:15 AM', done: true },
        { label: 'Picked up by rider', meta: 'Dhanmondi Hub · 11:40 AM', done: true },
        { label: 'In transit to Chattogram', meta: 'Highway Linehaul · Active', current: true },
        { label: 'Out for delivery', meta: 'Est. Tomorrow, 2:00 PM', done: false },
    ];

    return (
        <section className="bg-[#F6F7F7] border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                    {/* Left: Value Prop + Actions + Quick Track */}
                    <div className="lg:col-span-7 space-y-6">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-gray-200 text-xs font-medium text-[#03373D]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0d9051]" />
                            64 districts · Nationwide courier
                        </div>

                        <h1 className="text-4xl sm:text-5xl font-semibold text-gray-900 tracking-tight leading-[1.12]">
                            Send parcels across Bangladesh, tracked door to door.
                        </h1>

                        <p className="text-base sm:text-lg text-gray-600 max-w-xl leading-relaxed">
                            Book pickups in under a minute, pay with bKash, Nagad, or card, and follow every hub scan until delivery.
                        </p>

                        {/* Primary + Secondary CTA */}
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <Link
                                to="/add-parcel"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#03373D] text-white text-sm font-semibold hover:bg-[#025a63] transition-colors duration-150"
                            >
                                Book a parcel
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </Link>
                            <Link
                                to="/pricing"
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-gray-200 text-gray-700 text-sm font-semibold hover:border-gray-300 hover:bg-gray-50 transition-colors duration-150"
                            >
                                Calculate rate
                            </Link>
                        </div>

                        {/* Quick Track Input */}
                        <form onSubmit={handleTrack} className="pt-2 max-w-md">
                            <label htmlFor="hero-track-id" className="block text-xs font-medium text-gray-500 mb-1.5">
                                Track an existing parcel
                            </label>
                            <div className="flex items-center bg-white border border-gray-200 rounded-xl p-1.5 focus-within:border-[#03373D] focus-within:ring-2 focus-within:ring-[#03373D]/20 transition-colors duration-150">
                                <input
                                    id="hero-track-id"
                                    type="text"
                                    value={trackingId}
                                    onChange={(e) => setTrackingId(e.target.value)}
                                    placeholder="Enter parcel or tracking ID"
                                    className="flex-1 px-3 py-2 text-sm text-gray-800 placeholder-gray-400 bg-transparent focus:outline-none font-mono"
                                />
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded-lg bg-[#03373D] text-white text-xs font-semibold hover:bg-[#025a63] transition-colors duration-150 cursor-pointer shrink-0"
                                >
                                    Track
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Right: Product UI Moment — Live Shipment Card */}
                    <div className="lg:col-span-5">
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                            {/* Card Header */}
                            <div className="bg-[#03373D] px-6 py-5 text-white flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-white/70">Parcel ID</p>
                                    <p className="text-base font-semibold font-mono tracking-tight mt-0.5">ZD-849201</p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-medium text-white">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                    In transit
                                </span>
                            </div>

                            {/* Route Strip */}
                            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between text-sm">
                                <div>
                                    <p className="text-xs text-gray-500">From</p>
                                    <p className="font-semibold text-gray-900">Dhaka</p>
                                </div>
                                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                </svg>
                                <div className="text-right">
                                    <p className="text-xs text-gray-500">To</p>
                                    <p className="font-semibold text-gray-900">Chattogram</p>
                                </div>
                            </div>

                            {/* Timeline */}
                            <div className="px-6 py-5 space-y-4">
                                {previewSteps.map((step, idx) => (
                                    <div key={step.label} className="flex items-start gap-3">
                                        <div className="flex flex-col items-center">
                                            <span
                                                className={`w-2.5 h-2.5 rounded-full mt-1.5 ${
                                                    step.done
                                                        ? 'bg-[#0d9051]'
                                                        : step.current
                                                        ? 'bg-[#03373D] ring-4 ring-[#03373D]/15'
                                                        : 'bg-gray-300'
                                                }`}
                                            />
                                            {idx < previewSteps.length - 1 && (
                                                <span className="w-px h-6 bg-gray-200 mt-1" />
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm font-medium ${step.done || step.current ? 'text-gray-900' : 'text-gray-400'}`}>
                                                {step.label}
                                            </p>
                                            <p className="text-xs text-gray-500">{step.meta}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Footer */}
                            <div className="px-6 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs">
                                <span className="text-gray-500">Medium parcel · 2.5 kg</span>
                                <span className="font-semibold text-gray-900 tabular-nums">৳192</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Banner;
