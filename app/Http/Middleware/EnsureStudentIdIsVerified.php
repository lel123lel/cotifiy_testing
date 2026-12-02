<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStudentIdIsVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user('web');

        if ($user instanceof User && in_array($user->student_id_verification_status, ['pending', 'rejected'], true)) {
            return to_route('client.id-verification.show');
        }

        return $next($request);
    }
}
