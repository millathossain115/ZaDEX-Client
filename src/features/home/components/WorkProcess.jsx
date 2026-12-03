const steps = [
    {
        num: '01',
        title: 'Book online',
        description: 'Enter sender, receiver, weight, and preferred pickup window to see the exact fare upfront.',
    },
    {
        num: '02',
        title: 'Doorstep pickup',
        description: 'A verified ZaDex rider collects the parcel from your address and scans it into the system.',
    },
    {
        num: '03',
        title: 'Hub sort & transit',
        description: 'Parcels route through regional hubs with timestamped status updates at every handoff.',
    },
    {
        num: '04',
        title: 'Delivered & settled',
        description: 'Recipient receives the parcel at their door; payments settle via bKash, Nagad, or card.',
    },
];

const WorkProcess = () => {
    return (
        <section className="bg-white py-16 lg:py-20 border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl mb-12">
                    <p className="text-xs font-medium text-[#0d9051] mb-2">How it works</p>
                    <h2 className="text-3xl font-semibold text-gray-900 tracking-tight">
                        From booking to doorstep in four clear steps
                    </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {steps.map((step, idx) => (
                        <div
                            key={step.num}
                            className={`pt-5 border-t-2 ${
                                idx === 0 ? 'border-[#03373D]' : 'border-gray-200'
                            }`}
                        >
                            <span className="text-xs font-mono font-semibold text-gray-400 tabular-nums">
                                {step.num}
                            </span>
                            <h3 className="text-lg font-semibold text-gray-900 mt-2 mb-2">
                                {step.title}
                            </h3>
                            <p className="text-sm text-gray-600 leading-relaxed">
                                {step.description}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default WorkProcess;
