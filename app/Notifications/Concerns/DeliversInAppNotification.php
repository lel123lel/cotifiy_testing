<?php

namespace App\Notifications\Concerns;

use Illuminate\Notifications\Messages\MailMessage;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

trait DeliversInAppNotification
{
    public function toMail(object $notifiable): MailMessage
    {
        $data = $this->toDatabase($notifiable);

        $mail = (new MailMessage)
            ->subject($data['title'])
            ->greeting('Hello '.$this->notificationRecipientName($notifiable).',')
            ->line($data['message']);

        return $mail
            ->action('View notification', $data['link'])
            ->line('You can also view this notification in your Cotify account.');
    }

    public function toWebPush(object $notifiable, object $notification): WebPushMessage
    {
        $data = $this->toDatabase($notifiable);

        return (new WebPushMessage)
            ->title($data['title'])
            ->body($data['message'])
            ->icon('/images/cotify-pwa-192.png')
            ->badge('/images/cotify-pwa-192.png')
            ->data(['url' => $data['link']]);
    }

    protected function notificationRecipientName(object $notifiable): string
    {
        $name = data_get($notifiable, 'name');

        return is_string($name) && $name !== '' ? $name : 'there';
    }

    /**
     * @return array<int, class-string>
     */
    protected function webPushChannels(): array
    {
        if (
            ! filled(config('webpush.vapid.subject'))
            || ! filled(config('webpush.vapid.public_key'))
            || ! filled(config('webpush.vapid.private_key'))
        ) {
            return [];
        }

        return [WebPushChannel::class];
    }
}
