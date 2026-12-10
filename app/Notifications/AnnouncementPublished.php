<?php

namespace App\Notifications;

use App\Models\AdminUser;
use App\Models\Announcement;
use App\Models\StaffUser;
use App\Notifications\Concerns\DeliversInAppNotification;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AnnouncementPublished extends Notification
{
    use DeliversInAppNotification;
    use Queueable;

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
        return [
            'title' => $this->announcement->title,
            'message' => 'A new '.$this->announcement->category.' announcement has been posted.',
            'office' => $this->announcement->posted_by,
            'link' => $this->announcementLink($notifiable),
            'type' => strtolower($this->announcement->category),
        ];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('New announcement: '.$this->announcement->title)
            ->greeting('Hello '.$this->notificationRecipientName($notifiable).',')
            ->line('A new '.$this->announcement->category.' announcement has been posted.')
            ->line($this->announcement->title)
            ->line($this->announcement->body)
            ->action('Read announcement', $this->announcementLink($notifiable))
            ->line('Posted by '.$this->announcement->posted_by.'.');
    }

    private function announcementLink(object $notifiable): string
    {
        if ($notifiable instanceof AdminUser) {
            return route('admin.announcements.index', ['announcement' => $this->announcement->id]);
        }

        if ($notifiable instanceof StaffUser) {
            return route('staff.announcements.index', ['announcement' => $this->announcement->id]);
        }

        return route('client.announcements.show', $this->announcement);
    }
}
