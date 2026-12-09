<?php

use App\Models\AdminUser;
use App\Models\StaffPasswordChangeRequest;
use App\Models\StaffUser;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

test('staff password change requests require admin approval and complete with a one-time link', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'admin-password',
    ]);
    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'staff@example.com',
        'password' => 'old-password',
    ]);

    $this->actingAs($staff, 'staff')
        ->post(route('staff.settings.password-request'))
        ->assertRedirect();

    $passwordChangeRequest = StaffPasswordChangeRequest::query()->sole();
    expect($passwordChangeRequest->status)->toBe('pending');
    expect($admin->notifications()->count())->toBe(1);

    $adminNotification = $admin->notifications()->sole();
    expect($adminNotification->data['link'])->toContain('tab=password-requests');

    $this->actingAs($admin, 'admin')
        ->get(route('admin.staff', ['tab' => 'password-requests']))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/adminstaff')
            ->where('activeTab', 'password-requests')
            ->has('passwordRequests', 1));

    $this->actingAs($admin, 'admin')
        ->post(route('admin.staff.password-requests.approve', $passwordChangeRequest))
        ->assertRedirect();

    $passwordChangeRequest->refresh();
    expect($passwordChangeRequest->status)->toBe('approved');
    expect($passwordChangeRequest->token_hash)->not->toBeNull();

    $notification = $staff->notifications()->sole();
    $changeUrl = $notification->data['link'];
    $token = Str::afterLast(parse_url($changeUrl, PHP_URL_PATH), '/');

    $this->actingAs($staff, 'staff')
        ->get($changeUrl)
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('staff/passwordchange')
            ->where('token', $token));

    $this->post($changeUrl, [
        'password' => 'new-strong-password',
        'password_confirmation' => 'new-strong-password',
    ])->assertRedirect(route('staff.settings'));

    expect(Hash::check('new-strong-password', $staff->fresh()->password))->toBeTrue();
    expect($passwordChangeRequest->fresh()->status)->toBe('completed');

    $this->post($changeUrl, [
        'password' => 'another-strong-password',
        'password_confirmation' => 'another-strong-password',
    ])->assertStatus(410);
});

test('staff cannot use another staff member password change link', function () {
    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'staff@example.com',
        'password' => 'old-password',
    ]);
    $otherStaff = StaffUser::create([
        'name' => 'Other Staff',
        'email' => 'other@example.com',
        'password' => 'old-password',
    ]);
    $token = Str::random(64);

    StaffPasswordChangeRequest::create([
        'staff_user_id' => $staff->id,
        'status' => 'approved',
        'token_hash' => hash('sha256', $token),
        'requested_at' => now(),
        'approved_at' => now(),
        'token_expires_at' => now()->addHour(),
    ]);

    $this->actingAs($otherStaff, 'staff')
        ->get(route('staff.password-change.show', $token))
        ->assertStatus(410);
});

test('approved password change links expire', function () {
    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'staff@example.com',
        'password' => 'old-password',
    ]);
    $token = Str::random(64);

    StaffPasswordChangeRequest::create([
        'staff_user_id' => $staff->id,
        'status' => 'approved',
        'token_hash' => hash('sha256', $token),
        'requested_at' => now()->subHours(2),
        'approved_at' => now()->subHours(2),
        'token_expires_at' => now()->subHour(),
    ]);

    $this->actingAs($staff, 'staff')
        ->get(route('staff.password-change.show', $token))
        ->assertStatus(410);
});
