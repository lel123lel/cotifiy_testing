<?php

namespace App\Http\Controllers;

use App\Models\AdminUser;
use App\Models\StaffUser;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Minishlink\WebPush\ContentEncoding;
use NotificationChannels\WebPush\PushSubscription;

class NotificationSubscriptionController extends Controller
{
    public function status(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'endpoint' => ['nullable', 'url', 'max:1024'],
        ]);
        $user = $this->notifiableUser($request);
        $endpoint = $validated['endpoint'] ?? null;

        if ($endpoint === null) {
            return response()->json(['subscribed' => false]);
        }

        $this->ensureAllowedEndpoint($endpoint);

        $subscription = PushSubscription::findByEndpoint($endpoint);

        return response()->json([
            'subscribed' => $subscription !== null && $user->ownsPushSubscription($subscription),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'endpoint' => ['required', 'url', 'max:1024'],
            'keys.p256dh' => ['required', 'string', 'regex:/^[A-Za-z0-9_-]+$/', 'max:255'],
            'keys.auth' => ['required', 'string', 'regex:/^[A-Za-z0-9_-]+$/', 'max:255'],
        ]);
        $user = $this->notifiableUser($request);
        $endpoint = $validated['endpoint'];

        $this->ensureAllowedEndpoint($endpoint);

        $existing = PushSubscription::findByEndpoint($endpoint);

        if ($existing !== null && ! $user->ownsPushSubscription($existing)) {
            throw ValidationException::withMessages([
                'endpoint' => 'This phone notification subscription is already linked to another account.',
            ]);
        }

        $user->updatePushSubscription(
            $endpoint,
            $validated['keys']['p256dh'],
            $validated['keys']['auth'],
            ContentEncoding::aes128gcm,
        );

        return back()->with('status', 'Phone notifications are enabled.');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'endpoint' => ['required', 'url', 'max:1024'],
        ]);
        $user = $this->notifiableUser($request);
        $endpoint = $validated['endpoint'];

        $this->ensureAllowedEndpoint($endpoint);
        $user->deletePushSubscription($endpoint);

        return back()->with('status', 'Phone notifications are disabled.');
    }

    private function notifiableUser(Request $request): User|AdminUser|StaffUser
    {
        $user = $request->user();

        abort_unless($user instanceof User || $user instanceof AdminUser || $user instanceof StaffUser, 403);

        return $user;
    }

    private function ensureAllowedEndpoint(string $endpoint): void
    {
        $parts = parse_url($endpoint);
        $host = strtolower($parts['host'] ?? '');
        $scheme = strtolower($parts['scheme'] ?? '');
        $port = $parts['port'] ?? null;
        $allowedDomains = [
            'fcm.googleapis.com',
            'push.services.mozilla.com',
            'web.push.apple.com',
            'notify.windows.com',
        ];

        $isAllowedHost = collect($allowedDomains)->contains(
            fn (string $domain): bool => $host === $domain || str_ends_with($host, '.'.$domain),
        );

        if ($scheme !== 'https' || ($port !== null && $port !== 443) || ! $isAllowedHost) {
            throw ValidationException::withMessages([
                'endpoint' => 'The browser supplied an unsupported push service endpoint.',
            ]);
        }
    }
}
