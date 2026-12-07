import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import ClientNotificationDropdown from './ClientNotificationDropdown';
import ClientNavbar from './ClientNavbar';

interface Announcement {
    id: number;
    title: string;
    category: 'Academic' | 'Event' | 'General' | 'Service';
    posted_by_office: string;
    date: string;
    content: string;
    content_html: string;
    image: string | null;
    /** NEW: multiple images. Falls back to [image] when absent. */
    images?: string[] | null;
    event_date: string | null;
    start_time: string | null;
    end_time: string | null;
    location: string | null;
    is_pinned?: boolean;
    is_urgent?: boolean;
    is_new?: boolean;
}

interface ClientHomeProps {
    announcements?: Announcement[];
    upcomingEvents?: Announcement[];
    newAnnouncementCount?: number;
    isLoading?: boolean;
    hasError?: boolean;
    user?: {
        name: string;
        course: string;
        year_level: string;
    };
}

type SortOption = 'newest' | 'oldest' | 'az';

// ============ URGENCY HEATMAP LOGIC ============
type UrgencyLevel = 'urgent' | 'soon' | 'info' | 'good_news' | 'pinned' | 'default';

interface UrgencyTheme {
    level: UrgencyLevel;
    label: string;
    bannerColor: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    bgTint: string;
    pulse?: boolean;
}

function getUrgencyTheme(ann: Announcement): UrgencyTheme {
    const now = new Date();
    let eventStart: Date | null = null;

    if (ann.event_date) {
        const timeStr = ann.start_time || '00:00';
        eventStart = new Date(`${ann.event_date}T${timeStr}`);
    }

    const diffMs = eventStart ? eventStart.getTime() - now.getTime() : 0;
    const diffHours = diffMs / (1000 * 60 * 60);

    if (ann.is_urgent) {
        return {
            level: 'urgent',
            label: 'Urgent',
            bannerColor: 'bg-red-600',
            badgeBg: 'bg-red-100',
            badgeText: 'text-red-700',
            badgeBorder: 'border-red-200',
            bgTint: 'bg-red-50',
            pulse: true,
        };
    }

    if (eventStart && diffHours > 0 && diffHours <= 24) {
        return {
            level: 'urgent',
            label: diffHours <= 1 ? 'Deadline < 1 hr' : `Starts in ${Math.round(diffHours)} hrs`,
            bannerColor: 'bg-red-600',
            badgeBg: 'bg-red-100',
            badgeText: 'text-red-700',
            badgeBorder: 'border-red-200',
            bgTint: 'bg-red-50',
            pulse: true,
        };
    }

    if (ann.is_pinned) {
        return {
            level: 'pinned',
            label: 'Pinned',
            bannerColor: 'bg-indigo-600',
            badgeBg: 'bg-indigo-100',
            badgeText: 'text-indigo-700',
            badgeBorder: 'border-indigo-200',
            bgTint: 'bg-indigo-50',
        };
    }

    if (eventStart && diffHours > 24 && diffHours <= 168) {
        const days = Math.ceil(diffHours / 24);
        return {
            level: 'soon',
            label: `Starts in ${days} days`,
            bannerColor: 'bg-amber-500',
            badgeBg: 'bg-amber-100',
            badgeText: 'text-amber-700',
            badgeBorder: 'border-amber-200',
            bgTint: 'bg-amber-50',
        };
    }

    const titleLower = ann.title.toLowerCase();
    const contentLower = ann.content.toLowerCase();
    const goodNewsKeywords = ['dean', 'award', 'achieve', 'winner', 'honor', 'congrat', 'success', 'top', 'passed', 'excellence', 'champion'];
    const isGoodNews = goodNewsKeywords.some(k => titleLower.includes(k) || contentLower.includes(k));

    if (isGoodNews) {
        return {
            level: 'good_news',
            label: 'Good News',
            bannerColor: 'bg-emerald-500',
            badgeBg: 'bg-emerald-100',
            badgeText: 'text-emerald-700',
            badgeBorder: 'border-emerald-200',
            bgTint: 'bg-emerald-50',
        };
    }

    if (ann.category === 'Event' || ann.category === 'Academic') {
        return {
            level: 'info',
            label: ann.category === 'Event' ? 'Upcoming Event' : 'Academic Info',
            bannerColor: 'bg-blue-500',
            badgeBg: 'bg-blue-100',
            badgeText: 'text-blue-700',
            badgeBorder: 'border-blue-200',
            bgTint: 'bg-blue-50',
        };
    }

    return {
        level: 'default',
        label: 'Notice',
        bannerColor: 'bg-slate-400',
        badgeBg: 'bg-slate-100',
        badgeText: 'text-slate-700',
        badgeBorder: 'border-slate-200',
        bgTint: 'bg-white',
    };
}

