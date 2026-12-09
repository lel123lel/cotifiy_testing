<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\StaffPasswordChangeRequest as PasswordChangeRequest;
use App\Models\StaffUser;
use App\Notifications\StaffPasswordChangeApproved;
use App\Notifications\StaffPasswordChangeRequested;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class StaffPasswordChangeController extends Controller
{
    public function requestChange(Request $request): RedirectResponse
    {
        $staff = $request->user('staff');
        abort_unless($staff instanceof StaffUser, 403);

        $admins = AdminUser::query()->get();
        abort_if($admins->isEmpty(), 503, 'No administrators are available to review password requests.');

        $created = DB::transaction(function () use ($admins, $staff): bool {
            $lockedStaff = StaffUser::query()->lockForUpdate()->findOrFail($staff->id);
            $hasActiveRequest = PasswordChangeRequest::query()
                ->where('staff_user_id', $lockedStaff->id)
                ->where(function ($query): void {
                    $query->where('status', 'pending')
                        ->orWhere(function ($query): void {
                            $query->where('status', 'approved')
                                ->where('token_expires_at', '>', now());
                        });
                })
                ->exists();

            if ($hasActiveRequest) {
                return false;
            }

            $passwordChangeRequest = PasswordChangeRequest::create([
                'staff_user_id' => $lockedStaff->id,
                'status' => 'pending',
                'requested_at' => now(),
            ]);

            Notification::send($admins, new StaffPasswordChangeRequested($lockedStaff->loadMissing('office')));

            return $passwordChangeRequest->exists;
        });

        return back()->with(
            'status',
            $created
                ? 'Your password change request has been sent to an administrator.'
                : 'You already have an active password change request.',
        );
    }

    public function approve(Request $request, PasswordChangeRequest $passwordChangeRequest): RedirectResponse
    {
        $admin = $request->user('admin');
        abort_unless($admin instanceof AdminUser, 403);

        $token = Str::random(64);

        DB::transaction(function () use ($admin, $passwordChangeRequest, $token): void {
            $lockedRequest = PasswordChangeRequest::query()
                ->lockForUpdate()
                ->findOrFail($passwordChangeRequest->id);

            abort_unless($lockedRequest->status === 'pending', 409);

            $staff = $lockedRequest->staffUser()->firstOrFail();
            $lockedRequest->forceFill([
                'status' => 'approved',
                'approved_by_admin_id' => $admin->id,
                'approved_at' => now(),
                'token_hash' => hash('sha256', $token),
                'token_expires_at' => now()->addHour(),
            ])->save();

            $staff->notify(new StaffPasswordChangeApproved(
                route('staff.password-change.show', ['token' => $token]),
            ));
        });

        return back()->with('status', 'The password change request was approved and the staff member was notified.');
    }

    public function show(Request $request, string $token): Response
    {
        $staff = $request->user('staff');
        abort_unless($staff instanceof StaffUser, 403);

        $this->validRequest($staff, $token);

        return Inertia::render('staff/passwordchange', [
            'token' => $token,
        ]);
    }

    public function update(Request $request, string $token): RedirectResponse
    {
        $staff = $request->user('staff');
        abort_unless($staff instanceof StaffUser, 403);

        $validated = $request->validate([
            'password' => ['required', 'string', Password::default(), 'confirmed'],
        ]);

        DB::transaction(function () use ($staff, $token, $validated): void {
            $passwordChangeRequest = PasswordChangeRequest::query()
                ->where('staff_user_id', $staff->id)
                ->where('token_hash', hash('sha256', $token))
                ->lockForUpdate()
                ->first();

            abort_unless(
                $passwordChangeRequest !== null
                    && $passwordChangeRequest->status === 'approved'
                    && $passwordChangeRequest->token_expires_at?->isFuture(),
                410,
                'This password change link is invalid or has expired.',
            );

            $staff->forceFill([
                'password' => Hash::make($validated['password']),
                'remember_token' => Str::random(60),
            ])->save();

            $passwordChangeRequest->forceFill([
                'status' => 'completed',
                'token_hash' => null,
                'completed_at' => now(),
            ])->save();
        });

        return to_route('staff.settings')->with('status', 'Your password has been changed.');
    }

    private function validRequest(StaffUser $staff, string $token): PasswordChangeRequest
    {
        $passwordChangeRequest = PasswordChangeRequest::query()
            ->where('staff_user_id', $staff->id)
            ->where('token_hash', hash('sha256', $token))
            ->where('status', 'approved')
            ->where('token_expires_at', '>', now())
            ->first();

        abort_unless($passwordChangeRequest !== null, 410, 'This password change link is invalid or has expired.');

        return $passwordChangeRequest;
    }
}
