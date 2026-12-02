<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\User;
use App\Notifications\StudentIdVerificationNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class StudentIdVerificationController extends Controller
{
    public function show(Request $request): Response|RedirectResponse
    {
        /** @var User $user */
        $user = $request->user('web');

        if (! $user->hasVerifiedEmail()) {
            return to_route('verification.notice');
        }

        if (! in_array($user->student_id_verification_status, ['pending', 'rejected'], true)) {
            return to_route('client.clientpage');
        }

        return Inertia::render('auth/student-id-verification', [
            'status' => $user->student_id_verification_status,
            'rejectionReason' => $user->student_id_rejection_reason,
        ]);
    }

    public function resubmit(Request $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user('web');
        abort_unless($user->hasVerifiedEmail(), 403);
        abort_unless($user->student_id_verification_status === 'rejected', 403);

        $validated = $request->validate([
            'student_id_images' => ['required', 'array', 'size:2'],
            'student_id_images.0' => ['required', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
            'student_id_images.1' => ['required', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
        ]);

        /** @var array<int, UploadedFile> $images */
        $images = $validated['student_id_images'];
        $frontPath = $images[0]->store('student-id-images/front', 'local');
        if ($frontPath === false) {
            throw new RuntimeException('Unable to store the replacement front of the student ID.');
        }

        $backPath = $images[1]->store('student-id-images/back', 'local');
        if ($backPath === false) {
            Storage::disk('local')->delete($frontPath);
            throw new RuntimeException('Unable to store the replacement back of the student ID.');
        }

        $oldPaths = [
            $user->student_id_front_image_path,
            $user->student_id_back_image_path,
        ];

        $user->forceFill([
            'student_id_front_image_path' => $frontPath,
            'student_id_back_image_path' => $backPath,
            'student_id_verification_status' => 'pending',
            'student_id_rejection_reason' => null,
        ])->save();

        foreach ($oldPaths as $oldPath) {
            if ($oldPath !== null && ! Storage::disk('local')->delete($oldPath)) {
                throw new RuntimeException('Unable to remove the previous student ID image.');
            }
        }

        Notification::send(
            AdminUser::query()->get(),
            new StudentIdVerificationNotification(
                'Student ID submitted for review',
                $user->name.' resubmitted a student ID for verification.',
                route('admin.users', ['tab' => 'id-verification']),
                'student_id_verification',
            ),
        );

        return to_route('client.id-verification.show');
    }
}
