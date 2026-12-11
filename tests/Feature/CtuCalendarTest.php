<?php

use App\Models\AdminUser;
use App\Models\StaffUser;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('an admin can view and upload the CTU calendar for clients', function () {
    Storage::fake('public');
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'calendar-admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.ctu-calendar'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/ctuCalendar')
            ->where('calendarUrl', null));

    $this->post(route('admin.ctu-calendar.store'), [
        'calendar' => UploadedFile::fake()->image('ctu-calendar.png'),
    ])->assertRedirect();

    $calendarPath = SystemSetting::ctuCalendarPath();
    expect($calendarPath)->toStartWith('ctu-calendar/');
    Storage::disk('public')->assertExists($calendarPath);

    $this->get(route('admin.ctu-calendar'))
        ->assertInertia(fn ($page) => $page
            ->component('admin/ctuCalendar')
            ->where('calendarUrl', Storage::disk('public')->url($calendarPath)));

    $this->actingAs(User::factory()->create(), 'web')
        ->get(route('client.ctu-calendar'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('client/ctuCalendar')
            ->where('calendarUrl', Storage::disk('public')->url($calendarPath)));

    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'calendar-staff@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($staff, 'staff')
        ->get(route('staff.ctu-calendar'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('staff/ctuCalendar')
            ->where('calendarUrl', Storage::disk('public')->url($calendarPath))
            ->where('userName', 'Campus Staff'));

    $this->actingAs($admin, 'admin')
        ->post(route('admin.ctu-calendar.store'), [
            'calendar' => UploadedFile::fake()->image('updated-calendar.png'),
        ])
        ->assertRedirect();

    $updatedCalendarPath = SystemSetting::ctuCalendarPath();
    expect($updatedCalendarPath)->not->toBe($calendarPath);
    Storage::disk('public')->assertMissing($calendarPath);
    Storage::disk('public')->assertExists($updatedCalendarPath);
});

test('only admins can upload the CTU calendar and only image files are accepted', function () {
    Storage::fake('public');
    $this->post(route('admin.ctu-calendar.store'), [
        'calendar' => UploadedFile::fake()->image('ctu-calendar.png'),
    ])->assertRedirect(route('login'));

    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'calendar-validation-admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->from(route('admin.ctu-calendar'))
        ->post(route('admin.ctu-calendar.store'), [
            'calendar' => UploadedFile::fake()->create('calendar.pdf', 100, 'application/pdf'),
        ])
        ->assertRedirect(route('admin.ctu-calendar'))
        ->assertSessionHasErrors('calendar');

    expect(SystemSetting::ctuCalendarPath())->toBeNull();
});

test('staff can view the CTU calendar but cannot upload it', function () {
    Storage::fake('public');
    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'calendar-readonly-staff@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($staff, 'staff')
        ->get(route('staff.ctu-calendar'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('staff/ctuCalendar'));

    $this->post(route('admin.ctu-calendar.store'), [
        'calendar' => UploadedFile::fake()->image('staff-upload.png'),
    ])->assertRedirect();

    expect(SystemSetting::ctuCalendarPath())->toBeNull();
    Storage::disk('public')->assertDirectoryEmpty('ctu-calendar');
});
