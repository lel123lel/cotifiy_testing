import { router } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';

type AccountLogoutButtonProps = {
    endpoint: string;
    className: string;
    children: ReactNode;
};

export default function AccountLogoutButton({
    endpoint,
    className,
    children,
}: AccountLogoutButtonProps) {
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState('');

    const logOut = async () => {
        if (isBusy) return;

        setIsBusy(true);
        setError('');

        try {
            const registration = 'serviceWorker' in navigator
                ? await navigator.serviceWorker.getRegistration('/')
                : undefined;
            const subscription = await registration?.pushManager.getSubscription();

            router.post(endpoint, {
                push_endpoint: subscription?.endpoint ?? null,
            }, {
                preserveScroll: true,
                showProgress: false,
                onSuccess: () => {
                    if (subscription) {
                        void subscription.unsubscribe().then((unsubscribed) => {
                            if (!unsubscribed) {
                                console.error('The browser could not clear the local push subscription after sign-out.');
                            }
                        }).catch((error: unknown) => {
                            console.error('Could not clear the local push subscription after sign-out.', error);
                        });
                    }
                },
                onError: () => {
                    setError('Could not sign out and clear this device’s notification subscription. Please try again.');
                },
                onFinish: () => setIsBusy(false),
            });
        } catch {
            setIsBusy(false);
            setError('Could not check this device’s notification subscription. Please try again.');
        }
    };

    return (
        <span className="relative inline-flex flex-1">
            <button type="button" onClick={() => void logOut()} disabled={isBusy} className={className}>
                {isBusy ? 'Logging out…' : children}
            </button>
            {error && (
                <span
                    role="alert"
                    className="absolute right-0 bottom-full z-50 mb-2 w-72 max-w-[80vw] rounded-lg border border-red-200 bg-white p-3 text-left text-xs font-semibold text-red-700 shadow-xl"
                >
                    {error}
                </span>
            )}
        </span>
    );
}
