<?php

namespace App\Notifications;

use App\Models\StaffUser;
use App\Notifications\Concerns\DeliversInAppNotification;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushMessage;

class StaffPasswordChangeRequested extends Notification
{
    use DeliversInAppNotification;

    public function __construct(
        private readonly StaffUser $staff,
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
            'title' => 'Staff password change request',
            'message' => $this->staff->name.' ('.$this->staff->email.') requested permission to change their password.',
            'office' => data_get($this->staff, 'office.name', 'Staff account'),
            'link' => route('admin.staff', ['tab' => 'password-requests']),
            'type' => 'staff_password_change_request',
        ];
    }

    public function toWebPush(object $notifiable, object $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title('Staff password change request')
            ->body('A staff member requested approval to change their password.')
            ->icon('/images/cotify-pwa-192.png')
            ->badge('/images/cotify-pwa-192.png')
            ->data(['url' => route('admin.staff', ['tab' => 'password-requests'])]);
    }
}