// ============ IMAGE HELPERS ============
function getAnnouncementImages(ann: Announcement): string[] {
    if (ann.images && ann.images.length > 0) return ann.images;
    if (ann.image) return [ann.image];
    return [];
}

export default function ClientHome({
    announcements = [],
    upcomingEvents = [],
    newAnnouncementCount = 0,
    isLoading = false,
    hasError = false,
    user = { name: 'Juan', course: 'BSIT', year_level: '3rd Year' },
}: ClientHomeProps) {
    const { auth } = usePage<any>().props;
    const userName = auth?.user?.name || user.name;
    const [currentTime, setCurrentTime] = useState(() => new Date());
    const [calendarDate, setCalendarDate] = useState(() => new Date());
    const hour = currentTime.getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

    const [activeFilter, setActiveFilter] = useState<
        'all' | 'Academic' | 'Event' | 'General' | 'Service'
    >('all');
    const [search, setSearch] = useState('');

    const [sortBy, setSortBy] = useState<SortOption>('newest');
    const [isSortOpen, setIsSortOpen] = useState(false);

    // State for Hero Auto Carousel
    const [heroIndex, setHeroIndex] = useState(0);
    const [isHeroHovered, setIsHeroHovered] = useState(false);

    // ============ LIGHTBOX STATE ============
    const [lightbox, setLightbox] = useState<{ images: string[]; index: number } | null>(null);
    const lightboxOpen = lightbox !== null;

    useEffect(() => {
        const intervalId = window.setInterval(() => setCurrentTime(new Date()), 60_000);
        return () => window.clearInterval(intervalId);
    }, []);

    useEffect(() => {
        const pollForAnnouncements = () => {
            if (document.visibilityState === 'visible') {
                router.reload({
                    only: ['announcements', 'upcomingEvents', 'unreadCount'],
                    showProgress: false,
                });
            }
        };
        const intervalId = window.setInterval(pollForAnnouncements, 15_000);

        document.addEventListener('visibilitychange', pollForAnnouncements);
        window.addEventListener('focus', pollForAnnouncements);

        return () => {
            window.clearInterval(intervalId);
            document.removeEventListener('visibilitychange', pollForAnnouncements);
            window.removeEventListener('focus', pollForAnnouncements);
        };
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (!target.closest('.sort-dropdown-container')) {
                setIsSortOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Lightbox keyboard + scroll lock
    useEffect(() => {
        if (!lightboxOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setLightbox(null);
            if (e.key === 'ArrowRight') {
                setLightbox((lb) =>
                    lb ? { ...lb, index: (lb.index + 1) % lb.images.length } : lb
                );
            }
            if (e.key === 'ArrowLeft') {
                setLightbox((lb) =>
                    lb
                        ? { ...lb, index: (lb.index - 1 + lb.images.length) % lb.images.length }
                        : lb
                );
            }
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = 'unset';
            window.removeEventListener('keydown', onKey);
        };
    }, [lightboxOpen]);

    const filteredAnnouncements = useMemo(() => {
        const query = search.trim().toLowerCase();
        let result = announcements.filter((announcement) => {
            const matchesCategory = activeFilter === 'all' || announcement.category === activeFilter;
            const matchesSearch = !query || [
                announcement.title,
                announcement.content,
                announcement.posted_by_office,
            ].some((value) => value.toLowerCase().includes(query));

            return matchesCategory && matchesSearch;
        });

        result = result.sort((a, b) => {
            if (a.is_urgent !== b.is_urgent) return a.is_urgent ? -1 : 1;
            if (sortBy === 'newest') return new Date(b.date).getTime() - new Date(a.date).getTime();
            if (sortBy === 'oldest') return new Date(a.date).getTime() - new Date(b.date).getTime();
            if (sortBy === 'az') return a.title.localeCompare(b.title);
            return 0;
        });

        return result;
    }, [activeFilter, announcements, search, sortBy]);

    const urgentAnnouncements = useMemo(() => {
        return filteredAnnouncements.filter(ann => getUrgencyTheme(ann).level === 'urgent');
    }, [filteredAnnouncements]);

    const feedAnnouncements = useMemo(() => {
        return filteredAnnouncements.filter(ann => getUrgencyTheme(ann).level !== 'urgent');
    }, [filteredAnnouncements]);

    // Auto-carousel effect for Hero
    useEffect(() => {
        if (urgentAnnouncements.length <= 1 || isHeroHovered) return;

        const interval = setInterval(() => {
            setHeroIndex((prev) => (prev + 1) % urgentAnnouncements.length);
        }, 5000);

        return () => clearInterval(interval);
    }, [urgentAnnouncements.length, isHeroHovered]);

    useEffect(() => {
        if (heroIndex >= urgentAnnouncements.length) {
            setHeroIndex(0);
        }
    }, [urgentAnnouncements.length, heroIndex]);

    const formatDate = (date: string) =>
        new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });

    const formatTime = (time: string | null) =>
        time
            ? new Date(`1970-01-01T${time}`).toLocaleTimeString(undefined, {
                  hour: 'numeric',
                  minute: '2-digit',
              })
            : '';

    const calendarWeekStart = new Date(
        calendarDate.getFullYear(),
        calendarDate.getMonth(),
        calendarDate.getDate() - calendarDate.getDay(),
    );
    const calendarWeekDays = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(calendarWeekStart);
        date.setDate(calendarWeekStart.getDate() + index);
        return date;
    });
    const calendarWeekEnd = calendarWeekDays[6];
    const todayKey = `${currentTime.getFullYear()}-${String(currentTime.getMonth() + 1).padStart(2, '0')}-${String(currentTime.getDate()).padStart(2, '0')}`;
    const eventsByDate = upcomingEvents.reduce<Record<string, Announcement[]>>((groupedEvents, event) => {
        if (event.event_date) {
            groupedEvents[event.event_date] = [...(groupedEvents[event.event_date] ?? []), event];
        }
        return groupedEvents;
    }, {});

    const getCategoryColor = (cat: string) => {
        switch (cat) {
            case 'Academic': return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'Event': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case 'General': return 'bg-slate-100 text-slate-700 border-slate-200';
            case 'Service': return 'bg-purple-100 text-purple-700 border-purple-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    // Open lightbox for a given announcement at a given index
    const openLightbox = (e: React.MouseEvent, images: string[], index: number) => {
        e.stopPropagation();
        setLightbox({ images, index });
    };

    return (
        <>
            <Head title="Home | COTIFY" />

            <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUpText { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes popIn { 0% { transform: scale(0); } 80% { transform: scale(1.2); } 100% { transform: scale(1); } }
                @keyframes pulse-urgent { 
                    0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.4); } 
                    50% { opacity: 0.9; box-shadow: 0 0 0 4px rgba(220, 38, 38, 0); } 
                }

                .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
                .animate-slide-up { animation: slideUpText 0.5s ease-out forwards; }
                .animate-pop-in { animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .animate-pulse-urgent { animation: pulse-urgent 2.5s ease-in-out infinite; }
            `}</style>

            <div className="font-sans text-slate-800 bg-slate-50 antialiased h-screen flex overflow-hidden relative">

                <ClientNavbar activePage="home" />

                <div className="flex-1 flex flex-col bg-transparent overflow-hidden relative w-full z-10">
                    
                    <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-20">
                        <div className="flex items-center gap-4">
                            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight hidden sm:block">Home</h2>
                        </div>
                        
                        <div className="flex items-center gap-3 sm:gap-4">
                            <ClientNotificationDropdown variant="light" />
                        </div>
                    </header>

                    <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
                        <div className="max-w-[1400px] mx-auto animate-slide-up">
                            
                            {/* Greeting & Filters */}
                            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                                        {greeting}, {userName.split(' ')[0]}
                                    </h1>
                                    <p className="mt-1 text-sm sm:text-base text-slate-500">
                                        {user.course} · {user.year_level} · <span className="text-blue-600 font-bold">{newAnnouncementCount} new announcements</span>
                                    </p>
                                </div>
                                
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                    <label className="relative block w-full shrink-0 sm:w-56">
                                        <span className="sr-only">Search announcements</span>
                                        <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400" aria-hidden="true"></i>
                                        <input
                                            type="search"
                                            value={search}
                                            onChange={(event) => setSearch(event.currentTarget.value)}
                                            placeholder="Search announcements..."
                                            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs font-medium text-slate-800 outline-none transition focus:border-ctu-lightblue focus:ring-2 focus:ring-blue-500/10"
                                        />
                                    </label>
                                    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                                        {['all', 'Academic', 'Event', 'General', 'Service'].map((tab) => (
                                            <button
                                                key={tab}
                                                onClick={() => setActiveFilter(tab as typeof activeFilter)}
                                                className={`rounded-full border px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                                    activeFilter === tab
                                                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                {tab === 'all' ? 'All' : tab === 'Event' ? 'Events' : tab}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="relative shrink-0 sort-dropdown-container">
                                        <button 
                                            onClick={() => setIsSortOpen(!isSortOpen)}
                                            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 px-2 py-1"
                                        >
                                            Sort: {sortBy === 'newest' ? 'Newest' : sortBy === 'oldest' ? 'Oldest' : 'A-Z'} 
                                            <i className={`fa-solid fa-chevron-down text-[10px] ${isSortOpen ? 'rotate-180' : ''}`}></i>
                                        </button>
                                        {isSortOpen && (
                                            <div className="absolute right-0 top-full mt-2 w-32 rounded-xl bg-white shadow-lg ring-1 ring-black/5 animate-fade-in z-30">
                                                <button onClick={() => { setSortBy('newest'); setIsSortOpen(false); }} className="block w-full px-4 py-2 text-left text-xs font-bold hover:bg-slate-50">Newest First</button>
                                                <button onClick={() => { setSortBy('oldest'); setIsSortOpen(false); }} className="block w-full px-4 py-2 text-left text-xs font-bold hover:bg-slate-50">Oldest First</button>
                                                <button onClick={() => { setSortBy('az'); setIsSortOpen(false); }} className="block w-full px-4 py-2 text-left text-xs font-bold hover:bg-slate-50">Title (A-Z)</button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 sm:gap-8">
                                
                                {/* LEFT COLUMN: Announcements (Feed Style) */}
                                <div className="xl:col-span-3 space-y-6">
                                    <div className="flex items-center justify-between gap-3">
                                        <h2 className="text-lg font-extrabold text-slate-900">Announcements</h2>
                                        <p className="text-xs font-semibold text-slate-500">
                                            {filteredAnnouncements.length} {filteredAnnouncements.length === 1 ? 'announcement' : 'announcements'}
                                        </p>
                                    </div>
                                    
                                    {/* URGENT HERO CAROUSEL */}
                                    {urgentAnnouncements.length > 0 && (
                                        <div 
                                            className="relative w-full overflow-hidden rounded-2xl shadow-md border border-slate-200 bg-white group"
                                            onMouseEnter={() => setIsHeroHovered(true)}
                                            onMouseLeave={() => setIsHeroHovered(false)}
                                        >
                                            <div 
                                                className="flex transition-transform duration-500 ease-in-out h-full"
                                                style={{ transform: `translateX(-${heroIndex * 100}%)` }}
                                            >
                                                {urgentAnnouncements.map((ann) => {
                                                    const urgency = getUrgencyTheme(ann);
                                                    const imgs = getAnnouncementImages(ann);
                                                    return (
                                                        <div 
                                                            key={ann.id}
                                                            onClick={() => router.visit(`/client/announcements/${ann.id}`)}
                                                            className={`w-full shrink-0 flex flex-col md:flex-row cursor-pointer relative ${urgency.bgTint}`}
                                                        >
                                                            <div className={`absolute top-0 left-0 right-0 h-1.5 ${urgency.bannerColor} ${urgency.pulse ? 'animate-pulse-urgent' : ''}`} />
                                                            
                                                            <div className="flex flex-1 flex-col justify-center p-6 sm:p-8 md:w-1/2">
                                                                <div className="mb-3 flex flex-wrap items-center gap-2">
                                                                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest ${urgency.badgeBg} ${urgency.badgeText} ${urgency.badgeBorder} border ${urgency.pulse ? 'animate-pulse' : ''}`}>
                                                                        {urgency.label}
                                                                    </span>
                                                                    <span className={`rounded border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${getCategoryColor(ann.category)}`}>
                                                                        {ann.category}
                                                                    </span>
                                                                    <span className="text-xs font-semibold text-slate-500 ml-auto">{formatDate(ann.date)}</span>
                                                                </div>
                                                                
                                                                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight mb-3">
                                                                    {ann.title}
                                                                </h2>
                                                                <div 
                                                                    dangerouslySetInnerHTML={{ __html: ann.content_html }} 
                                                                    className="line-clamp-3 text-sm text-slate-600 mb-6 [&_p]:mb-0"
                                                                />
                                                                
                                                                <div className="mt-auto flex items-center gap-2 text-xs font-semibold text-slate-500">
                                                                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px]">
                                                                        <i className="fa-solid fa-building"></i>
                                                                    </div>
                                                                    {ann.posted_by_office}
                                                                </div>
                                                            </div>

                                                            {/* Hero gallery */}
                                                            {imgs.length > 0 && (
                                                                <div className="md:w-1/2 shrink-0 bg-slate-900 relative min-h-[250px] md:min-h-full overflow-hidden">
                                                                    <HeroGallery
                                                                        images={imgs}
                                                                        title={ann.title}
                                                                        onOpen={(i) => setLightbox({ images: imgs, index: i })}
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            {urgentAnnouncements.length > 1 && (
                                                <>
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); setHeroIndex((prev) => (prev === 0 ? urgentAnnouncements.length - 1 : prev - 1)); }}
                                                        className="absolute left-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 backdrop-blur-sm text-slate-800 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white z-20"
                                                    >
                                                        <i className="fa-solid fa-chevron-left text-sm"></i>
                                                    </button>
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); setHeroIndex((prev) => (prev + 1) % urgentAnnouncements.length); }}
                                                        className="absolute right-4 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 backdrop-blur-sm text-slate-800 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white z-20"
                                                    >
                                                        <i className="fa-solid fa-chevron-right text-sm"></i>
                                                    </button>

                                                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-20">
                                                        {urgentAnnouncements.map((_, idx) => (
                                                            <button
                                                                key={idx}
                                                                onClick={(e) => { e.stopPropagation(); setHeroIndex(idx); }}
                                                                className={`h-2 rounded-full transition-all ${idx === heroIndex ? 'w-6 bg-slate-800' : 'w-2 bg-slate-400/50 hover:bg-slate-400'}`}
                                                            />
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    )}

                                    {/* STANDARD ANNOUNCEMENTS FEED */}
                                    {feedAnnouncements.length > 0 && (
                                        <div className="grid grid-cols-1 gap-4">
                                            {feedAnnouncements.map((ann) => {
                                                const urgency = getUrgencyTheme(ann);
                                                const imgs = getAnnouncementImages(ann);
                                                return (
                                                <div
                                                    key={ann.id}
                                                    onClick={() => router.visit(`/client/announcements/${ann.id}`)}
                                                    className={`flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md cursor-pointer group ${urgency.bgTint}`}
                                                >
                                                    {/* Heatmap Top Border */}
                                                    <div className={`h-1.5 w-full ${urgency.bannerColor} ${urgency.pulse ? 'animate-pulse-urgent' : ''}`} />

                                                    {/* Social Header */}
                                                    <div className="flex items-start justify-between p-4 pb-2">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-600 font-bold">
                                                                {ann.posted_by_office.charAt(0).toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <div className="flex items-center gap-1">
                                                                    <h4 className="text-sm font-bold text-slate-900 hover:underline">
                                                                        {ann.posted_by_office}
                                                                    </h4>
                                                                    <i className="fa-solid fa-circle-check text-[12px] text-blue-500" title="Verified"></i>
                                                                </div>
                                                                <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                                                                    <span>{formatDate(ann.date)}</span>
                                                                    <span>·</span>
                                                                    <i className="fa-solid fa-globe text-[10px]"></i>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className={`rounded px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest ${urgency.badgeBg} ${urgency.badgeText} border ${urgency.badgeBorder}`}>
                                                                {urgency.label}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Caption / Text Content */}
                                                    <div className="px-4 pb-3">
                                                        <h3 className="text-[17px] font-bold text-slate-900 leading-tight mb-2 line-clamp-2">
                                                            {ann.title}
                                                        </h3>
                                                        <div dangerouslySetInnerHTML={{ __html: ann.content_html }} className="text-[14px] text-slate-700 leading-relaxed line-clamp-3 [&_p]:mb-0" />
                                                    </div>

                                                    {/* GALLERY */}
                                                    {imgs.length > 0 && (
                                                        <div className="border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                                                            <FeedGallery
                                                                images={imgs}
                                                                title={ann.title}
                                                                onOpen={(i) => setLightbox({ images: imgs, index: i })}
                                                                onVisit={() => router.visit(`/client/announcements/${ann.id}`)}
                                                            />
                                                        </div>
                                                    )}
                                                </div>
                                            )})}
                                        </div>
                                    )}

                                    {filteredAnnouncements.length === 0 && (
                                        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                                            <h3 className="text-lg font-bold text-slate-800">No updates found</h3>
                                        </div>
                                    )}
                                </div>

                                {/* RIGHT COLUMN: Sidebar (Calendar / Events) */}
                                <div className="space-y-6 hidden xl:block">
                                    
                                    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                                        <div className="mb-3 flex items-center justify-between">
                                            <h3 className="text-sm font-extrabold text-slate-900">
                                                {calendarWeekDays[0].toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                {' – '}
                                                {calendarWeekEnd.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </h3>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    aria-label="Previous week"
                                                    onClick={() => setCalendarDate(new Date(calendarWeekStart.getFullYear(), calendarWeekStart.getMonth(), calendarWeekStart.getDate() - 7))}
                                                    className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                                >
                                                    <i className="fa-solid fa-chevron-left text-xs" aria-hidden="true"></i>
                                                </button>
                                                <button
                                                    type="button"
                                                    aria-label="Next week"
                                                    onClick={() => setCalendarDate(new Date(calendarWeekStart.getFullYear(), calendarWeekStart.getMonth(), calendarWeekStart.getDate() + 7))}
                                                    className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                                >
                                                    <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true"></i>
                                                </button>
                                            </div>
                                        </div>
                                        <div className="divide-y divide-slate-100">
                                            {calendarWeekDays.map((date) => {
                                                const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                                                const isToday = dateKey === todayKey;
                                                const dayEvents = eventsByDate[dateKey] ?? [];

                                                return (
                                                    <div key={dateKey} className="flex items-start gap-2 py-1.5">
                                                        <div className={`w-10 shrink-0 rounded-md px-0.5 py-0.5 text-center ${isToday ? 'bg-blue-600 text-white' : 'text-slate-500'}`}>
                                                            <p className="text-[8px] font-bold uppercase">{date.toLocaleDateString(undefined, { weekday: 'short' })}</p>
                                                            <p className={`text-xs leading-tight ${isToday ? 'font-extrabold' : 'font-bold text-slate-800'}`}>{date.getDate()}</p>
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            {dayEvents.length > 0 ? (
                                                                <div className="space-y-1">
                                                                    {dayEvents.map((event) => (
                                                                        <Link
                                                                            key={event.id}
                                                                            href={`/client/announcements/${event.id}`}
                                                                            className="block min-w-0 rounded-md hover:text-blue-600"
                                                                        >
                                                                            <span className="block truncate text-[11px] font-bold leading-tight text-slate-800 hover:text-blue-600">
                                                                                {event.title}
                                                                            </span>
                                                                            <span className="block truncate text-[9px] font-medium leading-tight text-slate-500">
                                                                                {[formatTime(event.start_time), event.location].filter(Boolean).join(' · ')}
                                                                            </span>
                                                                        </Link>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                <span className="text-[10px] text-slate-400">No events</span>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        <Link href="/client/events" className="mt-2 block text-center text-[11px] font-bold text-blue-600 hover:text-blue-700">
                                            View all events
                                        </Link>
                                    </div>

                                    {/* Upcoming Events */}
                                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                                        <h3 className="mb-4 text-lg font-extrabold text-slate-900">Upcoming & Live Events</h3>
                                        <div className="space-y-4">
                                            {upcomingEvents.map((event) => (
                                                <div
                                                    key={event.id}
                                                    onClick={() => router.visit(`/client/announcements/${event.id}`)}
                                                    className="flex cursor-pointer gap-3 group"
                                                >
                                                    <div className="h-fit min-w-[50px] shrink-0 rounded-lg bg-slate-100 p-2 text-center group-hover:bg-blue-50 transition-colors">
                                                        <p className="text-[9px] font-extrabold text-slate-500 uppercase">
                                                            {new Date(`${event.event_date}T00:00:00`).toLocaleDateString(undefined, { month: 'short' })}
                                                        </p>
                                                        <p className="mt-0.5 text-lg leading-none font-black text-slate-800">
                                                            {new Date(`${event.event_date}T00:00:00`).getDate()}
                                                        </p>
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <h4 className="mb-1 line-clamp-2 text-sm leading-tight font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                                                            {event.title}
                                                        </h4>
                                                        <p className="text-[11px] font-semibold text-slate-500">
                                                            {formatTime(event.start_time)} · {event.location}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                            {upcomingEvents.length === 0 && (
                                                <p className="text-center text-sm text-slate-500 py-4">No upcoming events.</p>
                                            )}
                                        </div>
                                        <div className="mt-5 border-t border-slate-100 pt-4">
                                            <h4 className="mb-2 text-sm font-bold text-slate-800">Starting Now</h4>
                                            <p className="text-sm font-medium text-slate-500">Check back later for live events.</p>
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </main>
                </div>

                {/* ============ LIGHTBOX ============ */}
                {lightbox && (
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm animate-fade-in"
                        onClick={() => setLightbox(null)}
                    >
                        <button
                            className="absolute top-5 right-5 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-110"
                            onClick={(e) => { e.stopPropagation(); setLightbox(null); }}
                            aria-label="Close image"
                        >
                            <i className="fa-solid fa-xmark text-lg"></i>
                        </button>

                        {/* Counter */}
                        <div className="absolute top-5 left-5 z-10 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-md">
                            {lightbox.index + 1} / {lightbox.images.length}
                        </div>

                        {lightbox.images.length > 1 && (
                            <>
                                <button
                                    className="absolute left-3 sm:left-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-110"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setLightbox((lb) =>
                                            lb ? { ...lb, index: (lb.index - 1 + lb.images.length) % lb.images.length } : lb
                                        );
                                    }}
                                    aria-label="Previous image"
                                >
                                    <i className="fa-solid fa-chevron-left"></i>
                                </button>
                                <button
                                    className="absolute right-3 sm:right-6 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-110"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setLightbox((lb) =>
                                            lb ? { ...lb, index: (lb.index + 1) % lb.images.length } : lb
                                        );
                                    }}
                                    aria-label="Next image"
                                >
                                    <i className="fa-solid fa-chevron-right"></i>
                                </button>
                            </>
                        )}

                        <img
                            src={lightbox.images[lightbox.index]}
                            alt={`Image ${lightbox.index + 1}`}
                            className="max-h-[90vh] max-w-full rounded-lg object-contain animate-pop-in cursor-default shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        />

                        {/* Thumbnail strip */}
                        {lightbox.images.length > 1 && (
                            <div className="absolute bottom-5 left-1/2 z-10 flex max-w-[90vw] -translate-x-1/2 gap-2 overflow-x-auto rounded-xl bg-white/10 p-2 backdrop-blur-md">
                                {lightbox.images.map((img, i) => (
                                    <button
                                        key={i}
                                        onClick={(e) => { e.stopPropagation(); setLightbox((lb) => (lb ? { ...lb, index: i } : lb)); }}
                                        className={`h-12 w-12 shrink-0 overflow-hidden rounded-md transition-all ${
                                            i === lightbox.index ? 'ring-2 ring-white scale-105' : 'opacity-60 hover:opacity-100'
                                        }`}
                                    >
                                        <img src={img} alt="" className="h-full w-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

// ============================================================
// HERO GALLERY — used inside the urgent carousel slide
// ============================================================
function HeroGallery({
    images,
    title,
    onOpen,
}: {
    images: string[];
    title: string;
    onOpen: (index: number) => void;
}) {
    if (images.length === 1) {
        return (
            <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onOpen(0); }}
                className="relative z-10 flex h-full w-full items-center justify-center"
            >
                <img
                    src={images[0]}
                    alt={title}
                    className="max-h-[350px] w-auto max-w-full object-contain drop-shadow-2xl"
                />
            </button>
        );
    }

    // 2+ images: split the right half into a mini-grid
    return (
        <div className="relative z-10 grid h-full w-full grid-cols-2 gap-1.5 p-3">
            {images.slice(0, 4).map((img, i) => {
                const isLast = i === 3;
                const remaining = images.length - 4;
                return (
                    <button
                        key={i}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onOpen(i); }}
                        className={`group/img relative overflow-hidden rounded-lg bg-slate-800 ${
                            images.length === 2 ? (i === 0 ? 'col-span-2 h-32' : 'col-span-2 h-32') : ''
                        } ${images.length === 3 && i === 0 ? 'col-span-2 h-28' : ''} ${
                            images.length >= 4 ? 'aspect-square' : ''
                        }`}
                    >
                        <img
                            src={img}
                            alt={`${title} — ${i + 1}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                        />
                        {isLast && remaining > 0 && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                                <span className="text-lg font-extrabold text-white">+{remaining}</span>
                            </div>
                        )}
                        <div className="absolute inset-0 bg-black/0 transition-colors group-hover/img:bg-black/10" />
                    </button>
                );
            })}
        </div>
    );
}

// ============================================================
// FEED GALLERY — used inside the main feed cards
// ============================================================
function FeedGallery({
    images,
    title,
    onOpen,
    onVisit,
}: {
    images: string[];
    title: string;
    onOpen: (index: number) => void;
    onVisit: () => void;
}) {
    // Single image → same look as before (square, blurred backdrop)
    if (images.length === 1) {
        return (
            <div
                className="w-full aspect-square bg-slate-900 relative overflow-hidden flex items-center justify-center cursor-zoom-in"
                onClick={(e) => { e.stopPropagation(); onOpen(0); }}
            >
                <img
                    src={images[0]}
                    alt=""
                    className="absolute inset-0 h-full w-full scale-110 object-cover blur-md opacity-50"
                />
                <div className="absolute inset-0 bg-black/10" />
                <img
                    src={images[0]}
                    alt={title}
                    className="relative z-10 h-full w-auto max-w-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
            </div>
        );
    }

    // 2 images → side-by-side
    if (images.length === 2) {
        return (
            <div className="grid grid-cols-2 gap-1 bg-slate-100">
                {images.map((img, i) => (
                    <button
                        key={i}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onOpen(i); }}
                        className="group/img relative aspect-square overflow-hidden bg-slate-900"
                    >
                        <img
                            src={img}
                            alt={`${title} — ${i + 1}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/0 transition-colors group-hover/img:bg-black/10" />
                    </button>
                ))}
            </div>
        );
    }

    // 3 images → 1 big + 2 small
    if (images.length === 3) {
        return (
            <div className="grid grid-cols-2 gap-1 bg-slate-100">
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpen(0); }}
                    className="group/img relative row-span-2 overflow-hidden bg-slate-900"
                >
                    <img
                        src={images[0]}
                        alt={`${title} — 1`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/0 transition-colors group-hover/img:bg-black/10" />
                </button>
                {images.slice(1).map((img, i) => (
                    <button
                        key={i + 1}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onOpen(i + 1); }}
                        className="group/img relative aspect-square overflow-hidden bg-slate-900"
                    >
                        <img
                            src={img}
                            alt={`${title} — ${i + 2}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                        />
                        <div className="absolute inset-0 bg-black/0 transition-colors group-hover/img:bg-black/10" />
                    </button>
                ))}
            </div>
        );
    }

    // 4+ images → 2x2 grid with "+N more" overlay on the last
    const visible = images.slice(0, 4);
    const remaining = images.length - 4;
    return (
        <div className="grid grid-cols-2 gap-1 bg-slate-100">
            {visible.map((img, i) => {
                const isLast = i === 3;
                return (
                    <button
                        key={i}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onOpen(i); }}
                        className="group/img relative aspect-square overflow-hidden bg-slate-900"
                    >
                        <img
                            src={img}
                            alt={`${title} — ${i + 1}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                        />
                        {isLast && remaining > 0 && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
                                <span className="text-2xl font-extrabold text-white">+{remaining}</span>
                                <span className="text-[10px] font-bold uppercase tracking-widest text-white/80">more</span>
                            </div>
                        )}
                        <div className="absolute inset-0 bg-black/0 transition-colors group-hover/img:bg-black/10" />
                    </button>
                );
            })}
        </div>
    );
}