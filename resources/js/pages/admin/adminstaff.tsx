import { Form, Head, router } from '@inertiajs/react';
import { useState } from 'react';
import AccountLogoutButton from '../../components/AccountLogoutButton';
import AdminNotificationDropdown from './AdminNotificationDropdown';
import AdminSidebar, { useAdminSidebarOpen } from './AdminSidebar';

type User = {
    id: number;
    name: string;
    email: string;
    created_at: string | null;
    department?: string | null;
};

type ManagedAccount = User & {
    type: 'admin' | 'staff';
};

type PasswordRequest = {
    id: number;
    staff_name: string;
    staff_email: string;
    department: string | null;
    requested_at: string | null;
};

const formatDate = (date: string | null) =>
    date
        ? new Date(date).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
          })
        : '—';

export default function AdminStaff({
    adminUsers = [],
    staffUsers = [],
    currentAdminId,
    departments,
    passwordRequests = [],
    activeTab: initialTab = 'accounts',
}: {
    adminUsers: User[];
    staffUsers: User[];
    currentAdminId: number;
    departments: string[];
    passwordRequests?: PasswordRequest[];
    activeTab?: 'accounts' | 'password-requests';
}) {
    const [adminSearch, setAdminSearch] = useState('');
    const [staffSearch, setStaffSearch] = useState('');
    const [activeTab, setActiveTab] = useState(initialTab);
    const [isAddAdminOpen, setIsAddAdminOpen] = useState(false);
    const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);

    // Edit / delete state (mirrors the students page)
    const [editingUser, setEditingUser] = useState<ManagedAccount | null>(null);
    const [deletingUser, setDeletingUser] = useState<ManagedAccount | null>(
        null,
    );
    const [isDeletingUser, setIsDeletingUser] = useState(false);
    const [showEditPassword, setShowEditPassword] = useState(false);
    const [showEditPasswordConfirmation, setShowEditPasswordConfirmation] =
        useState(false);
    const [showAddStaffPassword, setShowAddStaffPassword] = useState(false);
    const [
        showAddStaffPasswordConfirmation,
        setShowAddStaffPasswordConfirmation,
    ] = useState(false);

    // Sidebar state
    const [isSidebarOpen, setIsSidebarOpen] = useAdminSidebarOpen();
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

    const normalizedAdminSearch = adminSearch.trim().toLowerCase();
    const filteredAdminUsers = adminUsers.filter((admin) =>
        [admin.name, admin.email].some((value) =>
            value.toLowerCase().includes(normalizedAdminSearch),
        ),
    );
    const normalizedStaffSearch = staffSearch.trim().toLowerCase();
    const filteredStaffUsers = staffUsers.filter((staff) =>
        [staff.name, staff.email, staff.department].some(
            (value) =>
                value?.toLowerCase().includes(normalizedStaffSearch) ?? false,
        ),
    );

    return (
        <>
            <Head title="Manage Staff | Cotify Admin" />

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

            <div className="relative flex h-screen overflow-hidden bg-slate-50 font-sans text-slate-800 antialiased">
                {/* MOVING SHAPES BACKGROUND */}
                <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
                    <div className="shape-move-1 absolute top-[5%] left-[5%] h-[30rem] w-[30rem] rounded-full bg-blue-500/5 blur-3xl"></div>
                    <div className="shape-move-2 absolute right-[5%] bottom-[5%] h-[35rem] w-[35rem] rounded-full bg-indigo-500/5 blur-3xl"></div>
                    <div className="shape-move-1 absolute top-[15%] right-[15%] h-[25rem] w-[25rem] rounded-full border-[2px] border-blue-500/10"></div>
                    <div className="shape-move-2 absolute bottom-[20%] left-[10%] h-32 w-32 rounded-full border-[3px] border-indigo-500/10"></div>
                    <div className="shape-move-3 absolute top-[60%] right-[30%] h-20 w-20 rounded-full border-[2px] border-blue-500/15"></div>
                    <div className="clip-hexagon shape-move-2 absolute top-[20%] left-[30%] h-40 w-40 bg-blue-500/5"></div>
                    <div className="clip-hexagon shape-move-1 absolute right-[20%] bottom-[15%] h-56 w-56 border-[3px] border-indigo-500/10 bg-transparent">
                        <div className="clip-hexagon h-full w-full scale-[0.95] bg-blue-500/5"></div>
                    </div>
                    <div className="clip-octagon shape-move-3 absolute top-[45%] left-[15%] h-32 w-32 bg-indigo-500/5"></div>
                </div>

                <AdminSidebar
                    activePage="staff"
                    isOpen={isSidebarOpen}
                    onClose={() => setIsSidebarOpen(false)}
                    onLogout={() => setIsLogoutModalOpen(true)}
                />

                {/* MAIN CONTENT */}
                <div className="relative z-10 flex w-full min-w-0 flex-1 flex-col overflow-hidden bg-transparent">
                    <header className="z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/50 bg-transparent px-4 sm:h-20 sm:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                            <button
                                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                                aria-label="Toggle sidebar"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 md:hidden"
                            >
                                <i className="fa-solid fa-bars"></i>
                            </button>
                            <h2 className="truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                                Manage Staff
                            </h2>
                        </div>

                        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                            <div className="group relative hidden w-64 md:block">
                                <i className="fa-solid fa-magnifying-glass group-focus-within:text-ctu-lightblue absolute top-1/2 left-4 -translate-y-1/2 text-sm text-slate-400 transition-colors"></i>
                                <input
                                    type="text"
                                    placeholder="Search..."
                                    className="focus:border-ctu-lightblue w-full rounded-xl border border-slate-200 bg-white py-2 pr-4 pl-11 text-sm font-medium text-slate-800 placeholder-slate-400 shadow-sm transition-all outline-none focus:ring-4 focus:ring-blue-500/10"
                                />
                            </div>

                            <AdminNotificationDropdown />
                        </div>
                    </header>

                    <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                        <div className="animate-fade-up mx-auto max-w-[1200px] space-y-8">
                            <div>
                                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                                    Staff & Administrator Accounts
                                </h1>
                                <p className="mt-1 text-sm font-medium text-slate-500">
                                    Manage access for university staff and
                                    administrators.
                                </p>
                            </div>

                            <div
                                className="flex gap-2 border-b border-slate-200"
                                role="tablist"
                                aria-label="Staff account management"
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'accounts'}
                                    onClick={() => setActiveTab('accounts')}
                                    className={`border-b-2 px-4 py-3 text-sm font-bold transition-colors ${activeTab === 'accounts' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                                >
                                    Accounts
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={
                                        activeTab === 'password-requests'
                                    }
                                    onClick={() =>
                                        setActiveTab('password-requests')
                                    }
                                    className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${activeTab === 'password-requests' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                                >
                                    Password Requests
                                    {passwordRequests.length > 0 && (
                                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">
                                            {passwordRequests.length}
                                        </span>
                                    )}
                                </button>
                            </div>

                            {activeTab === 'accounts' ? (
                                <>
                                    {/* ADMINISTRATORS TABLE */}
                                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                        <div className="flex flex-col gap-4 border-b border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                            <div className="flex flex-col gap-3 sm:flex-1 sm:flex-row sm:items-center sm:justify-between">
                                                <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                                                    <i className="fa-solid fa-shield-halved text-purple-600"></i>{' '}
                                                    Administrators{' '}
                                                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-sm font-bold text-slate-500">
                                                        (
                                                        {
                                                            filteredAdminUsers.length
                                                        }
                                                        {normalizedAdminSearch
                                                            ? ` of ${adminUsers.length}`
                                                            : ''}
                                                        )
                                                    </span>
                                                </h3>
                                                <label className="relative block w-full sm:w-64">
                                                    <span className="sr-only">
                                                        Search admin users
                                                    </span>
                                                    <i className="fa-solid fa-magnifying-glass absolute top-1/2 left-4 -translate-y-1/2 text-sm text-slate-400"></i>
                                                    <input
                                                        type="search"
                                                        value={adminSearch}
                                                        onChange={(event) =>
                                                            setAdminSearch(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        placeholder="Search admins..."
                                                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-4 pl-10 text-sm font-medium transition outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                                                    />
                                                </label>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setIsAddAdminOpen(true)
                                                }
                                                className="bg-ctu-dark flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-slate-800 focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 focus:outline-none"
                                            >
                                                <i className="fa-solid fa-plus"></i>{' '}
                                                Add Admin
                                            </button>
                                        </div>

                                        <div className="mobile-scroll-x overflow-x-auto">
                                            <table className="w-full min-w-[820px] border-collapse text-left">
                                                <thead>
                                                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                                                        <th className="px-6 py-5">
                                                            Name
                                                        </th>
                                                        <th className="px-6 py-5">
                                                            Email
                                                        </th>
                                                        <th className="px-6 py-5">
                                                            Joined
                                                        </th>
                                                        <th className="px-6 py-5 text-right">
                                                            Actions
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {filteredAdminUsers.length ===
                                                    0 ? (
                                                        <tr>
                                                            <td
                                                                colSpan={4}
                                                                className="px-6 py-16 text-center text-sm font-medium text-slate-500"
                                                            >
                                                                No
                                                                administrators
                                                                found.
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        filteredAdminUsers.map(
                                                            (account) => (
                                                                <tr
                                                                    key={
                                                                        account.id
                                                                    }
                                                                    className="group text-sm text-slate-700 transition-colors hover:bg-slate-50"
                                                                >
                                                                    <td className="px-6 py-4">
                                                                        <div className="flex items-center gap-4">
                                                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-sm font-bold text-white shadow-sm">
                                                                                {account.name.charAt(
                                                                                    0,
                                                                                )}
                                                                            </div>
                                                                            <div>
                                                                                <p className="font-bold text-slate-900">
                                                                                    {
                                                                                        account.name
                                                                                    }
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-6 py-4 font-medium text-slate-600">
                                                                        {
                                                                            account.email
                                                                        }
                                                                    </td>
                                                                    <td className="px-6 py-4 font-medium text-slate-500">
                                                                        {formatDate(
                                                                            account.created_at,
                                                                        )}
                                                                    </td>
                                                                    <td className="px-6 py-4 text-right">
                                                                        <div className="flex justify-end gap-2">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    setShowEditPassword(
                                                                                        false,
                                                                                    );
                                                                                    setShowEditPasswordConfirmation(
                                                                                        false,
                                                                                    );
                                                                                    setEditingUser(
                                                                                        {
                                                                                            ...account,
                                                                                            type: 'admin',
                                                                                        },
                                                                                    );
                                                                                }}
                                                                                aria-label={`Edit ${account.name}`}
                                                                                className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shadow-sm transition-all hover:bg-blue-600 hover:text-white"
                                                                                title="Edit"
                                                                            >
                                                                                <i className="fa-solid fa-pen text-xs"></i>
                                                                            </button>
                                                                            {account.id !==
                                                                                currentAdminId && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() =>
                                                                                        setDeletingUser(
                                                                                            {
                                                                                                ...account,
                                                                                                type: 'admin',
                                                                                            },
                                                                                        )
                                                                                    }
                                                                                    aria-label={`Delete ${account.name}`}
                                                                                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 shadow-sm transition-all hover:bg-red-600 hover:text-white"
                                                                                    title="Delete"
                                                                                >
                                                                                    <i className="fa-solid fa-trash text-xs"></i>
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            ),
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>

                                    {/* STAFF TABLE */}
                                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                        <div className="flex flex-col gap-4 border-b border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                            <div className="flex flex-col gap-3 sm:flex-1 sm:flex-row sm:items-center sm:justify-between">
                                                <h3 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                                                    <i className="fa-solid fa-user-tie text-blue-600"></i>{' '}
                                                    Staff Users{' '}
                                                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-sm font-bold text-slate-500">
                                                        (
                                                        {
                                                            filteredStaffUsers.length
                                                        }
                                                        {normalizedStaffSearch
                                                            ? ` of ${staffUsers.length}`
                                                            : ''}
                                                        )
                                                    </span>
                                                </h3>
                                                <label className="relative block w-full sm:w-64">
                                                    <span className="sr-only">
                                                        Search staff users
                                                    </span>
                                                    <i className="fa-solid fa-magnifying-glass absolute top-1/2 left-4 -translate-y-1/2 text-sm text-slate-400"></i>
                                                    <input
                                                        type="search"
                                                        value={staffSearch}
                                                        onChange={(event) =>
                                                            setStaffSearch(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        placeholder="Search staff..."
                                                        className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-4 pl-10 text-sm font-medium transition outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                                    />
                                                </label>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowAddStaffPassword(
                                                        false,
                                                    );
                                                    setShowAddStaffPasswordConfirmation(
                                                        false,
                                                    );
                                                    setIsAddStaffOpen(true);
                                                }}
                                                className="bg-ctu-dark flex shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-bold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-slate-800 focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 focus:outline-none"
                                            >
                                                <i className="fa-solid fa-plus"></i>{' '}
                                                Add Staff
                                            </button>
                                        </div>

                                        <div className="mobile-scroll-x overflow-x-auto">
                                            <table className="w-full min-w-[960px] border-collapse text-left">
                                                <thead>
                                                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
                                                        <th className="px-6 py-5">
                                                            Name
                                                        </th>
                                                        <th className="px-6 py-5">
                                                            Email
                                                        </th>
                                                        <th className="px-6 py-5">
                                                            Department
                                                        </th>
                                                        <th className="px-6 py-5">
                                                            Joined
                                                        </th>
                                                        <th className="px-6 py-5 text-right">
                                                            Actions
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {filteredStaffUsers.length ===
                                                    0 ? (
                                                        <tr>
                                                            <td
                                                                colSpan={5}
                                                                className="px-6 py-16 text-center text-sm font-medium text-slate-500"
                                                            >
                                                                No staff users
                                                                found.
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        filteredStaffUsers.map(
                                                            (account) => (
                                                                <tr
                                                                    key={
                                                                        account.id
                                                                    }
                                                                    className="group text-sm text-slate-700 transition-colors hover:bg-slate-50"
                                                                >
                                                                    <td className="px-6 py-4">
                                                                        <div className="flex items-center gap-4">
                                                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 text-sm font-bold text-white shadow-sm">
                                                                                {account.name.charAt(
                                                                                    0,
                                                                                )}
                                                                            </div>
                                                                            <p className="font-bold text-slate-900">
                                                                                {
                                                                                    account.name
                                                                                }
                                                                            </p>
                                                                        </div>
                                                                    </td>
                                                                    <td className="px-6 py-4 font-medium text-slate-600">
                                                                        {
                                                                            account.email
                                                                        }
                                                                    </td>
                                                                    <td className="px-6 py-4 font-medium text-slate-600">
                                                                        {account.department ? (
                                                                            <span className="inline-flex rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                                                                                {
                                                                                    account.department
                                                                                }
                                                                            </span>
                                                                        ) : (
                                                                            <span className="text-slate-400">
                                                                                Unassigned
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                    <td className="px-6 py-4 font-medium text-slate-500">
                                                                        {formatDate(
                                                                            account.created_at,
                                                                        )}
                                                                    </td>
                                                                    <td className="px-6 py-4 text-right">
                                                                        <div className="flex justify-end gap-2">
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => {
                                                                                    setShowEditPassword(
                                                                                        false,
                                                                                    );
                                                                                    setShowEditPasswordConfirmation(
                                                                                        false,
                                                                                    );
                                                                                    setEditingUser(
                                                                                        {
                                                                                            ...account,
                                                                                            type: 'staff',
                                                                                        },
                                                                                    );
                                                                                }}
                                                                                aria-label={`Edit ${account.name}`}
                                                                                className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shadow-sm transition-all hover:bg-blue-600 hover:text-white"
                                                                                title="Edit"
                                                                            >
                                                                                <i className="fa-solid fa-pen text-xs"></i>
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    setDeletingUser(
                                                                                        {
                                                                                            ...account,
                                                                                            type: 'staff',
                                                                                        },
                                                                                    )
                                                                                }
                                                                                aria-label={`Delete ${account.name}`}
                                                                                className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600 shadow-sm transition-all hover:bg-red-600 hover:text-white"
                                                                                title="Delete"
                                                                            >
                                                                                <i className="fa-solid fa-trash text-xs"></i>
                                                                            </button>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            ),
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                </>
                            ) : (
                                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                                    <div className="border-b border-slate-200 px-4 py-4 sm:px-6">
                                        <h3 className="text-lg font-extrabold text-slate-900">
                                            Pending Password Requests
                                        </h3>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Review staff requests. Approval
                                            sends a one-time password-change
                                            link that expires after one hour.
                                        </p>
                                    </div>
                                    {passwordRequests.length === 0 ? (
                                        <p className="px-6 py-12 text-center text-sm font-medium text-slate-500">
                                            There are no pending password
                                            requests.
                                        </p>
                                    ) : (
                                        <div className="divide-y divide-slate-100">
                                            {passwordRequests.map(
                                                (passwordRequest) => (
                                                    <div
                                                        key={passwordRequest.id}
                                                        className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                                                    >
                                                        <div>
                                                            <p className="font-bold text-slate-900">
                                                                {
                                                                    passwordRequest.staff_name
                                                                }
                                                            </p>
                                                            <p className="mt-0.5 text-sm text-slate-600">
                                                                {
                                                                    passwordRequest.staff_email
                                                                }
                                                            </p>
                                                            <p className="mt-1 text-xs font-medium text-slate-500">
                                                                {passwordRequest.department ??
                                                                    'Unassigned'}{' '}
                                                                · Requested{' '}
                                                                {formatDate(
                                                                    passwordRequest.requested_at,
                                                                )}
                                                            </p>
                                                        </div>
                                                        <Form
                                                            method="post"
                                                            action={`/admin/staff/password-requests/${passwordRequest.id}/approve`}
                                                            className="shrink-0"
                                                        >
                                                            {({
                                                                processing,
                                                            }) => (
                                                                <button
                                                                    type="submit"
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                                                >
                                                                    {processing
                                                                        ? 'Approving...'
                                                                        : 'Approve request'}
                                                                </button>
                                                            )}
                                                        </Form>
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    )}
                                </section>
                            )}
                        </div>
                    </main>
                </div>
            </div>

            {/* EDIT USER MODAL */}
            {editingUser && (
                <div
                    className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setEditingUser(null);
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="editUserTitle"
                >
                    <div className="animate-scale-in max-h-[95vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
                        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
                            <h3
                                id="editUserTitle"
                                className="flex items-center gap-2 text-xl font-extrabold text-slate-900"
                            >
                                <i className="fa-solid fa-user-pen text-blue-600"></i>{' '}
                                Edit User
                            </h3>
                            <button
                                type="button"
                                onClick={() => setEditingUser(null)}
                                aria-label="Close form"
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
                            >
                                <i className="fa-solid fa-times"></i>
                            </button>
                        </div>
                        <Form
                            key={`${editingUser.type}-${editingUser.id}`}
                            method="put"
                            action={`/admin/${editingUser.type === 'admin' ? 'admins' : 'staff'}/${editingUser.id}`}
                            onSuccess={() => setEditingUser(null)}
                            className="space-y-5"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label
                                            htmlFor="editUserName"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Name
                                        </label>
                                        <input
                                            id="editUserName"
                                            name="name"
                                            defaultValue={editingUser.name}
                                            required
                                            maxLength={255}
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                        />
                                        {errors.name && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="editUserEmail"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Email
                                        </label>
                                        <input
                                            id="editUserEmail"
                                            name="email"
                                            type="email"
                                            defaultValue={editingUser.email}
                                            required
                                            maxLength={255}
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                        />
                                        {errors.email && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.email}
                                            </p>
                                        )}
                                    </div>
                                    <div className="border-t border-slate-100 pt-5">
                                        <p className="mb-4 text-xs font-extrabold tracking-wide text-slate-700 uppercase">
                                            Change password
                                        </p>
                                        <p className="mb-3 text-xs font-medium text-slate-500">
                                            Leave both fields blank to keep the
                                            current password.
                                        </p>
                                        <div className="space-y-4">
                                            <div>
                                                <label
                                                    htmlFor="editUserPassword"
                                                    className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                                >
                                                    New Password
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        id="editUserPassword"
                                                        name="password"
                                                        type={
                                                            editingUser.type ===
                                                                'staff' &&
                                                            showEditPassword
                                                                ? 'text'
                                                                : 'password'
                                                        }
                                                        autoComplete="new-password"
                                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                                    />
                                                    {editingUser.type ===
                                                        'staff' && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setShowEditPassword(
                                                                    !showEditPassword,
                                                                )
                                                            }
                                                            aria-label={
                                                                showEditPassword
                                                                    ? 'Hide new password'
                                                                    : 'Show new password'
                                                            }
                                                            title={
                                                                showEditPassword
                                                                    ? 'Hide password'
                                                                    : 'Show password'
                                                            }
                                                            className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800"
                                                        >
                                                            <i
                                                                className={`fa-solid ${showEditPassword ? 'fa-eye-slash' : 'fa-eye'}`}
                                                            ></i>
                                                        </button>
                                                    )}
                                                </div>
                                                {errors.password && (
                                                    <p className="mt-1.5 text-xs font-bold text-red-600">
                                                        {errors.password}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label
                                                    htmlFor="editUserPasswordConfirmation"
                                                    className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                                >
                                                    Confirm New Password
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        id="editUserPasswordConfirmation"
                                                        name="password_confirmation"
                                                        type={
                                                            editingUser.type ===
                                                                'staff' &&
                                                            showEditPasswordConfirmation
                                                                ? 'text'
                                                                : 'password'
                                                        }
                                                        autoComplete="new-password"
                                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                                    />
                                                    {editingUser.type ===
                                                        'staff' && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setShowEditPasswordConfirmation(
                                                                    !showEditPasswordConfirmation,
                                                                )
                                                            }
                                                            aria-label={
                                                                showEditPasswordConfirmation
                                                                    ? 'Hide password confirmation'
                                                                    : 'Show password confirmation'
                                                            }
                                                            title={
                                                                showEditPasswordConfirmation
                                                                    ? 'Hide password'
                                                                    : 'Show password'
                                                            }
                                                            className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800"
                                                        >
                                                            <i
                                                                className={`fa-solid ${showEditPasswordConfirmation ? 'fa-eye-slash' : 'fa-eye'}`}
                                                            ></i>
                                                        </button>
                                                    )}
                                                </div>
                                                {errors.password_confirmation && (
                                                    <p className="mt-1.5 text-xs font-bold text-red-600">
                                                        {
                                                            errors.password_confirmation
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row">
                                        <button
                                            type="button"
                                            onClick={() => setEditingUser(null)}
                                            className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/30 transition-all hover:bg-blue-700 disabled:opacity-60"
                                        >
                                            {processing
                                                ? 'Saving...'
                                                : 'Save Changes'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                </div>
            )}

            {/* DELETE USER MODAL */}
            {deletingUser && (
                <div
                    className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setDeletingUser(null);
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="deleteUserTitle"
                >
                    <div className="animate-scale-in mx-4 w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl sm:p-8">
                        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-red-100 bg-red-50">
                            <i className="fa-solid fa-triangle-exclamation text-2xl text-red-500"></i>
                        </div>
                        <h3
                            id="deleteUserTitle"
                            className="mb-2 text-xl font-extrabold text-slate-900"
                        >
                            Delete User
                        </h3>
                        <p className="mb-8 text-sm leading-relaxed font-medium text-slate-500">
                            Are you sure you want to delete{' '}
                            <strong className="text-slate-800">
                                "{deletingUser.name}"
                            </strong>
                            ? This action cannot be undone.
                        </p>
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => setDeletingUser(null)}
                                disabled={isDeletingUser}
                                className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isDeletingUser}
                                onClick={() => {
                                    setIsDeletingUser(true);
                                    router.delete(
                                        `/admin/${deletingUser.type === 'admin' ? 'admins' : 'staff'}/${deletingUser.id}`,
                                        {
                                            onSuccess: () =>
                                                setDeletingUser(null),
                                            onFinish: () =>
                                                setIsDeletingUser(false),
                                        },
                                    );
                                }}
                                className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-bold text-white shadow-lg shadow-red-500/30 transition-colors hover:bg-red-700 disabled:opacity-60"
                            >
                                {isDeletingUser ? 'Deleting...' : 'Delete'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ADD ADMIN MODAL */}
            {isAddAdminOpen && (
                <div
                    className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setIsAddAdminOpen(false);
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="addAdminTitle"
                >
                    <div className="animate-scale-in max-h-[95vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
                        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
                            <h3
                                id="addAdminTitle"
                                className="flex items-center gap-2 text-xl font-extrabold text-slate-900"
                            >
                                <i className="fa-solid fa-user-shield text-purple-600"></i>{' '}
                                Add New Admin
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsAddAdminOpen(false)}
                                aria-label="Close form"
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
                            >
                                <i className="fa-solid fa-times"></i>
                            </button>
                        </div>
                        <Form
                            method="post"
                            action="/admin/users/admins"
                            onSuccess={() => setIsAddAdminOpen(false)}
                            className="space-y-5"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label
                                            htmlFor="adminName"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Name
                                        </label>
                                        <input
                                            id="adminName"
                                            name="name"
                                            required
                                            maxLength={255}
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-500/10"
                                        />
                                        {errors.name && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="adminEmail"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Email
                                        </label>
                                        <input
                                            id="adminEmail"
                                            name="email"
                                            type="email"
                                            required
                                            maxLength={255}
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-500/10"
                                        />
                                        {errors.email && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.email}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="adminPassword"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Password
                                        </label>
                                        <input
                                            id="adminPassword"
                                            name="password"
                                            type="password"
                                            required
                                            autoComplete="new-password"
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-500/10"
                                        />
                                        {errors.password && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.password}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="adminPasswordConfirmation"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Confirm Password
                                        </label>
                                        <input
                                            id="adminPasswordConfirmation"
                                            name="password_confirmation"
                                            type="password"
                                            required
                                            autoComplete="new-password"
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-purple-500 focus:bg-white focus:ring-4 focus:ring-purple-500/10"
                                        />
                                        {errors.password_confirmation && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.password_confirmation}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setIsAddAdminOpen(false)
                                            }
                                            className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="flex-1 rounded-xl bg-purple-600 py-3 text-sm font-bold text-white shadow-lg shadow-purple-500/30 transition-all hover:bg-purple-700 disabled:opacity-60"
                                        >
                                            {processing
                                                ? 'Creating...'
                                                : 'Create Admin'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                </div>
            )}

            {/* ADD STAFF MODAL */}
            {isAddStaffOpen && (
                <div
                    className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setIsAddStaffOpen(false);
                    }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="addStaffTitle"
                >
                    <div className="animate-scale-in max-h-[95vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
                        <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
                            <h3
                                id="addStaffTitle"
                                className="flex items-center gap-2 text-xl font-extrabold text-slate-900"
                            >
                                <i className="fa-solid fa-user-tie text-blue-600"></i>{' '}
                                Add Staff User
                            </h3>
                            <button
                                type="button"
                                onClick={() => setIsAddStaffOpen(false)}
                                aria-label="Close form"
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 hover:text-slate-800"
                            >
                                <i className="fa-solid fa-times"></i>
                            </button>
                        </div>
                        <Form
                            method="post"
                            action="/admin/users/staff"
                            onSuccess={() => {
                                setIsAddStaffOpen(false);
                                setShowAddStaffPassword(false);
                                setShowAddStaffPasswordConfirmation(false);
                            }}
                            className="space-y-5"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label
                                            htmlFor="staffName"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Name
                                        </label>
                                        <input
                                            id="staffName"
                                            name="name"
                                            required
                                            maxLength={255}
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                        />
                                        {errors.name && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.name}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="staffEmail"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Email
                                        </label>
                                        <input
                                            id="staffEmail"
                                            name="email"
                                            type="email"
                                            required
                                            maxLength={255}
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                        />
                                        {errors.email && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.email}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="staffDepartment"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Department
                                        </label>
                                        <select
                                            id="staffDepartment"
                                            name="department"
                                            required
                                            defaultValue=""
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                        >
                                            <option value="" disabled>
                                                Select a department
                                            </option>
                                            {departments.map((department) => (
                                                <option
                                                    key={department}
                                                    value={department}
                                                >
                                                    {department}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.department && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.department}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="staffPassword"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="staffPassword"
                                                name="password"
                                                type={
                                                    showAddStaffPassword
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                required
                                                autoComplete="new-password"
                                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowAddStaffPassword(
                                                        !showAddStaffPassword,
                                                    )
                                                }
                                                aria-label={
                                                    showAddStaffPassword
                                                        ? 'Hide password'
                                                        : 'Show password'
                                                }
                                                title={
                                                    showAddStaffPassword
                                                        ? 'Hide password'
                                                        : 'Show password'
                                                }
                                                className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800"
                                            >
                                                <i
                                                    className={`fa-solid ${showAddStaffPassword ? 'fa-eye-slash' : 'fa-eye'}`}
                                                ></i>
                                            </button>
                                        </div>
                                        {errors.password && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.password}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="staffPasswordConfirmation"
                                            className="mb-2 block text-xs font-extrabold tracking-wide text-slate-700 uppercase"
                                        >
                                            Confirm Password
                                        </label>
                                        <div className="relative">
                                            <input
                                                id="staffPasswordConfirmation"
                                                name="password_confirmation"
                                                type={
                                                    showAddStaffPasswordConfirmation
                                                        ? 'text'
                                                        : 'password'
                                                }
                                                required
                                                autoComplete="new-password"
                                                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm font-medium transition outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                                            />
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setShowAddStaffPasswordConfirmation(
                                                        !showAddStaffPasswordConfirmation,
                                                    )
                                                }
                                                aria-label={
                                                    showAddStaffPasswordConfirmation
                                                        ? 'Hide password confirmation'
                                                        : 'Show password confirmation'
                                                }
                                                title={
                                                    showAddStaffPasswordConfirmation
                                                        ? 'Hide password'
                                                        : 'Show password'
                                                }
                                                className="absolute inset-y-0 right-0 flex items-center px-4 text-slate-500 hover:text-slate-800"
                                            >
                                                <i
                                                    className={`fa-solid ${showAddStaffPasswordConfirmation ? 'fa-eye-slash' : 'fa-eye'}`}
                                                ></i>
                                            </button>
                                        </div>
                                        {errors.password_confirmation && (
                                            <p className="mt-1.5 text-xs font-bold text-red-600">
                                                {errors.password_confirmation}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setIsAddStaffOpen(false)
                                            }
                                            className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/30 transition-all hover:bg-blue-700 disabled:opacity-60"
                                        >
                                            {processing
                                                ? 'Adding...'
                                                : 'Add Staff'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                </div>
            )}

            {/* LOGOUT CONFIRMATION MODAL */}
            {isLogoutModalOpen && (
                <div
                    className="animate-fade-in fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) setIsLogoutModalOpen(false);
                    }}
                >
                    <div className="animate-scale-in relative w-full max-w-sm overflow-hidden rounded-3xl bg-white p-6 text-center shadow-2xl sm:p-8">
                        <div className="absolute top-0 left-0 h-2 w-full bg-slate-800"></div>

                        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-slate-200 bg-slate-100">
                            <i className="fa-solid fa-arrow-right-from-bracket text-2xl text-slate-700"></i>
                        </div>

                        <h3 className="mb-2 text-2xl font-extrabold text-slate-900">
                            Log Out?
                        </h3>
                        <p className="mb-8 text-sm leading-relaxed font-medium text-slate-500">
                            Are you sure you want to log out of Cotify? You will
                            need to sign in again to access your portal.
                        </p>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setIsLogoutModalOpen(false)}
                                className="flex-1 rounded-xl border border-slate-200 py-3 font-bold text-slate-700 transition-colors hover:bg-slate-50"
                            >
                                Cancel
                            </button>

                            <AccountLogoutButton
                                endpoint="/admin/logout"
                                className="flex-1 rounded-xl bg-slate-800 py-3 font-bold text-white shadow-lg shadow-slate-900/20 transition-all hover:bg-slate-900"
                            >
                                Log Out
                            </AccountLogoutButton>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
