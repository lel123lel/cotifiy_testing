<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use Illuminate\Http\RedirectResponse;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminNotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $admin = $request->user('admin');
        abort_unless($admin instanceof AdminUser, 403);

        $notifications = $admin->notifications()
            ->latest()
            ->limit(50)
            ->get()
            ->map(fn (DatabaseNotification $notification): array => [
                'id' => $notification->id,
                'title' => $notification->data['title'] ?? 'Notification',
                'message' => $notification->data['message'] ?? '',
                'office' => $notification->data['office'] ?? '',
                'is_read' => $notification->read_at !== null,
                'link' => $this->notificationLink($notification),
                'created_at' => $notification->created_at?->toIso8601String(),
            ])
            ->all();

        return Inertia::render('admin/adminnotif', [
            'notifications' => $notifications,
            'userName' => $admin->name,
        ]);
    }

    public function markRead(Request $request, string $notification): RedirectResponse
    {
        $admin = $request->user('admin');
        abort_unless($admin instanceof AdminUser, 403);

        $admin->notifications()->whereKey($notification)->firstOrFail()->markAsRead();

        return back();
    }

    public function markAllRead(Request $request): RedirectResponse
    {
        $admin = $request->user('admin');
        abort_unless($admin instanceof AdminUser, 403);

        $admin->unreadNotifications()->update(['read_at' => now()]);

        return back();
    }

    public function clear(Request $request): RedirectResponse
    {
        $admin = $request->user('admin');
        abort_unless($admin instanceof AdminUser, 403);

        $admin->notifications()->delete();

        return back();
    }

    private function notificationLink(DatabaseNotification $notification): string
    {
        $announcementId = $notification->data['announcement_id'] ?? null;

        if (($notification->data['type'] ?? null) === 'comment' && is_numeric($announcementId)) {
            return route('admin.announcements.index', [
                'announcement' => (int) $announcementId,
                'section' => 'comments',
            ]);
        }

        $link = $notification->data['link'] ?? null;

        return is_string($link) ? $link : route('admin.announcements.index');
    }
}
