<?php

use App\Models\AdminUser;
use App\Models\StaffUser;
use App\Models\User;
use App\Notifications\StaffPasswordChangeApproved;
use App\Notifications\StudentIdVerificationNotification;
use NotificationChannels\WebPush\WebPushChannel;

test('clients can subscribe and unsubscribe their own phone for push notifications', function () {
    $user = User::factory()->create();
    $anotherUser = User::factory()->create();
    $payload = [
        'endpoint' => 'https://fcm.googleapis.com/fcm/send/cotify-device',
        'keys' => [
            'p256dh' => 'public-key',
            'auth' => 'auth-key',
        ],
    ];

    $this->actingAs($user, 'web')
        ->post(route('client.notifications.push-subscriptions.store'), $payload)
        ->assertRedirect();

    expect($user->pushSubscriptions()->count())->toBe(1);

    $this->actingAs($anotherUser, 'web')
        ->post(route('client.notifications.push-subscriptions.store'), $payload)
        ->assertSessionHasErrors('endpoint');

    expect($user->pushSubscriptions()->count())->toBe(1)
        ->and($anotherUser->pushSubscriptions()->count())->toBe(0);

    $this->actingAs($user, 'web')
        ->delete(route('client.notifications.push-subscriptions.destroy'), [
            'endpoint' => $payload['endpoint'],
        ])
        ->assertRedirect();

    expect($user->fresh()->pushSubscriptions()->count())->toBe(0);
});

test('push subscription status is scoped to the signed-in account', function () {
    $user = User::factory()->create();
    $anotherUser = User::factory()->create();
    $endpoint = 'https://fcm.googleapis.com/fcm/send/cotify-device';

    $this->actingAs($user, 'web')
        ->post(route('client.notifications.push-subscriptions.store'), [
            'endpoint' => $endpoint,
            'keys' => ['p256dh' => 'public-key', 'auth' => 'auth-key'],
        ])
        ->assertRedirect();

    $this->actingAs($user, 'web')
        ->get(route('client.notifications.push-subscriptions.status', ['endpoint' => $endpoint]))
        ->assertOk()
        ->assertExactJson(['subscribed' => true]);

    $this->actingAs($anotherUser, 'web')
        ->get(route('client.notifications.push-subscriptions.status', ['endpoint' => $endpoint]))
        ->assertOk()
        ->assertExactJson(['subscribed' => false]);
});

test('logging out removes only the signed-in account phone subscription', function () {
    $user = User::factory()->create();
    $anotherUser = User::factory()->create();
    $userEndpoint = 'https://fcm.googleapis.com/fcm/send/cotify-user-device';
    $anotherEndpoint = 'https://fcm.googleapis.com/fcm/send/cotify-another-device';

    foreach ([[$user, $userEndpoint], [$anotherUser, $anotherEndpoint]] as [$account, $endpoint]) {
        $this->actingAs($account, 'web')
            ->post(route('client.notifications.push-subscriptions.store'), [
                'endpoint' => $endpoint,
                'keys' => ['p256dh' => 'public-key', 'auth' => 'auth-key'],
            ])
            ->assertRedirect();
    }

    $this->actingAs($user, 'web')
        ->post('/logout', ['push_endpoint' => $userEndpoint])
        ->assertRedirect(route('login'));

    expect($user->fresh()->pushSubscriptions()->where('endpoint', $userEndpoint)->exists())->toBeFalse()
        ->and($anotherUser->fresh()->pushSubscriptions()->where('endpoint', $anotherEndpoint)->exists())->toBeTrue();
});

test('admin and staff accounts can register phone notification subscriptions', function () {
    $accounts = [
        [
            AdminUser::query()->create([
                'name' => 'Admin User',
                'email' => 'admin@example.test',
                'password' => 'password',
            ]),
            'admin',
            route('admin.notifications.push-subscriptions.store'),
        ],
        [
            StaffUser::query()->create([
                'name' => 'Staff User',
                'email' => 'staff@example.test',
                'password' => 'password',
            ]),
            'staff',
            route('staff.notifications.push-subscriptions.store'),
        ],
    ];

    foreach ($accounts as [$account, $guard, $route]) {
        $this->actingAs($account, $guard)
            ->post($route, [
                'endpoint' => 'https://fcm.googleapis.com/fcm/send/'.strtolower($guard).'-device',
                'keys' => [
                    'p256dh' => 'public-key',
                    'auth' => 'auth-key',
                ],
            ])
            ->assertRedirect();

        expect($account->pushSubscriptions()->count())->toBe(1);
    }
});

test('push subscriptions reject insecure and untrusted endpoints', function () {
    $user = User::factory()->create();

    $this->actingAs($user, 'web')
        ->post(route('client.notifications.push-subscriptions.store'), [
            'endpoint' => 'http://127.0.0.1:8000/internal',
            'keys' => [
                'p256dh' => 'public-key',
                'auth' => 'auth-key',
            ],
        ])
        ->assertSessionHasErrors('endpoint');

    expect($user->pushSubscriptions()->count())->toBe(0);
});

test('email and in-app notification delivery does not require phone push configuration', function () {
    config([
        'webpush.vapid.subject' => 'https://cotify.example',
        'webpush.vapid.public_key' => null,
        'webpush.vapid.private_key' => null,
    ]);

    $notification = new StudentIdVerificationNotification(
        'ID review update',
        'Your student ID review is complete.',
        'https://cotify.example/client/id-verification',
        'verification',
    );

    expect($notification->via(User::factory()->make()))->toBe(['database', 'mail']);
});

test('in-app notifications use email and web push when VAPID is configured', function () {
    config([
        'webpush.vapid.subject' => 'https://cotify.example',
        'webpush.vapid.public_key' => 'public-key',
        'webpush.vapid.private_key' => 'private-key',
    ]);

    $user = User::factory()->make();
    $notification = new StudentIdVerificationNotification(
        'ID review update',
        'Your student ID review is complete.',
        'https://cotify.example/client/id-verification',
        'verification',
    );

    expect($notification->via($user))->toBe([
        'database',
        'mail',
        WebPushChannel::class,
    ]);

    $message = $notification->toWebPush($user, $notification)->toArray();

    expect($message['title'])->toBe('ID review update')
        ->and($message['data']['url'])->toBe('https://cotify.example/client/id-verification')
        ->and($notification->toMail($user)->subject)->toBe('ID review update');
});

test('password approval push does not expose its one-time link', function () {
    config([
        'webpush.vapid.subject' => 'https://cotify.example',
        'webpush.vapid.public_key' => 'public-key',
        'webpush.vapid.private_key' => 'private-key',
    ]);

    $user = User::factory()->make();
    $notification = new StaffPasswordChangeApproved('https://cotify.example/change-password/secret-token');
    $message = $notification->toWebPush($user, $notification)->toArray();

    expect($message['data']['url'])->toBe(route('staff.settings'))
        ->and($message['data']['url'])->not->toContain('secret-token')
        ->and($message['body'])->toContain('Check your email');
});
