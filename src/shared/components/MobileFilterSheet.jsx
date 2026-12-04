import { useEffect } from 'react';

export const FilterTriggerButton = ({ onClick, activeCount = 0 }) => (
    <button
        type="button"
        onClick={onClick}
        className={`lg:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer shrink-0 ${
            activeCount > 0
                ? 'border-[#03373D] bg-[#03373D]/5 text-[#03373D]'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
        }`}
    >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
        <span>Filter</span>
        {activeCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#03373D] text-white text-[10px] font-semibold tabular-nums">
                {activeCount}
            </span>
        )}
    </button>
);

const MobileFilterSheet = ({ open, onClose, title = 'Filters', onReset, activeCount = 0, children }) => {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 lg:hidden flex items-end">
            <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px]" onClick={onClose} />
            <div className="relative w-full bg-white rounded-t-2xl border-t border-gray-200 shadow-2xl max-h-[82vh] flex flex-col overscroll-y-contain pb-[env(safe-area-inset-bottom)]">
                <div className="pt-2.5 pb-1 flex justify-center">
                    <span className="w-10 h-1 rounded-full bg-gray-300" />
                </div>
                <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-gray-900">{title}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                        aria-label="Close filters"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto">
                    {children}
                </div>

                <div className="px-5 py-3.5 border-t border-gray-100 bg-gray-50/70 flex items-center gap-2.5">
                    {onReset && (
                        <button
                            type="button"
                            onClick={() => {
                                onReset();
                                onClose();
                            }}
                            disabled={activeCount === 0}
                            className="flex-1 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
                        >
                            Reset
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-2.5 rounded-xl bg-[#03373D] text-xs font-semibold text-white hover:bg-[#025a63] cursor-pointer"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MobileFilterSheet;
