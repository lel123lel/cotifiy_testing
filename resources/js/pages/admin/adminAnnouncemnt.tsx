import { Form, Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import AnnouncementPage, { type Announcement } from '../functions/announcementpage';
import AnnouncementDateRangePicker from '../announcementDateRangePicker';
import AdminNotificationDropdown from '../admin/AdminNotificationDropdown';
import AdminSidebar, { useAdminSidebarOpen } from '../admin/AdminSidebar';

type DiscussionMessage = {
    id: number;
    parent_message_id: number | null;
    author: string;
    role: 'Client' | 'Admin' | 'Staff';
    content: string;
    sent_at: string | null;
};

type Discussion = {
    id: number;
    announcement_id: number;
    announcement_title: string;
    client_name: string;
    messages: DiscussionMessage[];
};

type AnnouncementComment = {
    announcement_id: number;
    messages: DiscussionMessage[];
};

type AnnouncementTab = 'My Posts' | 'All' | 'Drafts' | 'Approval' | 'Archived';
type AnnouncementSortBy = 'latest' | 'title';
type AnnouncementSortDirection = 'asc' | 'desc';

const formatDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

const announcementSortOptions: { value: AnnouncementSortBy; label: string }[] = [
    { value: 'latest', label: 'Latest update' },
    { value: 'title', label: 'A–Z' },
];

const announcementDirectionOptions: { value: AnnouncementSortDirection; label: string; icon: string }[] = [
    { value: 'asc', label: 'Asc', icon: 'fa-arrow-up' },
    { value: 'desc', label: 'Desc', icon: 'fa-arrow-down' },
];

const announcementCategoryOptions = [
    { value: 'All', label: 'All categories' },
    { value: 'Academic', label: 'Academic' },
    { value: 'General', label: 'General' },
    { value: 'Event', label: 'Event' },
    { value: 'Service', label: 'Service' },
];

export type AdminAnnouncementsProps = {
    announcements: Announcement[];
    discussions: Discussion[];
    announcementComments: AnnouncementComment[];
    adminId: number;
    openAnnouncementId?: number | null;
    openAnnouncementSection?: 'comments' | null;
    initialTab?: 'My Posts' | null;
    initialCategoryFilter?: 'Event' | null;
};

export default function AdminAnnouncements({
    announcements = [],
    discussions = [],
    announcementComments = [],
    adminId,
    openAnnouncementId = null,
    openAnnouncementSection = null,
    initialTab = null,
    initialCategoryFilter = null,
}: AdminAnnouncementsProps) {
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
    const [announcementToDelete, setAnnouncementToDelete] = useState<Announcement | null>(null);
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(
        () => announcements.find((announcement) => announcement.id === openAnnouncementId) ?? null,
    );
    const [isDeletingAnnouncement, setIsDeletingAnnouncement] = useState(false);
    const [selectedImageFiles, setSelectedImageFiles] = useState<File[]>([]);
    const [removedImagePaths, setRemovedImagePaths] = useState<string[]>([]);
    const imagesInputRef = useRef<HTMLInputElement>(null);
    const [selectedAttachmentFiles, setSelectedAttachmentFiles] = useState<File[]>([]);
    const attachmentsInputRef = useRef<HTMLInputElement>(null);
    const [removedAttachmentPaths, setRemovedAttachmentPaths] = useState<string[]>([]);
    const [galleryEnabled, setGalleryEnabled] = useState(false);
    const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);

    // Editor State
    const [selectedCategory, setSelectedCategory] = useState('Academic');
    const [eventDateRange, setEventDateRange] = useState({ startDate: '', endDate: '' });
    const [isUrgent, setIsUrgent] = useState(false);
    const [urgentDays, setUrgentDays] = useState(1);
    const [targetDepartment, setTargetDepartment] = useState('');

    // Table & Sidebar State
    const [isSidebarOpen, setIsSidebarOpen] = useAdminSidebarOpen(true);
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<AnnouncementTab>(initialTab ?? 'My Posts');
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState(initialCategoryFilter ?? 'All');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
    const [sortBy, setSortBy] = useState<AnnouncementSortBy>('latest');
    const [sortDirection, setSortDirection] = useState<AnnouncementSortDirection>('desc');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [selectedRows, setSelectedRows] = useState<number[]>([]);
    const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
    const panelBase = '/admin';
    const statusInputRef = useRef<HTMLInputElement>(null);
    const filterDropdownRef = useRef<HTMLDivElement>(null);

    const syncSelectedAttachmentFiles = (files: File[]) => {
        const input = attachmentsInputRef.current;
        if (input) {
            if (files.length === 0) {
                input.value = '';
            } else {
                const transfer = new DataTransfer();
                files.forEach((file) => transfer.items.add(file));
                input.files = transfer.files;
            }
        }
        setSelectedAttachmentFiles(files);
    };

    const appendSelectedAttachmentFiles = (files: FileList | null) => {
        const nextFiles = [...selectedAttachmentFiles];
        Array.from(files ?? []).forEach((file) => {
            const alreadySelected = nextFiles.some((selectedFile) => (
                selectedFile.name === file.name
                && selectedFile.size === file.size
                && selectedFile.lastModified === file.lastModified
            ));
            if (!alreadySelected) nextFiles.push(file);
        });
        syncSelectedAttachmentFiles(nextFiles);
    };

    const syncSelectedImageFiles = (files: File[]) => {
        const input = imagesInputRef.current;
        if (input) {
            if (files.length === 0) {
                input.value = '';
            } else {
                const transfer = new DataTransfer();
                files.forEach((file) => transfer.items.add(file));
                input.files = transfer.files;
            }
        }
        setSelectedImageFiles(files);
    };

    const appendSelectedImageFiles = (files: FileList | null) => {
        const nextFiles = [...selectedImageFiles];
        Array.from(files ?? []).forEach((file) => {
            const alreadySelected = nextFiles.some((selectedFile) => (
                selectedFile.name === file.name
                && selectedFile.size === file.size
                && selectedFile.lastModified === file.lastModified
            ));
            if (!alreadySelected) nextFiles.push(file);
        });
        syncSelectedImageFiles(nextFiles);
    };

    const removeSelectedImageFile = (index: number) => {
        syncSelectedImageFiles(selectedImageFiles.filter((_, fileIndex) => fileIndex !== index));
    };

    const removeSelectedAttachmentFile = (index: number) => {
        syncSelectedAttachmentFiles(selectedAttachmentFiles.filter((_, fileIndex) => fileIndex !== index));
    };

    useEffect(() => {
        if (!isFilterOpen) return;

        const closeOnOutsideClick = (event: MouseEvent) => {
            if (event.target instanceof Node && !filterDropdownRef.current?.contains(event.target)) {
                setIsFilterOpen(false);
            }
        };

        document.addEventListener('mousedown', closeOnOutsideClick);
        return () => document.removeEventListener('mousedown', closeOnOutsideClick);
    }, [isFilterOpen]);

    useEffect(() => {
        if (openAnnouncementId === null) return;

        const announcement = announcements.find((item) => item.id === openAnnouncementId);
        if (announcement) setSelectedAnnouncement(announcement);
    }, [announcements, openAnnouncementId]);

    const closeAnnouncement = () => {
        setSelectedAnnouncement(null);

    };

    const tabs: { label: AnnouncementTab; count: number }[] = [
        {
            label: 'My Posts',
            count: announcements.filter((announcement) => announcement.author_admin_id === adminId && announcement.status !== 'Draft' && announcement.status !== 'Archived').length,
        },
        { label: 'All', count: announcements.filter((announcement) => announcement.status !== 'Draft' && announcement.status !== 'Archived').length },
        { label: 'Approval', count: announcements.filter((announcement) => announcement.status === 'Pending Approval').length },
        { label: 'Drafts', count: announcements.filter((announcement) => announcement.status === 'Draft').length },
        { label: 'Archived', count: announcements.filter((announcement) => announcement.status === 'Archived').length },
    ];

    // Filtering Logic
    const filteredAnnouncements = announcements
        .filter((ann) => {
            const matchesTab = activeTab === 'My Posts'
                ? ann.author_admin_id === adminId && ann.status !== 'Draft' && ann.status !== 'Archived'
                : activeTab === 'Drafts'
                    ? ann.status === 'Draft'
                    : activeTab === 'Approval'
                        ? ann.status === 'Pending Approval'
                        : activeTab === 'Archived'
                            ? ann.status === 'Archived'
                            : activeTab === 'All'
                                ? ann.status !== 'Draft' && ann.status !== 'Archived'
                                : ann.status === activeTab;
            const matchesSearch = ann.title.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesCategory = categoryFilter === 'All' || ann.category === categoryFilter;
            const matchesDateRange = (!dateFrom || ann.date >= dateFrom) && (!dateTo || ann.date <= dateTo);
            return matchesTab && matchesSearch && matchesCategory && matchesDateRange;
        })
        .sort((first, second) => {
            if (sortBy === 'latest') {
                const dateOrder = new Date(first.date).getTime() - new Date(second.date).getTime();
                return sortDirection === 'asc' ? dateOrder : -dateOrder;
            }

            const titleOrder = first.title.localeCompare(second.title, undefined, { sensitivity: 'base' });
            return sortDirection === 'asc' ? titleOrder : -titleOrder;
        });

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedRows(filteredAnnouncements.map(a => a.id));
        } else {
            setSelectedRows([]);
        }
    };

    const handleSelectRow = (id: number) => {
        setSelectedRows(prev =>
            prev.includes(id) ? prev.filter(rowId => rowId !== id) : [...prev, id]
        );
    };

    const archiveAnnouncement = (announcement: Announcement) => {
        router.patch(`${panelBase}/announcements/${announcement.id}/archive`, {}, {
            preserveScroll: true,
        });
    };

    const restoreAnnouncement = (announcement: Announcement) => {
        router.patch(`${panelBase}/announcements/${announcement.id}/restore`, {}, {
            preserveScroll: true,
        });
    };

    const approveAnnouncement = (announcement: Announcement) => {
        router.patch(`${panelBase}/announcements/${announcement.id}/approve`, {}, {
            preserveScroll: true,
        });
    };

    const rejectAnnouncement = (announcement: Announcement) => {
        router.patch(`${panelBase}/announcements/${announcement.id}/reject`, {}, {
            preserveScroll: true,
        });
    };

    const renderAdminActions = (announcement: Announcement, isArchived = false) => (
        <div className="flex justify-end gap-1.5">
            <button
                type="button"
                onClick={() => isArchived ? restoreAnnouncement(announcement) : archiveAnnouncement(announcement)}
                title={isArchived ? 'Unarchive announcement' : 'Archive announcement'}
                className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-2 text-[10px] font-bold text-amber-700 transition-colors hover:bg-amber-100"
            >
                <i className={`fa-solid ${isArchived ? 'fa-box-open' : 'fa-box-archive'}`} aria-hidden="true"></i>
                {isArchived ? 'Unarchive' : 'Archive'}
            </button>
            <button
                type="button"
                onClick={() => openEditor(announcement)}
                title="Edit announcement"
                className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-1.5 py-2 text-[10px] font-bold text-blue-700 transition-colors hover:bg-blue-100"
            >
                <i className="fa-solid fa-pen" aria-hidden="true"></i> Edit
            </button>
            <button
                type="button"
                onClick={() => setAnnouncementToDelete(announcement)}
                title="Delete announcement"
                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-1.5 py-2 text-[10px] font-bold text-rose-700 transition-colors hover:bg-rose-100"
            >
                <i className="fa-solid fa-trash" aria-hidden="true"></i> Delete
            </button>
        </div>
    );

    const openEditor = (announcement: Announcement | null = null) => {
        setEditingAnnouncement(announcement);
        setSelectedCategory(announcement?.category || 'Academic');
        setEventDateRange({
            startDate: announcement?.event_date ?? '',
            endDate: announcement?.event_end_date ?? announcement?.event_date ?? '',
        });
        setIsUrgent(announcement?.is_urgent ?? false);
        setUrgentDays(announcement?.urgent_days ?? 1);
        setTargetDepartment(announcement?.target_department ?? '');
        syncSelectedImageFiles([]);
        setRemovedImagePaths([]);
        syncSelectedAttachmentFiles([]);
        setRemovedAttachmentPaths([]);
        setGalleryEnabled(announcement?.gallery_enabled ?? false);
        setIsEditorOpen(true);
    };

    const existingImages = (editingAnnouncement?.images ?? []).filter(
        (image) => !removedImagePaths.includes(image.path),
    );

    const insertMarkdown = (prefix: string, suffix = '', placeholder = 'text') => {
        const textarea = bodyTextareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = textarea.value.slice(start, end);
        const insertedText = selectedText || placeholder;
        textarea.setRangeText(`${prefix}${insertedText}${suffix}`, start, end, 'select');
        textarea.focus();
        textarea.setSelectionRange(start + prefix.length, start + prefix.length + insertedText.length);
    };

    const prefixMarkdownLines = (prefix: string, ordered = false) => {
        const textarea = bodyTextareaRef.current;
        if (!textarea) return;

        let start = textarea.selectionStart;
        let end = textarea.selectionEnd;
        if (start === end) {
            start = textarea.value.lastIndexOf('\n', start - 1) + 1;
            end = start;
        }

        const selectedText = textarea.value.slice(start, end);
        const lines = selectedText ? selectedText.split('\n') : [''];
        const insertedText = lines
            .map((line, index) => `${ordered ? `${index + 1}.` : prefix}${ordered ? ' ' : ''}${line}`)
            .join('\n');

        textarea.setRangeText(insertedText, start, end, 'end');
        textarea.focus();
    };

    return (
        <>
            <Head title="Announcements | Cotify Admin" />

            <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes scaleIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

                @keyframes move-around-1 { 0% { transform: translate(0, 0) rotate(0deg); } 25% { transform: translate(-35vw, 25vh) rotate(25deg); } 50% { transform: translate(-15vw, 50vh) rotate(-15deg); } 75% { transform: translate(25vw, 30vh) rotate(15deg); } 100% { transform: translate(0, 0) rotate(0deg); } }
                @keyframes move-around-2 { 0% { transform: translate(0, 0) rotate(0deg); } 25% { transform: translate(30vw, -30vh) rotate(-25deg); } 50% { transform: translate(-40vw, -20vh) rotate(15deg); } 75% { transform: translate(-25vw, 30vh) rotate(-15deg); } 100% { transform: translate(0, 0) rotate(0deg); } }
                @keyframes move-around-3 { 0% { transform: translate(0, 0) rotate(0deg) scale(1); } 33% { transform: translate(35vw, -40vh) rotate(55deg) scale(1.3); } 66% { transform: translate(-30vw, 25vh) rotate(110deg) scale(0.9); } 100% { transform: translate(0, 0) rotate(0deg) scale(1); } }

                .animate-fade-up { animation: fadeInUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }
                .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; opacity: 0; }
                .animate-scale-in { animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }

                .shape-move-1 { animation: move-around-1 35s ease-in-out infinite; }
                .shape-move-2 { animation: move-around-2 45s ease-in-out infinite; }
                .shape-move-3 { animation: move-around-3 40s ease-in-out infinite; }

                .clip-hexagon { clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%); }
                .clip-octagon { clip-path: polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%); }

                /* Fix: hide horizontal overflow on mobile */
                @media (max-width: 767px) {
                    .mobile-scroll-x {
                        -webkit-overflow-scrolling: touch;
                        scrollbar-width: thin;
                    }
                }
            `}</style>

            <div className="font-sans text-slate-800 bg-slate-50 antialiased h-screen flex overflow-hidden relative">

                {/* MOVING SHAPES BACKGROUND */}
                <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                    <div className="absolute top-[5%] left-[5%] w-[30rem] h-[30rem] bg-blue-500/5 rounded-full blur-3xl shape-move-1"></div>
                    <div className="absolute bottom-[5%] right-[5%] w-[35rem] h-[35rem] bg-indigo-500/5 rounded-full blur-3xl shape-move-2"></div>
                    <div className="absolute top-[15%] right-[15%] w-[25rem] h-[25rem] border-[2px] border-blue-500/10 rounded-full shape-move-1"></div>
                    <div className="absolute bottom-[20%] left-[10%] w-32 h-32 border-[3px] border-indigo-500/10 rounded-full shape-move-2"></div>
                    <div className="absolute top-[60%] right-[30%] w-20 h-20 border-[2px] border-blue-500/15 rounded-full shape-move-3"></div>
                    <div className="absolute top-[20%] left-[30%] w-40 h-40 bg-blue-500/5 clip-hexagon shape-move-2"></div>
                    <div className="absolute bottom-[15%] right-[20%] w-56 h-56 border-[3px] border-indigo-500/10 clip-hexagon shape-move-1 bg-transparent">
                        <div className="w-full h-full bg-blue-500/5 clip-hexagon scale-[0.95]"></div>
                    </div>
                    <div className="absolute top-[45%] left-[15%] w-32 h-32 bg-indigo-500/5 clip-octagon shape-move-3"></div>
                </div>

                {/* SIDEBAR */}
                <AdminSidebar
                    activePage="announcements"
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    onLogout={() => setIsLogoutModalOpen(true)}
                />

                {/* MAIN CONTENT */}
                <div className="flex-1 flex flex-col bg-transparent overflow-hidden relative w-full z-10 min-w-0">

                    {/* TOP BAR */}
                    <header className="h-16 sm:h-20 bg-transparent border-b border-slate-200/50 flex items-center justify-between px-4 sm:px-6 shrink-0 z-20 gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} aria-label="Toggle sidebar" className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors md:hidden shrink-0">
                                <i className="fa-solid fa-bars"></i>
                            </button>
                            <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">Manage Announcements</h2>
                        </div>

                        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                            <AdminNotificationDropdown />
                        </div>
                    </header>

                    <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">

                        <div className="max-w-[1200px] mx-auto animate-fade-up">

                            {/* PAGE TITLE & TABS */}
                            <div className="mb-6">
                                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-6">Announcements</h1>

                                <div className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto no-scrollbar">
                                    {tabs.map((tab) => (
                                        <button
                                            key={tab.label}
                                            onClick={() => setActiveTab(tab.label)}
                                            className={`pb-3 text-sm font-bold whitespace-nowrap transition-colors relative flex items-center gap-1.5 ${
                                                activeTab === tab.label ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
                                            }`}
                                        >
                                            <span className={activeTab === tab.label ? 'border-b-2 border-slate-900 pb-3 -mb-3' : ''}>
                                                {tab.label}
                                            </span>
                                            <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px]">{tab.count}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* SEARCH, FILTER & NEW ANNOUNCEMENT */}
                            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 mb-6">
                                <div className="relative flex-1 min-w-[200px] max-w-full sm:max-w-xs">
                                    <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                    <input
                                        type="text"
                                        placeholder="Search announcements..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        aria-label="Search announcements"
                                        className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 text-slate-800 rounded-lg text-sm focus:border-ctu-lightblue outline-none shadow-sm"
                                    />
                                </div>
                                <div className="relative w-full sm:w-auto" ref={filterDropdownRef}>
                                    <button
                                        type="button"
                                        aria-haspopup="true"
                                        aria-expanded={isFilterOpen}
                                        aria-controls="admin-announcement-filter-menu"
                                        onClick={() => setIsFilterOpen((isOpen) => !isOpen)}
                                        className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:w-auto"
                                    >
                                        <i className="fa-solid fa-filter text-slate-500" aria-hidden="true"></i>
                                        <span>Filter</span>
                                        {(categoryFilter !== 'All' || dateFrom || dateTo || sortBy !== 'latest' || sortDirection !== 'desc') && (
                                            <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                                                {(categoryFilter !== 'All' ? 1 : 0) + (dateFrom || dateTo ? 1 : 0) + (sortBy !== 'latest' ? 1 : 0) + (sortDirection !== 'desc' ? 1 : 0)}
                                            </span>
                                        )}
                                        <i className={`fa-solid fa-chevron-down text-[10px] transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} aria-hidden="true"></i>
                                    </button>
                                    {isFilterOpen && (
                                        <div
                                            id="admin-announcement-filter-menu"
                                            role="region"
                                            aria-label="Announcement filters"
                                            className="absolute left-0 top-full z-40 mt-2 max-h-[70vh] w-full min-w-[16rem] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 text-slate-800 shadow-xl sm:w-[36rem]"
                                        >
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div className="min-w-0">
                                                    <div role="group" aria-label="Sort direction" className="mb-3 grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                                                        {announcementDirectionOptions.map((option) => (
                                                            <button
                                                                key={option.value}
                                                                type="button"
                                                                aria-pressed={sortDirection === option.value}
                                                                onClick={() => setSortDirection(option.value)}
                                                                className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-bold transition-colors ${sortDirection === option.value ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white hover:text-slate-900'}`}
                                                            >
                                                                <i className={`fa-solid ${option.icon}`} aria-hidden="true"></i>
                                                                {option.label}
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <div role="group" aria-labelledby="admin-announcement-sort-label">
                                                        <h3 id="admin-announcement-sort-label" className="mb-2 px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Sort by</h3>
                                                        {announcementSortOptions.map((option) => (
                                                            <button
                                                                key={option.value}
                                                                type="button"
                                                                aria-pressed={sortBy === option.value}
                                                                onClick={() => setSortBy(option.value)}
                                                                className={`flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm transition-colors ${sortBy === option.value ? 'bg-blue-50 font-bold text-blue-700' : 'text-slate-700 hover:bg-slate-50'}`}
                                                            >
                                                                {option.label}
                                                                {sortBy === option.value && <i className="fa-solid fa-check text-xs text-blue-600" aria-hidden="true"></i>}
                                                            </button>
                                                        ))}
                                                    </div>
                                                    <div className="my-3 border-t border-slate-100"></div>
                                                    <div role="group" aria-labelledby="admin-announcement-date-label">
                                                        <div className="mb-2 flex items-center justify-between px-2">
                                                            <h3 id="admin-announcement-date-label" className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Date range</h3>
                                                            {(dateFrom || dateTo) && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setDateFrom('');
                                                                        setDateTo('');
                                                                        setIsDatePickerOpen(false);
                                                                    }}
                                                                    className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                                                                >
                                                                    Clear
                                                                </button>
                                                            )}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            aria-expanded={isDatePickerOpen}
                                                            aria-controls="admin-announcement-date-picker"
                                                            onClick={() => setIsDatePickerOpen((isOpen) => !isOpen)}
                                                            className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left text-sm text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                                                        >
                                                            <span className="flex min-w-0 items-center gap-2">
                                                                <i className="fa-regular fa-calendar text-blue-600" aria-hidden="true"></i>
                                                                <span className="truncate">
                                                                    {dateFrom
                                                                        ? dateTo
                                                                            ? `${formatDate(dateFrom)} – ${formatDate(dateTo)}`
                                                                            : `${formatDate(dateFrom)} – Select end date`
                                                                        : 'Select date range'}
                                                                </span>
                                                            </span>
                                                            <i className={`fa-solid fa-chevron-down text-[10px] transition-transform ${isDatePickerOpen ? 'rotate-180' : ''}`} aria-hidden="true"></i>
                                                        </button>
                                                        {isDatePickerOpen && (
                                                            <div id="admin-announcement-date-picker" className="mt-2 rounded-lg border border-slate-200 bg-white p-2">
                                                                <AnnouncementDateRangePicker
                                                                    startDate={dateFrom}
                                                                    endDate={dateTo}
                                                                    onChange={(startDate, endDate) => {
                                                                        setDateFrom(startDate);
                                                                        setDateTo(endDate);
                                                                        if (endDate) setIsDatePickerOpen(false);
                                                                    }}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="border-t border-slate-100 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                                                    <div role="group" aria-labelledby="admin-announcement-category-label">
                                                        <h3 id="admin-announcement-category-label" className="mb-2 px-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Category</h3>
                                                        {announcementCategoryOptions.map((option) => (
                                                            <button
                                                                key={option.value}
                                                                type="button"
                                                                aria-pressed={categoryFilter === option.value}
                                                                onClick={() => setCategoryFilter(option.value)}
                                                                className={`flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm transition-colors ${categoryFilter === option.value ? 'bg-blue-50 font-bold text-blue-700' : 'text-slate-700 hover:bg-slate-50'}`}
                                                            >
                                                                {option.label}
                                                                {categoryFilter === option.value && <i className="fa-solid fa-check text-xs text-blue-600" aria-hidden="true"></i>}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => openEditor()}
                                    className="sm:ml-auto bg-ctu-dark hover:bg-slate-800 text-white text-sm font-bold px-5 py-2.5 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg shadow-slate-900/20 hover:-translate-y-0.5 shrink-0"
                                >
                                    <i className="fa-solid fa-plus"></i>
                                    <span>New announcement</span>
                                </button>
                            </div>

                            {/* TABLE */}
                            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-visible mb-6">
                                <div className="overflow-x-auto mobile-scroll-x">
                                    <table className="w-full table-fixed text-left border-collapse min-w-[1000px]">
                                        <colgroup>
                                            <col className="w-12" />
                                            <col className="w-[25%]" />
                                            <col className="w-[15%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[12%]" />
                                            <col className="w-[14%]" />
                                            <col className="w-[22%]" />
                                        </colgroup>
                                        <thead>
                                            <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500 font-extrabold bg-slate-50/50">
                                                <th className="px-4 py-3 w-10">
                                                    <input type="checkbox" onChange={handleSelectAll} checked={selectedRows.length === filteredAnnouncements.length && filteredAnnouncements.length > 0} className="rounded border-slate-300 cursor-pointer" />
                                                </th>
                                                <th className="px-4 py-3">Title</th>
                                                <th className="py-3 pl-6 pr-4">Category</th>
                                                <th className="px-4 py-3">Posted By</th>
                                                <th className="py-3 pl-6 pr-4">Status</th>
                                                <th className="whitespace-nowrap px-4 py-3">Date</th>
                                                <th className="px-4 py-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {filteredAnnouncements.map((announcement: any) => (
                                                <tr
                                                    key={announcement.id}
                                                    onClick={() => setSelectedAnnouncement(announcement)}
                                                    className="cursor-pointer text-sm text-slate-700 hover:bg-slate-50 transition-colors group"
                                                >
                                                    <td className="px-4 py-5" onClick={(event) => event.stopPropagation()}>
                                                        <input type="checkbox" checked={selectedRows.includes(announcement.id)} onChange={() => handleSelectRow(announcement.id)} className="rounded border-slate-300 cursor-pointer" />
                                                    </td>
                                                    <td className="px-4 py-5">
                                                        <span className="line-clamp-1 font-bold text-slate-900 transition-colors group-hover:text-ctu-lightblue">
                                                            {announcement.title}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-5">
                                                        <span className="border border-slate-200 bg-slate-50 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">{announcement.category}</span>
                                                    </td>
                                                    <td className="px-4 py-5 text-xs font-semibold">{announcement.posted_by || '—'}</td>
                                                    <td className="px-4 py-5">
                                                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${announcement.status === 'Scheduled' ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-800'}`}>
                                                            {announcement.status || 'Published'}
                                                        </span>
                                                    </td>
                                                    <td className="whitespace-nowrap px-4 py-5 text-xs">{formatDate(announcement.date)}</td>
                                                    <td className="px-4 py-5 text-right" onClick={(event) => event.stopPropagation()}>
                                                        {activeTab === 'Approval'
                                                            ? (
                                                                <div className="flex justify-end gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => rejectAnnouncement(announcement)}
                                                                        title="Return to draft"
                                                                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-2 text-[10px] font-bold text-slate-700 transition-colors hover:bg-slate-100"
                                                                    >
                                                                        <i className="fa-solid fa-xmark" aria-hidden="true"></i> Reject
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => approveAnnouncement(announcement)}
                                                                        title="Approve and publish"
                                                                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-2 text-[10px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
                                                                    >
                                                                        <i className="fa-solid fa-check" aria-hidden="true"></i> Approve
                                                                    </button>
                                                                </div>
                                                            )
                                                            : activeTab === 'Archived'
                                                            ? renderAdminActions(announcement, true)
                                                            : renderAdminActions(announcement)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </main>
                </div>

                {selectedAnnouncement && (
                    <AnnouncementPage
                        key={`${selectedAnnouncement.id}-${openAnnouncementSection ?? 'announcement'}`}
                        announcement={selectedAnnouncement}
                        canSendReminder
                        discussions={discussions.filter((discussion) => discussion.announcement_id === selectedAnnouncement.id)}
                        announcementComments={announcementComments
                            .filter((comment) => comment.announcement_id === selectedAnnouncement.id)
                            .flatMap((comment) => comment.messages)}
                        staffMode={false}
                        initialTab={openAnnouncementSection ?? 'announcement'}
                        onClose={closeAnnouncement}
                    />
                )}

                {/* REDESIGNED ANNOUNCEMENT EDITOR MODAL */}
                {isEditorOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 sm:p-6 animate-fade-in" role="dialog" aria-modal="true">
                        <div className="bg-white rounded-xl shadow-2xl w-full max-w-[1100px] h-full max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">

                            <Form
                                method="post"
                                action={editingAnnouncement ? `${panelBase}/announcements/${editingAnnouncement.id}` : `${panelBase}/announcements`}
                                onSuccess={() => setIsEditorOpen(false)}
                                className="flex flex-col h-full"
                                encType="multipart/form-data"
                            >
                                {({ errors, processing }) => (
                                    <>
                                    {editingAnnouncement && <input type="hidden" name="_method" value="put" />}
                                    <input ref={statusInputRef} type="hidden" name="status" defaultValue={editingAnnouncement?.status === 'Draft' ? 'Draft' : 'Published'} />
                                    <input type="hidden" name="is_urgent" value="0" />

                                    <div className="flex items-center px-4 sm:px-6 py-4 border-b border-slate-200 bg-white shrink-0">
                                        <div className="flex items-center gap-4">
                                            <button type="button" onClick={() => setIsEditorOpen(false)} className="text-slate-400 hover:text-slate-700">
                                                <i className="fa-solid fa-arrow-left"></i>
                                            </button>
                                            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                                                {editingAnnouncement ? 'Edit announcement' : 'New announcement'}
                                            </h2>
                                        </div>
                                    </div>

                                    <div className="flex-1 overflow-y-auto flex flex-col md:flex-row bg-white">
                                        <div className="flex-1 p-4 sm:p-6 space-y-6">
                                            <div>
                                                <label htmlFor="title" className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                                                    Title <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    id="title"
                                                    name="title"
                                                    defaultValue={editingAnnouncement?.title ?? ''}
                                                    required
                                                    placeholder="Midterm Exam Schedule, 1st Semester"
                                                    className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-medium focus:border-ctu-lightblue focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                                                />
                                                {errors.title && <p className="mt-1 text-xs font-bold text-red-600">{errors.title}</p>}
                                            </div>

                                            <div>
                                                <label htmlFor="body" className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                                                    Details <span className="text-rose-500">*</span>
                                                </label>
                                                <div className="border border-slate-300 rounded-lg overflow-hidden flex flex-col focus-within:border-ctu-lightblue focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
                                                    <div className="flex flex-wrap items-center gap-3 px-3 py-2 bg-slate-50 border-b border-slate-200 text-slate-500">
                                                        <button type="button" aria-label="Bold" title="Bold" onClick={() => insertMarkdown('**', '**')} className="font-bold hover:text-slate-800">B</button>
                                                        <button type="button" aria-label="Italic" title="Italic" onClick={() => insertMarkdown('*', '*')} className="italic hover:text-slate-800">I</button>
                                                        <button type="button" aria-label="Heading" title="Heading" onClick={() => prefixMarkdownLines('## ')} className="font-bold hover:text-slate-800">H</button>
                                                        <div className="w-px h-4 bg-slate-300"></div>
                                                        <button type="button" aria-label="Bulleted list" title="Bulleted list" onClick={() => prefixMarkdownLines('- ')} className="flex items-center gap-1 text-sm hover:text-slate-800"><i className="fa-solid fa-list-ul"></i></button>
                                                        <button type="button" aria-label="Numbered list" title="Numbered list" onClick={() => prefixMarkdownLines('', true)} className="flex items-center gap-1 text-sm hover:text-slate-800"><i className="fa-solid fa-list-ol"></i></button>
                                                        <button type="button" aria-label="Blockquote" title="Blockquote" onClick={() => prefixMarkdownLines('> ')} className="flex items-center text-sm hover:text-slate-800"><i className="fa-solid fa-quote-left"></i></button>
                                                        <div className="w-px h-4 bg-slate-300"></div>
                                                        <button type="button" aria-label="Link" title="Link" onClick={() => insertMarkdown('[', '](https://example.com)', 'link text')} className="flex items-center gap-1 text-sm hover:text-slate-800"><i className="fa-solid fa-link"></i></button>
                                                    </div>
                                                    <textarea
                                                        id="body"
                                                        name="body"
                                                        ref={bodyTextareaRef}
                                                        defaultValue={editingAnnouncement?.body ?? ''}
                                                        required
                                                        rows={8}
                                                        className="w-full p-4 text-sm focus:outline-none resize-none bg-white whitespace-pre-wrap"
                                                        placeholder="Write the announcement details..."
                                                    />
                                                </div>
                                                {errors.body && <p className="mt-1 text-xs font-bold text-red-600">{errors.body}</p>}
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">Cover images</label>
                                                <p className="mb-2 text-xs text-slate-500">
                                                    Upload one or more images. The first image becomes the cover; all others appear in the gallery.
                                                </p>
                                                <label className="flex flex-col items-center justify-center w-full min-h-32 border-2 border-dashed border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer relative overflow-hidden group">
                                                    <div className="text-center p-4">
                                                        <i className="fa-solid fa-cloud-arrow-up mb-1.5 text-2xl text-slate-400"></i>
                                                        <p className="text-sm font-bold text-slate-700 mb-1">Choose images</p>
                                                        <p className="text-[10px] text-slate-500">JPG, PNG, GIF or WebP · up to 5 MB each · multiple allowed</p>
                                                    </div>
                                                    <input
                                                        ref={imagesInputRef}
                                                        id="images"
                                                        type="file"
                                                        name="images[]"
                                                        accept="image/jpeg,image/png,image/gif,image/webp"
                                                        multiple
                                                        onChange={(event) => appendSelectedImageFiles(event.currentTarget.files)}
                                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                                    />
                                                </label>
                                                {errors.images && <p className="mt-1 text-xs font-bold text-red-600">{errors.images}</p>}
                                                {Object.entries(errors)
                                                    .filter(([key]) => key.startsWith('images.'))
                                                    .map(([key, error]) => (
                                                        <p key={key} className="mt-1 text-xs font-bold text-red-600">{error}</p>
                                                    ))}

                                                {selectedImageFiles.length > 0 && (
                                                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                                                        <p role="status" className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                                                            <i className="fa-solid fa-circle-check"></i>
                                                            {selectedImageFiles.length} image{selectedImageFiles.length === 1 ? '' : 's'} ready to upload
                                                        </p>
                                                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                                            {selectedImageFiles.map((file, index) => (
                                                                <div key={`${file.name}-${file.size}-${file.lastModified}`} className="group relative aspect-square overflow-hidden rounded-lg border border-emerald-200 bg-white">
                                                                    <img src={URL.createObjectURL(file)} alt={file.name} className="h-full w-full object-cover" />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeSelectedImageFile(index)}
                                                                        aria-label={`Remove ${file.name}`}
                                                                        className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white shadow-md transition hover:bg-rose-700"
                                                                    >
                                                                        <i className="fa-solid fa-xmark text-[10px]"></i>
                                                                    </button>
                                                                    <div className="absolute bottom-0 left-0 right-0 truncate bg-black/60 px-1 py-0.5 text-[9px] font-semibold text-white">
                                                                        {file.name}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {existingImages.length > 0 && (
                                                    <div className="mt-3">
                                                        <p className="mb-2 text-xs font-semibold text-slate-600">Currently uploaded images:</p>
                                                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                                            {existingImages.map((image) => (
                                                                <div key={image.path} className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white">
                                                                    <img src={image.url} alt="Uploaded" className="h-full w-full object-cover" />
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setRemovedImagePaths((paths) => [...paths, image.path])}
                                                                        aria-label="Remove uploaded image"
                                                                        className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white shadow-md transition hover:bg-rose-700"
                                                                    >
                                                                        <i className="fa-solid fa-xmark text-[10px]"></i>
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                        {removedImagePaths.length > 0 && (
                                                            <p className="mt-2 text-xs font-semibold text-rose-600">
                                                                {removedImagePaths.length} image{removedImagePaths.length === 1 ? '' : 's'} will be removed on save.
                                                            </p>
                                                        )}
                                                        {removedImagePaths.map((path) => (
                                                            <input key={path} type="hidden" name="remove_images[]" value={path} />
                                                        ))}
                                                    </div>
                                                )}
                                                {existingImages.length === 0 && removedImagePaths.map((path) => (
                                                    <input key={path} type="hidden" name="remove_images[]" value={path} />
                                                ))}
                                            </div>

                                            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                                                <label htmlFor="attachments" className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                                                    Downloadable documents
                                                </label>
                                                <p className="mb-2 text-xs text-slate-500">
                                                    Uploaded files appear under Attachments on the announcement page after publishing.
                                                </p>
                                                <input
                                                    ref={attachmentsInputRef}
                                                    id="attachments"
                                                    type="file"
                                                    name="attachments[]"
                                                    multiple
                                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.odt,.ods,.odp"
                                                    onChange={(event) => appendSelectedAttachmentFiles(event.currentTarget.files)}
                                                    className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-xs file:font-bold file:text-blue-700 hover:file:bg-blue-100"
                                                />
                                                <p className="mt-1 text-[10px] text-slate-500">Add documents one or more at a time · PDF, Office, OpenDocument, TXT or CSV · up to 10 files, 10 MB each</p>
                                                {selectedAttachmentFiles.length > 0 && (
                                                    <>
                                                        <p role="status" className="mt-2 text-xs font-semibold text-emerald-700">
                                                            {selectedAttachmentFiles.length} document{selectedAttachmentFiles.length === 1 ? '' : 's'} selected for upload.
                                                        </p>
                                                        <ul className="mt-1 space-y-1">
                                                            {selectedAttachmentFiles.map((file, index) => (
                                                                <li key={`${file.name}-${file.size}-${file.lastModified}`} className="flex items-center justify-between gap-3 text-xs">
                                                                    <span className="min-w-0 break-all font-medium text-slate-700">{file.name}</span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => removeSelectedAttachmentFile(index)}
                                                                        aria-label={`Remove ${file.name} from upload`}
                                                                        className="shrink-0 font-bold text-rose-600 hover:text-rose-800"
                                                                    >
                                                                        Remove
                                                                    </button>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </>
                                                )}
                                                {editingAnnouncement?.attachments?.some(({ path }) => !removedAttachmentPaths.includes(path)) && (
                                                    <p className="mt-3 text-xs font-semibold text-slate-600">Currently uploaded:</p>
                                                )}
                                                {editingAnnouncement?.attachments?.filter(({ path }) => !removedAttachmentPaths.includes(path)).map((attachment) => (
                                                    <div key={attachment.path} className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
                                                        <a href={attachment.url} target="_blank" rel="noreferrer" className="min-w-0 break-all text-xs font-semibold text-blue-700 hover:underline">
                                                            {attachment.name}
                                                        </a>
                                                        <button
                                                            type="button"
                                                            onClick={() => setRemovedAttachmentPaths((paths) => [...paths, attachment.path])}
                                                            className="shrink-0 text-xs font-bold text-rose-600 hover:text-rose-800"
                                                        >
                                                            Remove
                                                        </button>
                                                    </div>
                                                ))}
                                                {removedAttachmentPaths.map((path) => (
                                                    <input key={path} type="hidden" name="remove_attachments[]" value={path} />
                                                ))}
                                                {errors.attachments && <p className="mt-1 text-xs font-bold text-red-600">{errors.attachments}</p>}
                                                {Object.entries(errors)
                                                    .filter(([key]) => key.startsWith('attachments.'))
                                                    .map(([key, error]) => (
                                                        <p key={key} className="mt-1 text-xs font-bold text-red-600">{error}</p>
                                                    ))}
                                            </div>

                                        </div>

                                        <div className="w-full md:w-[320px] bg-slate-50/50 p-4 sm:p-6 space-y-6 shrink-0 md:self-start md:h-max md:border-l border-slate-200">
                                            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                                                <label htmlFor="category" className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                                                    Category <span className="text-rose-500">*</span>
                                                </label>
                                                <select
                                                    id="category"
                                                    name="category"
                                                    required
                                                    value={selectedCategory}
                                                    onChange={(e) => {
                                                        setSelectedCategory(e.target.value);
                                                        if (e.target.value !== 'Event') {
                                                            setGalleryEnabled(false);
                                                        }
                                                    }}
                                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium mb-4 focus:outline-none focus:border-ctu-lightblue"
                                                >
                                                    <option value="Academic">Academic</option>
                                                    <option value="General">General</option>
                                                    <option value="Event">Event</option>
                                                    <option value="Service">Service</option>
                                                </select>
                                                {errors.category && <p className="mb-3 text-xs font-bold text-red-600">{errors.category}</p>}

                                                <label htmlFor="posted_by" className="block text-[11px] font-extrabold text-slate-500 uppercase tracking-widest mb-1.5">
                                                    Posted by <span className="text-rose-500">*</span>
                                                </label>
                                                <input
                                                    id="posted_by"
                                                    type="text"
                                                    name="posted_by"
                                                    defaultValue={editingAnnouncement?.posted_by ?? 'Admin'}
                                                    required
                                                    maxLength={255}
                                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium focus:outline-none focus:border-ctu-lightblue"
                                                />
                                                {errors.posted_by && <p className="mt-1 text-xs font-bold text-red-600">{errors.posted_by}</p>}
                                            </div>

                                            {selectedCategory === 'Event' && (
                                                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
                                                    <div role="group" aria-labelledby="admin-event-date-range-label">
                                                        <h4 id="admin-event-date-range-label" className="text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">
                                                            Event date range <span className="text-rose-500">*</span>
                                                        </h4>
                                                        <p className="mt-1 mb-3 text-xs text-slate-500">
                                                            Select a start date, then an end date.
                                                        </p>
                                                        <input type="hidden" name="event_date" value={eventDateRange.startDate} />
                                                        <input type="hidden" name="event_end_date" value={eventDateRange.endDate} />
                                                        <div className="rounded-lg border border-slate-200 bg-white p-3">
                                                            <AnnouncementDateRangePicker
                                                                startDate={eventDateRange.startDate}
                                                                endDate={eventDateRange.endDate}
                                                                disablePastDates={!editingAnnouncement}
                                                                onChange={(startDate, endDate) => setEventDateRange({ startDate, endDate })}
                                                            />
                                                        </div>
                                                        {errors.event_date && <p className="mt-1 text-xs font-bold text-red-600">{errors.event_date}</p>}
                                                        {errors.event_end_date && <p className="mt-1 text-xs font-bold text-red-600">{errors.event_end_date}</p>}
                                                    </div>
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div>
                                                            <label htmlFor="start_time" className="block text-xs font-bold text-slate-700 mb-1">Start time</label>
                                                            <input
                                                                id="start_time"
                                                                type="time"
                                                                name="start_time"
                                                                defaultValue={editingAnnouncement?.start_time?.slice(0, 5) ?? ''}
                                                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                                            />
                                                            {errors.start_time && <p className="mt-1 text-xs font-bold text-red-600">{errors.start_time}</p>}
                                                        </div>
                                                        <div>
                                                            <label htmlFor="end_time" className="block text-xs font-bold text-slate-700 mb-1">End time</label>
                                                            <input
                                                                id="end_time"
                                                                type="time"
                                                                name="end_time"
                                                                defaultValue={editingAnnouncement?.end_time?.slice(0, 5) ?? ''}
                                                                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                                            />
                                                            {errors.end_time && <p className="mt-1 text-xs font-bold text-red-600">{errors.end_time}</p>}
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <label htmlFor="location" className="block text-xs font-bold text-slate-700 mb-1">
                                                            Location <span className="font-normal text-slate-500">(optional)</span>
                                                        </label>
                                                        <input
                                                            id="location"
                                                            type="text"
                                                            name="location"
                                                            defaultValue={editingAnnouncement?.location ?? ''}
                                                            maxLength={255}
                                                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                                                        />
                                                        {errors.location && <p className="mt-1 text-xs font-bold text-red-600">{errors.location}</p>}
                                                    </div>
                                                    <div className="border-t border-slate-100 pt-3">
                                                        <input type="hidden" name="gallery_enabled" value="0" />
                                                        <label className="flex items-start gap-2 text-sm font-bold text-slate-800">
                                                            <input
                                                                type="checkbox"
                                                                name="gallery_enabled"
                                                                value="1"
                                                                checked={galleryEnabled}
                                                                onChange={(event) => {
                                                                    setGalleryEnabled(event.currentTarget.checked);
                                                                }}
                                                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                            />
                                                            <span>Enable event gallery</span>
                                                        </label>
                                                        <p className="mt-1 text-xs text-slate-500">
                                                            Let clients view photos from this event on the announcement page.
                                                        </p>
                                                        {errors.gallery_enabled && <p className="mt-1 text-xs font-bold text-red-600">{errors.gallery_enabled}</p>}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                                                <label htmlFor="target_department" className="block text-[11px] font-extrabold text-slate-600 uppercase tracking-widest mb-1.5">
                                                    Audience
                                                </label>
                                                {editingAnnouncement && editingAnnouncement.status !== 'Draft' ? (
                                                    <>
                                                        <select
                                                            id="target_department"
                                                            value={targetDepartment}
                                                            disabled
                                                            className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-500"
                                                        >
                                                            <option value="">All departments</option>
                                                            <option value="College of Education">College of Education</option>
                                                            <option value="College of Engineering">College of Engineering</option>
                                                            <option value="College of Technology">College of Technology</option>
                                                            <option value="College of Management and Entrepreneurship">College of Management and Entrepreneurship</option>
                                                        </select>
                                                        <p className="mt-2 text-xs text-slate-500">The audience is fixed after publishing.</p>
                                                    </>
                                                ) : (
                                                    <>
                                                        <select
                                                            id="target_department"
                                                            name="target_department"
                                                            value={targetDepartment}
                                                            onChange={(event) => setTargetDepartment(event.currentTarget.value)}
                                                            className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                                        >
                                                            <option value="">All departments</option>
                                                            <option value="College of Education">College of Education</option>
                                                            <option value="College of Engineering">College of Engineering</option>
                                                            <option value="College of Technology">College of Technology</option>
                                                            <option value="College of Management and Entrepreneurship">College of Management and Entrepreneurship</option>
                                                        </select>
                                                        <p className="mt-2 text-xs text-slate-600">
                                                            {targetDepartment
                                                                ? `Visible only to student accounts under ${targetDepartment}.`
                                                                : 'Visible to all student accounts, regardless of department.'}
                                                        </p>
                                                    </>
                                                )}
                                                {errors.target_department && <p className="mt-2 text-xs font-bold text-red-600">{errors.target_department}</p>}
                                            </div>

                                            <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                                                <label className="flex items-center gap-3 text-sm font-bold text-red-800">
                                                    <input
                                                        type="checkbox"
                                                        name="is_urgent"
                                                        value="1"
                                                        checked={isUrgent}
                                                        onChange={(event) => setIsUrgent(event.currentTarget.checked)}
                                                        className="h-4 w-4 rounded border-red-300 text-red-600 focus:ring-red-500"
                                                    />
                                                    <span>Mark as URGENT</span>
                                                </label>
                                                {isUrgent && (
                                                    <div className="mt-3">
                                                        <label htmlFor="urgent_days" className="block text-xs font-semibold text-red-800">
                                                            Keep urgent for (up to 3 days), then automatically archive
                                                        </label>
                                                        <select
                                                            id="urgent_days"
                                                            name="urgent_days"
                                                            value={urgentDays}
                                                            onChange={(event) => setUrgentDays(Number(event.currentTarget.value))}
                                                            className="mt-1 w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-slate-800"
                                                        >
                                                            {[1, 2, 3].map((days) => (
                                                                <option key={days} value={days}>{days} {days === 1 ? 'day' : 'days'}</option>
                                                            ))}
                                                        </select>
                                                        {errors.urgent_days && <p className="mt-1 text-xs font-bold text-red-600">{errors.urgent_days}</p>}
                                                    </div>
                                                )}
                                            </div>

                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-4 shrink-0 sm:flex-row sm:justify-end sm:px-6">
                                        {(!editingAnnouncement || editingAnnouncement.status === 'Draft') && (
                                            <button
                                                type="submit"
                                                formNoValidate
                                                disabled={processing}
                                                onClick={() => {
                                                    if (statusInputRef.current) statusInputRef.current.value = 'Draft';
                                                }}
                                                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
                                            >
                                                Save as draft
                                            </button>
                                        )}
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            onClick={() => {
                                                if (statusInputRef.current) statusInputRef.current.value = 'Published';
                                            }}
                                            className="w-full rounded-lg bg-ctu-dark px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-slate-800 disabled:opacity-50 sm:w-auto"
                                        >
                                            {processing ? 'Saving...' : editingAnnouncement?.status === 'Draft' ? 'Publish' : editingAnnouncement ? 'Save changes' : 'Publish'}
                                        </button>
                                    </div>
                                    </>
                                )}
                            </Form>
                        </div>
                    </div>
                )}

                {/* Delete Modal */}
                {announcementToDelete && (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
                        <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 sm:p-8 animate-scale-in text-center">
                            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-50 mx-auto mb-5">
                                <i className="fa-solid fa-triangle-exclamation text-red-500 text-2xl"></i>
                            </div>
                            <h3 className="text-xl font-extrabold text-slate-900 mb-2">Delete Announcement</h3>
                            <p className="text-sm font-medium text-slate-500 mb-8">Are you sure you want to delete <strong className="text-slate-800">"{announcementToDelete.title}"</strong>?</p>
                            <div className="flex gap-3">
                                <button onClick={() => setAnnouncementToDelete(null)} className="flex-1 border border-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-50">Cancel</button>
                                <button onClick={() => {
                                    setIsDeletingAnnouncement(true);
                                    router.post(`${panelBase}/announcements/${announcementToDelete.id}`, { _method: 'delete' }, {
                                        onSuccess: () => setAnnouncementToDelete(null),
                                        onFinish: () => setIsDeletingAnnouncement(false),
                                    });
                                }} className="flex-1 bg-red-600 text-white font-bold py-3 rounded-xl hover:bg-red-700 disabled:opacity-60">
                                    {isDeletingAnnouncement ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* LOGOUT CONFIRMATION MODAL */}
                {isLogoutModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
                        <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 sm:p-8 animate-scale-in text-center relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-full h-2 bg-slate-800"></div>

                            <div className="flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mx-auto mb-5 border border-slate-200">
                                <i className="fa-solid fa-arrow-right-from-bracket text-slate-700 text-2xl"></i>
                            </div>

                            <h3 className="text-2xl font-extrabold text-slate-900 mb-2">Log Out?</h3>
                            <p className="text-sm font-medium text-slate-500 mb-8 leading-relaxed">
                                Are you sure you want to log out of Cotify? You will need to sign in again to access your portal.
                            </p>

                            <div className="flex gap-3">
                                <button
                                    onClick={() => setIsLogoutModalOpen(false)}
                                    className="flex-1 border border-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors"
                                >
                                    Cancel
                                </button>

                                <Link
                                    href={`${panelBase}/logout`}
                                    method="post"
                                    as="button"
                                    className="flex-1 bg-slate-800 text-white font-bold py-3 rounded-xl hover:bg-slate-900 transition-all shadow-lg shadow-slate-900/20"
                                >
                                    Log Out
                                </Link>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}