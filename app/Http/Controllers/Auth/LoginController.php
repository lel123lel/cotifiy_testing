<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\StaffUser;
use App\Models\User;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class LoginController extends Controller
{
    public function show(Request $request): InertiaResponse|RedirectResponse
    {
        $account = $request->user('admin')
            ?? $request->user('staff')
            ?? $request->user('web');

        if ($account instanceof AdminUser || $account instanceof StaffUser || $account instanceof User) {
            return $this->redirectForAccount($account);
        }

        return Inertia::render('auth/login');
    }

    public function store(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        $email = Str::lower($credentials['email']);
        $throttleKey = Str::transliterate($email.'|'.$request->ip());

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $retryAfter = RateLimiter::availableIn($throttleKey);

            throw new ThrottleRequestsException(
                "Too many login attempts. Please try again in {$retryAfter} seconds.",
                null,
                ['Retry-After' => (string) $retryAfter],
            );
        }

        $admin = AdminUser::query()->where('email', $email)->first();

        if ($admin) {
            if (! Hash::check($credentials['password'], $admin->password)) {
                $this->rejectLogin($throttleKey);
            }

            RateLimiter::clear($throttleKey);
            Auth::guard('web')->logout();
            Auth::guard('staff')->logout();
            Auth::guard('admin')->login($admin, $request->boolean('remember'));
            $request->session()->regenerate();

            return $this->redirectForAccount($admin);
        }

        $staff = StaffUser::query()->where('email', $email)->first();

        if ($staff) {
            if (! Hash::check($credentials['password'], $staff->password)) {
                $this->rejectLogin($throttleKey);
            }

            RateLimiter::clear($throttleKey);
            Auth::guard('web')->logout();
            Auth::guard('admin')->logout();
            Auth::guard('staff')->login($staff, $request->boolean('remember'));
            $request->session()->regenerate();

            return $this->redirectForAccount($staff);
        }

        $user = User::query()->where('email', $email)->first();
        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            $this->rejectLogin($throttleKey);
        }

        RateLimiter::clear($throttleKey);
        Auth::guard('admin')->logout();
        Auth::guard('staff')->logout();
        Auth::guard('web')->login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        return $this->redirectForAccount($user);
    }

    public function destroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'push_endpoint' => ['nullable', 'url', 'max:1024'],
        ]);
        $account = $request->user('admin')
            ?? $request->user('staff')
            ?? $request->user('web');

        if (
            ($account instanceof AdminUser || $account instanceof StaffUser || $account instanceof User)
            && isset($validated['push_endpoint'])
        ) {
            $account->deletePushSubscription($validated['push_endpoint']);
        }

        Auth::guard('admin')->logout();
        Auth::guard('staff')->logout();
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return to_route('login');
    }

    private function redirectForAccount(AdminUser|StaffUser|User $account): RedirectResponse
    {
        if ($account instanceof AdminUser) {
            return to_route('admin');
        }

        if ($account instanceof StaffUser) {
            return to_route('staff');
        }

        if (! $account->hasVerifiedEmail()) {
            return to_route('verification.notice');
        }

        if (in_array($account->student_id_verification_status, ['pending', 'rejected'], true)) {
            return to_route('client.id-verification.show');
        }

        return to_route('client.clientpage');
    }

    private function rejectLogin(string $throttleKey): never
    {
        RateLimiter::hit($throttleKey, 60);

        throw ValidationException::withMessages([
            'email' => [trans('auth.failed')],
        ]);
    }
}
