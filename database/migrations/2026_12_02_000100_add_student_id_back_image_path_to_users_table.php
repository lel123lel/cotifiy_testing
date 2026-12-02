<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->renameColumn('student_id_image_path', 'student_id_front_image_path');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('student_id_back_image_path')->nullable()->after('student_id_front_image_path');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('student_id_back_image_path');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->renameColumn('student_id_front_image_path', 'student_id_image_path');
        });
    }
};
