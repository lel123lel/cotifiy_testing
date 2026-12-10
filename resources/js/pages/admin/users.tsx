import { Form, Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import AdminNotificationDropdown from './AdminNotificationDropdown';
import AdminSidebar, { useAdminSidebarOpen } from './AdminSidebar';

type RegisteredUser = {
    id: number;
    name: string;
    email: string;
    studentId: string | null;
    course: string | null;
    year_level: string | null;
    created_at: string | null;
    idFrontImageUrl: string | null;
    idBackImageUrl: string | null;
};

type IdImagePreview = {
    url: string;
    label: string;
};

type PendingVerification = Omit<RegisteredUser, 'idFrontImageUrl' | 'idBackImageUrl'> & {
    frontImageUrl: string;
    backImageUrl: string;
};

type DepartmentOption = {
    name: string;
    courses: string[];
};

const formatDate = (date: string | null) => date
    ? new Date(date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
    : '—';

export default function AdminStudents({
    users = [],
    departmentOptions = [],
    pendingVerifications = [],
    activeTab = 'students',
}: {
    users: RegisteredUser[];
    departmentOptions: DepartmentOption[];
    pendingVerifications: PendingVerification[];
    activeTab: 'students' | 'id-verification';
}) {
    const [userSearch, setUserSearch] = useState('');
    const [selectedTab, setSelectedTab] = useState(activeTab);
    const [isCreateAccountOpen, setIsCreateAccountOpen] = useState(false);
    const [showCreatePassword, setShowCreatePassword] = useState(false);
    const [showCreatePasswordConfirmation, setShowCreatePasswordConfirmation] = useState(false);
    const [showEditPassword, setShowEditPassword] = useState(false);
    const [showEditPasswordConfirmation, setShowEditPasswordConfirmation] = useState(false);
    const [selectedDepartment, setSelectedDepartment] = useState('');
    const [selectedCourse, setSelectedCourse] = useState('');
    const [editingUser, setEditingUser] = useState<RegisteredUser | null>(null);
    const [deletingUser, setDeletingUser] = useState<RegisteredUser | null>(null);
    const [idImagePreview, setIdImagePreview] = useState<IdImagePreview | null>(null);
    const [isDeletingUser, setIsDeletingUser] = useState(false);
    const [rejectingStudent, setRejectingStudent] = useState<PendingVerification | null>(null);
    
    // State for sidebar toggle and hover
    const [isSidebarOpen, setIsSidebarOpen] = useAdminSidebarOpen();
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

    const normalizedUserSearch = userSearch.trim().toLowerCase();
    const filteredUsers = users.filter((user) =>
        [user.name, user.email, user.studentId ?? ''].some((value) => value.toLowerCase().includes(normalizedUserSearch)),
    );
    const availableCourses = departmentOptions.find((department) => department.name === selectedDepartment)?.courses ?? [];

    const openCreateAccount = () => {
        setSelectedDepartment('');
        setSelectedCourse('');
        setShowCreatePassword(false);
        setShowCreatePasswordConfirmation(false);
        setIsCreateAccountOpen(true);
    };

    const changeTab = (tab: 'students' | 'id-verification') => {
        router.get('/admin/users', { tab }, {
            preserveScroll: true,
            preserveState: true,
            replace: true,
            onSuccess: () => setSelectedTab(tab),
        });
    };

    const approveVerification = (student: PendingVerification) => {
        router.patch(`/admin/users/${student.id}/student-id/approve`, {}, {
            preserveScroll: true,
        });
    };

    return (
        <>
            <Head title="Manage Students | Cotify Admin" />
            
            <style>{`
                @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
                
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

                <AdminSidebar
                    activePage="users"
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    onLogout={() => setIsLogoutModalOpen(true)}
                />

                {/* MAIN CONTENT */}
                <div className="flex-1 flex flex-col bg-transparent overflow-hidden relative w-full z-10 min-w-0">
                    
                    <header className="h-16 sm:h-20 bg-transparent border-b border-slate-200/50 flex items-center justify-between px-4 sm:px-6 shrink-0 z-20 gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} aria-label="Toggle sidebar" className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors md:hidden shrink-0">
                                <i className="fa-solid fa-bars"></i>
                            </button>
                            <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">Manage Students</h2>
                        </div>
                        
                        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                            <div className="relative w-64 hidden md:block group">
                                <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm group-focus-within:text-ctu-lightblue transition-colors"></i>
                                <input type="text" placeholder="Search..." className="w-full pl-11 pr-4 py-2 bg-white border border-slate-200 text-slate-800 rounded-xl text-sm focus:border-ctu-lightblue focus:ring-4 focus:ring-blue-500/10 outline-none transition-all placeholder-slate-400 font-medium shadow-sm" />
                            </div>

                            <AdminNotificationDropdown />
                        </div>
                    </header>

                    <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
                        <div className="max-w-[1200px] mx-auto space-y-8 animate-fade-up">
                            
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Student Accounts</h1>
                                <p className="text-sm font-medium text-slate-500 mt-1">
                                    {selectedTab === 'students' ? 'Manage all registered students.' : 'Review submitted student IDs and approve eligible accounts.'}
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Student management sections">
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={selectedTab === 'students'}
                                    onClick={() => changeTab('students')}
                                    className={`rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${selectedTab === 'students' ? 'bg-ctu-dark text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                                >
                                    Students
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={selectedTab === 'id-verification'}
                                    onClick={() => changeTab('id-verification')}
                                    className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${selectedTab === 'id-verification' ? 'bg-ctu-dark text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                                >
                                    ID Verification
                                    {pendingVerifications.length > 0 && (
                                        <span className={`rounded-full px-2 py-0.5 text-xs ${selectedTab === 'id-verification' ? 'bg-white/15 text-white' : 'bg-blue-100 text-blue-700'}`}>
                                            {pendingVerifications.length}
                                        </span>
                                    )}
                                </button>
                            </div>

                            {selectedTab === 'students' ? (
                            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                <div className="flex flex-col gap-4 border-b border-slate-200 px-4 sm:px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                                    <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                                        <i className="fa-solid fa-user-graduate text-blue-600"></i> Students <span className="text-sm font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">({filteredUsers.length}{normalizedUserSearch ? ` of ${users.length}` : ''})</span>
                                    </h3>
                                    <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                                        <label className="relative block w-full sm:w-72">
                                            <span className="sr-only">Search users</span>
                                            <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-sm text-slate-400"></i>
                                            <input type="search" value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search students..." className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-4 text-sm font-medium outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
                                        </label>
                                        <button type="button" onClick={openCreateAccount} className="flex shrink-0 items-center justify-center gap-2 rounded-lg bg-ctu-dark px-4 py-2 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2">
                                            <i className="fa-solid fa-plus" aria-hidden="true"></i> Create account
                                        </button>
                                    </div>
                                </div>
                                
                                <div className="overflow-x-auto mobile-scroll-x">
                                    <table className="w-full min-w-[980px] text-left border-collapse">
                                        <thead>
                                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 font-extrabold">
                                                <th className="px-6 py-5">Name</th>
                                                <th className="px-6 py-5">Email</th>
                                                <th className="px-6 py-5">Student ID</th>
                                                <th className="px-6 py-5">Course</th>
                                                <th className="px-6 py-5">Year Level</th>
                                                <th className="px-6 py-5">Joined</th>
                                                <th className="px-6 py-5 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {filteredUsers.length === 0 ? (
                                                <tr>
                                                    <td colSpan={7} className="px-6 py-16 text-center text-sm font-medium text-slate-500">
                                                        No students found.
                                                    </td>
                                                </tr>
                                            ) : filteredUsers.map((account) => (
                                                <tr key={account.id} className="text-sm text-slate-700 hover:bg-slate-50 transition-colors group">
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center gap-4">
                                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                                                                {account.name.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <p className="font-bold text-slate-900">{account.name}</p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 font-medium text-slate-600">{account.email}</td>
                                                    <td className="px-6 py-4 font-medium text-slate-500">{account.studentId || '—'}</td>
                                                    <td className="px-6 py-4 font-medium text-slate-500">{account.course || '—'}</td>
                                                    <td className="px-6 py-4 font-medium text-slate-500">{account.year_level || '—'}</td>
                                                    <td className="px-6 py-4 font-medium text-slate-500">{formatDate(account.created_at)}</td>
                                                    <td className="px-6 py-4 text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <button type="button" onClick={() => {
                                                                setShowEditPassword(false);
                                                                setShowEditPasswordConfirmation(false);
                                                                setEditingUser(account);
                                                            }} aria-label={`Edit ${account.name}`} className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white flex items-center justify-center transition-all shadow-sm" title="Edit">
                                                                <i className="fa-solid fa-pen text-xs"></i>
                                                            </button>
                                                            <button type="button" onClick={() => setDeletingUser(account)} aria-label={`Delete ${account.name}`} className="w-9 h-9 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white flex items-center justify-center transition-all shadow-sm" title="Delete">
                                                                <i className="fa-solid fa-trash text-xs"></i>
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </section>
                            ) : (
                                <section className="space-y-5">
                                    {pendingVerifications.length === 0 ? (
                                        <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
                                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                                <i className="fa-solid fa-check" aria-hidden="true"></i>
                                            </div>
                                            <h3 className="text-lg font-extrabold text-slate-900">No IDs waiting for review</h3>
                                            <p className="mt-1 text-sm text-slate-500">New email-verified student submissions will appear here.</p>
                                        </div>
                                    ) : pendingVerifications.map((student) => (
                                        <article key={student.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                            <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                                                <div>
                                                    <h3 className="font-extrabold text-slate-900">{student.name}</h3>
                                                    <p className="mt-1 text-sm text-slate-500">{student.email} · {student.studentId || 'No student number'}</p>
                                                    <p className="mt-1 text-xs font-medium text-slate-400">
                                                        {[student.course, student.year_level].filter(Boolean).join(' · ')}{student.created_at ? ` · Submitted ${formatDate(student.created_at)}` : ''}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setRejectingStudent(student)}
                                                        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-bold text-red-700 transition-colors hover:bg-red-50"
                                                    >
                                                        Request replacement
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => approveVerification(student)}
                                                        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-700"
                                                    >
                                                        Approve ID
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="grid gap-4 p-5 sm:grid-cols-2">
                                                {[
                                                    { label: 'Front of ID', url: student.frontImageUrl },
                                                    { label: 'Back of ID', url: student.backImageUrl },
                                                ].map((image) => (
                                                    <a
                                                        key={image.label}
                                                        href={image.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="group overflow-hidden rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    >
                                                        <div className="border-b border-slate-200 px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-slate-500">
                                                            {image.label} <span className="ml-1 font-medium normal-case tracking-normal text-blue-600">Open full size</span>
                                                        </div>
                                                        <img src={image.url} alt={`${student.name} — ${image.label}`} className="h-56 w-full object-contain p-2 transition-transform group-hover:scale-[1.02]" />
                                                    </a>
                                                ))}
                                            </div>
                                        </article>
                                    ))}
                                </section>
                            )}
                        </div>
                    </main>
                </div>
            </div>

            {rejectingStudent && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setRejectingStudent(null);
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="rejectStudentIdTitle"
                >
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
                        <div className="mb-5 flex items-center justify-between">
                            <h3 id="rejectStudentIdTitle" className="text-xl font-extrabold text-slate-900">Request a replacement ID</h3>
                            <button type="button" onClick={() => setRejectingStudent(null)} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200">
                                <i className="fa-solid fa-times" aria-hidden="true"></i>
                            </button>
                        </div>
                        <p className="mb-5 text-sm text-slate-600">
                            Tell {rejectingStudent.name} what needs to be corrected. They will remain blocked until the replacement is approved.
                        </p>
                        <Form
                            key={rejectingStudent.id}
                            method="patch"
                            action={`/admin/users/${rejectingStudent.id}/student-id/reject`}
                            onSuccess={() => setRejectingStudent(null)}
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label htmlFor="studentIdRejectionReason" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Reason</label>
                                        <textarea
                                            id="studentIdRejectionReason"
                                            name="reason"
                                            required
                                            maxLength={500}
                                            rows={4}
                                            className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                            placeholder="For example: Please upload a clearer image where your name and student number are visible."
                                        />
                                        {errors.reason && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.reason}</p>}
                                    </div>
                                    <div className="flex gap-3 border-t border-slate-100 pt-4">
                                        <button type="button" onClick={() => setRejectingStudent(null)} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Cancel</button>
                                        <button type="submit" disabled={processing} className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">
                                            {processing ? 'Sending...' : 'Request replacement'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                </div>
            )}

            {/* CREATE STUDENT ACCOUNT MODAL */}
            {isCreateAccountOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-fade-in"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setIsCreateAccountOpen(false);
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="createStudentTitle"
                >
                    <div className="max-h-[95vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl animate-scale-in sm:p-8">
                        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
                            <h3 id="createStudentTitle" className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
                                <i className="fa-solid fa-user-plus text-blue-600" aria-hidden="true"></i> Create Student Account
                            </h3>
                            <button type="button" onClick={() => setIsCreateAccountOpen(false)} aria-label="Close form" className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800">
                                <i className="fa-solid fa-times" aria-hidden="true"></i>
                            </button>
                        </div>
                        <Form method="post" action="/admin/users" onSuccess={() => setIsCreateAccountOpen(false)} className="space-y-5">
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label htmlFor="createStudentName" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Full name</label>
                                        <input id="createStudentName" name="name" required maxLength={255} autoComplete="name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
                                        {errors.name && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.name}</p>}
                                    </div>
                                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="createStudentEmail" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Email</label>
                                            <input id="createStudentEmail" name="email" type="email" required maxLength={255} autoComplete="email" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
                                            {errors.email && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.email}</p>}
                                        </div>
                                        <div>
                                            <label htmlFor="createStudentId" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Student ID</label>
                                            <input id="createStudentId" name="studentId" required maxLength={255} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
                                            {errors.studentId && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.studentId}</p>}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="createStudentDepartment" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Department</label>
                                            <select
                                                id="createStudentDepartment"
                                                name="department"
                                                required
                                                value={selectedDepartment}
                                                onChange={(event) => {
                                                    setSelectedDepartment(event.target.value);
                                                    setSelectedCourse('');
                                                }}
                                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                            >
                                                <option value="" disabled>Select department</option>
                                                {departmentOptions.map((department) => <option key={department.name} value={department.name}>{department.name}</option>)}
                                            </select>
                                            {errors.department && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.department}</p>}
                                        </div>
                                        <div>
                                            <label htmlFor="createStudentCourse" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Course</label>
                                            <select
                                                id="createStudentCourse"
                                                name="course"
                                                required
                                                disabled={!selectedDepartment}
                                                value={selectedCourse}
                                                onChange={(event) => setSelectedCourse(event.target.value)}
                                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                <option value="" disabled>{selectedDepartment ? 'Select course' : 'Select department first'}</option>
                                                {availableCourses.map((course) => <option key={course} value={course}>{course}</option>)}
                                            </select>
                                            {errors.course && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.course}</p>}
                                        </div>
                                        <div className="sm:col-span-2 sm:mx-auto sm:w-1/2">
                                            <label htmlFor="createStudentYearLevel" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Year level</label>
                                            <select id="createStudentYearLevel" name="year_level" required defaultValue="" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10">
                                                <option value="" disabled>Select year level</option>
                                                <option value="1st Year">1st Year</option>
                                                <option value="2nd Year">2nd Year</option>
                                                <option value="3rd Year">3rd Year</option>
                                                <option value="4th Year">4th Year</option>
                                            </select>
                                            {errors.year_level && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.year_level}</p>}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="createStudentPassword" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Password</label>
                                            <div className="relative">
                                                <input id="createStudentPassword" name="password" type={showCreatePassword ? 'text' : 'password'} required minLength={8} autoComplete="new-password" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
                                                <button type="button" onClick={() => setShowCreatePassword(!showCreatePassword)} aria-label={showCreatePassword ? 'Hide password' : 'Show password'} title={showCreatePassword ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800">
                                                    <i className={`fa-solid ${showCreatePassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                                                </button>
                                            </div>
                                            {errors.password && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.password}</p>}
                                        </div>
                                        <div>
                                            <label htmlFor="createStudentPasswordConfirmation" className="mb-2 block text-xs font-extrabold uppercase tracking-wide text-slate-700">Confirm password</label>
                                            <div className="relative">
                                                <input id="createStudentPasswordConfirmation" name="password_confirmation" type={showCreatePasswordConfirmation ? 'text' : 'password'} required minLength={8} autoComplete="new-password" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
                                                <button type="button" onClick={() => setShowCreatePasswordConfirmation(!showCreatePasswordConfirmation)} aria-label={showCreatePasswordConfirmation ? 'Hide password confirmation' : 'Show password confirmation'} title={showCreatePasswordConfirmation ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800">
                                                    <i className={`fa-solid ${showCreatePasswordConfirmation ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                                                </button>
                                            </div>
                                            {errors.password_confirmation && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.password_confirmation}</p>}
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row">
                                        <button type="button" onClick={() => setIsCreateAccountOpen(false)} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50">Cancel</button>
                                        <button type="submit" disabled={processing} className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/30 transition-all hover:bg-blue-700 disabled:opacity-60">{processing ? 'Creating...' : 'Create account'}</button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                </div>
            )}

            {/* EDIT USER MODAL */}
            {editingUser && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setEditingUser(null);
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="editUserTitle"
                >
                    <div className="max-h-[95vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl animate-scale-in">
                        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
                            <h3 id="editUserTitle" className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                                <i className="fa-solid fa-user-pen text-blue-600"></i> Edit User
                            </h3>
                            <button type="button" onClick={() => setEditingUser(null)} aria-label="Close form" className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors">
                                <i className="fa-solid fa-times"></i>
                            </button>
                        </div>
                        <Form key={editingUser.id} method="put" action={`/admin/users/${editingUser.id}`} onSuccess={() => setEditingUser(null)} className="space-y-5">
                            {({ errors, processing }) => (
                                <>
                                    <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                                        <h4 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-slate-700">Student ID images</h4>
                                        <div className="grid grid-cols-2 gap-3">
                                            {[
                                                { label: 'Front', url: editingUser.idFrontImageUrl },
                                                { label: 'Back', url: editingUser.idBackImageUrl },
                                            ].map((image) => (
                                                <div key={image.label} className="min-w-0">
                                                    <p className="mb-1.5 text-xs font-bold text-slate-500">{image.label}</p>
                                                    {image.url ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (image.url) {
                                                                    setIdImagePreview({ url: image.url, label: `${image.label} of ${editingUser.name}'s student ID` });
                                                                }
                                                            }}
                                                            aria-label={`Enlarge ${image.label.toLowerCase()} of ${editingUser.name}'s student ID`}
                                                            className="group block w-full overflow-hidden rounded-lg border border-slate-200 bg-white p-1 transition hover:border-blue-400 hover:ring-2 hover:ring-blue-500/20 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                        >
                                                            <img src={image.url} alt={`${image.label} of ${editingUser.name}'s student ID`} className="h-24 w-full object-contain sm:h-28" />
                                                            <span className="block py-1 text-[11px] font-semibold text-slate-500 group-hover:text-blue-700">Click to enlarge</span>
                                                        </button>
                                                    ) : (
                                                        <div className="flex h-[134px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-2 text-center text-xs text-slate-400">
                                                            No image on file
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                    <div>
                                        <label htmlFor="editUserName" className="mb-2 block text-xs font-extrabold text-slate-700 uppercase tracking-wide">Name</label>
                                        <input id="editUserName" name="name" defaultValue={editingUser.name} required maxLength={255} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                                        {errors.name && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.name}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="editUserEmail" className="mb-2 block text-xs font-extrabold text-slate-700 uppercase tracking-wide">Email</label>
                                        <input id="editUserEmail" name="email" type="email" defaultValue={editingUser.email} required maxLength={255} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                                        {errors.email && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.email}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="editUserStudentId" className="mb-2 block text-xs font-extrabold text-slate-700 uppercase tracking-wide">Student ID</label>
                                        <input id="editUserStudentId" name="studentId" defaultValue={editingUser.studentId ?? ''} maxLength={255} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                                        {errors.studentId && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.studentId}</p>}
                                    </div>
                                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                        <div>
                                            <label htmlFor="editUserCourse" className="mb-2 block text-xs font-extrabold text-slate-700 uppercase tracking-wide">Course</label>
                                            <select id="editUserCourse" name="course" defaultValue={editingUser.course ?? ''} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10">
                                                <option value="">Select course</option>
                                                {editingUser.course && !['BEEd', 'BTLEd', 'BSEd', 'DipPE', 'BSIE', 'BSME', 'BSCE', 'BSEE', 'BSCpE', 'BSIT', 'BSMx', 'BIT-Comp', 'BIT-Draft', 'BIT-Elec', 'BIT-Electronics', 'BSHM', 'BSTM', 'BSBA'].includes(editingUser.course) && (
                                                    <option value={editingUser.course}>{editingUser.course}</option>
                                                )}
                                                <optgroup label="College of Education">
                                                    <option value="BEEd">Bachelor of Elementary Education (BEEd)</option>
                                                    <option value="BTLEd">Bachelor of Technology and Livelihood Education (BTLEd)</option>
                                                    <option value="BSEd">Bachelor of Secondary Education (BSEd)</option>
                                                    <option value="DipPE">Diploma in Professional Education</option>
                                                </optgroup>
                                                <optgroup label="College of Engineering">
                                                    <option value="BSIE">BS Industrial Engineering (BSIE)</option>
                                                    <option value="BSME">BS Mechanical Engineering (BSME)</option>
                                                    <option value="BSCE">BS Civil Engineering (BSCE)</option>
                                                    <option value="BSEE">BS Electrical Engineering (BSEE)</option>
                                                    <option value="BSCpE">BS Computer Engineering (BSCpE)</option>
                                                </optgroup>
                                                <optgroup label="College of Technology">
                                                    <option value="BSIT">BS Information Technology (BSIT)</option>
                                                    <option value="BSMx">BS Mechatronics (BSMx)</option>
                                                    <option value="BIT-Comp">BIT - Computer Technology</option>
                                                    <option value="BIT-Draft">BIT - Drafting Technology</option>
                                                    <option value="BIT-Elec">BIT - Electrical Technology</option>
                                                    <option value="BIT-Electronics">BIT - Electronics Technology</option>
                                                </optgroup>
                                                <optgroup label="College of Management and Entrepreneurship">
                                                    <option value="BSHM">BS Hospitality Management (BSHM)</option>
                                                    <option value="BSTM">BS Tourism Management (BSTM)</option>
                                                    <option value="BSBA">BS Business Administration (BSBA)</option>
                                                </optgroup>
                                            </select>
                                            {errors.course && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.course}</p>}
                                        </div>
                                        <div>
                                            <label htmlFor="editUserYearLevel" className="mb-2 block text-xs font-extrabold text-slate-700 uppercase tracking-wide">Year Level</label>
                                            <select id="editUserYearLevel" name="year_level" defaultValue={editingUser.year_level ?? ''} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10">
                                                <option value="">Select year level</option>
                                                {editingUser.year_level && !['1st Year', '2nd Year', '3rd Year', '4th Year'].includes(editingUser.year_level) && (
                                                    <option value={editingUser.year_level}>{editingUser.year_level}</option>
                                                )}
                                                <option value="1st Year">1st Year</option>
                                                <option value="2nd Year">2nd Year</option>
                                                <option value="3rd Year">3rd Year</option>
                                                <option value="4th Year">4th Year</option>
                                            </select>
                                            {errors.year_level && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.year_level}</p>}
                                        </div>
                                    </div>
                                    <div className="border-t border-slate-100 pt-5">
                                        <p className="mb-4 text-xs font-extrabold uppercase tracking-wide text-slate-700">Change password</p>
                                        <p className="mb-3 text-xs font-medium text-slate-500">Leave both fields blank to keep the current password.</p>
                                        <div className="space-y-4">
                                            <div>
                                                <label htmlFor="editUserPassword" className="mb-2 block text-xs font-extrabold text-slate-700 uppercase tracking-wide">New Password</label>
                                                <div className="relative">
                                                    <input id="editUserPassword" name="password" type={showEditPassword ? 'text' : 'password'} autoComplete="new-password" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                                                    <button type="button" onClick={() => setShowEditPassword(!showEditPassword)} aria-label={showEditPassword ? 'Hide new password' : 'Show new password'} title={showEditPassword ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800">
                                                        <i className={`fa-solid ${showEditPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                                                    </button>
                                                </div>
                                                {errors.password && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.password}</p>}
                                            </div>
                                            <div>
                                                <label htmlFor="editUserPasswordConfirmation" className="mb-2 block text-xs font-extrabold text-slate-700 uppercase tracking-wide">Confirm New Password</label>
                                                <div className="relative">
                                                    <input id="editUserPasswordConfirmation" name="password_confirmation" type={showEditPasswordConfirmation ? 'text' : 'password'} autoComplete="new-password" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium outline-none transition focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
                                                    <button type="button" onClick={() => setShowEditPasswordConfirmation(!showEditPasswordConfirmation)} aria-label={showEditPasswordConfirmation ? 'Hide password confirmation' : 'Show password confirmation'} title={showEditPasswordConfirmation ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800">
                                                        <i className={`fa-solid ${showEditPasswordConfirmation ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                                                    </button>
                                                </div>
                                                {errors.password_confirmation && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.password_confirmation}</p>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-slate-100">
                                        <button type="button" onClick={() => setEditingUser(null)} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors">Cancel</button>
                                        <button type="submit" disabled={processing} className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/30 hover:bg-blue-700 disabled:opacity-60 transition-all">{processing ? 'Saving...' : 'Save Changes'}</button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                </div>
            )}

            {idImagePreview && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
                    role="dialog"
                    aria-modal="true"
                    aria-label={idImagePreview.label}
                    onClick={() => setIdImagePreview(null)}
                >
                    <div className="relative flex max-h-[92vh] w-full max-w-6xl flex-col items-center rounded-2xl bg-slate-900 p-4 shadow-2xl sm:p-6" onClick={(event) => event.stopPropagation()}>
                        <div className="mb-4 flex w-full items-center justify-between gap-4">
                            <h3 className="text-sm font-bold text-white sm:text-base">{idImagePreview.label}</h3>
                            <button
                                type="button"
                                onClick={() => setIdImagePreview(null)}
                                aria-label="Close enlarged ID image"
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
                            >
                                <i className="fa-solid fa-times" aria-hidden="true"></i>
                            </button>
                        </div>
                        <img src={idImagePreview.url} alt={idImagePreview.label} className="max-h-[calc(92vh-5rem)] max-w-full rounded-lg object-contain" />
                    </div>
                </div>
            )}

            {/* DELETE USER MODAL */}
            {deletingUser && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setDeletingUser(null);
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="deleteUserTitle"
                >
                    <div className="mx-4 w-full max-w-sm rounded-3xl bg-white p-6 sm:p-8 shadow-2xl animate-scale-in text-center">
                        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 border border-red-100">
                            <i className="fa-solid fa-triangle-exclamation text-2xl text-red-500"></i>
                        </div>
                        <h3 id="deleteUserTitle" className="mb-2 text-xl font-extrabold text-slate-900">Delete Student</h3>
                        <p className="mb-8 text-sm font-medium text-slate-500 leading-relaxed">Are you sure you want to delete <strong className="text-slate-800">“{deletingUser.name}”</strong>? This action cannot be undone.</p>
                        <div className="flex gap-3">
                            <button type="button" onClick={() => setDeletingUser(null)} disabled={isDeletingUser} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors">Cancel</button>
                            <button
                                type="button"
                                disabled={isDeletingUser}
                                onClick={() => {
                                    setIsDeletingUser(true);
                                    router.delete(`/admin/users/${deletingUser.id}`, {
                                        onSuccess: () => setDeletingUser(null),
                                        onFinish: () => setIsDeletingUser(false),
                                    });
                                }}
                                className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-bold text-white shadow-lg shadow-red-500/30 transition-colors hover:bg-red-700 disabled:opacity-60"
                            >
                                {isDeletingUser ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* LOGOUT CONFIRMATION MODAL */}
            {isLogoutModalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setIsLogoutModalOpen(false);
                    }}
                >
                    <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 sm:p-8 animate-scale-in text-center relative overflow-hidden">
                        {/* Decorative top border using brand slate color */}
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
                            
                            {/* Link styled as button for Inertia POST request */}
                            <Link
                                href="/admin/logout"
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
        </>
    )
}