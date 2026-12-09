<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

class StaffPasswordChangeApproved extends Notification
{
    public function __construct(
        private readonly string $changeUrl,
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array{title: string, message: string, office: string, link: string, type: string}
     */
    public function toDatabase(object $notifiable): array
    {
        return [
            'title' => 'Password change approved',
            'message' => 'Your password change request was approved. Use this link within one hour to set a new password.',
            'office' => 'Account Security',
            'link' => $this->changeUrl,
            'type' => 'staff_password_change_approved',
        ];
    }
}
