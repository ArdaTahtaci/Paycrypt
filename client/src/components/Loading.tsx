export function Loading() {
    return (
        <div className="flex flex-col items-center justify-center py-4">

            {/* Büyük rakam kısmı */}
            <div className="relative w-24 h-7 bg-gray-700/30 rounded-md overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-400/30 to-transparent animate-[shimmer_1.6s_infinite]" />
            </div>

            {/* Altındaki çizgi kısmı */}
            <div className="relative mt-3 w-14 h-2 bg-gray-700/20 rounded-md overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-400/30 to-transparent animate-[shimmer_1.6s_infinite]" />
            </div>

        </div>
    );
}
