<?php

namespace App\Http\Controllers\Staff;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class StaffCalendarController extends Controller
{
    public function index(Request $request): Response
    {
        $calendarPath = SystemSetting::ctuCalendarPath();

        return Inertia::render('staff/ctuCalendar', [
            'calendarUrl' => $calendarPath !== null
                ? Storage::disk('public')->url($calendarPath)
                : null,
            'userName' => $request->user('staff')->name,
        ]);
    }
}
