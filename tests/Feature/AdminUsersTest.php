<?php

use App\Models\AdminUser;
use App\Models\Office;
use App\Models\StaffUser;
use App\Models\User;
use App\Support\CollegeDepartment;
use Illuminate\Support\Facades\Hash;

test('an admin can view registered users and admin users separately', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $user = User::create([
        'name' => 'Avery Student',
        'email' => 'avery@example.com',
        'studentId' => 'STU-123',
        'student_id_front_image_path' => 'student-id-images/front/avery.png',
        'password' => 'secret-password',
    ]);
    $secondAdmin = AdminUser::create([
        'name' => 'Another Admin',
        'email' => 'another-admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.users'))
        ->assertInertia(fn ($page) => $page
            ->component('admin/users')
            ->has('users', 1)
            ->where('users.0.id', $user->id)
            ->where('users.0.name', 'Avery Student')
            ->where('users.0.email', 'avery@example.com')
            ->where('users.0.studentId', 'STU-123')
            ->where('users.0.idFrontImageUrl', route('admin.users.student-id-image', [$user, 'front']))
            ->where('users.0.idBackImageUrl', null)
            ->missing('users.0.password')
            ->has('adminUsers', 2)
            ->where('adminUsers.0.id', $secondAdmin->id)
            ->where('adminUsers.0.name', 'Another Admin')
            ->where('adminUsers.1.id', $admin->id)
            ->missing('adminUsers.0.password'));
});

test('the users page requires admin authentication', function () {
    $this->get(route('admin.users'))
        ->assertRedirect(route('login'));
});

test('an admin can create a verified student account', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->post(route('admin.users.store'), [
            'name' => 'New Student',
            'studentId' => 'STU-789',
            'department' => 'College of Technology',
            'course' => 'BSIT',
            'year_level' => '2nd Year',
            'email' => 'NEW-STUDENT@example.com',
            'password' => 'a-strong-password',
            'password_confirmation' => 'a-strong-password',
        ])
        ->assertRedirect();

    $student = User::query()->where('email', 'new-student@example.com')->firstOrFail();
    expect($student->name)->toBe('New Student')
        ->and($student->studentId)->toBe('STU-789')
        ->and($student->course)->toBe('BSIT')
        ->and($student->year_level)->toBe('2nd Year')
        ->and($student->email_verified_at)->not->toBeNull()
        ->and(Hash::check('a-strong-password', $student->password))->toBeTrue();
});

test('student creation rejects a course that does not belong to the selected department', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->from(route('admin.users'))
        ->post(route('admin.users.store'), [
            'name' => 'New Student',
            'studentId' => 'STU-789',
            'department' => 'College of Education',
            'course' => 'BSIT',
            'year_level' => '2nd Year',
            'email' => 'new-student@example.com',
            'password' => 'a-strong-password',
            'password_confirmation' => 'a-strong-password',
        ])
        ->assertRedirect(route('admin.users'))
        ->assertSessionHasErrors('course');

    expect(User::query()->count())->toBe(0);
});

test('an admin can view staff accounts from the staff page', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $office = Office::create(['name' => 'College of Technology']);
    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'staff@example.com',
        'password' => 'secret-password',
    ]);
    $staff->office_id = $office->id;
    $staff->save();

    $this->actingAs($admin, 'admin')
        ->get(route('admin.staff'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/adminstaff')
            ->where('currentAdminId', $admin->id)
            ->has('adminUsers', 1)
            ->where('departments', [...CollegeDepartment::allDepartments(), 'CTU Department', 'Organization'])
            ->where('adminUsers.0.id', $admin->id)
            ->where('adminUsers.0.name', 'Site Admin')
            ->missing('adminUsers.0.password')
            ->has('staffUsers', 1)
            ->where('staffUsers.0.id', $staff->id)
            ->where('staffUsers.0.name', 'Campus Staff')
            ->where('staffUsers.0.email', 'staff@example.com')
            ->where('staffUsers.0.department', 'College of Technology')
            ->missing('staffUsers.0.password'));
});

test('an admin can update and delete staff accounts from the staff page', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $office = Office::create(['name' => 'College of Technology']);
    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'staff@example.com',
        'password' => 'secret-password',
    ]);
    $staff->office_id = $office->id;
    $staff->save();

    $this->actingAs($admin, 'admin')
        ->put(route('admin.staff.update', $staff), [
            'name' => 'Updated Campus Staff',
            'email' => 'updated-staff@example.com',
        ])
        ->assertRedirect();

    expect($staff->fresh()->name)->toBe('Updated Campus Staff')
        ->and($staff->fresh()->email)->toBe('updated-staff@example.com')
        ->and($staff->fresh()->office_id)->toBe($office->id);

    $this->delete(route('admin.staff.destroy', $staff))
        ->assertRedirect();

    $this->assertDatabaseMissing('staff_users', ['id' => $staff->id]);
});

test('an admin can update and delete admin accounts from the staff page', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $anotherAdmin = AdminUser::create([
        'name' => 'Another Admin',
        'email' => 'another-admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->put(route('admin.admins.update', $anotherAdmin), [
            'name' => 'Updated Admin',
            'email' => 'updated-admin@example.com',
        ])
        ->assertRedirect();

    expect($anotherAdmin->fresh()->name)->toBe('Updated Admin')
        ->and($anotherAdmin->fresh()->email)->toBe('updated-admin@example.com');

    $this->delete(route('admin.admins.destroy', $anotherAdmin))
        ->assertRedirect();

    $this->assertDatabaseMissing('admin_users', ['id' => $anotherAdmin->id]);
});

