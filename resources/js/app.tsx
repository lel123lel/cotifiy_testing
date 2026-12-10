import { createInertiaApp, router } from '@inertiajs/react';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

if (typeof window !== 'undefined') {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error: unknown) => {
                console.error('Failed to register the Cotify service worker.', error);
            });
        });
    }

    let isRevalidatingProtectedPage = false;
    const isProtectedPage = () =>
        /^\/(?:admin|client|staff)(?:\/|$)/.test(window.location.pathname);
    const hideProtectedPage = () => {
        if (isProtectedPage())
            document.documentElement.style.visibility = 'hidden';
    };
    const revalidateProtectedPage = () => {
        if (!isRevalidatingProtectedPage && isProtectedPage()) {
            isRevalidatingProtectedPage = true;
            hideProtectedPage();
            window.location.reload();
        }
    };
    let isPollingForUpdates = false;
    const pollForUpdates = () => {
        if (
            !isProtectedPage()
            || document.visibilityState !== 'visible'
            || isPollingForUpdates
        ) {
            return;
        }

        isPollingForUpdates = true;
        router.reload({
            showProgress: false,
            onFinish: () => {
                isPollingForUpdates = false;
            },
        });
    };

    window.addEventListener('pagehide', hideProtectedPage);
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) revalidateProtectedPage();
    });
    window.addEventListener('popstate', revalidateProtectedPage);
    window.setInterval(pollForUpdates, 10_000);
    window.addEventListener('focus', pollForUpdates);
    document.addEventListener('visibilitychange', pollForUpdates);
}

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    progress: {
        color: '#4B5563',
    },
});
