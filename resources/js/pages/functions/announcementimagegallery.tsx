type AnnouncementImageGalleryProps = {
    images: string[];
    title: string;
    onOpen: (index: number) => void;
    className?: string;
};

export default function AnnouncementImageGallery({
    images,
    title,
    onOpen,
    className = '',
}: AnnouncementImageGalleryProps) {
    if (images.length < 2) return null;

    const visibleImages = images.slice(0, 5);
    const usesFiveTileLayout = images.length >= 5;
    const gridColumns = usesFiveTileLayout ? 'grid-cols-6' : 'grid-cols-2';
    const remaining = images.length - visibleImages.length;

    return (
        <div className={`grid ${gridColumns} gap-1 overflow-hidden rounded-xl bg-slate-100 ${className}`}>
            {visibleImages.map((image, index) => {
                const isLast = index === visibleImages.length - 1;
                const tileColumns = usesFiveTileLayout
                    ? index < 2 ? 'col-span-3' : 'col-span-2'
                    : '';
                const tileLayout = !usesFiveTileLayout && images.length === 3 && index === 0
                    ? 'row-span-2'
                    : '';

                return (
                    <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            onOpen(index);
                        }}
                        aria-label={`View image ${index + 1} of ${images.length}`}
                        className={`group/img relative aspect-square overflow-hidden bg-slate-900 ${tileColumns} ${tileLayout}`}
                    >
                        <img
                            src={image}
                            alt={`${title} — ${index + 1}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                        />
                        {isLast && remaining > 0 && (
                            <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 text-2xl font-extrabold text-white">
                                +{remaining}
                            </span>
                        )}
                        <span className="absolute inset-0 bg-black/0 transition-colors group-hover/img:bg-black/10" />
                    </button>
                );
            })}
        </div>
    );
}
