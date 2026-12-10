import { router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface SharedProps extends Record<string, unknown> {
    webPushPublicKey?: string | null;
}

interface PushNotificationSettingsProps {
    endpoint: string;
}

function decodeApplicationServerKey(value: string): Uint8Array<ArrayBuffer> {
    const padding = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = window.atob(base64);

    return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

async function clearLocalSubscription(subscription: PushSubscription): Promise<void> {
    if (!await subscription.unsubscribe()) {
        throw new Error('The browser could not clear this push subscription.');
    }
}

export default function PushNotificationSettings({ endpoint }: PushNotificationSettingsProps) {
    const { webPushPublicKey } = usePage<SharedProps>().props;
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [isSupported, setIsSupported] = useState(true);
    const [isBusy, setIsBusy] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        const checkSubscription = async () => {
            const supported = 'serviceWorker' in navigator
                && 'PushManager' in window
                && 'Notification' in window;

            setIsSupported(supported);

            if (!supported) {
                return;
            }

            setIsBusy(true);
            let subscription: PushSubscription | null = null;

            try {
                const registration = await navigator.serviceWorker.getRegistration('/');
                subscription = await registration?.pushManager.getSubscription() ?? null;

                if (!subscription) {
                    setIsSubscribed(false);
                    return;
                }

                const response = await fetch(
                    `${endpoint}/status?endpoint=${encodeURIComponent(subscription.endpoint)}`,
                    {
                        credentials: 'same-origin',
                        cache: 'no-store',
                        headers: { Accept: 'application/json' },
                    },
                );

                if (!response.ok) {
                    throw new Error('Could not verify notification account ownership.');
                }

                const status: { subscribed?: unknown } = await response.json();

                if (typeof status.subscribed !== 'boolean') {
                    throw new Error('The notification status response was invalid.');
                }

                if (!status.subscribed) {
                    await clearLocalSubscription(subscription);
                    setIsSubscribed(false);
                    setMessage('This device’s notification subscription is not linked to this account and was cleared. Enable notifications to use this account.');
                    return;
                }

                setIsSubscribed(true);
            } catch (error) {
                if (subscription) {
                    try {
                        await clearLocalSubscription(subscription);
                        setIsSubscribed(false);
                        setMessage('Could not verify which account owns this device’s notification subscription, so it was cleared. Enable notifications to use this account.');
                    } catch (unsubscribeError) {
                        setIsSubscribed(false);
                        setMessage('Could not verify notification ownership or clear this device’s subscription. Please turn off notifications in your browser settings.');
                        console.error('Could not clear an unverified local push subscription.', unsubscribeError);
                    }
                } else {
                    setMessage(error instanceof Error ? error.message : 'Could not check notification settings.');
                }
            } finally {
                setIsBusy(false);
            }
        };

        void checkSubscription();
    }, [endpoint]);

    const enableNotifications = async () => {
        if (!webPushPublicKey) {
            setMessage('Alerts are not configured on the server yet.');
            return;
        }

        if (!isSupported) {
            setMessage('This browser does not support notifications.');
            return;
        }

        setIsBusy(true);
        setMessage('');

        try {
            const permission = Notification.permission === 'default'
                ? await Notification.requestPermission()
                : Notification.permission;

            if (permission !== 'granted') {
                setMessage('Allow notifications in your browser settings to receive alerts.');
                setIsBusy(false);
                return;
            }

            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: decodeApplicationServerKey(webPushPublicKey),
            });
            const payload = subscription.toJSON();

            if (!payload.keys?.p256dh || !payload.keys.auth) {
                await subscription.unsubscribe();
                throw new Error('The browser did not provide a valid push subscription.');
            }

            router.post(endpoint, {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: payload.keys.p256dh,
                    auth: payload.keys.auth,
                },
            }, {
                preserveScroll: true,
                showProgress: false,
                onSuccess: () => {
                    setIsSubscribed(true);
                    setMessage('Notifications are enabled on this device.');
                },
                onError: (errors) => {
                    setMessage(errors.endpoint ?? 'Could not save this device. Please try again.');
                },
                onFinish: () => setIsBusy(false),
            });
        } catch (error) {
            setIsBusy(false);
            setMessage(error instanceof Error ? error.message : 'Could not enable notifications.');
        }
    };

    const disableNotifications = async () => {
        setIsBusy(true);
        setMessage('');

        try {
            const registration = await navigator.serviceWorker.getRegistration('/');
            const subscription = await registration?.pushManager.getSubscription();

            if (!subscription) {
                setIsSubscribed(false);
                setIsBusy(false);
                return;
            }

            router.delete(endpoint, {
                data: { endpoint: subscription.endpoint },
                preserveScroll: true,
                showProgress: false,
                onSuccess: () => {
                    void clearLocalSubscription(subscription).catch((error: unknown) => {
                        console.error('Could not clear the local push subscription.', error);
                    });
                    setIsSubscribed(false);
                    setMessage('Notifications are disabled on this device.');
                },
                onFinish: () => setIsBusy(false),
            });
        } catch (error) {
            setIsBusy(false);
            setMessage(error instanceof Error ? error.message : 'Could not disable notifications.');
        }
    };

    return (
        <div className="border-t border-slate-100 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800">Notifications</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                        {isSubscribed ? 'Enabled on this device' : 'Get alerts when Cotify is closed'}
                    </p>
                </div>
                {isSupported && (webPushPublicKey || isSubscribed) && (
                    <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                            if (isSubscribed) {
                                void disableNotifications();
                            } else {
                                void enableNotifications();
                            }
                        }}
                        className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"
                    >
                        {isBusy ? 'Saving…' : isSubscribed ? 'Turn off' : 'Enable'}
                    </button>
                )}
            </div>
            {(!webPushPublicKey || !isSupported) && (
                <p className="mt-2 text-[11px] text-amber-700">
                    {!isSupported
                        ? 'This browser does not support notifications.'
                        : 'Alerts need VAPID keys configured by the administrator.'}
                </p>
            )}
            {message && (
                <p role="status" className="mt-2 text-[11px] text-slate-600">
                    {message}
                </p>
            )}
        </div>
    );
}
