<?php

use App\Models\Announcement;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::call([Announcement::class, 'archiveExpiredUrgent'])
    ->name('archive-expired-urgent-announcements')
    ->everyMinute()
    ->withoutOverlapping();

Schedule::call([Announcement::class, 'archiveExpiredEvents'])
    ->name('archive-expired-events')
    ->everyMinute()
    ->withoutOverlapping();
