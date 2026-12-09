import { Form, Head, Link } from '@inertiajs/react';

export default function PasswordChange({ token }: { token: string }) {
    return (
        <>
            <Head title="Set New Password | Cotify Staff" />
            <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
                <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                        <i className="fa-solid fa-lock text-lg" aria-hidden="true"></i>
                    </div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Set a new password</h1>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                        Your password change was approved. Choose a new password to complete the request. This secure link can only be used once.
                    </p>

                    <Form method="post" action={`/staff/password-change/${token}`} className="mt-7 space-y-5">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label htmlFor="password" className="mb-2 block text-sm font-bold text-slate-700">New password</label>
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        autoComplete="new-password"
                                        required
                                        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                    />
                                    {errors.password && <p className="mt-1.5 text-sm font-semibold text-red-600">{errors.password}</p>}
                                </div>
                                <div>
                                    <label htmlFor="password_confirmation" className="mb-2 block text-sm font-bold text-slate-700">Confirm new password</label>
                                    <input
                                        id="password_confirmation"
                                        name="password_confirmation"
                                        type="password"
                                        autoComplete="new-password"
                                        required
                                        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full rounded-xl bg-ctu-dark px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {processing ? 'Updating password...' : 'Set new password'}
                                </button>
                            </>
                        )}
                    </Form>
                    <Link href="/staff/settings" className="mt-5 inline-block text-sm font-semibold text-slate-600 hover:text-slate-900">
                        Return to settings
                    </Link>
                </section>
            </main>
        </>
    );
}
