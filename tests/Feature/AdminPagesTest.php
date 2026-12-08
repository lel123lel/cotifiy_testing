<?php

use App\Models\AdminUser;
use App\Models\Announcement;
use App\Models\StaffUser;

test('an admin can open the announcements page from the dashboard navigation', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $announcement = Announcement::create([
        'title' => 'Campus closure',
        'category' => 'General',
        'posted_by' => 'Office of the Registrar',
        'date' => now()->toDateString(),
        'body' => 'The campus will be closed tomorrow.',
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.announcements.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/adminAnnouncemnt')
            ->where('announcements.0.id', $announcement->id)
            ->where('announcements.0.title', 'Campus closure')
            ->has('discussions'));
});

test('admin and staff announcement views receive every uploaded image', function () {
    $announcement = Announcement::create([
        'title' => 'Photo announcement',
        'category' => 'General',
        'posted_by' => 'Office of the Registrar',
        'date' => now()->toDateString(),
        'body' => 'An announcement with two photos.',
        'image' => 'announcements/cover.jpg',
        'gallery_images' => [
            ['path' => 'announcements/second.jpg', 'name' => 'second.jpg'],
        ],
    ]);

    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin-images@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.announcements.index'))
        ->assertInertia(fn ($page) => $page
            ->component('admin/adminAnnouncemnt')
            ->where('announcements.0.id', $announcement->id)
            ->where('announcements.0.images.0.url', '/storage/announcements/cover.jpg')
            ->where('announcements.0.images.1.url', '/storage/announcements/second.jpg'));

    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'staff-images@example.com',
        'password' => 'secret-password',
    ]);

    $this->actingAs($staff, 'staff')
        ->get(route('staff.announcements.index'))
        ->assertInertia(fn ($page) => $page
            ->component('staff/staffannouncement')
            ->where('announcements.0.id', $announcement->id)
            ->where('announcements.0.images.0.url', '/storage/announcements/cover.jpg')
            ->where('announcements.0.images.1.url', '/storage/announcements/second.jpg'));
});

test('an admin can open the events page from the dashboard navigation', function () {
    $admin = AdminUser::create([
        'name' => 'Site Admin',
        'email' => 'admin@example.com',
        'password' => 'secret-password',
    ]);
    $eventDate = now()->addWeek()->toDateString();
    $event = Announcement::create([
        'title' => 'Campus orientation',
        'category' => 'Event',
        'posted_by' => 'Office of the Registrar',
        'date' => now()->toDateString(),
        'body' => 'Welcome to campus.',
        'event_date' => $eventDate,
        'start_time' => '09:00',
        'end_time' => '12:00',
        'location' => 'Main Hall',
    ]);

    $this->actingAs($admin, 'admin')
        ->get(route('admin.events'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/adminEvent')
            ->where('events.0.id', $event->id)
            ->where('events.0.title', 'Campus orientation')
            ->where('events.0.date', $eventDate)
            ->where('events.0.venue', 'Main Hall')
            ->where('events.0.status', 'Upcoming'));
});

test('a staff dashboard event can open its announcement in the staff announcements view', function () {
    $staff = StaffUser::create([
        'name' => 'Campus Staff',
        'email' => 'staff@example.com',
        'password' => 'secret-password',
    ]);
    $event = Announcement::create([
        'title' => 'Campus orientation',
        'category' => 'Event',
        'posted_by' => 'Office of the Registrar',
        'date' => now()->toDateString(),
        'body' => 'Welcome to campus.',
        'event_date' => now()->addWeek()->toDateString(),
        'start_time' => '09:00',
        'end_time' => '12:00',
        'location' => 'Main Hall',
        'status' => 'Published',
    ]);

    $this->actingAs($staff, 'staff')
        ->get(route('staff'))
        ->assertInertia(fn ($page) => $page
            ->component('staff/staff')
            ->where('upcomingEvents.0.id', $event->id));

    $this->get(route('staff.announcements.index', ['announcement' => $event->id]))
        ->assertInertia(fn ($page) => $page
            ->component('staff/staffannouncement')
            ->where('openAnnouncementId', $event->id));
});

test('admin announcement and event pages require admin authentication', function () {
    $this->get(route('admin.announcements.index'))
        ->assertRedirect(route('login'));

    $this->get(route('admin.events'))
        ->assertRedirect(route('login'));
});
