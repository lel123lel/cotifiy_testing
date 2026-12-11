import { Head, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import AccountLogoutButton from '../../components/AccountLogoutButton';
import AdminNotificationDropdown from './AdminNotificationDropdown';
import AdminSidebar, { useAdminSidebarOpen } from './AdminSidebar';

export default function CtuCalendar({ calendarUrl }: { calendarUrl: string | null }) {
    const [isSidebarOpen, setIsSidebarOpen] = useAdminSidebarOpen();
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    const { flash } = usePage<{ flash?: { status?: string } }>().props;
    const form = useForm<{ calendar: File | null }>({ calendar: null });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        form.post('/admin/ctu-calendar', {
            forceFormData: true,
            onSuccess: () => form.reset(),
        });
    };

    return (
        <div className="relative flex h-screen overflow-hidden bg-slate-50 text-slate-800">
            <Head title="CTU Calendar | Cotify Admin" />
            <AdminSidebar
                activePage="ctu-calendar"
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                onLogout={() => setIsLogoutModalOpen(true)}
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
                    <AdminNotificationDropdown />
                </header>
                <main className="flex-1 overflow-y-auto p-4 sm:p-8">
                    <div className="mx-auto max-w-6xl space-y-6">
                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                            <h2 className="text-lg font-bold text-slate-900">Upload calendar image</h2>
                            <p className="mt-1 text-sm text-slate-500">Upload a JPG, PNG, or WebP image up to 10 MB. The new calendar will replace the current one.</p>
                            {flash?.status && (
                                <p role="status" className="mt-4 rounded-lg bg-green-50 px-4 py-3 text-sm font-semibold text-green-800">
                                    {flash.status}
                                </p>
                            )}
                            <form onSubmit={submit} className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end">
                                <div className="min-w-0 flex-1">
                                    <label htmlFor="calendar" className="mb-2 block text-sm font-semibold text-slate-700">Calendar image</label>
                                    <input
                                        id="calendar"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(event) => form.setData('calendar', event.currentTarget.files?.[0] ?? null)}
                                        className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                    />
                                    {form.errors.calendar && <p className="mt-2 text-sm font-medium text-red-600">{form.errors.calendar}</p>}
                                </div>
                                <button
                                    type="submit"
                                    disabled={form.processing || form.data.calendar === null}
                                    className="rounded-lg bg-ctu-lightblue px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {form.processing ? 'Uploading…' : 'Upload calendar'}
                                </button>
                            </form>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                            <h2 className="mb-4 text-lg font-bold text-slate-900">Current CTU Calendar</h2>
                            {calendarUrl ? (
                                <img src={calendarUrl} alt="Current CTU Calendar" className="mx-auto h-auto max-w-full rounded-lg border border-slate-200" />
                            ) : (
                                <p className="rounded-lg bg-slate-50 px-4 py-10 text-center text-sm font-medium text-slate-500">
                                    No calendar has been uploaded yet.
                                </p>
                            )}
                        </section>
                    </div>
                </main>
            </div>
            {isLogoutModalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setIsLogoutModalOpen(false);
                    }}
                >
                    <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
                        <h2 className="text-xl font-extrabold text-slate-900">Log Out?</h2>
                        <p className="mt-2 text-sm text-slate-500">Are you sure you want to log out of Cotify?</p>
                        <div className="mt-6 flex gap-3">
                            <button
                                type="button"
                                onClick={() => setIsLogoutModalOpen(false)}
                                className="flex-1 rounded-xl border border-slate-200 py-3 font-bold text-slate-700 hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                            <AccountLogoutButton
                                endpoint="/admin/logout"
                                className="flex-1 rounded-xl bg-slate-800 py-3 font-bold text-white hover:bg-slate-900"
                            >
                                Log Out
                            </AccountLogoutButton>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
