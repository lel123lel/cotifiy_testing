<?php

namespace App\Notifications;

use App\Notifications\Concerns\DeliversInAppNotification;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class StudentIdVerificationNotification extends Notification
{
    use DeliversInAppNotification;
    use Queueable;

    public function __construct(
        public readonly string $title,
        public readonly string $message,
        public readonly string $link,
        public readonly string $type,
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
            'title' => $this->title,
            'message' => $this->message,
            'office' => 'Account Verification',
            'link' => $this->link,
            'type' => $this->type,
        ];
    }
}
