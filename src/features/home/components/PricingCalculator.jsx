import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import usePageMeta from '@/shared/hooks/usePageMeta';

const parcelOptions = [
    { value: 'document', label: 'Document', base: 50 },
    { value: 'small', label: 'Small (≤1 kg)', base: 80 },
    { value: 'medium', label: 'Medium (1–5 kg)', base: 120 },
    { value: 'large', label: 'Large (5–15 kg)', base: 180 },
    { value: 'fragile', label: 'Fragile', base: 150 },
    { value: 'liquid', label: 'Liquid', base: 160 },
    { value: 'electronics', label: 'Electronics', base: 200 },
];

const quickWeights = ['0.5', '1', '2.5', '5', '10'];

const districts = [
    'Dhaka', 'Chattogram', 'Rajshahi', 'Khulna', 'Sylhet', 'Rangpur', 'Barishal', 'Mymensingh',
    'Gazipur', 'Narayanganj', 'Cumilla', 'Bogura', "Cox's Bazar", 'Jashore', 'Dinajpur',
    'Tangail', 'Brahmanbaria', 'Narsingdi', 'Faridpur', 'Pabna', 'Noakhali', 'Kushtia',
    'Chandpur', 'Habiganj', 'Netrokona', 'Moulvibazar', 'Sirajganj', 'Kishoreganj',
    'Manikganj', 'Jhenaidah', 'Magura', 'Shariatpur', 'Munshiganj', 'Pirojpur',
    'Jhalokati', 'Patuakhali', 'Barguna', 'Satkhira', 'Narail', 'Gopalganj',
    'Madaripur', 'Rajbari', 'Meherpur', 'Chuadanga', 'Nilphamari', 'Kurigram',
    'Lalmonirhat', 'Gaibandha', 'Panchagarh', 'Thakurgaon', 'Naogaon', 'Natore',
    'Chapai Nawabganj', 'Joypurhat', 'Sunamganj', 'Sherpur', 'Jamalpur', 'Bagerhat',
    'Lakshmipur', 'Feni', 'Khagrachhari', 'Rangamati', 'Bandarban', 'Bhola',
].sort();

const weightMultiplier = (weight) => {
    if (weight <= 0.5) return 1;
    if (weight <= 1) return 1.2;
    if (weight <= 3) return 1.5;
    if (weight <= 5) return 1.8;
    if (weight <= 10) return 2.2;
    return 2.8;
};

