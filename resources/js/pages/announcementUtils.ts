export const summarizeAnnouncement = (body = '') => {
    const text = body
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*_~>#]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    if (!text) return 'No summary available.';
    return text.length > 180 ? `${text.slice(0, 177).trimEnd()}...` : text;
};

export function formatTime12Hour(time: string | null | undefined): string | null {
    if (!time) return null;

    const [hour, minute] = time.split(':').map(Number);
    return new Date(2000, 0, 1, hour, minute).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
}

export type DashboardAnnouncement = {
    title: string;
    category: string;
    body?: string;
};

export type DashboardEvent = {
    event_date: string;
    event_end_date?: string | null;
    start_time: string | null;
    end_time?: string | null;
};

export type UrgencyTheme = {
    level: 'urgent' | 'soon' | 'info' | 'default';
    label: string;
    spineColor: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    calendarBg: string;
    calendarText: string;
    pulse?: boolean;
};

export function getEventUrgencyTheme(event: DashboardEvent): UrgencyTheme {
    const now = new Date();
    let eventStart: Date | null = null;

    if (event.event_date) {
        const timeStr = event.start_time || '00:00';
        eventStart = new Date(`${event.event_date}T${timeStr}`);
    }

    const diffMs = eventStart ? eventStart.getTime() - now.getTime() : 0;
    const diffHours = diffMs / (1000 * 60 * 60);
    const eventEnd = event.event_date
        ? new Date(`${event.event_end_date || event.event_date}T${event.end_time || '23:59:59'}`)
        : null;

    if (eventStart && eventEnd && now >= eventStart && now <= eventEnd) {
        return {
            level: 'info',
            label: 'Live now',
            spineColor: 'bg-emerald-500',
            badgeBg: 'bg-emerald-100',
            badgeText: 'text-emerald-700',
            badgeBorder: 'border-emerald-200',
            calendarBg: 'bg-emerald-50',
            calendarText: 'text-emerald-800',
            pulse: true,
        };
    }

    if (eventStart && diffHours > 0 && diffHours <= 24) {
        return {
            level: 'urgent',
            label: diffHours <= 1 ? 'Starting < 1 hr' : `Starting in ${Math.round(diffHours)} hrs`,
            spineColor: 'bg-red-500',
            badgeBg: 'bg-red-100',
            badgeText: 'text-red-700',
            badgeBorder: 'border-red-200',
            calendarBg: 'bg-red-100',
            calendarText: 'text-red-800',
            pulse: true,
        };
    }

    if (eventStart && diffHours > 24 && diffHours <= 168) {
        const days = Math.ceil(diffHours / 24);
        return {
            level: 'soon',
            label: `Starts in ${days} day${days === 1 ? '' : 's'}`,
            spineColor: 'bg-amber-500',
            badgeBg: 'bg-amber-100',
            badgeText: 'text-amber-700',
            badgeBorder: 'border-amber-200',
            calendarBg: 'bg-amber-100',
            calendarText: 'text-amber-800',
        };
    }

    return {
        level: 'default',
        label: 'Upcoming',
        spineColor: 'bg-purple-500',
        badgeBg: 'bg-purple-100',
        badgeText: 'text-purple-700',
        badgeBorder: 'border-purple-200',
        calendarBg: 'bg-purple-50',
        calendarText: 'text-purple-800',
    };
}

export function getAnnouncementUrgencyTheme(announcement: DashboardAnnouncement): UrgencyTheme {
    const titleLower = announcement.title.toLowerCase();
    const bodyLower = announcement.body?.toLowerCase() || '';
    const goodNewsKeywords = ['dean', 'award', 'achieve', 'winner', 'honor', 'congrat', 'success', 'top', 'passed', 'excellence', 'champion'];

    if (goodNewsKeywords.some((keyword) => titleLower.includes(keyword) || bodyLower.includes(keyword))) {
        return {
            level: 'info',
            label: 'Good News',
            spineColor: 'bg-emerald-500',
            badgeBg: 'bg-emerald-100',
            badgeText: 'text-emerald-700',
            badgeBorder: 'border-emerald-200',
            calendarBg: '',
            calendarText: '',
        };
    }

    if (announcement.category === 'Event' || announcement.category === 'Academic') {
        return {
            level: 'info',
            label: announcement.category === 'Event' ? 'Event' : 'Academic',
            spineColor: 'bg-blue-500',
            badgeBg: 'bg-blue-100',
            badgeText: 'text-blue-700',
            badgeBorder: 'border-blue-200',
            calendarBg: '',
            calendarText: '',
        };
    }

    return {
        level: 'default',
        label: announcement.category || 'Notice',
        spineColor: 'bg-slate-400',
        badgeBg: 'bg-slate-100',
        badgeText: 'text-slate-700',
        badgeBorder: 'border-slate-200',
        calendarBg: '',
        calendarText: '',
    };
}
