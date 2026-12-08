<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class StudentIdVerificationApproved extends Notification
{
    use Queueable;

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Student ID verification approved')
            ->greeting('Hello '.$notifiable->name.',')
            ->line('Your student ID review is complete and your ID has been accepted.')
            ->line('Your account is now verified and you can access your Cotify account.')
            ->action('Go to Cotify', route('client.clientpage'));
    }
}
