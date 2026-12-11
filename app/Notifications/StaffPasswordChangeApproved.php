<?php

namespace App\Notifications;

use App\Notifications\Concerns\DeliversInAppNotification;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushMessage;

class StaffPasswordChangeApproved extends Notification
{
    use DeliversInAppNotification;

    public function __construct(
        private readonly string $changeUrl,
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
        return [
            'title' => 'Password change approved',
            'message' => 'Your password change request was approved. Use this link within one hour to set a new password.',
            'office' => 'Account Security',
            'link' => $this->changeUrl,
            'type' => 'staff_password_change_approved',
        ];
    }

    public function toWebPush(object $notifiable, object $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title('Password change approved')
            ->body('Your request was approved. Check your email for the secure password-change link.')
            ->icon('/images/cotify-pwa-192.png')
            ->badge('/images/cotify-pwa-192.png')
            ->data(['url' => route('staff.settings')]);
    }
}