test('an admin cannot delete their own account from the staff page', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->delete(route('admin.admins.destroy', $admin))
        ->assertForbidden();

    $this->assertDatabaseHas('admin_users', ['id' => $admin->id]);
});

test('an admin can add a staff user with a password without granting admin or student access', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->post(route('admin.users.staff.store'), [
            'name' => 'New Staff',
            'email' => 'NEW-STAFF@example.com',
            'password' => 'a-strong-password',
            'password_confirmation' => 'a-strong-password',
            'department' => 'CTU Department',
        ])
        ->assertRedirect();

    $staff = StaffUser::query()->where('email', 'new-staff@example.com')->firstOrFail();
    expect($staff->name)->toBe('New Staff')
        ->and($staff->office->name)->toBe('CTU Department')
        ->and(Hash::check('a-strong-password', $staff->password))->toBeTrue()
        ->and(AdminUser::query()->count())->toBe(1)
        ->and(User::query()->count())->toBe(0);

    $this->post(route('admin.users.staff.store'), [
        'name' => 'Organization Staff',
        'email' => 'organization-staff@example.com',
        'password' => 'a-strong-password',
        'password_confirmation' => 'a-strong-password',
        'department' => 'Organization',
    ])->assertRedirect();

    expect(StaffUser::query()->where('email', 'organization-staff@example.com')->firstOrFail()->office->name)
        ->toBe('Organization');
});

test('staff creation requires a supported department', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->from(route('admin.staff'))
        ->post(route('admin.users.staff.store'), [
            'name' => 'New Staff',
            'email' => 'new-staff@example.com',
            'password' => 'a-strong-password',
            'password_confirmation' => 'a-strong-password',
            'department' => 'Unlisted Department',
        ])
        ->assertRedirect(route('admin.staff'))
        ->assertSessionHasErrors('department');

    expect(StaffUser::query()->exists())->toBeFalse();
});

test('staff users cannot reuse student or admin email addresses', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    User::create([
        'name' => 'Avery Student',
        'email' => 'avery@example.com',
        'studentId' => 'STU-123',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->from(route('admin.staff'))
        ->post(route('admin.users.staff.store'), [
            'name' => 'Duplicate Admin Email',
            'email' => 'admin@example.com',
        ])
        ->assertRedirect(route('admin.staff'))
        ->assertSessionHasErrors('email');

    $this->from(route('admin.staff'))
        ->post(route('admin.users.staff.store'), [
            'name' => 'Duplicate Student Email',
            'email' => 'avery@example.com',
        ])
        ->assertRedirect(route('admin.staff'))
        ->assertSessionHasErrors('email');

    expect(StaffUser::query()->count())->toBe(0);
});

test('an admin can create another admin account', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->post(route('admin.users.admins.store'), [
            'name' => 'New Admin',
            'email' => 'NEW-ADMIN@example.com',
            'password' => 'a-strong-password',
            'password_confirmation' => 'a-strong-password',
        ])
        ->assertRedirect();

    $newAdmin = AdminUser::query()->where('email', 'new-admin@example.com')->firstOrFail();
    expect($newAdmin->name)->toBe('New Admin')
        ->and(Hash::check('a-strong-password', $newAdmin->password))->toBeTrue();
});

test('admin creation rejects an email already used by a regular user', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    User::create([
        'name' => 'Avery Student',
        'email' => 'avery@example.com',
        'studentId' => 'STU-123',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->from(route('admin.users'))
        ->post(route('admin.users.admins.store'), [
            'name' => 'Duplicate Admin',
            'email' => 'avery@example.com',
            'password' => 'a-strong-password',
            'password_confirmation' => 'a-strong-password',
        ])
        ->assertRedirect(route('admin.users'))
        ->assertSessionHasErrors('email');

    expect(AdminUser::query()->count())->toBe(1);
});

test('an admin can edit and delete a regular user', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $user = User::create([
        'name' => 'Avery Student',
        'email' => 'avery@example.com',
        'studentId' => 'STU-123',
        'password' => 'secret-password',
    ]);
    $user->forceFill(['email_verified_at' => now()])->save();

    $this->actingAs($admin, 'admin')
        ->put(route('admin.users.update', $user), [
            'name' => 'Avery Updated',
            'email' => 'avery-updated@example.com',
            'studentId' => 'STU-456',
            'course' => 'BSCS',
            'year_level' => '3rd Year',
            'password' => 'a-strong-updated-password',
            'password_confirmation' => 'a-strong-updated-password',
        ])
        ->assertRedirect();

    $this->assertDatabaseHas('users', [
        'id' => $user->id,
        'name' => 'Avery Updated',
        'email' => 'avery-updated@example.com',
        'studentId' => 'STU-456',
        'course' => 'BSCS',
        'year_level' => '3rd Year',
        'email_verified_at' => null,
    ]);
    expect(Hash::check('a-strong-updated-password', $user->fresh()->password))->toBeTrue();

    $this->delete(route('admin.users.destroy', $user))
        ->assertRedirect();

    $this->assertDatabaseMissing('users', ['id' => $user->id]);
});
