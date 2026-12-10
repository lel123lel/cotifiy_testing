<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    protected $table = 'system_settings';

    protected $primaryKey = 'key';

    public $incrementing = false;

    protected $fillable = ['key', 'value'];

    public static function emailNotificationsEnabled(): bool
    {
        return static::query()
            ->whereKey('email_notifications_enabled')
            ->value('value') !== '0';
    }

    public static function setEmailNotificationsEnabled(bool $enabled): void
    {
        static::query()->updateOrCreate(
            ['key' => 'email_notifications_enabled'],
            ['value' => $enabled ? '1' : '0'],
        );
    }
}
