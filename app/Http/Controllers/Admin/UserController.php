<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\Office;
use App\Models\StaffPasswordChangeRequest;
use App\Models\StaffUser;
use App\Models\User;
use App\Notifications\StudentIdVerificationApproved;
use App\Notifications\StudentIdVerificationNotification;
use App\Support\CollegeDepartment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class UserController extends Controller
{
    private const STUDENT_YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

    private const LEGACY_STUDENT_DEPARTMENT = 'Legacy / Other';

    private const LEGACY_STUDENT_COURSES = ['BSCS', 'BSIS', 'ACT'];

    private const ADDITIONAL_STAFF_DEPARTMENTS = ['CTU Department', 'Organization'];

    public function index(Request $request): Response
    {
        return Inertia::render('admin/users', [
            'activeTab' => $request->query('tab') === 'id-verification' ? 'id-verification' : 'students',
            'pendingVerifications' => User::query()
                ->whereNotNull('email_verified_at')
                ->where('student_id_verification_status', 'pending')
                ->orderBy('created_at')
                ->get(['id', 'name', 'email', 'studentId', 'course', 'year_level', 'created_at'])
                ->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'studentId' => $user->studentId,
                    'course' => $user->course,
                    'year_level' => $user->year_level,
                    'created_at' => $user->created_at,
                    'frontImageUrl' => route('admin.users.student-id-image', [$user, 'front']),
                    'backImageUrl' => route('admin.users.student-id-image', [$user, 'back']),
                ])
                ->values(),
            'departmentOptions' => [
                ...array_map(
                    fn (string $department) => [
                        'name' => $department,
                        'courses' => CollegeDepartment::coursesFor($department),
                    ],
                    CollegeDepartment::allDepartments(),
                ),
                [
                    'name' => self::LEGACY_STUDENT_DEPARTMENT,
                    'courses' => self::LEGACY_STUDENT_COURSES,
                ],
            ],
            'users' => User::query()
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'studentId', 'course', 'year_level', 'created_at', 'student_id_front_image_path', 'student_id_back_image_path'])
                ->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'studentId' => $user->studentId,
                    'course' => $user->course,
                    'year_level' => $user->year_level,
                    'created_at' => $user->created_at,
                    'idFrontImageUrl' => $user->student_id_front_image_path
                        ? route('admin.users.student-id-image', [$user, 'front'])
                        : null,
                    'idBackImageUrl' => $user->student_id_back_image_path
                        ? route('admin.users.student-id-image', [$user, 'back'])
                        : null,
                ]),
            'adminUsers' => AdminUser::query()
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'created_at']),
        ]);
    }

    public function studentIdImage(User $user, string $side): StreamedResponse
    {
        abort_unless(in_array($side, ['front', 'back'], true), 404);

        $imagePath = $side === 'front'
            ? $user->student_id_front_image_path
            : $user->student_id_back_image_path;

        abort_unless($imagePath !== null && Storage::disk('local')->exists($imagePath), 404);

        return Storage::disk('local')->response($imagePath, null, [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function approveStudentId(User $user): RedirectResponse
    {
        abort_unless($user->student_id_verification_status === 'pending', 409);

        $user->forceFill([
            'student_id_verification_status' => 'approved',
            'student_id_verified_at' => now(),
            'student_id_rejection_reason' => null,
        ])->save();

        $user->notify(new StudentIdVerificationApproved);

        return back();
    }

    public function rejectStudentId(Request $request, User $user): RedirectResponse
    {
        abort_unless($user->student_id_verification_status === 'pending', 409);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        $user->forceFill([
            'student_id_verification_status' => 'rejected',
            'student_id_verified_at' => null,
            'student_id_rejection_reason' => $validated['reason'],
        ])->save();

        $user->notify(new StudentIdVerificationNotification(
            'Student ID needs a replacement',
            'Your student ID could not be verified. '.$validated['reason'].' Upload replacement front and back images to continue.',
            route('client.id-verification.show'),
            'student_id_verification_rejected',
        ));

        return back();
    }

    public function storeStudent(Request $request): RedirectResponse
    {
        $request->merge([
            'email' => Str::lower((string) $request->input('email')),
        ]);

        $department = (string) $request->input('department');
        $departmentCourses = $department === self::LEGACY_STUDENT_DEPARTMENT
            ? self::LEGACY_STUDENT_COURSES
            : CollegeDepartment::coursesFor($department);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'studentId' => ['required', 'string', 'max:255'],
            'department' => ['required', 'string', Rule::in([...CollegeDepartment::allDepartments(), self::LEGACY_STUDENT_DEPARTMENT])],
            'course' => ['required', 'string', Rule::in($departmentCourses)],
            'year_level' => ['required', 'string', Rule::in(self::STUDENT_YEAR_LEVELS)],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique(User::class),
                Rule::unique(AdminUser::class),
                Rule::unique(StaffUser::class),
            ],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
        ]);

        $student = User::create([
            'name' => $validated['name'],
            'studentId' => $validated['studentId'],
            'course' => $validated['course'],
            'year_level' => $validated['year_level'],
            'email' => $validated['email'],
            'password' => $validated['password'],
        ]);
        $student->forceFill([
            'email_verified_at' => now(),
            'student_id_verification_status' => 'approved',
            'student_id_verified_at' => now(),
        ])->save();

        return back();
    }

    public function staff(Request $request): Response
    {
        return Inertia::render('admin/adminstaff', [
            'activeTab' => $request->query('tab') === 'password-requests' ? 'password-requests' : 'accounts',
            'currentAdminId' => $request->user('admin')->id,
            'departments' => [
                ...CollegeDepartment::allDepartments(),
                ...self::ADDITIONAL_STAFF_DEPARTMENTS,
            ],
            'adminUsers' => AdminUser::query()
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'created_at']),
            'staffUsers' => StaffUser::query()
                ->orderBy('name')
                ->with('office:id,name')
                ->get(['id', 'name', 'email', 'created_at', 'office_id'])
                ->map(fn (StaffUser $staff) => [
                    'id' => $staff->id,
                    'name' => $staff->name,
                    'email' => $staff->email,
                    'created_at' => $staff->created_at,
                    'department' => $staff->office?->name,
                ]),
            'passwordRequests' => StaffPasswordChangeRequest::query()
                ->with('staffUser.office')
                ->where('status', 'pending')
                ->orderBy('requested_at')
                ->get()
                ->map(fn (StaffPasswordChangeRequest $passwordRequest) => [
                    'id' => $passwordRequest->id,
                    'staff_name' => $passwordRequest->staffUser->name,
                    'staff_email' => $passwordRequest->staffUser->email,
                    'department' => $passwordRequest->staffUser->office?->name,
                    'requested_at' => $passwordRequest->requested_at?->toIso8601String(),
                ]),
        ]);
    }

    public function storeAdmin(Request $request): RedirectResponse
    {
        $request->merge([
            'email' => Str::lower((string) $request->input('email')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique(User::class),
                Rule::unique(AdminUser::class),
                Rule::unique(StaffUser::class),
            ],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
        ]);

        AdminUser::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
        ]);

        return back();
    }

    public function storeStaff(Request $request): RedirectResponse
    {
        $request->merge([
            'email' => Str::lower((string) $request->input('email')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique(User::class),
                Rule::unique(AdminUser::class),
                Rule::unique(StaffUser::class),
            ],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
            'department' => [
                'required',
                'string',
                Rule::in([
                    ...CollegeDepartment::allDepartments(),
                    ...self::ADDITIONAL_STAFF_DEPARTMENTS,
                ]),
            ],
        ]);

        $office = Office::firstOrCreate(['name' => $validated['department']]);

        StaffUser::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
        ])->forceFill(['office_id' => $office->id])->save();

        return back();
    }

    public function updateAdminAccount(Request $request, AdminUser $adminUser): RedirectResponse
    {
        return $this->updateManagedAccount($request, $adminUser);
    }

    public function updateStaffAccount(Request $request, StaffUser $staffUser): RedirectResponse
    {
        return $this->updateManagedAccount($request, $staffUser);
    }

    public function destroyAdminAccount(Request $request, AdminUser $adminUser): RedirectResponse
    {
        abort_if($request->user('admin')?->is($adminUser), 403);

        $adminUser->delete();

        return back();
    }

    public function destroyStaffAccount(StaffUser $staffUser): RedirectResponse
    {
        $staffUser->delete();

        return back();
    }

    private function updateManagedAccount(Request $request, AdminUser|StaffUser $account): RedirectResponse
    {
        $request->merge([
            'email' => Str::lower((string) $request->input('email')),
        ]);

        $adminEmailRule = Rule::unique(AdminUser::class);
        $staffEmailRule = Rule::unique(StaffUser::class);

        if ($account instanceof AdminUser) {
            $adminEmailRule->ignore($account);
        } else {
            $staffEmailRule->ignore($account);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique(User::class),
                $adminEmailRule,
                $staffEmailRule,
            ],
            'password' => ['nullable', 'string', Password::default(), 'confirmed'],
        ]);

        $account->fill(collect($validated)->except('password')->all());
        if (! empty($validated['password'])) {
            $account->password = $validated['password'];
        }
        $account->save();

        return back();
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $request->merge([
            'email' => Str::lower((string) $request->input('email')),
        ]);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'studentId' => ['nullable', 'string', 'max:255'],
            'course' => ['nullable', 'string', 'max:255'],
            'year_level' => ['nullable', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($user),
                Rule::unique(AdminUser::class),
                Rule::unique(StaffUser::class),
            ],
            'password' => ['nullable', 'string', Password::default(), 'confirmed'],
        ]);

        $emailChanged = $user->email !== $validated['email'];
        $user->fill(collect($validated)->except(['password'])->all());
        if (! empty($validated['password'])) {
            $user->password = $validated['password'];
        }
        if ($emailChanged) {
            $user->email_verified_at = null;
        }
        $user->save();

        return back();
    }

    public function destroy(User $user): RedirectResponse
    {
        $user->delete();

        return back();
    }
}
