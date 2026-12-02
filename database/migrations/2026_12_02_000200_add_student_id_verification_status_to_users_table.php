<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('student_id_verification_status')->default('approved');
            $table->timestamp('student_id_verified_at')->nullable();
            $table->text('student_id_rejection_reason')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'student_id_verification_status',
                'student_id_verified_at',
                'student_id_rejection_reason',
            ]);
        });
    }
};
