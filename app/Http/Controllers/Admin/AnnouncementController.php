<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\Announcement;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\StaffUser;
use App\Models\User;
use App\Notifications\AnnouncementPublished;
use App\Notifications\AnnouncementReminder;
use App\Notifications\StaffAnnouncementApprovalRequested;
use App\Support\CollegeDepartment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class AnnouncementController extends Controller
{
    public function index(): Response
    {
        Announcement::archiveExpiredEvents();
        $monthStart = now()->startOfMonth();
        $nextMonthStart = $monthStart->copy()->addMonth();
        $lastMonthStart = $monthStart->copy()->subMonth();

        $announcements = Announcement::query()
            ->whereNotIn('status', ['Draft', 'Pending Approval'])
            ->withCount([
                'readers',
                'savedByUsers as saved_count',
                'messages as comment_count',
            ])
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->get();
        $publishedThisMonthCount = Announcement::query()
            ->where('status', 'Published')
            ->whereBetween('date', [$monthStart->toDateString(), $nextMonthStart->copy()->subDay()->toDateString()])
            ->count();
        $publishedLastMonthCount = Announcement::query()
            ->where('status', 'Published')
            ->whereBetween('date', [$lastMonthStart->toDateString(), $monthStart->copy()->subDay()->toDateString()])
            ->count();
        $upcomingEventAnnouncements = Announcement::query()
            ->where('status', 'Published')
            ->where('category', 'Event')
            ->where(function ($query) {
                $query->whereDate('event_end_date', '>=', now()->toDateString())
                    ->orWhere(function ($query) {
                        $query->whereNull('event_end_date')
                            ->whereDate('event_date', '>=', now()->toDateString());
                    });
            })
            ->orderBy('event_date')
            ->orderBy('start_time')
            ->orderBy('id')
            ->get()
            ->filter(fn (Announcement $announcement): bool => in_array($announcement->eventStatus(), ['Upcoming', 'Live'], true));

        return Inertia::render('admin/admin', [
            'announcements' => $announcements->map(fn (Announcement $announcement) => $this->announcementData($announcement)),
            'recentAnnouncements' => $announcements->take(5)->map(fn (Announcement $announcement) => $this->announcementData($announcement)),
            'upcomingEvents' => $upcomingEventAnnouncements
                ->take(5)
                ->map(fn (Announcement $announcement) => $this->announcementData($announcement)),
            'publishedThisMonthCount' => $publishedThisMonthCount,
            'publishedChangeFromLastMonth' => $publishedThisMonthCount - $publishedLastMonthCount,
            'eventCount' => $upcomingEventAnnouncements->count(),
            'activeStudentCount' => $this->activeStudentCount(),
            'discussions' => $this->discussionData(),
            'announcementComments' => $this->announcementCommentData(),
        ]);
    }

    public function staffDashboard(Request $request): Response
    {
        Announcement::archiveExpiredEvents();
        $announcements = Announcement::query()
            ->where('status', 'Published')
            ->withCount([
                'readers',
                'savedByUsers as saved_count',
                'messages as comment_count',
            ])
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->get();

        return Inertia::render('staff/staff', [
            'recentAnnouncements' => $announcements->take(5)->map(fn (Announcement $announcement) => $this->announcementData($announcement)),
            'upcomingEvents' => Announcement::query()
                ->whereNotIn('status', ['Draft', 'Pending Approval'])
                ->where('category', 'Event')
                ->where(function ($query) {
                    $query->whereDate('event_end_date', '>=', now()->toDateString())
                        ->orWhere(function ($query) {
                            $query->whereNull('event_end_date')
                                ->whereDate('event_date', '>=', now()->toDateString());
                        });
                })
                ->orderBy('event_date')
                ->orderBy('start_time')
                ->orderBy('id')
                ->get()
                ->filter(fn (Announcement $announcement): bool => in_array($announcement->eventStatus(), ['Upcoming', 'Live'], true))
                ->take(5)
                ->map(fn (Announcement $announcement) => [
                    'id' => $announcement->id,
                    'title' => $announcement->title,
                    'event_date' => $announcement->event_date?->toDateString() ?? $announcement->date->toDateString(),
                    'event_end_date' => $announcement->event_end_date?->toDateString(),
                    'start_time' => $announcement->start_time,
                    'end_time' => $announcement->end_time,
                    'location' => $announcement->location,
                ]),
            'announcementCount' => Announcement::query()
                ->where('author_staff_id', $request->user('staff')->id)
                ->count(),
            'eventCount' => Announcement::query()->where('status', 'Published')->where('category', 'Event')->count(),
            'userName' => $request->user('staff')->name,
        ]);
    }

    public function staffAnnouncements(Request $request): Response
    {
        Announcement::archiveExpiredUrgent();
        Announcement::archiveExpiredEvents();

        $announcements = Announcement::query()
            ->withCount([
                'readers',
                'savedByUsers as saved_count',
                'messages as comment_count',
            ])
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->get();

        return Inertia::render('staff/staffannouncement', [
            'announcements' => $announcements->map(fn (Announcement $announcement) => $this->announcementData($announcement)),
            'discussions' => $this->discussionData(),
            'announcementComments' => $this->announcementCommentData(),
            'openAnnouncementId' => $request->integer('announcement') ?: null,
            'openAnnouncementSection' => $request->query('section') === 'comments' ? 'comments' : null,
            'staffName' => $request->user('staff')->name,
            'staffId' => $request->user('staff')->id,
            'staffDepartment' => $request->user('staff')->office?->name,
            'canRestrictDepartment' => CollegeDepartment::forOffice($request->user('staff')->office?->name) !== null,
            'initialTab' => $request->query('tab') === 'my-posts' ? 'My Posts' : null,
        ]);
    }

    public function staffEvents(Request $request): Response
    {
        Announcement::archiveExpiredEvents();
        $events = Announcement::query()
            ->where('status', 'Published')
            ->where('category', 'Event')
            ->orderByDesc('event_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Announcement $announcement) => [
                'id' => $announcement->id,
                'title' => $announcement->title,
                'body' => $announcement->body,
                'posted_by' => $announcement->posted_by,
                'target_department' => $announcement->target_department,
                'image_url' => $announcement->image
                    ? Storage::disk('public')->url($announcement->image)
                    : null,
                'images' => $this->announcementImageData($announcement),
                'attachments' => $this->attachmentData($announcement),
                'gallery_enabled' => $announcement->gallery_enabled,
                'gallery_images' => $this->galleryImageData($announcement),
                'date' => $announcement->event_date?->toDateString() ?? $announcement->date->toDateString(),
                'end_date' => $announcement->event_end_date?->toDateString() ?? $announcement->event_date?->toDateString() ?? $announcement->date->toDateString(),
                'time' => $announcement->start_time ?? '',
                'venue' => $announcement->location ?? '',
                'rsvp_count' => 0,
                'capacity' => null,
                'audience' => 'All',
                'status' => $announcement->eventStatus() ?? 'Past',
                'start_time' => $announcement->start_time ?? '',
                'end_time' => $announcement->end_time ?? '',
                'is_mine' => $announcement->author_staff_id === $request->user('staff')->id,
            ]);

        return Inertia::render('admin/adminEvent', [
            'events' => $events,
            'staffMode' => true,
            'staffName' => $request->user('staff')->name,
            'staffDepartment' => $request->user('staff')->office?->name,
            'canRestrictDepartment' => CollegeDepartment::forOffice($request->user('staff')->office?->name) !== null,
        ]);
    }

    public function announcements(Request $request): Response
    {
        Announcement::archiveExpiredEvents();
        $announcements = Announcement::query()
            ->withCount([
                'readers',
                'savedByUsers as saved_count',
                'messages as comment_count',
            ])
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->get();

        return Inertia::render('admin/adminAnnouncemnt', [
            'announcements' => $announcements->map(fn (Announcement $announcement) => $this->announcementData($announcement)),
            'discussions' => $this->discussionData(),
            'announcementComments' => $this->announcementCommentData(),
            'adminId' => $request->user('admin')->id,
            'openAnnouncementId' => $request->integer('announcement') ?: null,
            'openAnnouncementSection' => $request->query('section') === 'comments' ? 'comments' : null,
            'initialTab' => $request->query('tab') === 'Approval' ? 'Approval' : null,
        ]);
    }

    public function events(Request $request): Response
    {
        Announcement::archiveExpiredEvents();
        $events = Announcement::query()
            ->where('status', 'Published')
            ->where('category', 'Event')
            ->orderByDesc('event_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Announcement $announcement) => [
                'id' => $announcement->id,
                'title' => $announcement->title,
                'body' => $announcement->body,
                'posted_by' => $announcement->posted_by,
                'target_department' => $announcement->target_department,
                'image_url' => $announcement->image
                    ? Storage::disk('public')->url($announcement->image)
                    : null,
                'attachments' => $this->attachmentData($announcement),
                'gallery_enabled' => $announcement->gallery_enabled,
                'gallery_images' => $this->galleryImageData($announcement),
                'date' => $announcement->event_date?->toDateString() ?? $announcement->date->toDateString(),
                'end_date' => $announcement->event_end_date?->toDateString() ?? $announcement->event_date?->toDateString() ?? $announcement->date->toDateString(),
                'time' => $announcement->start_time ?? '',
                'venue' => $announcement->location ?? '',
                'rsvp_count' => 0,
                'capacity' => null,
                'audience' => 'All',
                'status' => $announcement->eventStatus() ?? 'Past',
                'start_time' => $announcement->start_time ?? '',
                'end_time' => $announcement->end_time ?? '',
                'is_mine' => $announcement->author_admin_id === $request->user('admin')->id,
            ]);

        return Inertia::render('admin/adminEvent', [
            'events' => $events,
        ]);
    }

    private function discussionData(): Collection
    {
        return Conversation::query()
            ->whereNotNull('announcement_id')
            ->whereNotNull('client_id')
            ->whereHas('announcement')
            ->whereHas('client')
            ->with([
                'announcement:id,title',
                'client:id,name',
                'messages' => fn ($query) => $query
                    ->with(['sender', 'adminSender', 'staffSender'])
                    ->orderBy('created_at')
                    ->orderBy('id'),
            ])
            ->whereHas('messages')
            ->orderByDesc('updated_at')
            ->limit(50)
            ->get()
            ->map(fn (Conversation $conversation) => [
                'id' => $conversation->id,
                'announcement_id' => $conversation->announcement_id,
                'announcement_title' => $conversation->announcement->title,
                'client_name' => $conversation->client->name,
                'messages' => $conversation->messages
                    ->map(fn (Message $message) => [
                        'id' => $message->id,
                        'parent_message_id' => $message->parent_message_id,
                        'author' => $message->sender_staff_id !== null
                            ? $message->staffSender->name
                            : ($message->sender_admin_id !== null
                                ? $message->adminSender->name
                                : $message->sender->name),
                        'role' => $message->sender_staff_id !== null
                            ? 'Staff'
                            : ($message->sender_admin_id === null ? 'Client' : 'Admin'),
                        'content' => $message->content,
                        'sent_at' => $message->created_at?->toIso8601String(),
                    ])
                    ->values(),
            ])
            ->values();
    }

    private function announcementCommentData(): Collection
    {
        return Conversation::query()
            ->whereNotNull('announcement_id')
            ->whereNull('client_id')
            ->with([
                'messages' => fn ($query) => $query
                    ->with(['sender', 'adminSender', 'staffSender'])
                    ->orderBy('created_at')
                    ->orderBy('id'),
            ])
            ->whereHas('messages')
            ->get()
            ->map(fn (Conversation $conversation) => [
                'announcement_id' => $conversation->announcement_id,
                'messages' => $conversation->messages
                    ->map(fn (Message $message) => [
                        'id' => $message->id,
                        'parent_message_id' => $message->parent_message_id,
                        'author' => $message->sender_staff_id !== null
                            ? $message->staffSender->name
                            : ($message->sender_admin_id !== null
                                ? $message->adminSender->name
                                : $message->sender->name),
                        'role' => $message->sender_staff_id !== null
                            ? 'Staff'
                            : ($message->sender_admin_id === null ? 'Client' : 'Admin'),
                        'content' => $message->content,
                        'sent_at' => $message->created_at?->toIso8601String(),
                    ])
                    ->values(),
            ])
            ->values();
    }

    public function store(Request $request): RedirectResponse
    {
        $isDraft = $request->input('status') === 'Draft';
        $isUrgent = $request->boolean('is_urgent');
        $staffDepartment = $request->user('staff')?->office?->name;
        $category = $request->input('category');
        $eventEndDateRules = ['nullable', 'date'];
        if ($request->filled('event_date')) {
            $eventEndDateRules[] = 'after_or_equal:event_date';
        }
        $eventDateRules = [
            'nullable',
            Rule::requiredIf(! $isDraft && $request->input('category') === 'Event'),
            'date',
        ];
        if ($request->input('category') === 'Event') {
            $eventDateRules[] = 'after_or_equal:today';
        }
        $validated = $request->validate([
            'title' => [$isDraft ? 'nullable' : Rule::requiredIf($category === 'Event'), 'string', 'max:255'],
            'category' => [$isDraft ? 'nullable' : 'required', Rule::in(['General', 'Academic', 'Event', 'Service'])],
            'posted_by' => [$isDraft || $staffDepartment !== null ? 'nullable' : 'required', 'string', 'max:255'],
            'body' => [$isDraft ? 'nullable' : Rule::requiredIf($category === 'Event'), 'string'],
            'status' => ['nullable', Rule::in(['Draft', 'Published'])],
            'department_only' => ['sometimes', 'boolean'],
            'target_department' => ['sometimes', 'nullable', 'string', Rule::in([null, ...CollegeDepartment::allDepartments()])],
            'is_urgent' => ['sometimes', 'boolean'],
            'urgent_days' => [Rule::requiredIf($isUrgent && $request->has('is_urgent')), 'nullable', 'integer', 'between:1,3'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,gif,webp', 'max:10240'],
            'images' => ['sometimes', 'array', 'max:30'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,gif,webp', 'max:10240'],
            'attachments' => ['sometimes', 'array', 'max:10'],
            'attachments.*' => ['file', 'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,txt,csv,odt,ods,odp', 'max:10240'],
            'gallery_enabled' => ['sometimes', 'boolean'],
            'event_date' => $eventDateRules,
            'event_end_date' => $eventEndDateRules,
            'start_time' => $isDraft ? ['nullable', 'date_format:H:i'] : ['nullable', 'required_with:end_time', 'date_format:H:i'],
            'end_time' => $isDraft ? ['nullable', 'date_format:H:i'] : ['nullable', 'required_with:start_time', 'date_format:H:i', 'after:start_time'],
            'location' => ['nullable', 'string', 'max:255'],
        ]);

        $validated['title'] = ($validated['title'] ?? '') ?: ($isDraft ? 'Untitled draft' : 'Untitled announcement');
        $validated['category'] = $validated['category'] ?: 'General';
        $postedByFallback = ($validated['posted_by'] ?? '') ?: ($request->user('staff')->name ?? $request->user('admin')->name ?? 'Staff');
        $validated['posted_by'] = $staffDepartment ?? $postedByFallback;
        $validated['body'] = $validated['body'] ?? '';
        $galleryEnabled = $validated['category'] === 'Event' && $request->boolean('gallery_enabled');
        if ($request->boolean('gallery_enabled') && $validated['category'] !== 'Event') {
            throw ValidationException::withMessages([
                'gallery_enabled' => 'The event gallery can only be enabled for event announcements.',
            ]);
        }
        unset($validated['gallery_enabled']);
        $galleryImages = [];
        $targetDepartment = $this->resolveTargetDepartment($request, null);
        unset($validated['department_only']);
        unset($validated['target_department']);
        $isStaffPost = $request->user('staff') instanceof StaffUser;
        $requiresApproval = $isStaffPost && ! $isDraft;
        $validated['status'] = $isDraft ? 'Draft' : ($requiresApproval ? 'Pending Approval' : 'Published');
        $validated['is_urgent'] = $isUrgent;
        $validated['urgent_days'] = $isUrgent ? (int) $validated['urgent_days'] : null;
        $validated['urgent_until'] = $isUrgent && $validated['status'] === 'Published'
            ? now()->addDays($validated['urgent_days'])
            : null;

        $imagePath = null;
        $galleryImages = [];
        $imageFiles = $validated['images'] ?? [];
        unset($validated['images']);

        if (count($imageFiles) > 0) {
            $coverFile = array_shift($imageFiles);
            $imagePath = $coverFile->store('announcements', 'public');

            if ($imagePath === false) {
                throw new RuntimeException('Failed to store the announcement cover image.');
            }

            $galleryImages = $this->storeGalleryImages($imageFiles);
        } elseif ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('announcements', 'public');

            if ($imagePath === false) {
                throw new RuntimeException('Failed to store the announcement image.');
            }
        }
        if (count($galleryImages) > 0) {
            $galleryEnabled = true;
        }

        $attachments = $this->storeAttachments($validated['attachments'] ?? []);

        $announcement = Announcement::create([
            ...$validated,
            'target_department' => $targetDepartment,
            'date' => now()->toDateString(),
            'image' => $imagePath,
            'attachments' => $attachments,
            'gallery_enabled' => $galleryEnabled,
            'gallery_images' => $galleryImages,
            ...$this->authorFields($request),
            ...$this->eventFields($validated),
        ]);

        if ($validated['status'] === 'Published') {
            $this->notifyAnnouncementRecipients($announcement);
        } elseif ($validated['status'] === 'Pending Approval') {
            $this->notifyAdminsOfApprovalRequest($announcement);
        }

        return back();
    }

    public function update(Request $request, Announcement $announcement): RedirectResponse
    {
        $this->ensureStaffOwnsAnnouncement($request, $announcement);

        $isDraft = $request->input('status', $announcement->status) === 'Draft';
        $category = $request->input('category', $announcement->category);
        $isUrgent = $request->has('is_urgent')
            ? $request->boolean('is_urgent')
            : (bool) $announcement->is_urgent;
        $staffDepartment = $request->user('staff')?->office?->name;
        $eventEndDateRules = ['nullable', 'date'];
        if ($request->filled('event_date')) {
            $eventEndDateRules[] = 'after_or_equal:event_date';
        }
        $validated = $request->validate([
            'title' => [$isDraft ? 'nullable' : Rule::requiredIf($category === 'Event'), 'string', 'max:255'],
            'category' => [$isDraft ? 'nullable' : 'required', Rule::in(['General', 'Academic', 'Event', 'Service'])],
            'posted_by' => [$isDraft || $staffDepartment !== null ? 'nullable' : 'required', 'string', 'max:255'],
            'body' => [$isDraft ? 'nullable' : Rule::requiredIf($category === 'Event'), 'string'],
            'status' => ['sometimes', Rule::in(['Draft', 'Published'])],
            'department_only' => ['sometimes', 'boolean'],
            'target_department' => ['sometimes', 'nullable', 'string', Rule::in([null, ...CollegeDepartment::allDepartments()])],
            'is_urgent' => ['sometimes', 'boolean'],
            'urgent_days' => [Rule::requiredIf($isUrgent && $request->has('is_urgent')), 'nullable', 'integer', 'between:1,3'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,gif,webp', 'max:10240'],
            'images' => ['sometimes', 'array', 'max:30'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,gif,webp', 'max:10240'],
            'remove_images' => ['sometimes', 'array'],
            'remove_images.*' => ['string', Rule::in(array_filter(array_merge(
                [$announcement->image],
                array_column($announcement->gallery_images ?? [], 'path')
            )))],
            'attachments' => ['sometimes', 'array', 'max:10'],
            'attachments.*' => ['file', 'mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,txt,csv,odt,ods,odp', 'max:10240'],
            'remove_attachments' => ['sometimes', 'array'],
            'remove_attachments.*' => ['string', Rule::in(array_column($announcement->attachments ?? [], 'path'))],
            'gallery_enabled' => ['sometimes', 'boolean'],
            'event_date' => ['nullable', Rule::requiredIf(! $isDraft && $request->input('category') === 'Event'), 'date'],
            'event_end_date' => $eventEndDateRules,
            'start_time' => $isDraft ? ['nullable', 'date_format:H:i'] : ['nullable', 'required_with:end_time', 'date_format:H:i'],
            'end_time' => $isDraft ? ['nullable', 'date_format:H:i'] : ['nullable', 'required_with:start_time', 'date_format:H:i', 'after:start_time'],
            'location' => ['nullable', 'string', 'max:255'],
        ]);

        $validated['title'] = ($validated['title'] ?? '') ?: ($isDraft ? 'Untitled draft' : 'Untitled announcement');
        $validated['category'] = $validated['category'] ?: 'General';
        $postedByFallback = ($validated['posted_by'] ?? '') ?: ($request->user('staff')->name ?? $request->user('admin')->name ?? 'Staff');
        $validated['posted_by'] = $staffDepartment ?? $postedByFallback;
        $validated['body'] = $validated['body'] ?? '';
        $validated['status'] = $request->input('status', $announcement->status ?? 'Published');
        $galleryEnabled = $validated['category'] === 'Event' && $request->boolean(
            'gallery_enabled',
            (bool) $announcement->gallery_enabled,
        );
        if ($request->boolean('gallery_enabled') && $validated['category'] !== 'Event') {
            throw ValidationException::withMessages([
                'gallery_enabled' => 'The event gallery can only be enabled for event announcements.',
            ]);
        }
        unset($validated['gallery_enabled']);
        $previousTargetDepartment = $announcement->target_department;
        if (
            $announcement->status !== 'Draft'
            && (
                ($request->has('department_only')
                    && $request->boolean('department_only') !== ($previousTargetDepartment !== null))
                || ($request->has('target_department')
                    && ($request->input('target_department') ?: null) !== $previousTargetDepartment)
            )
        ) {
            throw ValidationException::withMessages([
                'department_only' => 'An announcement audience cannot be changed after publishing.',
                'target_department' => 'An announcement audience cannot be changed after publishing.',
            ]);
        }
        $targetDepartment = $this->resolveTargetDepartment($request, $previousTargetDepartment);
        unset($validated['department_only']);
        unset($validated['target_department']);
        $isStaffPost = $request->user('staff') instanceof StaffUser;
        $requiresApproval = $isStaffPost && ! $isDraft;
        $validated['status'] = $isDraft
            ? 'Draft'
            : ($requiresApproval ? 'Pending Approval' : 'Published');
        $validated['is_urgent'] = $isUrgent;
        $validated['urgent_days'] = $isUrgent
            ? (int) ($validated['urgent_days'] ?? $announcement->urgent_days ?? 1)
            : null;
        $validated['urgent_until'] = $isUrgent && $validated['status'] === 'Published'
            ? now()->addDays($validated['urgent_days'])
            : null;

        $oldImage = $announcement->image;
        $imagePath = $oldImage;
        $removedImagePaths = $validated['remove_images'] ?? [];
        unset($validated['remove_images']);

        if (in_array($oldImage, $removedImagePaths, true)) {
            $imagePath = null;
        }

        $imageFiles = $validated['images'] ?? [];
        unset($validated['images']);

        if (count($imageFiles) > 0) {
            $coverFile = array_shift($imageFiles);
            $imagePath = $coverFile->store('announcements', 'public');

            if ($imagePath === false) {
                throw new RuntimeException('Failed to store the announcement cover image.');
            }
        } elseif ($request->hasFile('image')) {
            $imagePath = $request->file('image')->store('announcements', 'public');

            if ($imagePath === false) {
                throw new RuntimeException('Failed to store the announcement image.');
            }
        }

        $removedAttachmentPaths = $validated['remove_attachments'] ?? [];
        $attachments = array_values(array_filter(
            $announcement->attachments ?? [],
            fn (array $attachment) => ! in_array($attachment['path'], $removedAttachmentPaths, true),
        ));
        $attachments = [
            ...$attachments,
            ...$this->storeAttachments($validated['attachments'] ?? []),
        ];
        $galleryImages = array_values(array_filter(
            $announcement->gallery_images ?? [],
            fn (array $image) => ! in_array($image['path'], $removedImagePaths, true),
        ));
        if (count($imageFiles) > 0) {
            $galleryImages = [
                ...$galleryImages,
                ...$this->storeGalleryImages($imageFiles),
            ];
        }
        if (count($galleryImages) > 0) {
            $galleryEnabled = true;
        }

        $wasDraft = $announcement->status === 'Draft';
        $wasPendingApproval = $announcement->status === 'Pending Approval';
        $announcement->update([
            ...$validated,
            'target_department' => $targetDepartment,
            'date' => $wasDraft && $validated['status'] === 'Published'
                ? now()->toDateString()
                : $announcement->date->toDateString(),
            'image' => $imagePath,
            'attachments' => $attachments,
            'gallery_enabled' => $galleryEnabled,
            'gallery_images' => $galleryImages,
            ...$this->eventFields($validated),
        ]);

        if ($previousTargetDepartment !== $announcement->target_department) {
            $announcement->notifications()
                ->where('notifiable_type', User::class)
                ->whereNotIn('notifiable_id', $announcement->notificationRecipients()->select('id'))
                ->delete();
        }

        foreach ($removedAttachmentPaths as $path) {
            if (! Storage::disk('public')->delete($path)) {
                throw new RuntimeException('Failed to remove a deleted announcement attachment.');
            }
        }

        if ($imagePath !== $oldImage && $oldImage !== null && ! Storage::disk('public')->delete($oldImage)) {
            throw new RuntimeException('Failed to remove the replaced announcement image.');
        }

        if ($wasDraft && $announcement->status === 'Published') {
            $this->notifyAnnouncementRecipients($announcement);
        } elseif (! $wasPendingApproval && $announcement->status === 'Pending Approval') {
            $this->notifyAdminsOfApprovalRequest($announcement);
        }

        return back();
    }

    public function uploadGalleryImages(Request $request, Announcement $announcement): RedirectResponse
    {
        $this->ensureStaffOwnsAnnouncement($request, $announcement);

        if ($announcement->category !== 'Event' || ! $announcement->gallery_enabled) {
            throw ValidationException::withMessages([
                'gallery_images' => 'Enable the event gallery before uploading photos.',
            ]);
        }

        $validated = $request->validate([
            'gallery_images' => ['required', 'array', 'min:1', 'max:30'],
            'gallery_images.*' => ['image', 'mimes:jpg,jpeg,png,gif,webp', 'max:10240'],
        ]);

        if (count($announcement->gallery_images ?? []) + count($validated['gallery_images']) > 30) {
            throw ValidationException::withMessages([
                'gallery_images' => 'An event gallery can contain at most 30 photos.',
            ]);
        }

        $announcement->update([
            'gallery_images' => [
                ...($announcement->gallery_images ?? []),
                ...$this->storeGalleryImages($validated['gallery_images']),
            ],
        ]);

        return back();
    }

    public function destroy(Request $request, Announcement $announcement): RedirectResponse
    {
        $this->ensureStaffOwnsAnnouncement($request, $announcement);

        $image = $announcement->image;
        $attachments = array_column($announcement->attachments ?? [], 'path');
        $galleryImages = array_column($announcement->gallery_images ?? [], 'path');
        DB::transaction(function () use ($announcement): void {
            $announcement->notifications()->delete();
            $announcement->delete();
        });

        if ($image !== null && ! Storage::disk('public')->delete($image)) {
            throw new RuntimeException('Failed to remove the deleted announcement image.');
        }

        foreach ($attachments as $path) {
            if (! Storage::disk('public')->delete($path)) {
                throw new RuntimeException('Failed to remove a deleted announcement attachment.');
            }
        }
        foreach ($galleryImages as $path) {
            if (! Storage::disk('public')->delete($path)) {
                throw new RuntimeException('Failed to remove a deleted event gallery photo.');
            }
        }

        return back();
    }

    public function archive(Request $request, Announcement $announcement): RedirectResponse
    {
        $this->ensureStaffOwnsAnnouncement($request, $announcement);
        $announcement->update(['status' => 'Archived']);

        return back();
    }

    public function restore(Request $request, Announcement $announcement): RedirectResponse
    {
        $this->ensureStaffOwnsAnnouncement($request, $announcement);

        $updates = ['status' => 'Published'];
        if ($announcement->is_urgent && $announcement->urgent_until?->isPast()) {
            $updates += [
                'is_urgent' => false,
                'urgent_days' => null,
                'urgent_until' => null,
            ];
        }

        $announcement->update($updates);

        return back();
    }

    public function approve(Request $request, Announcement $announcement): RedirectResponse
    {
        abort_unless($request->user('admin') instanceof AdminUser, 403);
        abort_unless($announcement->status === 'Pending Approval', 404);

        $updates = ['status' => 'Published'];
        if ($announcement->is_urgent) {
            $updates['urgent_until'] = now()->addDays((int) ($announcement->urgent_days ?? 1));
        }
        $announcement->update($updates);
        $this->notifyAnnouncementRecipients($announcement);

        return back();
    }

    public function reject(Request $request, Announcement $announcement): RedirectResponse
    {
        abort_unless($request->user('admin') instanceof AdminUser, 403);
        abort_unless($announcement->status === 'Pending Approval', 404);

        $announcement->update([
            'status' => 'Draft',
            'urgent_until' => null,
        ]);

        return back();
    }

    public function remindUnreadClients(Request $request, Announcement $announcement): RedirectResponse
    {
        $this->ensureStaffOwnsAnnouncement($request, $announcement);

        Announcement::archiveExpiredUrgent();
        $announcement->refresh();

        abort_unless(
            $announcement->status === 'Published'
                && $announcement->is_urgent
                && $announcement->urgent_until?->isFuture(),
            404,
        );

        $unreadClients = $announcement->notificationRecipients()
            ->whereDoesntHave('readAnnouncements', fn ($query) => $query->whereKey($announcement->getKey()));
        $recipientCount = $unreadClients->count();

        if ($recipientCount === 0) {
            return back()->with('status', 'All clients have already read this urgent announcement.');
        }

        $unreadClients->chunkById(100, function ($users) use ($announcement): void {
            Notification::send($users, new AnnouncementReminder($announcement));
        });

        return back()->with(
            'status',
            "Urgent reminder sent to {$recipientCount} unread client(s) by in-app notification and email.",
        );
    }

    private function notifyAnnouncementRecipients(Announcement $announcement): void
    {
        $announcement->notificationRecipients()->chunkById(100, function ($users) use ($announcement): void {
            Notification::send($users, new AnnouncementPublished($announcement));
        });

        AdminUser::query()->chunkById(100, function ($admins) use ($announcement): void {
            Notification::send($admins, new AnnouncementPublished($announcement));
        });

        StaffUser::query()->chunkById(100, function ($staff) use ($announcement): void {
            Notification::send($staff, new AnnouncementPublished($announcement));
        });
    }

    private function notifyAdminsOfApprovalRequest(Announcement $announcement): void
    {
        $announcement->loadMissing('staffAuthor');

        AdminUser::query()->chunkById(100, function ($admins) use ($announcement): void {
            Notification::send($admins, new StaffAnnouncementApprovalRequested($announcement));
        });
    }

    private function announcementData(Announcement $announcement): array
    {
        return [
            'id' => $announcement->id,
            'author_staff_id' => $announcement->author_staff_id,
            'author_admin_id' => $announcement->author_admin_id,
            'status' => $announcement->status,
            'is_urgent' => $announcement->is_urgent,
            'read_count' => $announcement->readers_count ?? $announcement->readers()->count(),
            'view_count' => $announcement->views_count ?? 0,
            'saved_count' => $announcement->saved_count ?? $announcement->savedByUsers()->count(),
            'comment_count' => $announcement->comment_count ?? $announcement->messages()->count(),
            'urgent_days' => $announcement->urgent_days,
            'urgent_until' => $announcement->urgent_until?->toIso8601String(),
            'target_department' => $announcement->target_department,
            'title' => $announcement->title,
            'category' => $announcement->category,
            'posted_by' => $announcement->posted_by,
            'date' => $announcement->date->toDateString(),
            'body' => $announcement->body,
            'body_html' => $announcement->bodyAsHtml(),
            'image_url' => $announcement->image
                ? Storage::disk('public')->url($announcement->image)
                : null,
            'images' => $this->announcementImageData($announcement),
            'attachments' => $this->attachmentData($announcement),
            'gallery_enabled' => $announcement->gallery_enabled,
            'gallery_images' => $this->galleryImageData($announcement),
            'event_date' => $announcement->event_date?->toDateString(),
            'event_end_date' => $announcement->event_end_date?->toDateString(),
            'start_time' => $announcement->start_time,
            'end_time' => $announcement->end_time,
            'location' => $announcement->location,
        ];
    }

    private function activeStudentCount(): int
    {
        $webGuardKey = Auth::guard('web')->getName();
        $activeSince = now()->subMinutes((int) config('session.lifetime', 120))->timestamp;
        $activeUserIds = [];

        $sessions = DB::table(config('session.table', 'sessions'))
            ->whereIn('user_id', User::query()->select('id'))
            ->where('last_activity', '>=', $activeSince)
            ->get(['user_id', 'payload']);

        foreach ($sessions as $session) {
            $serializedPayload = base64_decode($session->payload, true);
            $sessionData = $serializedPayload === false
                ? null
                : json_decode($serializedPayload, true);

            if (
                is_array($sessionData)
                && isset($sessionData[$webGuardKey])
                && (string) $sessionData[$webGuardKey] === (string) $session->user_id
            ) {
                $activeUserIds[(string) $session->user_id] = true;
            }
        }

        return count($activeUserIds);
    }

    private function storeAttachments(array $files): array
    {
        return array_map(function ($file): array {
            $path = $file->store('announcements/attachments', 'public');

            if ($path === false) {
                throw new RuntimeException('Failed to store an announcement attachment.');
            }

            return [
                'path' => $path,
                'name' => $file->getClientOriginalName(),
            ];
        }, $files);
    }

    private function announcementImageData(Announcement $announcement): array
    {
        $images = [];

        if ($announcement->image) {
            $images[] = [
                'path' => $announcement->image,
                'name' => basename($announcement->image),
                'url' => Storage::disk('public')->url($announcement->image),
            ];
        }

        foreach ($announcement->gallery_images ?? [] as $image) {
            $images[] = [
                ...$image,
                'url' => Storage::disk('public')->url($image['path']),
            ];
        }

        return $images;
    }

    private function storeGalleryImages(array $files): array
    {
        $images = [];

        foreach ($files as $file) {
            $path = $file->store('announcements/event-galleries', 'public');

            if ($path === false) {
                foreach ($images as $image) {
                    if (! Storage::disk('public')->delete($image['path'])) {
                        throw new RuntimeException('Failed to clean up a partially stored event gallery.');
                    }
                }

                throw new RuntimeException('Failed to store an event gallery photo.');
            }

            $images[] = [
                'path' => $path,
                'name' => $file->getClientOriginalName(),
            ];
        }

        return $images;
    }

    private function galleryImageData(Announcement $announcement): array
    {
        return array_map(fn (array $image): array => [
            ...$image,
            'url' => Storage::disk('public')->url($image['path']),
        ], $announcement->gallery_images ?? []);
    }

    private function attachmentData(Announcement $announcement): array
    {
        return array_map(function (array $attachment): array {
            $path = $attachment['path'];
            $size = Storage::disk('public')->size($path);

            return [
                ...$attachment,
                'url' => Storage::disk('public')->url($path),
                'size' => $size >= 1048576
                    ? number_format($size / 1048576, 1).' MB'
                    : number_format($size / 1024, 0).' KB',
            ];
        }, $announcement->attachments ?? []);
    }

    private function resolveTargetDepartment(Request $request, ?string $existingTarget): ?string
    {
        if ($request->has('target_department')) {
            return $request->input('target_department') ?: null;
        }

        if (! $request->has('department_only')) {
            return $existingTarget;
        }

        if (! $request->boolean('department_only')) {
            return null;
        }

        if ($existingTarget !== null) {
            return $existingTarget;
        }

        $department = CollegeDepartment::forOffice($request->user('staff')?->office?->name);

        if ($department === null) {
            throw ValidationException::withMessages([
                'department_only' => 'Only staff assigned to a supported college can restrict an announcement to their department.',
            ]);
        }

        return $department;
    }

    private function eventFields(array $validated): array
    {
        if ($validated['category'] === 'Event') {
            return [
                'event_date' => $validated['event_date'] ?? null,
                'event_end_date' => $validated['event_end_date'] ?? $validated['event_date'] ?? null,
                'start_time' => $validated['start_time'] ?? null,
                'end_time' => $validated['end_time'] ?? null,
                'location' => $validated['location'] ?? null,
            ];
        }

        return [
            'event_date' => null,
            'event_end_date' => null,
            'start_time' => null,
            'end_time' => null,
            'location' => null,
        ];
    }

    /**
     * @return array{author_staff_id: int|null, author_admin_id: int|null}
     */
    private function authorFields(Request $request): array
    {
        $staff = $request->user('staff');
        $admin = $request->user('admin');

        if ($staff instanceof StaffUser) {
            return ['author_staff_id' => $staff->id, 'author_admin_id' => null];
        }

        if ($admin instanceof AdminUser) {
            return ['author_staff_id' => null, 'author_admin_id' => $admin->id];
        }

        abort(403);
    }

    private function ensureStaffOwnsAnnouncement(Request $request, Announcement $announcement): void
    {
        $staff = $request->user('staff');

        if ($staff instanceof StaffUser && $announcement->author_staff_id !== $staff->id) {
            abort(403);
        }
    }
}
