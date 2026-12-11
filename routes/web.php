<?php

use App\Http\Controllers\Admin\AdminNotificationController;
use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\AnnouncementDiscussionController as AdminAnnouncementDiscussionController;
use App\Http\Controllers\Admin\CtuCalendarController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\StaffNotificationController;
use App\Http\Controllers\Admin\StaffPasswordChangeController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\RegistrationController;
use App\Http\Controllers\Client\AnnouncementDiscussionController;
use App\Http\Controllers\Client\ChatbotController;
use App\Http\Controllers\Client\ClientAccountController;
use App\Http\Controllers\Client\ClientPageController;
use App\Http\Controllers\Client\StudentIdVerificationController;
use App\Http\Controllers\NotificationSubscriptionController;
use App\Http\Controllers\Staff\StaffCalendarController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Http\Controllers\NewPasswordController;

Route::get('/', [LoginController::class, 'show'])->name('home');
Route::inertia('/announcementpage', 'announcementpage')->name('announcementpage');
Route::redirect('/auth/login', '/')->name('login');
Route::inertia('/auth/register', 'auth/register')->name('register');
Route::inertia('/auth/verify-email', 'auth/verify-email')->name('verification.notice');
Route::get('/client/id-verification', [StudentIdVerificationController::class, 'show'])
    ->middleware(['auth:web', 'private-cache'])
    ->name('client.id-verification.show');
Route::post('/client/id-verification/resubmit', [StudentIdVerificationController::class, 'resubmit'])
    ->middleware(['auth:web', 'private-cache', 'throttle:6,1'])
    ->name('client.id-verification.resubmit');
