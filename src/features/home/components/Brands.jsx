const Brands = () => {
    const images = Object.values(
        import.meta.glob('/src/assets/brands/*.{png,jpg,jpeg,svg}', { eager: true })
    ).map((mod) => mod.default);

    if (images.length === 0) return null;

    return (
        <section className="bg-white border-b border-gray-200 py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <p className="text-xs font-medium text-gray-500 text-center mb-6">
                    Trusted by retail and commerce teams across Bangladesh
                </p>
                <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-12">
                    {images.map((src, idx) => (
                        <img
                            key={idx}
                            src={src}
                            alt={`Partner brand ${idx + 1}`}
                            className="h-7 sm:h-8 w-auto object-contain opacity-90 hover:opacity-100 transition-opacity duration-150"
                        />
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Brands;
