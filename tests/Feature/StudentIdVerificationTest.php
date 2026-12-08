<?php

use App\Models\AdminUser;
use App\Models\User;
use App\Notifications\StudentIdVerificationApproved;
use App\Notifications\StudentIdVerificationNotification;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

test('pending students are redirected to the review page and cannot access client features', function () {
    $user = User::factory()->create(['email_verified_at' => now()]);
    $user->forceFill(['student_id_verification_status' => 'pending'])->save();

    $this->actingAs($user, 'web')
        ->get(route('client.profile'))
        ->assertRedirect(route('client.id-verification.show'));

    $this->get(route('client.id-verification.show'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('auth/student-id-verification')
            ->where('status', 'pending'));
});

test('pending students are sent directly to the review page after login', function () {
    $user = User::factory()->create([
        'email_verified_at' => now(),
        'password' => 'secret-password',
    ]);
    $user->forceFill(['student_id_verification_status' => 'pending'])->save();

    $this->post(route('login.authenticate'), [
        'email' => $user->email,
        'password' => 'secret-password',
    ])->assertRedirect(route('client.id-verification.show'));
});

test('admins can inspect pending IDs through a protected image route', function () {
    Storage::fake('local');
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $user = User::factory()->create([
        'email_verified_at' => now(),
        'student_id_front_image_path' => 'student-id-images/front/front.png',
        'student_id_back_image_path' => 'student-id-images/back/back.png',
    ]);
    $user->forceFill(['student_id_verification_status' => 'pending'])->save();
    Storage::disk('local')->put($user->student_id_front_image_path, 'front-image');
    Storage::disk('local')->put($user->student_id_back_image_path, 'back-image');

    $this->actingAs($admin, 'admin')
        ->get(route('admin.users', ['tab' => 'id-verification']))
        ->assertInertia(fn ($page) => $page
            ->component('admin/users')
            ->where('activeTab', 'id-verification')
            ->has('pendingVerifications', 1)
            ->where('pendingVerifications.0.id', $user->id)
            ->has('pendingVerifications.0.frontImageUrl')
            ->has('pendingVerifications.0.backImageUrl'));

    $this->get(route('admin.users.student-id-image', [$user, 'front']))
        ->assertOk()
        ->assertHeaderContains('Cache-Control', 'no-store');

    auth()->guard('admin')->logout();
    $this->get(route('admin.users.student-id-image', [$user, 'front']))
        ->assertRedirect(route('login'));
});

test('admin approval unlocks the student and sends an email notification only', function () {
    Notification::fake();
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $user = User::factory()->create(['email_verified_at' => now()]);
    $user->forceFill(['student_id_verification_status' => 'pending'])->save();

    $this->actingAs($admin, 'admin')
        ->patch(route('admin.users.student-id.approve', $user))
        ->assertRedirect();

    expect($user->fresh()->student_id_verification_status)->toBe('approved')
        ->and($user->fresh()->student_id_verified_at)->not->toBeNull();
    Notification::assertSentTo($user, StudentIdVerificationApproved::class, function (
        StudentIdVerificationApproved $notification,
        array $channels,
    ) use ($user): bool {
        $mail = $notification->toMail($user);

        return $channels === ['mail']
            && $mail->subject === 'Student ID verification approved'
            && $mail->actionText === 'Go to Cotify'
            && $mail->actionUrl === route('client.clientpage');
    });
    Notification::assertNotSentTo($user, StudentIdVerificationNotification::class);

    $this->actingAs($user->fresh(), 'web')
        ->get(route('client.profile'))
        ->assertOk();
});

test('rejected students can submit exactly two replacement images for review', function () {
    Notification::fake();
    Storage::fake('local');
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $user = User::factory()->create(['email_verified_at' => now()]);
    $user->forceFill(['student_id_verification_status' => 'pending'])->save();

    $this->actingAs($admin, 'admin')
        ->patch(route('admin.users.student-id.reject', $user), [
            'reason' => 'Please upload a clearer image.',
        ])
        ->assertRedirect();

    expect($user->fresh()->student_id_verification_status)->toBe('rejected')
        ->and($user->fresh()->student_id_rejection_reason)->toBe('Please upload a clearer image.');
    Notification::assertSentTo(
        $user,
        StudentIdVerificationNotification::class,
        fn (StudentIdVerificationNotification $notification) => $notification->type === 'student_id_verification_rejected',
    );

    $this->actingAs($user->fresh(), 'web')
        ->get(route('client.id-verification.show'))
        ->assertInertia(fn ($page) => $page
            ->component('auth/student-id-verification')
            ->where('status', 'rejected')
            ->where('rejectionReason', 'Please upload a clearer image.'));

    $this->from(route('client.id-verification.show'))
        ->post(route('client.id-verification.resubmit'), [
            'student_id_images' => [
                UploadedFile::fake()->image('replacement-front.png'),
            ],
        ])
        ->assertRedirect(route('client.id-verification.show'))
        ->assertSessionHasErrors('student_id_images');

    expect($user->fresh()->student_id_verification_status)->toBe('rejected');

    $this->post(route('client.id-verification.resubmit'), [
        'student_id_images' => [
            UploadedFile::fake()->image('replacement-front.png'),
            UploadedFile::fake()->image('replacement-back.png'),
        ],
    ])->assertRedirect(route('client.id-verification.show'));

    expect($user->fresh()->student_id_verification_status)->toBe('pending')
        ->and($user->fresh()->student_id_rejection_reason)->toBeNull();
    Storage::disk('local')->assertExists($user->fresh()->student_id_front_image_path);
    Storage::disk('local')->assertExists($user->fresh()->student_id_back_image_path);
});
