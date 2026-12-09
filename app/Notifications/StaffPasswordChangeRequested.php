<?php

namespace App\Notifications;

use App\Models\StaffUser;
use Illuminate\Notifications\Notification;

class StaffPasswordChangeRequested extends Notification
{
    public function __construct(
        private readonly StaffUser $staff,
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
            'title' => 'Staff password change request',
            'message' => $this->staff->name.' ('.$this->staff->email.') requested permission to change their password.',
            'office' => $this->staff->office?->name ?? 'Staff account',
            'link' => route('admin.staff', ['tab' => 'password-requests']),
            'type' => 'staff_password_change_request',
        ];
    }
}
