<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class CtuCalendarController extends Controller
{
    public function index(): Response
    {
        $calendarPath = SystemSetting::ctuCalendarPath();

        return Inertia::render('admin/ctuCalendar', [
            'calendarUrl' => $calendarPath !== null
                ? Storage::disk('public')->url($calendarPath)
                : null,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'calendar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $path = $validated['calendar']->store('ctu-calendar', 'public');
        if ($path === false) {
            throw new RuntimeException('The CTU calendar image could not be stored.');
        }

        $oldPath = SystemSetting::ctuCalendarPath();
        SystemSetting::setCtuCalendarPath($path);

        if ($oldPath !== null && $oldPath !== $path && ! Storage::disk('public')->delete($oldPath)) {
            throw new RuntimeException('The previous CTU calendar image could not be removed.');
        }

        return back()->with('status', 'CTU calendar uploaded successfully.');
    }
}
