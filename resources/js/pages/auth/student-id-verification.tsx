import { Form, Head, Link } from '@inertiajs/react';
import { ChangeEvent, useState } from 'react';
import AccountLogoutButton from '../../components/AccountLogoutButton';

type Props = {
    status: 'pending' | 'rejected';
    rejectionReason?: string | null;
};

export default function StudentIdVerification({ status, rejectionReason }: Props) {
    const [images, setImages] = useState<File[]>([]);
    const isRejected = status === 'rejected';
    const imagesAreValid = images.length === 2 && images.every((image) =>
        ['image/jpeg', 'image/png'].includes(image.type) && image.size <= 5 * 1024 * 1024,
    );

    const updateImages = (event: ChangeEvent<HTMLInputElement>) => {
        setImages(Array.from(event.target.files ?? []));
    };

    return (
        <>
            <Head title={isRejected ? 'ID Update Required | Cotify' : 'ID Under Review | Cotify'} />
            <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
                <section className="w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
                    <div className="h-2 bg-ctu-dark" />
                    <div className="px-6 py-10 sm:px-12 sm:py-12">
                        <div className="mb-8 flex items-center justify-center gap-3">
                            <img src="/images/3rdLogo.png" alt="Cotify" className="h-16 w-16 object-contain" />
                            <span className="text-2xl font-extrabold tracking-tight text-slate-900">Cotify</span>
                        </div>

                        <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full ${isRejected ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                            <i className={`fa-solid ${isRejected ? 'fa-id-card' : 'fa-hourglass-half'} text-2xl`} aria-hidden="true"></i>
                        </div>

                        <div className="text-center">
                            <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.18em] text-slate-500">Account verification</p>
                            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                                {isRejected ? 'Please update your student ID' : 'Your student ID is under review'}
                            </h1>
                            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                                {isRejected
                                    ? 'We could not verify the images you submitted. Please review the note below and upload clear replacement images of both sides of your ID.'
                                    : 'Your email is verified and your student ID images have been sent to the Cotify administrators for review. Your account will become available once your ID is approved.'}
                            </p>
                        </div>

                        {isRejected ? (
                            <>
                                {rejectionReason && (
                                    <div className="mt-7 rounded-xl border border-amber-200 bg-amber-50 p-4">
                                        <p className="mb-1 text-xs font-extrabold uppercase tracking-wide text-amber-800">Review note</p>
                                        <p className="whitespace-pre-line text-sm leading-6 text-amber-900">{rejectionReason}</p>
                                    </div>
                                )}
                                <Form method="post" action="/client/id-verification/resubmit" className="mt-7 space-y-4">
                                    {({ errors, processing }) => (
                                        <>
                                            <div>
                                                <label htmlFor="replacementStudentIdImages" className="mb-2 block text-sm font-bold text-slate-800">
                                                    Upload both sides of your student ID
                                                </label>
                                                <input
                                                    id="replacementStudentIdImages"
                                                    name="student_id_images[]"
                                                    type="file"
                                                    accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                                    multiple
                                                    required
                                                    onChange={updateImages}
                                                    className="block w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-ctu-dark file:px-4 file:py-2 file:text-sm file:font-bold file:text-white"
                                                />
                                                <p className="mt-2 text-xs leading-5 text-slate-500">
                                                    Select exactly two JPG or PNG images, front first and back second. Each image must be 5 MB or less.
                                                </p>
                                                {images.length > 0 && (
                                                    <p className={`mt-2 text-xs font-semibold ${imagesAreValid ? 'text-emerald-700' : 'text-amber-700'}`}>
                                                        {images.length} file{images.length === 1 ? '' : 's'} selected{imagesAreValid ? '' : ' — choose exactly two JPG/PNG images under 5 MB each.'}
                                                    </p>
                                                )}
                                                {(errors.student_id_images || errors['student_id_images.0'] || errors['student_id_images.1']) && (
                                                    <p className="mt-2 text-xs font-bold text-red-600">
                                                        {errors.student_id_images || errors['student_id_images.0'] || errors['student_id_images.1']}
                                                    </p>
                                                )}
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={processing || !imagesAreValid}
                                                className="w-full rounded-xl bg-ctu-dark px-5 py-3.5 text-sm font-extrabold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {processing ? 'Submitting for review...' : 'Submit replacement ID'}
                                            </button>
                                        </>
                                    )}
                                </Form>
                            </>
                        ) : (
                            <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50/70 p-5">
                                <div className="flex items-start gap-3">
                                    <i className="fa-solid fa-bell mt-0.5 text-blue-600" aria-hidden="true"></i>
                                    <p className="text-sm leading-6 text-slate-700">
                                        We will send an Email notification when your ID review is complete. You can sign in again later; this page will remain available until approval.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="mt-8 border-t border-slate-100 pt-6 text-center">
                            <AccountLogoutButton
                                endpoint="/logout"
                                className="text-sm font-bold text-slate-500 transition-colors hover:text-slate-900"
                            >
                                {isRejected ? 'Log out' : 'Back to login'}
                            </AccountLogoutButton>
                        </div>
                    </div>
                </section>
            </main>
        </>
    );
}
