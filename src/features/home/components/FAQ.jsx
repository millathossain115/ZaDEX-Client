import { useState } from 'react';
import { Link } from 'react-router-dom';

const faqs = [
    {
        question: 'How is delivery cost calculated?',
        answer: 'Pricing is based on parcel type (starting at ৳50 for documents and ৳80 for small parcels), weight tier, and whether the route is same-city (1×) or inter-city (1.6×). You can check exact fares in the pricing calculator before booking.',
    },
    {
        question: 'Which districts does ZaDex cover?',
        answer: 'ZaDex covers all 64 districts across 8 divisions in Bangladesh. Check the coverage map to see active pickup and delivery hubs in your area.',
    },
    {
        question: 'How do I track my parcel?',
        answer: 'After booking, use your parcel ID on the Track Parcel page in your dashboard to see timestamped pickup, hub, and delivery updates.',
    },
    {
        question: 'What payment methods are supported?',
        answer: 'You can pay delivery charges via bKash, Nagad, or card directly from your dashboard, with full transaction logs and PDF receipts.',
    },
    {
        question: 'How do I apply to become a ZaDex rider?',
        answer: 'Sign in and visit the Be a Rider page to submit your NID, driving license, and bike details. Our admin team reviews applications and notifies you once approved.',
    },
];

const FAQ = () => {
    const [openIndex, setOpenIndex] = useState(0);

    const toggle = (index) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <section id="faq" className="bg-[#F6F7F7] py-16 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    {/* Left: Header */}
                    <div className="lg:col-span-4">
                        <p className="text-xs font-medium text-[#0d9051] mb-2">FAQ</p>
                        <h2 className="text-3xl font-semibold text-gray-900 tracking-tight mb-3">
                            Common questions
                        </h2>
                        <p className="text-sm text-gray-600 leading-relaxed mb-6">
                            Details on pricing, district coverage, parcel tracking, and rider onboarding.
                        </p>
                        <Link
                            to="/about"
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#03373D] hover:text-[#025a63] transition-colors duration-150"
                        >
                            Learn more about ZaDex
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                        </Link>
                    </div>

                    {/* Right: Accordion */}
                    <div className="lg:col-span-8 divide-y divide-gray-200 bg-white rounded-2xl border border-gray-200 px-6">
                        {faqs.map((faq, index) => {
                            const isOpen = openIndex === index;
                            return (
                                <div key={faq.question}>
                                    <button
                                        type="button"
                                        onClick={() => toggle(index)}
                                        className="w-full py-5 flex items-center justify-between text-left gap-4 cursor-pointer"
                                        aria-expanded={isOpen}
                                    >
                                        <span className="text-base font-medium text-gray-900">
                                            {faq.question}
                                        </span>
                                        <svg
                                            className={`w-5 h-5 text-gray-400 shrink-0 transition-transform duration-150 ${
                                                isOpen ? 'rotate-180 text-[#03373D]' : ''
                                            }`}
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </button>
                                    {isOpen && (
                                        <p className="pb-5 text-sm text-gray-600 leading-relaxed">
                                            {faq.answer}
                                        </p>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default FAQ;
