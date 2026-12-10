<?php

namespace App\Notifications;

use App\Models\Announcement;
use App\Notifications\Concerns\DeliversInAppNotification;
use Illuminate\Notifications\Notification;

class StaffAnnouncementApprovalRequested extends Notification
{
    use DeliversInAppNotification;

    public function __construct(
        public readonly Announcement $announcement,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database', 'mail', ...$this->webPushChannels()];
    }

    /**
     * @return array{title: string, message: string, office: string, link: string, type: string}
     */
    public function toDatabase(object $notifiable): array
    {
        $staffName = $this->announcement->staffAuthor->name;

        return [
            'title' => 'Announcement awaiting approval',
            'message' => $staffName.' submitted "'.$this->announcement->title.'" for approval.',
            'office' => $this->announcement->posted_by,
            'link' => route('admin.announcements.index', ['tab' => 'Approval']),
            'type' => 'announcement_approval',
        ];
    }
}
