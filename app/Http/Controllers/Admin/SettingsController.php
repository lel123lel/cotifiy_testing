<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\StaffPasswordChangeRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/settings');
    }

    public function staffIndex(Request $request): Response
    {
        $staff = $request->user('staff');
        $activePasswordChangeRequest = StaffPasswordChangeRequest::query()
            ->where('staff_user_id', $staff->id)
            ->where(function ($query): void {
                $query->where('status', 'pending')
                    ->orWhere(function ($query): void {
                        $query->where('status', 'approved')
                            ->where('token_expires_at', '>', now());
                    });
            })
            ->latest('requested_at')
            ->first();

        return Inertia::render('admin/settings', [
            'staffMode' => true,
            'staffName' => $staff->name,
            'passwordChangeRequestStatus' => $activePasswordChangeRequest?->status,
        ]);
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string', 'current_password:admin'],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
        ], [
            'current_password.current_password' => __('The provided password does not match your current password.'),
        ]);

        $request->user('admin')->forceFill([
            'password' => Hash::make($validated['password']),
        ])->save();

        return back();
    }

}
