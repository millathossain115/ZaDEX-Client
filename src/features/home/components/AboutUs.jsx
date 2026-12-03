import { useState } from 'react';
import { Link } from 'react-router-dom';
import usePageMeta from '@/shared/hooks/usePageMeta';

const tabs = [
    {
        id: 'story',
        label: 'Story',
        heading: 'Our Story',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
        ),
        content: [
            "Zadex started in 2022 in Dhaka with five riders and a straightforward goal: make parcel delivery across Bangladesh faster, safer, and easier to track.",
            "From a small dispatch desk in Mirpur, demand grew quickly as senders relied on timestamped tracking and careful handling. Within months, operations expanded to Chattogram, Rajshahi, and Sylhet.",
            "Today, Zadex connects all 64 districts with over 200 service centers and dedicated riders across every division."
        ]
    },
    {
        id: 'mission',
        label: 'Mission',
        heading: 'Our Mission',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
        ),
        content: [
            "We build reliable, affordable delivery infrastructure for individuals, small shop owners, and growing commerce teams across Bangladesh.",
            "By investing in district hubs, rider training, and real-time dispatch software, we bridge urban convenience and nationwide reach.",
            "Every parcel carries someone's commitment — transparent pricing, live status logs, and responsive support keep that promise intact."
        ]
    },
    {
        id: 'success',
        label: 'Milestones',
        heading: 'Key Milestones',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
        ),
        content: [
            "Over 5 million parcels delivered with a 98.7% on-time rate across 50,000+ merchants and individual senders.",
            "Scaled from 5 riders in one city to 3,000+ riders, 200+ service centers, and 15,000+ daily deliveries across all 64 districts.",
            "From a shop owner in Rangpur shipping nationwide to a Dhaka startup scaling daily orders, reliable logistics powers every milestone."
        ]
    },
    {
        id: 'team',
        label: 'Team & Network',
        heading: 'Team & Network',
        icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
        ),
        content: [
            "Behind Zadex is a team of 500+ full-time operations, engineering, and support staff alongside 3,000+ verified delivery riders.",
            "Every rider completes NID and license verification before onboarding, backed by route tools and transparent earnings tracking.",
            "We also partner with local businesses and social enterprises across Bangladesh to keep regional shipping accessible."
        ]
    }
];

const milestones = [
    { year: '2022', text: 'Launched in Mirpur, Dhaka with 5 riders' },
    { year: '2023', text: 'Expanded hubs to Chattogram, Rajshahi & Sylhet' },
    { year: '2024+', text: 'Full 64-district coverage & 200+ service centers' },
];

const principles = [
    {
        title: 'Upfront pricing',
        description: 'Know your exact delivery charge by weight and route before confirming a booking.',
        iconPath: 'M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
    },
    {
        title: 'Verified riders',
        description: 'Every rider application is reviewed with NID and driving license checks.',
        iconPath: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
    },
    {
        title: 'End-to-end visibility',
        description: 'Track every scan from pickup to regional hub handoff and doorstep delivery.',
        iconPath: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z M15 11a3 3 0 11-6 0 3 3 0 016 0z',
    },
];

