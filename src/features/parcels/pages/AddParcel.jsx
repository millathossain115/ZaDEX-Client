import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useAuth from '@/shared/hooks/useAuth';
import useAxiosSecure from '@/shared/hooks/useAxiosSecure';
import usePageMeta from '@/shared/hooks/usePageMeta';

const parcelTypes = [
    { value: 'document', label: 'Document', base: 50 },
    { value: 'small', label: 'Small (≤1 kg)', base: 80 },
    { value: 'medium', label: 'Medium (1–5 kg)', base: 120 },
    { value: 'large', label: 'Large (5–15 kg)', base: 180 },
    { value: 'fragile', label: 'Fragile', base: 150 },
    { value: 'liquid', label: 'Liquid', base: 160 },
    { value: 'electronics', label: 'Electronics', base: 200 },
];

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

const basePrices = {
    document: 50, small: 80, medium: 120, large: 180,
    fragile: 150, liquid: 160, electronics: 200,
};

const weightMultiplier = (weight) => {
    if (weight <= 0.5) return 1;
    if (weight <= 1) return 1.2;
    if (weight <= 3) return 1.5;
    if (weight <= 5) return 1.8;
    if (weight <= 10) return 2.2;
    return 2.8;
};

const calculateDeliveryCost = (parcelType, senderDistrict, receiverDistrict, weight) => {
    const base = basePrices[parcelType] || 80;
    const wMultiplier = weightMultiplier(weight);
    const isSameCity = senderDistrict === receiverDistrict;
    const distanceMultiplier = isSameCity ? 1 : 1.6;
    const total = Math.ceil(base * wMultiplier * distanceMultiplier);
    return { total, base, wMultiplier, distanceMultiplier, isSameCity };
};