const PricingCalculator = () => {
    usePageMeta({
        title: 'Parcel Delivery Pricing Calculator | ZaDex Bangladesh',
        description: 'Calculate exact parcel delivery rates across Bangladesh by weight, parcel type, and origin-destination district.',
        path: '/pricing',
    });
    const [parcelType, setParcelType] = useState('small');
    const [pickup, setPickup] = useState('Dhaka');
    const [destination, setDestination] = useState('Chattogram');
    const [weight, setWeight] = useState('1');

    const selectedParcel = parcelOptions.find((p) => p.value === parcelType) || parcelOptions[1];

    const estimate = useMemo(() => {
        const w = parseFloat(weight);
        if (!parcelType || !pickup || !destination || isNaN(w) || w <= 0 || w > 30) {
            return { valid: false, error: w > 30 ? 'Max weight is 30 kg' : '' };
        }
        const base = selectedParcel.base;
        const wMult = weightMultiplier(w);
        const isSameCity = pickup === destination;
        const dMult = isSameCity ? 1 : 1.6;
        const total = Math.ceil(base * wMult * dMult);
        return {
            valid: true,
            total,
            base,
            wMult,
            dMult,
            isSameCity,
            weight: w,
            error: '',
        };
    }, [parcelType, pickup, destination, weight, selectedParcel.base]);

    const handleReset = () => {
        setParcelType('small');
        setPickup('');
        setDestination('');
        setWeight('');
    };

    const selectClass =
        'w-full pl-10 pr-8 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 text-gray-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#03373D]/30 focus:border-[#03373D] transition-colors duration-150 appearance-none cursor-pointer';

    return (
        <div className="bg-[#F6F7F7] py-12 lg:py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                    <div>
                        <p className="text-xs font-medium text-[#0d9051] mb-1.5">Upfront delivery rates</p>
                        <h1 className="text-3xl sm:text-4xl font-semibold text-gray-900 tracking-tight">
                            Pricing Calculator
                        </h1>
                    </div>
                    <p className="text-sm text-gray-500 max-w-md">
                        Pick item type, route, and weight to see your live fare breakdown across all 64 districts.
                    </p>
                </div>

                {/* Unified Stretched Split Card */}
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                    {/* Left: Interactive Controls */}
                    <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
                        {/* Parcel Type Chips */}
                        <div>
                            <div className="flex items-center justify-between mb-2.5">
                                <label className="text-sm font-medium text-gray-800">1. Parcel type</label>
                                <span className="text-xs text-gray-400">Base same-city rate</span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {parcelOptions.map((opt) => {
                                    const active = parcelType === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => setParcelType(opt.value)}
                                            className={`px-3 py-2.5 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                                                active
                                                    ? 'border-[#03373D] bg-[#03373D]/5 text-[#03373D]'
                                                    : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                                            }`}
                                        >
                                            <span className="block text-xs font-semibold truncate">{opt.label}</span>
                                            <span className="block text-xs text-gray-500 tabular-nums mt-0.5">৳{opt.base}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Route Selects */}
                        <div>
                            <label className="block text-sm font-medium text-gray-800 mb-2.5">2. Route</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                    </div>
                                    <select
                                        aria-label="Pickup District"
                                        value={pickup}
                                        onChange={(e) => setPickup(e.target.value)}
                                        className={selectClass}
                                    >
                                        <option value="">Pickup district</option>
                                        {districts.map((d) => (
                                            <option key={d} value={d}>{d}</option>
                                        ))}
                                    </select>
                                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                </div>

                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <span className="w-2 h-2 rounded-full bg-rose-500" />
                                    </div>
                                    <select
                                        aria-label="Delivery District"
                                        value={destination}
                                        onChange={(e) => setDestination(e.target.value)}
                                        className={selectClass}
                                    >
                                        <option value="">Delivery district</option>
                                        {districts.map((d) => (
                                            <option key={d} value={d}>{d}</option>
                                        ))}
                                    </select>
                                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Weight Input + Quick Picks */}
                        <div>
                            <div className="flex items-center justify-between mb-2.5">
                                <label htmlFor="weight" className="text-sm font-medium text-gray-800">3. Weight (kg)</label>
                                <div className="flex items-center gap-1.5">
                                    {quickWeights.map((qw) => (
                                        <button
                                            key={qw}
                                            type="button"
                                            onClick={() => setWeight(qw)}
                                            className={`px-2 py-0.5 rounded-md text-xs font-medium tabular-nums transition-colors duration-150 cursor-pointer ${
                                                weight === qw
                                                    ? 'bg-[#03373D] text-white'
                                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                            }`}
                                        >
                                            {qw}kg
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="relative">
                                <input
                                    id="weight"
                                    type="number"
                                    step="0.1"
                                    min="0.1"
                                    max="30"
                                    value={weight}
                                    onChange={(e) => setWeight(e.target.value)}
                                    placeholder="Enter weight up to 30 kg"
                                    className="w-full pl-4 pr-14 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 text-gray-800 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#03373D]/30 focus:border-[#03373D] transition-colors duration-150 tabular-nums"
                                />
                                <span className="absolute inset-y-0 right-4 flex items-center text-xs font-semibold text-gray-400 pointer-events-none">
                                    KG
                                </span>
                            </div>
                            {estimate.error && (
                                <p className="text-xs text-red-600 font-medium mt-1.5">{estimate.error}</p>
                            )}
                        </div>
                    </div>

                    {/* Right: Live Fare Receipt */}
                    <div className="lg:col-span-5 bg-[#03373D] text-white p-6 sm:p-8 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between mb-6">
                                <span className="text-xs font-medium text-emerald-300">Live estimate</span>
                                {estimate.valid && (
                                    <span className="text-xs bg-white/15 px-2.5 py-1 rounded-full font-medium">
                                        {estimate.isSameCity ? 'Same City · 1×' : 'Inter-City · 1.6×'}
                                    </span>
                                )}
                            </div>

                            <div className="mb-6">
                                <p className="text-5xl font-semibold tabular-nums tracking-tight">
                                    {estimate.valid ? `৳${estimate.total}` : '৳—'}
                                </p>
                                <p className="text-xs text-white/70 mt-1.5">
                                    {estimate.valid
                                        ? `${pickup} to ${destination} · ${estimate.weight} kg`
                                        : 'Select route and weight to preview fare'}
                                </p>
                            </div>

                            <div className="border-t border-white/15 pt-4 space-y-2.5 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-white/70">Base ({selectedParcel.label})</span>
                                    <span className="font-medium tabular-nums">৳{selectedParcel.base}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-white/70">Weight multiplier</span>
                                    <span className="font-medium tabular-nums">
                                        {estimate.valid ? `×${estimate.wMult}` : '—'}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-white/70">Distance multiplier</span>
                                    <span className="font-medium tabular-nums">
                                        {estimate.valid ? `×${estimate.dMult}` : '—'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 mt-6 border-t border-white/15 flex items-center gap-3">
                            <button
                                type="button"
                                onClick={handleReset}
                                className="px-4 py-2.5 rounded-xl border border-white/25 text-white/85 text-xs font-semibold hover:bg-white/10 transition-colors duration-150 cursor-pointer"
                            >
                                Reset
                            </button>
                            <Link
                                to="/add-parcel"
                                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#03373D] text-sm font-semibold hover:bg-gray-100 transition-colors duration-150"
                            >
                                Book this parcel
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Compact Policy Strip */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                    <div className="bg-white rounded-xl border border-gray-200 px-5 py-4">
                        <p className="text-xs font-semibold text-gray-900 mb-1">Weight tiers</p>
                        <p className="text-xs text-gray-500 tabular-nums">
                            ≤0.5 kg (1×) · ≤1 kg (1.2×) · ≤3 kg (1.5×) · ≤5 kg (1.8×) · ≤10 kg (2.2×) · &gt;10 kg (2.8×)
                        </p>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 px-5 py-4">
                        <p className="text-xs font-semibold text-gray-900 mb-1">Same city vs Inter-city</p>
                        <p className="text-xs text-gray-500">
                            Same-district routes use 1× base rate; inter-district routes apply a 1.6× distance multiplier.
                        </p>
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 px-5 py-4">
                        <p className="text-xs font-semibold text-gray-900 mb-1">Weight limit</p>
                        <p className="text-xs text-gray-500">
                            Standard courier accepts up to 30 kg per parcel. Special handling is included for fragile items.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PricingCalculator;