const AboutUs = () => {
    usePageMeta({
        title: 'About ZaDex — Nationwide Courier Network in Bangladesh',
        description: 'Learn how ZaDex connects all 64 districts in Bangladesh with fast door-to-door parcel delivery, dedicated riders, and live tracking.',
        path: '/about',
    });
    const [activeTab, setActiveTab] = useState('story');
    const activeContent = tabs.find(t => t.id === activeTab);

    return (
        <div className="bg-[#F6F7F7] min-h-screen">
            {/* Hero Split */}
            <section className="border-b border-gray-200 bg-[#F6F7F7]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                        <div className="lg:col-span-7 space-y-5">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-gray-200 text-xs font-medium text-[#03373D]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0d9051]" />
                                Founded 2022 · Dhaka, Bangladesh
                            </div>
                            <h1 className="text-4xl sm:text-5xl font-semibold text-gray-900 tracking-tight leading-[1.12]">
                                Built to move parcels reliably across all 64 districts.
                            </h1>
                            <p className="text-base sm:text-lg text-gray-600 max-w-xl leading-relaxed">
                                ZaDex connects individuals, online shops, and enterprises with verified riders, regional hubs, and live shipment tracking.
                            </p>
                            <div className="flex flex-wrap gap-3 pt-1">
                                <Link
                                    to="/add-parcel"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#03373D] text-white text-sm font-semibold hover:bg-[#025a63] transition-colors duration-150"
                                >
                                    Book a parcel
                                </Link>
                                <Link
                                    to="/coverage"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 text-sm font-semibold hover:border-gray-300 hover:bg-gray-50 transition-colors duration-150"
                                >
                                    Explore coverage map
                                </Link>
                            </div>
                        </div>

                        {/* Visual Network Card */}
                        <div className="lg:col-span-5">
                            <div className="bg-[#03373D] text-white rounded-2xl p-6 sm:p-7">
                                <div className="flex items-center justify-between mb-6">
                                    <div>
                                        <p className="text-xs text-emerald-300 font-medium">Network footprint</p>
                                        <p className="text-lg font-semibold mt-0.5">Nationwide Courier Grid</p>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full bg-white/10 text-xs font-medium text-white/90">
                                        8 Divisions
                                    </span>
                                </div>

                                {/* Route Corridor Visual */}
                                <div className="bg-white/5 border border-white/10 rounded-xl p-4 mb-6">
                                    <div className="flex items-center justify-between text-xs text-white/75 mb-3">
                                        <span>Mirpur Origin</span>
                                        <span>Central Hub</span>
                                        <span>64 Districts</span>
                                    </div>
                                    <div className="relative flex items-center justify-between">
                                        <div className="absolute left-2 right-2 h-0.5 bg-white/20" />
                                        <div className="absolute left-2 w-2/3 h-0.5 bg-emerald-400" />
                                        <span className="relative z-10 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-4 ring-[#03373D]" />
                                        <span className="relative z-10 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-4 ring-[#03373D]" />
                                        <span className="relative z-10 w-3.5 h-3.5 rounded-full bg-white ring-4 ring-[#03373D]" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/15">
                                    <div>
                                        <p className="text-2xl font-semibold tabular-nums">64</p>
                                        <p className="text-xs text-white/70">Districts covered</p>
                                    </div>
                                    <div>
                                        <p className="text-2xl font-semibold tabular-nums">200+</p>
                                        <p className="text-xs text-white/70">Service centers</p>
                                    </div>
                                    <div>
                                        <p className="text-2xl font-semibold tabular-nums">98.7%</p>
                                        <p className="text-xs text-white/70">On-time delivery</p>
                                    </div>
                                    <div>
                                        <p className="text-2xl font-semibold tabular-nums">3,000+</p>
                                        <p className="text-xs text-white/70">Active riders</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Story / Mission / Milestones / Team */}
            <section className="bg-white border-b border-gray-200 py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                        {/* Left: Tabs + Timeline */}
                        <div className="lg:col-span-4 space-y-8">
                            <div className="space-y-1.5">
                                {tabs.map((tab) => {
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-left transition-colors duration-150 cursor-pointer ${
                                                isActive
                                                    ? 'bg-[#03373D] text-white'
                                                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                            }`}
                                        >
                                            {tab.icon}
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="border-t border-gray-200 pt-6">
                                <p className="text-xs font-medium text-gray-500 mb-4">Growth timeline</p>
                                <div className="space-y-4">
                                    {milestones.map((m) => (
                                        <div key={m.year} className="flex items-start gap-3">
                                            <span className="text-xs font-mono font-semibold text-[#03373D] bg-[#03373D]/10 px-2 py-0.5 rounded shrink-0 tabular-nums">
                                                {m.year}
                                            </span>
                                            <p className="text-xs text-gray-600 leading-relaxed">{m.text}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Right: Active Content */}
                        <div className="lg:col-span-8">
                            {activeContent && (
                                <div className="bg-[#F6F7F7] rounded-2xl border border-gray-200 p-7 sm:p-10">
                                    <div className="flex items-center gap-3 mb-6">
                                        <div className="w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center text-[#03373D]">
                                            {activeContent.icon}
                                        </div>
                                        <h2 className="text-2xl font-semibold text-gray-900">
                                            {activeContent.heading}
                                        </h2>
                                    </div>
                                    <div className="space-y-4">
                                        {activeContent.content.map((paragraph, idx) => (
                                            <p key={idx} className="text-gray-700 leading-relaxed text-base">
                                                {paragraph}
                                            </p>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Principles */}
            <section className="py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {principles.map((item) => (
                            <div key={item.title} className="bg-white rounded-2xl border border-gray-200 p-6">
                                <div className="w-10 h-10 rounded-lg bg-[#03373D]/10 text-[#03373D] flex items-center justify-center mb-4">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.iconPath} />
                                    </svg>
                                </div>
                                <h3 className="text-base font-semibold text-gray-900 mb-1.5">{item.title}</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">{item.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    );
};

export default AboutUs;