const AddParcel = () => {
    const axiosSecure = useAxiosSecure();
    const { user } = useAuth();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const isDashboard = pathname.startsWith('/dashboard');
    usePageMeta({
        title: 'Book a Parcel Online | ZaDex Bangladesh',
        description: 'Schedule a door-to-door parcel pickup anywhere in Bangladesh with instant fare calculation and live tracking.',
        path: '/add-parcel',
    });

    const todayStr = new Date().toLocaleDateString('en-CA');

    // Parcel info
    const [parcelType, setParcelType] = useState('small');
    const [parcelName, setParcelName] = useState('');
    const [parcelWeight, setParcelWeight] = useState('');

    // Sender info
    const [senderName, setSenderName] = useState(user?.displayName || '');
    const [senderAddress, setSenderAddress] = useState('');
    const [senderPhone, setSenderPhone] = useState('');
    const [senderDistrict, setSenderDistrict] = useState('');
    const [pickupInstruction, setPickupInstruction] = useState('');

    // Receiver info
    const [receiverName, setReceiverName] = useState('');
    const [receiverAddress, setReceiverAddress] = useState('');
    const [receiverPhone, setReceiverPhone] = useState('');
    const [receiverDistrict, setReceiverDistrict] = useState('');
    const [deliveryInstruction, setDeliveryInstruction] = useState('');

    // Pickup time
    const [pickupDate, setPickupDate] = useState('');
    const [pickupTimeSlot, setPickupTimeSlot] = useState('');

    // UI state
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [costBreakdown, setCostBreakdown] = useState(null);
    const [confirmed, setConfirmed] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const liveEstimate = useMemo(() => {
        const w = parseFloat(parcelWeight);
        if (!parcelType || !senderDistrict || !receiverDistrict || isNaN(w) || w <= 0 || w > 30) {
            return null;
        }
        return calculateDeliveryCost(parcelType, senderDistrict, receiverDistrict, w);
    }, [parcelType, senderDistrict, receiverDistrict, parcelWeight]);

    const selectedTypeObj = parcelTypes.find(p => p.value === parcelType) || parcelTypes[1];

    const handleBookingClick = (e) => {
        e.preventDefault();

        if (!parcelType || !parcelName || !parcelWeight) {
            setError('Please fill in all parcel details.');
            return;
        }
        if (!senderName || !senderAddress || !senderPhone || !senderDistrict) {
            setError('Please fill in all sender details.');
            return;
        }
        if (!receiverName || !receiverAddress || !receiverPhone || !receiverDistrict) {
            setError('Please fill in all receiver details.');
            return;
        }
        if (!pickupDate || !pickupTimeSlot) {
            setError('Please select a pickup date and time slot.');
            return;
        }
        if (pickupDate < todayStr) {
            setError('Pickup date cannot be in the past.');
            return;
        }

        const w = parseFloat(parcelWeight);
        if (isNaN(w) || w <= 0) {
            setError('Please enter a valid weight greater than 0.');
            return;
        }
        if (w > 30) {
            setError('Maximum weight allowed is 30 kg.');
            return;
        }

        setError('');

        const breakdown = calculateDeliveryCost(parcelType, senderDistrict, receiverDistrict, w);
        setCostBreakdown({
            ...breakdown,
            parcelTypeName: selectedTypeObj.label,
            parcelName,
            weight: w,
            senderName,
            senderAddress,
            senderPhone,
            senderDistrict,
            pickupInstruction,
            receiverName,
            receiverAddress,
            receiverPhone,
            receiverDistrict,
            deliveryInstruction,
            pickupDate,
            pickupTimeSlot,
        });
        setShowModal(true);
    };

    const handleConfirm = async () => {
        setIsSubmitting(true);
        try {
            const parcelData = {
                parcelType,
                parcelTypeName: costBreakdown.parcelTypeName,
                parcelName,
                parcelWeight: costBreakdown.weight,
                senderName,
                senderAddress,
                senderPhone,
                senderDistrict,
                pickupInstruction,
                receiverName,
                receiverAddress,
                receiverPhone,
                receiverDistrict,
                deliveryInstruction,
                pickupDate,
                pickupTimeSlot,
                basePrice: costBreakdown.base,
                weightMultiplier: costBreakdown.wMultiplier,
                distanceMultiplier: costBreakdown.distanceMultiplier,
                totalCost: costBreakdown.total,
                isSameCity: costBreakdown.isSameCity,
                status: 'Pending',
                bookedAt: new Date().toISOString(),
                email: user?.email,
            };

            await axiosSecure.post('/parcels', parcelData);

            setConfirmed(true);
            setIsSubmitting(false);
            setTimeout(() => {
                setShowModal(false);
                setConfirmed(false);
                setParcelType('small'); setParcelName(''); setParcelWeight('');
                setSenderName(user?.displayName || ''); setSenderAddress(''); setSenderPhone(''); setSenderDistrict(''); setPickupInstruction('');
                setReceiverName(''); setReceiverAddress(''); setReceiverPhone(''); setReceiverDistrict(''); setDeliveryInstruction('');
                setPickupDate(''); setPickupTimeSlot('');
                setCostBreakdown(null);
                navigate('/dashboard');
            }, 2000);
        } catch (err) {
            setIsSubmitting(false);
            setShowModal(false);
            console.error('Failed to book parcel:', err);
            setError('Failed to book parcel. Please try again.');
        }
    };

    const inputClass =
        'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50/70 text-gray-800 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#03373D]/30 focus:border-[#03373D] focus:bg-white transition-colors duration-150';
    const selectClass = `${inputClass} appearance-none cursor-pointer pr-8`;
    const labelClass = 'block text-xs font-medium text-gray-600 mb-1';

    return (
        <div className={isDashboard ? '' : 'bg-[#F6F7F7] py-8 lg:py-10'}>
            <div className={isDashboard ? 'w-full' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'}>
                {/* Header */}
                <div className="mb-6">
                    <p className="text-xs font-medium text-[#0d9051] mb-1">New booking</p>
                    <h1 className="text-2xl sm:text-3xl font-semibold text-gray-900 tracking-tight">
                        Book a Parcel
                    </h1>
                </div>

                <form onSubmit={handleBookingClick} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Unified Form Card */}
                    <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 divide-y divide-gray-200">
                        {/* 1. Parcel Details */}
                        <div className="p-6 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">1. Parcel Details</h2>

                            <div>
                                <label className={labelClass}>Parcel Type</label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {parcelTypes.map((type) => {
                                        const active = parcelType === type.value;
                                        return (
                                            <button
                                                key={type.value}
                                                type="button"
                                                onClick={() => setParcelType(type.value)}
                                                className={`px-3 py-2 rounded-xl border text-left transition-colors duration-150 cursor-pointer ${
                                                    active
                                                        ? 'border-[#03373D] bg-[#03373D]/5 text-[#03373D]'
                                                        : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                                }`}
                                            >
                                                <span className="block text-xs font-semibold truncate">{type.label}</span>
                                                <span className="block text-xs text-gray-500 tabular-nums">৳{type.base}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="parcelName" className={labelClass}>Parcel Name</label>
                                    <input
                                        id="parcelName"
                                        type="text"
                                        value={parcelName}
                                        onChange={(e) => setParcelName(e.target.value)}
                                        placeholder="e.g. Books, Laptop, Gift"
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="parcelWeight" className={labelClass}>Weight (kg)</label>
                                    <div className="relative">
                                        <input
                                            id="parcelWeight"
                                            type="number"
                                            step="0.1"
                                            min="0.1"
                                            max="30"
                                            value={parcelWeight}
                                            onChange={(e) => setParcelWeight(e.target.value)}
                                            placeholder="0.5 – 30"
                                            className={`${inputClass} pr-10 tabular-nums`}
                                        />
                                        <span className="absolute inset-y-0 right-3.5 flex items-center text-xs font-medium text-gray-400 pointer-events-none">
                                            kg
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 2. Sender & Receiver */}
                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Sender */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                    <h2 className="text-base font-semibold text-gray-900">2. Sender &amp; Pickup</h2>
                                </div>

                                <div>
                                    <label htmlFor="senderName" className={labelClass}>Full Name</label>
                                    <input id="senderName" type="text" value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Sender name" className={inputClass} />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label htmlFor="senderPhone" className={labelClass}>Phone</label>
                                        <input id="senderPhone" type="tel" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="017XXXXXXXX" className={`${inputClass} tabular-nums`} />
                                    </div>
                                    <div>
                                        <label htmlFor="senderDistrict" className={labelClass}>District</label>
                                        <div className="relative">
                                            <select id="senderDistrict" value={senderDistrict} onChange={(e) => setSenderDistrict(e.target.value)} className={selectClass}>
                                                <option value="">Select</option>
                                                {districts.map((d) => (<option key={d} value={d}>{d}</option>))}
                                            </select>
                                            <svg className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="senderAddress" className={labelClass}>Pickup Address</label>
                                    <input id="senderAddress" type="text" value={senderAddress} onChange={(e) => setSenderAddress(e.target.value)} placeholder="House, road, area" className={inputClass} />
                                </div>

                                <div>
                                    <label htmlFor="pickupInstruction" className={labelClass}>Pickup Note <span className="text-gray-400">(Optional)</span></label>
                                    <input id="pickupInstruction" type="text" value={pickupInstruction} onChange={(e) => setPickupInstruction(e.target.value)} placeholder="e.g. Call before arrival" className={inputClass} />
                                </div>
                            </div>

                            {/* Receiver */}
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                                    <h2 className="text-base font-semibold text-gray-900">3. Receiver &amp; Delivery</h2>
                                </div>

                                <div>
                                    <label htmlFor="receiverName" className={labelClass}>Full Name</label>
                                    <input id="receiverName" type="text" value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="Receiver name" className={inputClass} />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label htmlFor="receiverPhone" className={labelClass}>Phone</label>
                                        <input id="receiverPhone" type="tel" value={receiverPhone} onChange={(e) => setReceiverPhone(e.target.value)} placeholder="018XXXXXXXX" className={`${inputClass} tabular-nums`} />
                                    </div>
                                    <div>
                                        <label htmlFor="receiverDistrict" className={labelClass}>District</label>
                                        <div className="relative">
                                            <select id="receiverDistrict" value={receiverDistrict} onChange={(e) => setReceiverDistrict(e.target.value)} className={selectClass}>
                                                <option value="">Select</option>
                                                {districts.map((d) => (<option key={d} value={d}>{d}</option>))}
                                            </select>
                                            <svg className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="receiverAddress" className={labelClass}>Delivery Address</label>
                                    <input id="receiverAddress" type="text" value={receiverAddress} onChange={(e) => setReceiverAddress(e.target.value)} placeholder="House, road, area" className={inputClass} />
                                </div>

                                <div>
                                    <label htmlFor="deliveryInstruction" className={labelClass}>Delivery Note <span className="text-gray-400">(Optional)</span></label>
                                    <input id="deliveryInstruction" type="text" value={deliveryInstruction} onChange={(e) => setDeliveryInstruction(e.target.value)} placeholder="e.g. Leave at reception" className={inputClass} />
                                </div>
                            </div>
                        </div>

                        {/* 4. Pickup Schedule */}
                        <div className="p-6 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">4. Pickup Schedule</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="pickupDate" className={labelClass}>Preferred Pickup Date</label>
                                    <input id="pickupDate" type="date" value={pickupDate} min={todayStr} onChange={(e) => setPickupDate(e.target.value)} className={`${inputClass} tabular-nums`} />
                                </div>
                                <div>
                                    <label htmlFor="pickupTimeSlot" className={labelClass}>Time Slot</label>
                                    <div className="relative">
                                        <select id="pickupTimeSlot" value={pickupTimeSlot} onChange={(e) => setPickupTimeSlot(e.target.value)} className={selectClass}>
                                            <option value="">Select a time slot</option>
                                            <option value="9:00 AM - 11:00 AM">9:00 AM - 11:00 AM</option>
                                            <option value="11:00 AM - 1:00 PM">11:00 AM - 1:00 PM</option>
                                            <option value="1:00 PM - 3:00 PM">1:00 PM - 3:00 PM</option>
                                            <option value="3:00 PM - 5:00 PM">3:00 PM - 5:00 PM</option>
                                            <option value="5:00 PM - 7:00 PM">5:00 PM - 7:00 PM</option>
                                        </select>
                                        <svg className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right: Sticky Live Fare Summary */}
                    <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
                        <div className="bg-[#03373D] text-white rounded-2xl p-6 space-y-5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-emerald-300">Booking summary</span>
                                {liveEstimate && (
                                    <span className="text-xs bg-white/15 px-2.5 py-0.5 rounded-full font-medium">
                                        {liveEstimate.isSameCity ? 'Same City' : 'Inter-City'}
                                    </span>
                                )}
                            </div>

                            <div>
                                <p className="text-4xl font-semibold tabular-nums tracking-tight">
                                    {liveEstimate ? `৳${liveEstimate.total}` : '৳—'}
                                </p>
                                <p className="text-xs text-white/70 mt-1">
                                    {liveEstimate
                                        ? `${senderDistrict} to ${receiverDistrict} · ${parcelWeight} kg`
                                        : 'Fill type, districts, and weight for live fare'}
                                </p>
                            </div>

                            <div className="border-t border-white/15 pt-4 space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-white/70">Base ({selectedTypeObj.label})</span>
                                    <span className="font-medium tabular-nums">৳{selectedTypeObj.base}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-white/70">Weight multiplier</span>
                                    <span className="font-medium tabular-nums">{liveEstimate ? `×${liveEstimate.wMultiplier}` : '—'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-white/70">Distance multiplier</span>
                                    <span className="font-medium tabular-nums">{liveEstimate ? `×${liveEstimate.distanceMultiplier}` : '—'}</span>
                                </div>
                            </div>

                            {error && (
                                <div className="p-3 bg-red-500/20 border border-red-400/40 rounded-xl text-xs text-red-100">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                id="confirmBookingBtn"
                                className="w-full py-3 bg-white text-[#03373D] font-semibold text-sm rounded-xl hover:bg-gray-100 transition-colors duration-150 active:scale-[0.99] cursor-pointer"
                            >
                                Review &amp; Confirm Booking
                            </button>
                        </div>
                    </div>
                </form>
            </div>

            {/* Confirmation Modal */}
            {showModal && costBreakdown && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/50" onClick={() => !confirmed && setShowModal(false)} />

                    <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        {confirmed ? (
                            <div className="p-10 text-center">
                                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5">
                                    <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                                <h3 className="text-2xl font-semibold text-gray-900 mb-2">Booking Confirmed</h3>
                                <p className="text-gray-500 text-sm">Your parcel has been booked. Redirecting to your parcels...</p>
                            </div>
                        ) : (
                            <>
                                <div className="bg-[#03373D] rounded-t-2xl p-6 text-white">
                                    <div className="flex items-center justify-between mb-3">
                                        <h3 className="text-lg font-semibold">Confirm Booking</h3>
                                        <button type="button" onClick={() => setShowModal(false)} className="w-8 h-8 bg-white/15 rounded-full flex items-center justify-center hover:bg-white/25 transition-colors duration-150 cursor-pointer">
                                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                    <div className="flex items-baseline justify-between">
                                        <p className="text-3xl font-semibold tabular-nums">৳{costBreakdown.total}</p>
                                        <span className="text-xs bg-white/15 px-2.5 py-1 rounded-full font-medium">
                                            {costBreakdown.isSameCity ? 'Same City' : 'Inter-City'}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-6 space-y-4 text-sm">
                                    <div className="bg-gray-50 rounded-xl p-4 space-y-2 border border-gray-200">
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Parcel</span>
                                            <span className="font-medium text-gray-900">{costBreakdown.parcelName} ({costBreakdown.parcelTypeName}, {costBreakdown.weight} kg)</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Route</span>
                                            <span className="font-medium text-gray-900">{costBreakdown.senderDistrict} → {costBreakdown.receiverDistrict}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Pickup</span>
                                            <span className="font-medium text-gray-900 tabular-nums">{costBreakdown.pickupDate} · {costBreakdown.pickupTimeSlot}</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                                            <p className="text-xs font-medium text-emerald-700 mb-1">Sender</p>
                                            <p className="font-semibold text-gray-900 truncate">{costBreakdown.senderName}</p>
                                            <p className="text-xs text-gray-500 tabular-nums">{costBreakdown.senderPhone}</p>
                                        </div>
                                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                                            <p className="text-xs font-medium text-rose-700 mb-1">Receiver</p>
                                            <p className="font-semibold text-gray-900 truncate">{costBreakdown.receiverName}</p>
                                            <p className="text-xs text-gray-500 tabular-nums">{costBreakdown.receiverPhone}</p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleConfirm}
                                        disabled={isSubmitting}
                                        id="finalConfirmBtn"
                                        className={`w-full py-3.5 text-white font-semibold text-sm rounded-xl transition-colors duration-150 flex items-center justify-center gap-2 ${
                                            isSubmitting ? 'bg-[#03373D]/60 cursor-not-allowed' : 'bg-[#03373D] hover:bg-[#025a63] cursor-pointer'
                                        }`}
                                    >
                                        {isSubmitting ? 'Booking...' : 'Confirm & Book Parcel'}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AddParcel;