Route::get('/client/clientpage', ClientPageController::class)
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.clientpage');
Route::get('/client/ctu-calendar', [ClientPageController::class, 'calendar'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.ctu-calendar');
Route::post('/client/chat', ChatbotController::class)
    ->middleware(['auth:web', 'student-id-verified', 'throttle:10,1'])
    ->name('client.chat');
Route::redirect('/client', '/client/clientpage')
    ->middleware(['auth:web', 'private-cache', 'student-id-verified']);
Route::redirect('/client/announcements', '/client/clientpage')
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.announcements.index');
Route::get('/client/events', [ClientPageController::class, 'events'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.events');
Route::get('/client/saved', [ClientPageController::class, 'saved'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.saved');
Route::post('/client/saved/{announcement}', [ClientPageController::class, 'saveAnnouncement'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.saved.store');
Route::delete('/client/saved/{announcement}', [ClientPageController::class, 'unsaveAnnouncement'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.saved.destroy');
Route::get('/client/profile', [ClientAccountController::class, 'profile'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.profile');
Route::put('/client/profile', [ClientAccountController::class, 'updateProfile'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.profile.update');
Route::post('/client/profile/photo', [ClientAccountController::class, 'updateProfilePhoto'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.profile.photo.update');
Route::post('/client/profile/password/reset-link', [ClientAccountController::class, 'sendPasswordResetLink'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified', 'throttle:6,1'])
    ->name('client.profile.password.reset-link');
Route::get('/account/password/reset/{token}', [NewPasswordController::class, 'create'])
    ->name('client.password.reset.form');
Route::post('/account/password/reset', [NewPasswordController::class, 'store'])
    ->middleware('throttle:6,1')
    ->name('client.password.reset');
Route::get('/client/settings', [ClientAccountController::class, 'settings'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.settings');
Route::get('/client/notifications', [ClientAccountController::class, 'notifications'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.notifications');
Route::post('/client/notifications/{notification}/read', [ClientAccountController::class, 'markNotificationRead'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.notifications.read');
Route::post('/client/notifications/mark-all-read', [ClientAccountController::class, 'markAllNotificationsRead'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.notifications.mark-all-read');
Route::delete('/client/notifications', [ClientAccountController::class, 'clearNotifications'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.notifications.clear');
Route::post('/client/notifications/push-subscriptions', [NotificationSubscriptionController::class, 'store'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified', 'throttle:10,1'])
    ->name('client.notifications.push-subscriptions.store');
Route::delete('/client/notifications/push-subscriptions', [NotificationSubscriptionController::class, 'destroy'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified', 'throttle:10,1'])
    ->name('client.notifications.push-subscriptions.destroy');
Route::get('/client/notifications/push-subscriptions/status', [NotificationSubscriptionController::class, 'status'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified', 'throttle:30,1'])
    ->name('client.notifications.push-subscriptions.status');
Route::get('/client/announcements/{announcement}', [ClientPageController::class, 'show'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified'])
    ->name('client.announcements.show');
Route::post('/client/announcements/{announcement}/read', [ClientPageController::class, 'markAnnouncementRead'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified', 'throttle:30,1'])
    ->name('client.announcements.read');
Route::post('/client/announcements/{announcement}/messages', [AnnouncementDiscussionController::class, 'store'])
    ->middleware(['auth:web', 'private-cache', 'student-id-verified', 'throttle:10,1'])
    ->name('client.announcements.messages.store');
Route::get('/admin', [AnnouncementController::class, 'index'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin');
Route::get('/staff', [AnnouncementController::class, 'staffDashboard'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff');
Route::get('/staff/announcements', [AnnouncementController::class, 'staffAnnouncements'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.announcements.index');
Route::get('/staff/events', [AnnouncementController::class, 'staffEvents'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.events');
Route::get('/staff/ctu-calendar', [StaffCalendarController::class, 'index'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.ctu-calendar');
Route::post('/staff/announcements/{announcement}/comments', [AdminAnnouncementDiscussionController::class, 'storeStaffAnnouncementComment'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:20,1'])
    ->name('staff.announcements.comments.store');
Route::post('/staff/discussions/{conversation}/messages', [AdminAnnouncementDiscussionController::class, 'storeStaffMessage'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:20,1'])
    ->name('staff.discussions.messages.store');
Route::post('/staff/announcements', [AnnouncementController::class, 'store'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.announcements.store');
Route::put('/staff/announcements/{announcement}', [AnnouncementController::class, 'update'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.announcements.update');
Route::post('/staff/announcements/{announcement}/gallery', [AnnouncementController::class, 'uploadGalleryImages'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.announcements.gallery.store');
Route::patch('/staff/announcements/{announcement}/archive', [AnnouncementController::class, 'archive'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.announcements.archive');
Route::patch('/staff/announcements/{announcement}/restore', [AnnouncementController::class, 'restore'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.announcements.restore');
Route::post('/staff/announcements/{announcement}/remind-unread-clients', [AnnouncementController::class, 'remindUnreadClients'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:6,1'])
    ->name('staff.announcements.remind-unread-clients');
Route::delete('/staff/announcements/{announcement}', [AnnouncementController::class, 'destroy'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.announcements.destroy');
Route::get('/staff/settings', [SettingsController::class, 'staffIndex'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.settings');
Route::post('/staff/settings/password-request', [StaffPasswordChangeController::class, 'requestChange'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:5,1'])
    ->name('staff.settings.password-request');
Route::get('/staff/password-change/{token}', [StaffPasswordChangeController::class, 'show'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:10,1'])
    ->name('staff.password-change.show');
Route::post('/staff/password-change/{token}', [StaffPasswordChangeController::class, 'update'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:5,1'])
    ->name('staff.password-change.update');
Route::get('/staff/notifications', [StaffNotificationController::class, 'index'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.notifications.index');
Route::post('/staff/notifications/{notification}/read', [StaffNotificationController::class, 'markRead'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.notifications.read');
Route::post('/staff/notifications/mark-all-read', [StaffNotificationController::class, 'markAllRead'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.notifications.mark-all-read');
Route::delete('/staff/notifications', [StaffNotificationController::class, 'clear'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.notifications.clear');
Route::post('/staff/notifications/push-subscriptions', [NotificationSubscriptionController::class, 'store'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:10,1'])
    ->name('staff.notifications.push-subscriptions.store');
Route::delete('/staff/notifications/push-subscriptions', [NotificationSubscriptionController::class, 'destroy'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:10,1'])
    ->name('staff.notifications.push-subscriptions.destroy');
Route::get('/staff/notifications/push-subscriptions/status', [NotificationSubscriptionController::class, 'status'])
    ->middleware(['auth:staff', 'private-cache', 'throttle:30,1'])
    ->name('staff.notifications.push-subscriptions.status');
Route::get('/admin/announcements', [AnnouncementController::class, 'announcements'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.index');
Route::get('/admin/events', [AnnouncementController::class, 'events'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.events');
Route::get('/admin/ctu-calendar', [CtuCalendarController::class, 'index'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.ctu-calendar');
Route::post('/admin/ctu-calendar', [CtuCalendarController::class, 'store'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.ctu-calendar.store');
Route::post('/admin/notifications/{notification}/read', [AdminNotificationController::class, 'markRead'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.notifications.read');
Route::get('/admin/notifications', [AdminNotificationController::class, 'index'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.notifications.index');
Route::post('/admin/notifications/mark-all-read', [AdminNotificationController::class, 'markAllRead'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.notifications.mark-all-read');
Route::delete('/admin/notifications', [AdminNotificationController::class, 'clear'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.notifications.clear');
Route::post('/admin/notifications/push-subscriptions', [NotificationSubscriptionController::class, 'store'])
    ->middleware(['auth:admin', 'private-cache', 'throttle:10,1'])
    ->name('admin.notifications.push-subscriptions.store');
Route::delete('/admin/notifications/push-subscriptions', [NotificationSubscriptionController::class, 'destroy'])
    ->middleware(['auth:admin', 'private-cache', 'throttle:10,1'])
    ->name('admin.notifications.push-subscriptions.destroy');
Route::get('/admin/notifications/push-subscriptions/status', [NotificationSubscriptionController::class, 'status'])
    ->middleware(['auth:admin', 'private-cache', 'throttle:30,1'])
    ->name('admin.notifications.push-subscriptions.status');
Route::post('/admin/announcements/{announcement}/comments', [AdminAnnouncementDiscussionController::class, 'storeAnnouncementComment'])
    ->middleware(['auth:admin', 'private-cache', 'throttle:20,1'])
    ->name('admin.announcements.comments.store');
Route::post('/admin/discussions/{conversation}/messages', [AdminAnnouncementDiscussionController::class, 'store'])
    ->middleware(['auth:admin', 'private-cache', 'throttle:20,1'])
    ->name('admin.discussions.messages.store');
Route::get('/admin/users', [UserController::class, 'index'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users');
Route::get('/admin/users/{user}/student-id/{side}', [UserController::class, 'studentIdImage'])
    ->whereIn('side', ['front', 'back'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users.student-id-image');
Route::patch('/admin/users/{user}/student-id/approve', [UserController::class, 'approveStudentId'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users.student-id.approve');
Route::patch('/admin/users/{user}/student-id/reject', [UserController::class, 'rejectStudentId'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users.student-id.reject');
Route::post('/admin/users', [UserController::class, 'storeStudent'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users.store');
Route::get('/admin/staff', [UserController::class, 'staff'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.staff');
Route::post('/admin/staff/password-requests/{passwordChangeRequest}/approve', [StaffPasswordChangeController::class, 'approve'])
    ->middleware(['auth:admin', 'private-cache', 'throttle:10,1'])
    ->name('admin.staff.password-requests.approve');
Route::get('/admin/settings', [SettingsController::class, 'index'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.settings');
Route::put('/admin/settings/password', [SettingsController::class, 'updatePassword'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.settings.password');
Route::patch('/admin/settings/email-notifications', [SettingsController::class, 'updateEmailNotifications'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.settings.email-notifications');
Route::post('/admin/users/admins', [UserController::class, 'storeAdmin'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users.admins.store');
Route::post('/admin/users/staff', [UserController::class, 'storeStaff'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users.staff.store');
Route::put('/admin/admins/{adminUser}', [UserController::class, 'updateAdminAccount'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.admins.update');
Route::delete('/admin/admins/{adminUser}', [UserController::class, 'destroyAdminAccount'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.admins.destroy');
Route::put('/admin/staff/{staffUser}', [UserController::class, 'updateStaffAccount'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.staff.update');
Route::delete('/admin/staff/{staffUser}', [UserController::class, 'destroyStaffAccount'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.staff.destroy');
Route::put('/admin/users/{user}', [UserController::class, 'update'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users.update');
Route::delete('/admin/users/{user}', [UserController::class, 'destroy'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.users.destroy');
Route::post('/admin/announcements', [AnnouncementController::class, 'store'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.store');
Route::put('/admin/announcements/{announcement}', [AnnouncementController::class, 'update'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.update');
Route::post('/admin/announcements/{announcement}/gallery', [AnnouncementController::class, 'uploadGalleryImages'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.gallery.store');
Route::patch('/admin/announcements/{announcement}/archive', [AnnouncementController::class, 'archive'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.archive');
Route::patch('/admin/announcements/{announcement}/restore', [AnnouncementController::class, 'restore'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.restore');
Route::patch('/admin/announcements/{announcement}/approve', [AnnouncementController::class, 'approve'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.approve');
Route::patch('/admin/announcements/{announcement}/reject', [AnnouncementController::class, 'reject'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.reject');
Route::post('/admin/announcements/{announcement}/remind-unread-clients', [AnnouncementController::class, 'remindUnreadClients'])
    ->middleware(['auth:admin', 'private-cache', 'throttle:6,1'])
    ->name('admin.announcements.remind-unread-clients');
Route::delete('/admin/announcements/{announcement}', [AnnouncementController::class, 'destroy'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.announcements.destroy');
Route::post('/admin/logout', [LoginController::class, 'destroy'])
    ->middleware(['auth:admin', 'private-cache'])
    ->name('admin.logout');
Route::post('/staff/logout', [LoginController::class, 'destroy'])
    ->middleware(['auth:staff', 'private-cache'])
    ->name('staff.logout');
Route::post('/logout', [LoginController::class, 'destroy'])
    ->middleware(['auth:web', 'private-cache'])
    ->name('logout');
Route::post('/auth/login', [LoginController::class, 'store'])
    ->name('login.authenticate');
Route::post('/register', [RegistrationController::class, 'store'])->name('register.store');
Route::get('/email/verify-registration', function (Request $request) {
    return Inertia::render('auth/verify-email', [
        'email' => $request->query('email'),
        'registration' => $request->query('registration'),
        'status' => $request->session()->get('status'),
        'verified' => false,
    ]);
})->name('registration.notice');
Route::post('/email/verify-registration/resend', [RegistrationController::class, 'resend'])
    ->middleware('throttle:6,1')
    ->name('registration.resend');
Route::get('/email/verify-registration/confirm', [RegistrationController::class, 'verify'])
    ->middleware('signed')
    ->name('registration.verify');

Route::get('/email/verify', function (Request $request) {
    $user = $request->user();

    if ($user->hasVerifiedEmail()) {
        return redirect(config('fortify.home'));
    }

    return Inertia::render('auth/verify-email', [
        'email' => $user->email,
        'status' => $request->session()->get('status'),
        'verified' => false,
    ]);
})
    ->middleware('auth')
    ->name('verification.notice');
