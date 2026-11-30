import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import ClientNotificationDropdown from './ClientNotificationDropdown';
import ClientNavbar from './ClientNavbar';

interface SavedItem {
    id: number;
    title: string;
    subtitle: string;
    category: 'Event' | 'Academic' | 'General' | 'Service';
    image: string | null;
    link: string;
    date?: string;
    event_date?: string | null;
    start_time?: string | null;
    is_pinned?: boolean;
}

interface ClientSavedProps {
    savedItems?: SavedItem[];
    user?: { name: string };
}

// ============ TAB CONFIG ============
type TabKey = 'All' | 'Event' | 'Academic' | 'Service' | 'General';

interface TabDef {
    key: TabKey;
    label: string;
    icon: string;
}

const TABS: TabDef[] = [
    { key: 'All',      label: 'All',      icon: 'fa-solid fa-layer-group' },
    { key: 'Event',    label: 'Events',   icon: 'fa-regular fa-calendar' },
    { key: 'Academic', label: 'Academic', icon: 'fa-solid fa-graduation-cap' },
    { key: 'Service',  label: 'Services', icon: 'fa-solid fa-hand-holding-heart' },
    { key: 'General',  label: 'General',  icon: 'fa-regular fa-newspaper' },
];

// ============ URGENCY HEATMAP LOGIC ============
type UrgencyLevel = 'urgent' | 'soon' | 'info' | 'good_news' | 'pinned' | 'default';

interface UrgencyTheme {
    level: UrgencyLevel;
    label: string;
    spineColor: string;
    badgeBg: string;
    badgeText: string;
    bgTint: string;
    pulse?: boolean;
}

function getUrgencyTheme(item: SavedItem): UrgencyTheme {
    const now = new Date();
    let eventStart: Date | null = null;
    
    if (item.event_date) {
        const timeStr = item.start_time || '00:00';
        eventStart = new Date(`${item.event_date}T${timeStr}`);
    }

    const diffMs = eventStart ? eventStart.getTime() - now.getTime() : 0;
    const diffHours = diffMs / (1000 * 60 * 60);

    // 1. Urgent
    if (eventStart && diffHours > 0 && diffHours <= 24) {
        return {
            level: 'urgent',
            label: diffHours <= 1 ? 'Deadline < 1 hr' : `Starts in ${Math.round(diffHours)} hrs`,
            spineColor: 'bg-red-500',
            badgeBg: 'bg-red-100',
            badgeText: 'text-red-700',
            bgTint: 'bg-red-50/30',
            pulse: true,
        };
    }

    // 2. Pinned
    if (item.is_pinned) {
        return {
            level: 'pinned',
            label: 'Pinned',
            spineColor: 'bg-indigo-500',
            badgeBg: 'bg-indigo-100',
            badgeText: 'text-indigo-700',
            bgTint: 'bg-indigo-50/20',
        };
    }

    // 3. Soon
    if (eventStart && diffHours > 24 && diffHours <= 168) {
        const days = Math.ceil(diffHours / 24);
        return {
            level: 'soon',
            label: `In ${days} day${days === 1 ? '' : 's'}`,
            spineColor: 'bg-amber-500',
            badgeBg: 'bg-amber-100',
            badgeText: 'text-amber-700',
            bgTint: 'bg-amber-50/20',
        };
    }

    // 4. Good News
    const titleLower = item.title.toLowerCase();
    const goodNewsKeywords = ['dean', 'award', 'achieve', 'winner', 'honor', 'congrat', 'success', 'excellence', 'champion'];
    if (goodNewsKeywords.some(k => titleLower.includes(k))) {
        return {
            level: 'good_news',
            label: 'Good News',
            spineColor: 'bg-emerald-500',
            badgeBg: 'bg-emerald-100',
            badgeText: 'text-emerald-700',
            bgTint: 'bg-emerald-50/20',
        };
    }

    // 5. Info (Event/Academic)
    if (item.category === 'Event' || item.category === 'Academic') {
        return {
            level: 'info',
            label: item.category === 'Event' ? 'Event' : 'Academic',
            spineColor: 'bg-blue-500',
            badgeBg: 'bg-blue-100',
            badgeText: 'text-blue-700',
            bgTint: 'bg-blue-50/10',
        };
    }

    // 6. Default
    return {
        level: 'default',
        label: 'Notice',
        spineColor: 'bg-slate-300',
        badgeBg: 'bg-slate-100',
        badgeText: 'text-slate-600',
        bgTint: 'bg-white',
    };
}

