import { Head } from '@inertiajs/react';
import { useState } from 'react';
import StaffNotificationDropdown from './StaffNotificationDropdown';
import StaffSidebar from './StaffSidebar';

export default function StaffCalendar({
    calendarUrl,
    userName = 'Staff User',
}: {
    calendarUrl: string | null;
    userName?: string;
}) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    return (
        <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-800">
            <Head title="CTU Calendar | Cotify Staff" />
            <StaffSidebar
                activePage="ctu-calendar"
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                userName={userName}
            />

            <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:h-20 sm:px-6">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            aria-label="Toggle sidebar"
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 md:hidden"
                        >
                            <i className="fa-solid fa-bars" aria-hidden="true" />
                        </button>
                        <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">CTU Calendar</h1>
                    </div>
                    <StaffNotificationDropdown />
                </header>

                <main className="min-w-0 flex-1 overflow-y-auto">
                    <p className="border-b border-slate-200 bg-white px-6 py-4 text-sm text-slate-500">
                        View the latest calendar uploaded by the administrator.
                    </p>
                    <section className="mx-auto max-w-6xl p-4 sm:p-8">
                        {calendarUrl ? (
                            <img
                                src={calendarUrl}
                                alt="CTU Calendar"
                                className="mx-auto h-auto max-w-full rounded-xl border border-slate-200 bg-white shadow-sm"
                            />
                        ) : (
                            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                                <i className="fa-regular fa-calendar-days text-4xl text-slate-400" aria-hidden="true" />
                                <p className="mt-4 font-semibold text-slate-700">The CTU calendar has not been uploaded yet.</p>
                            </div>
                        )}
                    </section>
                </main>
            </div>
        </div>
    );
}
