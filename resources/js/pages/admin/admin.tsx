import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AccountLogoutButton from '../../components/AccountLogoutButton';
import AnnouncementPage, { type Announcement } from '../functions/announcementpage';
import { getAnnouncementUrgencyTheme, getEventUrgencyTheme, summarizeAnnouncement } from '../announcementUtils';
import AdminNotificationDropdown from './AdminNotificationDropdown';
import AdminSidebar, { useAdminSidebarOpen } from './AdminSidebar';

type UpcomingEvent = Announcement & { event_date: string };

type DiscussionMessage = {
    id: number;
    parent_message_id: number | null;
    author: string;
    role: 'Client' | 'Admin' | 'Staff';
    content: string;
    sent_at: string | null;
};

type Discussion = {
    id: number;
    announcement_id: number;
    announcement_title: string;
    client_name: string;
    messages: DiscussionMessage[];
};

type AnnouncementComment = {
    announcement_id: number;
    messages: DiscussionMessage[];
};

const formatDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

export default function admin({
    recentAnnouncements,
    upcomingEvents,
    discussions,
    announcementComments,
    publishedThisMonthCount,
    publishedChangeFromLastMonth,
    eventCount,
    activeStudentCount,
}: {
    recentAnnouncements: Announcement[];
    upcomingEvents: UpcomingEvent[];
    discussions: Discussion[];
    announcementComments: AnnouncementComment[];
    publishedThisMonthCount: number;
    publishedChangeFromLastMonth: number;
    eventCount: number;
    activeStudentCount: number;
}) {
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
    const [isSidebarOpen, setIsSidebarOpen] = useAdminSidebarOpen();
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    // Polling for new discussions if needed
    useEffect(() => {
        const interval = window.setInterval(() => {
            router.reload({
                only: [
                    'discussions',
                    'activeStudentCount',
                    'publishedThisMonthCount',
                    'publishedChangeFromLastMonth',
                    'adminRecentNotifications',
                    'adminUnreadCount',
                ],
            });
        }, 5000);

        return () => window.clearInterval(interval);
    }, []);

    return (
        <>
            <Head title="Admin Dashboard | Cotify" />

            <style>{`
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes scaleIn {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }
                @keyframes pulse-urgent {
                    0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.4); }
                    50% { opacity: 0.9; box-shadow: 0 0 0 4px rgba(220, 38, 38, 0); }
                }

                .animate-fade-up { animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }
                .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; opacity: 0; }
                .animate-scale-in { animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }
                .animate-pulse-urgent { animation: pulse-urgent 2.5s ease-in-out infinite; }
            `}</style>

            <div className="font-sans text-slate-800 bg-slate-50 antialiased h-screen flex overflow-hidden relative">

                <AdminSidebar
                    activePage="dashboard"
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    onLogout={() => setIsLogoutModalOpen(true)}
                />

                {/* MAIN CONTENT */}
                <div className="flex-1 flex flex-col bg-transparent overflow-hidden relative w-full z-10 min-w-0">

                    {/* TOP BAR */}
                    <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-20">
                        <div className="flex items-center gap-3 min-w-0">
                            <button
                                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                                aria-label="Toggle sidebar"
                                className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors md:hidden"
                            >
                                <i className="fa-solid fa-bars"></i>
                            </button>
                            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight hidden sm:block">Admin Dashboard</h2>
                        </div>

                        <div className="flex items-center gap-3 sm:gap-4">
                            <AdminNotificationDropdown />
                        </div>
                    </header>

                    <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
                        <section className="mb-8 animate-fade-up max-w-[1200px] mx-auto">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
                                <div className="rounded-2xl bg-gradient-to-br from-blue-50 to-white p-6 border border-blue-100 shadow-sm">
                                    <p className="text-sm font-bold text-blue-600 mb-2 uppercase tracking-wider">Published this month</p>
                                    <div className="flex items-end justify-between">
                                        <h3 className="text-4xl font-extrabold text-slate-900">{publishedThisMonthCount}</h3>
                                        <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center mb-1">
                                            <i className="fa-solid fa-bullhorn"></i>
                                        </div>
                                    </div>
                                    <p className={`mt-3 text-xs font-bold ${publishedChangeFromLastMonth > 0 ? 'text-emerald-600' : publishedChangeFromLastMonth < 0 ? 'text-red-600' : 'text-slate-500'}`}>
                                        {publishedChangeFromLastMonth > 0 ? '+' : ''}{publishedChangeFromLastMonth} vs last month
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-purple-50 to-white p-6 shadow-sm">
                                    <p className="text-sm font-bold text-purple-600 mb-2 uppercase tracking-wider">Upcoming events</p>
                                    <div className="flex items-end justify-between">
                                        <h3 className="text-4xl font-extrabold text-slate-900">{eventCount}</h3>
                                        <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center mb-1">
                                            <i className="fa-regular fa-calendar"></i>
                                        </div>
                                    </div>
                                </div>
                                <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-6 shadow-sm">
                                    <p className="text-sm font-bold text-emerald-600 mb-2 uppercase tracking-wider">Active students</p>
                                    <div className="flex items-end justify-between">
                                        <h3 className="text-4xl font-extrabold text-slate-900">{activeStudentCount}</h3>
                                        <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center mb-1">
                                            <i className="fa-solid fa-users"></i>
                                        </div>
                                    </div>
                                    <p className="mt-3 text-xs font-bold text-emerald-600">Currently logged in</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <div className="min-w-0 space-y-6 lg:col-span-2">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <h3 className="text-xl font-extrabold text-slate-900 tracking-tight sm:text-2xl">Recent Announcements from All Departments</h3>
                                            <p className="mt-1 text-sm text-slate-500">Latest updates shared by departments across campus.</p>
                                        </div>
                                        <Link href="/admin/announcements" className="shrink-0 text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline transition-colors">
                                            View all
                                        </Link>
                                    </div>

                                    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                        {recentAnnouncements.length === 0 ? (
                                            <p className="py-8 text-center text-sm font-medium text-slate-500">No announcements yet.</p>
                                        ) : recentAnnouncements.map((announcement) => {
                                            const urgency = getAnnouncementUrgencyTheme(announcement);

                                            return (
                                                <div key={announcement.id} className="group relative bg-white">
                                                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${urgency.spineColor}`} />
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedAnnouncement(announcement)}
                                                        aria-label={`View announcement: ${announcement.title}`}
                                                        className="grid w-full grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-b border-slate-100 p-4 text-left transition-colors last:border-0 hover:bg-slate-50/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 sm:grid-cols-[3.5rem_minmax(0,1fr)_9rem] sm:gap-y-0 sm:px-5"
                                                    >
                                                        <div className="row-span-2 flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white sm:row-span-1">
                                                            {announcement.image_url ? (
                                                                <img src={announcement.image_url} alt="" className="h-full w-full object-cover" />
                                                            ) : (
                                                                <i className="fa-regular fa-newspaper text-xl text-slate-400" aria-hidden="true"></i>
                                                            )}
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <h4 className="line-clamp-1 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-blue-600 sm:text-base">
                                                                {announcement.title}
                                                            </h4>
                                                            <p className="mt-1 line-clamp-2 text-sm text-slate-600">{summarizeAnnouncement(announcement.body)}</p>
                                                        </div>
                                                        <div className="col-start-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:col-start-3 sm:flex-col sm:items-end sm:gap-1">
                                                            <span className={`rounded border px-2 py-0.5 font-bold uppercase ${urgency.badgeBg} ${urgency.badgeText} ${urgency.badgeBorder}`}>
                                                                {urgency.label}
                                                            </span>
                                                            <span className="font-medium text-slate-500">{formatDate(announcement.date)}</span>
                                                            {announcement.posted_by && (
                                                                <span className="max-w-full whitespace-normal break-words text-slate-500 sm:text-right">Posted by {announcement.posted_by}</span>
                                                            )}
                                                        </div>
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="min-w-0 space-y-6">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">Upcoming Events</h3>
                                        <Link href="/admin/events" className="text-sm font-bold text-purple-600 hover:text-purple-700 hover:underline transition-colors">
                                            + New
                                        </Link>
                                    </div>

                                    <div className="space-y-4">
                                        {upcomingEvents.length === 0 ? (
                                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                                                <p className="text-sm font-medium text-slate-500">No upcoming events scheduled.</p>
                                            </div>
                                        ) : upcomingEvents.map((event) => {
                                            const urgency = getEventUrgencyTheme(event);
                                            const eventDate = new Date(`${event.event_date}T00:00:00`);

                                            return (
                                                <button
                                                    type="button"
                                                    key={event.id}
                                                    onClick={() => setSelectedAnnouncement(event)}
                                                    aria-label={`View event announcement: ${event.title}`}
                                                    className="group relative flex w-full items-start gap-4 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-purple-600"
                                                >
                                                    <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${urgency.spineColor} ${urgency.pulse ? 'animate-pulse-urgent' : ''}`} />
                                                    <div className={`flex min-w-[64px] shrink-0 flex-col items-center justify-center rounded-xl p-3 ${urgency.calendarBg} ${urgency.calendarText}`}>
                                                        <span className="text-[10px] font-extrabold uppercase tracking-widest">{eventDate.toLocaleDateString(undefined, { month: 'short' })}</span>
                                                        <span className="mt-1 text-2xl font-black leading-none">{eventDate.getDate()}</span>
                                                    </div>

                                                    <div className="min-w-0 flex-1 pt-1">
                                                        <div className="mb-1 flex flex-wrap items-center gap-1.5">
                                                            <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-widest ${urgency.badgeBg} ${urgency.badgeText} ${urgency.badgeBorder} ${urgency.pulse ? 'animate-pulse' : ''}`}>
                                                                {urgency.pulse && <span className="relative flex h-1.5 w-1.5">
                                                                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
                                                                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-600"></span>
                                                                </span>}
                                                                {urgency.label}
                                                            </span>
                                                        </div>
                                                        <h4 className="mb-1 line-clamp-2 text-base font-bold text-slate-900 transition-colors group-hover:text-purple-700">
                                                            {event.title}
                                                        </h4>
                                                        <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                                                            <i className="fa-regular fa-clock opacity-70"></i>
                                                            {event.start_time || '8:00 AM'}
                                                        </p>
                                                        <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                                                            <i className="fa-solid fa-location-dot opacity-70"></i>
                                                            {event.location || 'TBA'}
                                                        </p>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </section>
                    </main>
                </div>

                {selectedAnnouncement && (
                    <AnnouncementPage
                        announcement={selectedAnnouncement}
                        canSendReminder
                        discussions={discussions.filter((discussion) => discussion.announcement_id === selectedAnnouncement.id)}
                        announcementComments={announcementComments
                            .filter((comment) => comment.announcement_id === selectedAnnouncement.id)
                            .flatMap((comment) => comment.messages)}
                        onClose={() => setSelectedAnnouncement(null)}
                    />
                )}

                {/* LOGOUT CONFIRMATION MODAL */}
                {isLogoutModalOpen && (
                    <div
                        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in"
                        onClick={(event) => {
                            if (event.target === event.currentTarget) setIsLogoutModalOpen(false);
                        }}
                    >
                        <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 sm:p-8 animate-scale-in text-center relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-2 bg-slate-800"></div>

                            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mx-auto mb-5 border border-slate-200">
                                <i className="fa-solid fa-arrow-right-from-bracket text-slate-700 text-2xl"></i>
                            </div>

                            <h3 className="text-2xl font-extrabold text-slate-900 mb-2">Log Out?</h3>
                            <p className="text-sm font-medium text-slate-500 mb-8 leading-relaxed">
                                Are you sure you want to log out of Cotify? You will need to sign in again to access your portal.
                            </p>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsLogoutModalOpen(false)}
                                    className="flex-1 border border-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors"
                                >
                                    Cancel
                                </button>

                                <AccountLogoutButton
                                    endpoint="/admin/logout"
                                    className="flex-1 bg-slate-800 text-white font-bold py-3 rounded-xl hover:bg-slate-900 transition-all shadow-lg shadow-slate-900/20"
                                >
                                    Log Out
                                </AccountLogoutButton>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    )
}