export default function ClientSaved({
    savedItems = [],
}: ClientSavedProps) {
    const [activeTab, setActiveTab] = useState<TabKey>('All');
    const [items, setItems] = useState<SavedItem[]>(savedItems);

    // ============ REMOVE PERMISSION STATE ============
    const [pendingRemove, setPendingRemove] = useState<SavedItem | null>(null);
    const [isRemoving, setIsRemoving] = useState(false);

    const filteredItems = items.filter(
        (item) => activeTab === 'All' || item.category === activeTab
    );

    // Counts per tab
    const counts = {
        All: items.length,
        Event: items.filter((i) => i.category === 'Event').length,
        Academic: items.filter((i) => i.category === 'Academic').length,
        Service: items.filter((i) => i.category === 'Service').length,
        General: items.filter((i) => i.category === 'General').length,
    };

    // Step 1: Ask for permission
    const requestRemove = (e: React.MouseEvent, item: SavedItem) => {
        e.preventDefault();
        e.stopPropagation();
        setPendingRemove(item);
    };

    // Step 2: Cancel
    const cancelRemove = () => {
        setPendingRemove(null);
    };

    // Step 3: Confirm removal
    const confirmRemove = () => {
        if (!pendingRemove || isRemoving) return;
        const id = pendingRemove.id;
        setIsRemoving(true);

        // Optimistic UI update
        setItems((prev) => prev.filter((item) => item.id !== id));

        router.delete(`/client/saved/${id}`, {
            preserveScroll: true,
            showProgress: false,
            onFinish: () => {
                setIsRemoving(false);
                setPendingRemove(null);
            },
        });
    };

    return (
        <>
            <Head title="Saved | COTIFY" />
            
            <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUpText { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes popIn { 0% { transform: scale(0.9); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
                @keyframes pulse-urgent { 
                    0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.2); } 
                    50% { opacity: 0.9; box-shadow: 0 0 0 3px rgba(220, 38, 38, 0); } 
                }
                
                .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
                .animate-slide-up { animation: slideUpText 0.5s ease-out forwards; }
                .animate-pop-in { animation: popIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .animate-pulse-urgent { animation: pulse-urgent 2.5s ease-in-out infinite; }

                /* Hide scrollbar for the tab strip but keep it scrollable on mobile */
                .tabs-scroll::-webkit-scrollbar { display: none; }
                .tabs-scroll { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>

            <div className="font-sans text-slate-800 bg-slate-50 antialiased h-screen flex overflow-hidden relative">

                <ClientNavbar activePage="saved" />

                {/* MAIN CONTENT */}
                <div className="flex-1 flex flex-col bg-transparent overflow-hidden relative w-full z-10">
                    
                    {/* TOP BAR */}
                    <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-20">
                        <div className="flex items-center gap-4">
                            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight hidden sm:block">Saved</h2>
                        </div>
                        
                        <div className="flex items-center gap-3 sm:gap-4">
                            <ClientNotificationDropdown variant="light" />
                        </div>
                    </header>

                    <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
                        <div className="max-w-4xl mx-auto animate-slide-up">
                            
                            {/* PAGE HEADER & TABS */}
                            <div className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                                <div>
                                    <p className="mt-2 text-base text-slate-500">
                                        {items.length} {items.length === 1 ? 'item' : 'items'} kept for later.
                                    </p>
                                </div>
                                
                                {/* TAB STRIP */}
                                <div className="tabs-scroll -mx-1 flex w-full gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 shadow-sm sm:w-fit sm:mx-0">
                                    {TABS.map((tab) => {
                                        const isActive = activeTab === tab.key;
                                        const count = counts[tab.key];
                                        return (
                                            <button
                                                key={tab.key}
                                                onClick={() => setActiveTab(tab.key)}
                                                aria-pressed={isActive}
                                                className={`flex shrink-0 items-center gap-2 rounded-md px-4 py-1.5 text-sm font-bold transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                                    isActive
                                                        ? 'bg-slate-100 text-slate-900'
                                                        : 'text-slate-500 hover:text-slate-700'
                                                }`}
                                            >
                                                <i className={`${tab.icon} text-xs opacity-70`} aria-hidden="true"></i>
                                                <span>{tab.label}</span>
                                                <span
                                                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                                                        isActive
                                                            ? 'bg-white text-slate-700'
                                                            : 'bg-slate-100 text-slate-500'
                                                    }`}
                                                >
                                                    {count}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* LIST */}
                            {filteredItems.length === 0 ? (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center animate-fade-in">
                                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-50">
                                        <i className="fa-regular fa-bookmark text-2xl text-slate-300" aria-hidden="true"></i>
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-800">
                                        {activeTab === 'All'
                                            ? 'Nothing else saved'
                                            : `No ${activeTab === 'Event' ? 'events' : activeTab.toLowerCase() + ' items'} saved`}
                                    </h3>
                                    <p className="mt-2 text-center text-base text-slate-500">
                                        Tap <i className="fa-regular fa-bookmark mx-1 inline-block align-middle text-slate-400" aria-hidden="true"></i> on any announcement to keep it here.
                                    </p>
                                    {activeTab !== 'All' && (
                                        <button
                                            onClick={() => setActiveTab('All')}
                                            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-200"
                                        >
                                            <i className="fa-solid fa-arrow-left text-xs"></i>
                                            Show all saved items
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm animate-fade-in">
                                    {filteredItems.map((item) => {
                                        const urgency = getUrgencyTheme(item);
                                        
                                        return (
                                        <div 
                                            key={item.id}
                                            className={`group relative flex items-center gap-4 border-b border-slate-100 p-4 transition-colors last:border-0 sm:p-5 ${urgency.bgTint} hover:bg-slate-50/80`}
                                        >
                                            {/* Urgency Left Spine */}
                                            <div className={`absolute left-0 top-0 bottom-0 w-1 ${urgency.spineColor} ${urgency.pulse ? 'animate-pulse-urgent' : ''}`} />

                                            {/* Clickable Area */}
                                            <Link 
                                                href={item.link}
                                                className="absolute inset-0 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                                                aria-label={`View saved item: ${item.title}`}
                                            />

                                            {/* Icon/Thumbnail */}
                                            <div className="pointer-events-none ml-2 flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                                                {item.image ? (
                                                    <img src={item.image} alt="" className="h-full w-full object-cover" />
                                                ) : item.category === 'Event' ? (
                                                    <i className="fa-regular fa-calendar text-2xl text-slate-300"></i>
                                                ) : item.category === 'Academic' ? (
                                                    <i className="fa-solid fa-graduation-cap text-2xl text-slate-300"></i>
                                                ) : item.category === 'Service' ? (
                                                    <i className="fa-solid fa-hand-holding-heart text-2xl text-slate-300"></i>
                                                ) : (
                                                    <i className="fa-regular fa-newspaper text-2xl text-slate-300"></i>
                                                )}
                                            </div>

                                            {/* Content */}
                                            <div className="pointer-events-none min-w-0 flex-1 pr-16">
                                                <div className="mb-1 flex flex-wrap items-center gap-2">
                                                    {/* Urgency Pill */}
                                                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold tracking-widest uppercase ${urgency.badgeBg} ${urgency.badgeText} ${urgency.pulse ? 'animate-pulse' : ''}`}>
                                                        {urgency.pulse && <span className="relative flex h-1.5 w-1.5">
                                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-600"></span>
                                                        </span>}
                                                        {urgency.label}
                                                    </span>
                                                </div>
                                                <h3 className="truncate text-base font-bold text-slate-900 transition-colors group-hover:text-blue-600">
                                                    {item.title}
                                                </h3>
                                                <p className="mt-1 truncate text-sm font-medium text-slate-500">
                                                    {item.subtitle}
                                                </p>
                                            </div>

                                            {/* Remove Action (opens permission modal) */}
                                            <button 
                                                onClick={(e) => requestRemove(e, item)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-sm font-bold text-slate-400 transition-colors hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 z-10"
                                                aria-label={`Remove ${item.title} from saved`}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    )})}
                                </div>
                            )}
                        </div>
                    </main>
                </div>

                {/* ============ REMOVE CONFIRMATION MODAL (Permission) ============ */}
                {pendingRemove && (
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-fade-in"
                        onClick={cancelRemove}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="remove-modal-title"
                    >
                        <div
                            className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl animate-pop-in"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Icon Header */}
                            <div className="flex flex-col items-center px-6 pt-8 text-center">
                                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
                                    <i className="fa-regular fa-bookmark text-2xl text-red-500" aria-hidden="true"></i>
                                </div>
                                <h3 id="remove-modal-title" className="text-lg font-extrabold text-slate-900">
                                    Remove from saved?
                                </h3>
                                <p className="mt-2 text-sm text-slate-500">
                                    This item will be removed from your saved list. You can save it again anytime from the announcement page.
                                </p>
                            </div>

                            {/* Item Preview */}
                            <div className="mx-6 mt-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                                    {pendingRemove.image ? (
                                        <img src={pendingRemove.image} alt="" className="h-full w-full object-cover" />
                                    ) : (
                                        <i className="fa-regular fa-newspaper text-slate-400"></i>
                                    )}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-bold text-slate-800">
                                        {pendingRemove.title}
                                    </p>
                                    <p className="truncate text-xs font-medium text-slate-500">
                                        {pendingRemove.subtitle}
                                    </p>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-col-reverse gap-2 p-6 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={cancelRemove}
                                    disabled={isRemoving}
                                    className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmRemove}
                                    disabled={isRemoving}
                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isRemoving ? (
                                        <>
                                            <i className="fa-solid fa-circle-notch fa-spin"></i>
                                            Removing…
                                        </>
                                    ) : (
                                        <>
                                            <i className="fa-solid fa-trash-can"></i>
                                            Yes, remove
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}