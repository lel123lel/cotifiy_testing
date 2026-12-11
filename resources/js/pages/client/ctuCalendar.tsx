import { Head } from '@inertiajs/react';
import ClientNavbar from './ClientNavbar';

export default function CtuCalendar({ calendarUrl }: { calendarUrl: string | null }) {
    return (
        <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-800">
            <Head title="CTU Calendar | Cotify" />
            <ClientNavbar activePage="ctu-calendar" />

            <main className="min-w-0 flex-1 overflow-y-auto">
                <header className="border-b border-slate-200 bg-white px-6 py-5">
                    <h1 className="text-2xl font-extrabold text-slate-900">CTU Calendar</h1>
                    <p className="mt-1 text-sm text-slate-500">View the latest calendar uploaded by the administrator.</p>
                </header>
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
    );
}
