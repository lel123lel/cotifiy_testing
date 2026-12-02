<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\StaffUser;
use App\Models\User;
use App\Notifications\StudentIdVerificationNotification;
use App\Notifications\VerifyPendingRegistration;
use App\Support\CollegeDepartment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use JsonException;
use RuntimeException;

class RegistrationController extends Controller
{
    private const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

    public function store(Request $request): RedirectResponse
    {
        $request->merge([
            'email' => Str::lower((string) $request->input('email')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'studentId' => ['required', 'string', 'max:255'],
            'course' => ['required', 'string', Rule::in(CollegeDepartment::allCourses())],
            'year_level' => ['required', 'string', Rule::in(self::YEAR_LEVELS)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class), Rule::unique(AdminUser::class), Rule::unique(StaffUser::class)],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
            'student_id_images' => ['required', 'array', 'size:2'],
            'student_id_images.0' => ['required', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
            'student_id_images.1' => ['required', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
        ]);

        $studentIdImages = $request->file('student_id_images');
        $studentIdFrontImagePath = $studentIdImages[0]->store('student-id-images/front', 'local');
        if ($studentIdFrontImagePath === false) {
            throw new RuntimeException('Unable to store the uploaded front of the student ID.');
        }

        $studentIdBackImagePath = $studentIdImages[1]->store('student-id-images/back', 'local');
        if ($studentIdBackImagePath === false) {
            Storage::disk('local')->delete($studentIdFrontImagePath);
            throw new RuntimeException('Unable to store the uploaded back of the student ID.');
        }

        $pendingRegistration = [
            'name' => $validated['name'],
            'studentId' => $validated['studentId'],
            'course' => $validated['course'],
            'year_level' => $validated['year_level'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'student_id_front_image_path' => $studentIdFrontImagePath,
            'student_id_back_image_path' => $studentIdBackImagePath,
        ];

        $registration = Crypt::encryptString(json_encode($pendingRegistration, JSON_THROW_ON_ERROR));
        $verificationUrl = $this->verificationUrl($registration);

        Notification::route('mail', $pendingRegistration['email'])
            ->notify(new VerifyPendingRegistration($verificationUrl));

        return to_route('registration.notice', [
            'email' => $pendingRegistration['email'],
            'registration' => $registration,
        ]);
    }

    public function resend(Request $request): RedirectResponse
    {
        $validatedRequest = $request->validate([
            'registration' => ['required', 'string'],
        ]);

        $pendingRegistration = json_decode(
            Crypt::decryptString($validatedRequest['registration']),
            true,
            flags: JSON_THROW_ON_ERROR,
        );

        $validated = Validator::make($pendingRegistration, [
            'name' => ['required', 'string', 'max:255'],
            'studentId' => ['required', 'string', 'max:255'],
            'course' => ['required', 'string', Rule::in(CollegeDepartment::allCourses())],
            'year_level' => ['required', 'string', Rule::in(self::YEAR_LEVELS)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class), Rule::unique(AdminUser::class), Rule::unique(StaffUser::class)],
            'password' => ['required', 'string'],
            'student_id_front_image_path' => ['required', 'string', 'max:255'],
            'student_id_back_image_path' => ['required', 'string', 'max:255'],
        ])->validate();

        Notification::route('mail', $validated['email'])
            ->notify(new VerifyPendingRegistration($this->verificationUrl($validatedRequest['registration'])));

        return to_route('registration.notice', [
            'email' => $validated['email'],
            'registration' => $validatedRequest['registration'],
        ])->with('status', 'verification-link-sent');
    }

    /**
     * @throws JsonException
     */
    public function verify(Request $request): RedirectResponse
    {
        $pendingRegistration = json_decode(
            Crypt::decryptString((string) $request->query('data')),
            true,
            flags: JSON_THROW_ON_ERROR,
        );

        $validated = Validator::make($pendingRegistration, [
            'name' => ['required', 'string', 'max:255'],
            'studentId' => ['required', 'string', 'max:255'],
            'course' => ['required', 'string', Rule::in(CollegeDepartment::allCourses())],
            'year_level' => ['required', 'string', Rule::in(self::YEAR_LEVELS)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class), Rule::unique(AdminUser::class), Rule::unique(StaffUser::class)],
            'password' => ['required', 'string'],
            'student_id_front_image_path' => ['required', 'string', 'max:255'],
            'student_id_back_image_path' => ['required', 'string', 'max:255'],
        ])->validate();

        if (
            ! Storage::disk('local')->exists($validated['student_id_front_image_path'])
            || ! Storage::disk('local')->exists($validated['student_id_back_image_path'])
        ) {
            abort(410, 'One or both student ID images are no longer available.');
        }

        $user = new User($validated);
        $user->forceFill([
            'email_verified_at' => now(),
            'student_id_verification_status' => 'pending',
        ])->save();

        Notification::send(
            AdminUser::query()->get(),
            new StudentIdVerificationNotification(
                'Student ID awaiting review',
                $user->name.' completed email verification and needs an ID review.',
                route('admin.users', ['tab' => 'id-verification']),
                'student_id_verification',
            ),
        );

        Auth::guard('admin')->logout();
        Auth::guard('staff')->logout();
        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return to_route('client.id-verification.show');
    }

    private function verificationUrl(string $registration): string
    {
        return URL::temporarySignedRoute(
            'registration.verify',
            now()->addHour(),
            ['data' => $registration],
        );
    }
}
