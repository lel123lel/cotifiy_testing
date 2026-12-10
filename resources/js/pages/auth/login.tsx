import { Form, Head, Link, usePage } from '@inertiajs/react';
import { useState, useEffect } from 'react';

export default function Landing() {
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [isLoaded, setIsLoaded] = useState(false);
    const { flash } = usePage<{ flash: { status?: string } }>().props;

    useEffect(() => {
        setIsLoaded(true);
    }, []);

    return (
        <>
            <Head title="Welcome to Cotify | Your Campus Portal" />
            
            <style>{`
                @keyframes slowZoom {
                    0% { transform: scale(1); }
                    100% { transform: scale(1.1); }
                }
                
                @keyframes move-around-1 {
                    0% { transform: translate(0, 0) rotate(0deg); }
                    25% { transform: translate(-15vw, 10vh) rotate(15deg); }
                    50% { transform: translate(-5vw, 25vh) rotate(-10deg); }
                    75% { transform: translate(10vw, 15vh) rotate(5deg); }
                    100% { transform: translate(0, 0) rotate(0deg); }
                }
                
                @keyframes move-around-2 {
                    0% { transform: translate(0, 0) rotate(0deg); }
                    25% { transform: translate(10vw, -15vh) rotate(-20deg); }
                    50% { transform: translate(-20vw, -10vh) rotate(10deg); }
                    75% { transform: translate(-10vw, 15vh) rotate(-5deg); }
                    100% { transform: translate(0, 0) rotate(0deg); }
                }
                
                @keyframes move-around-3 {
                    0% { transform: translate(0, 0) rotate(0deg) scale(1); }
                    33% { transform: translate(15vw, -20vh) rotate(45deg) scale(1.2); }
                    66% { transform: translate(-15vw, 10vh) rotate(90deg) scale(0.8); }
                    100% { transform: translate(0, 0) rotate(0deg) scale(1); }
                }

                @keyframes spin-slow {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                
                .animate-slow-zoom {
                    animation: slowZoom 20s ease-in-out infinite alternate;
                }
                
                .shape-move-1 { animation: move-around-1 25s ease-in-out infinite; }
                .shape-move-2 { animation: move-around-2 30s ease-in-out infinite; }
                .shape-move-3 { animation: move-around-3 35s ease-in-out infinite; }
                
                .shape-spin { animation: spin-slow 40s linear infinite; }

                .clip-hexagon {
                    clip-path: polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%);
                }
                .clip-octagon {
                    clip-path: polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%);
                }

                .shape-fill-blue { background-color: rgba(37, 99, 235, 0.08); }
                .shape-border-blue { border-color: rgba(37, 99, 235, 0.25); }
                .shape-line-blue { background-image: linear-gradient(to bottom, rgba(37, 99, 235, 0.3), transparent); }
                .shape-line-blue-horizontal { background-image: linear-gradient(to right, transparent, rgba(37, 99, 235, 0.3), transparent); }
            `}</style>

            <div className="font-sans text-slate-800 bg-[#F1F1F1] antialiased min-h-screen flex relative overflow-hidden">
                
                {/* FULL SCREEN GEOMETRIC SHAPES */}
                <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                    <div className="absolute top-[10%] left-[10%] w-[30rem] h-[30rem] bg-blue-600/10 rounded-full blur-3xl shape-move-1"></div>
                    <div className="absolute bottom-[10%] right-[10%] w-[35rem] h-[35rem] bg-blue-600/10 rounded-full blur-3xl shape-move-2"></div>
                    <div className="absolute top-[15%] right-[15%] w-[25rem] h-[25rem] border-[3px] shape-border-blue rounded-full shape-move-1"></div>
                    <div className="absolute bottom-[20%] left-[10%] w-32 h-32 border-[4px] shape-border-blue rounded-full shape-move-2"></div>
                    <div className="absolute top-[60%] right-[30%] w-20 h-20 border-[2px] shape-border-blue rounded-full shape-move-3"></div>
                    <div className="absolute top-[20%] left-[30%] w-40 h-40 shape-fill-blue clip-hexagon shape-move-2"></div>
                    <div className="absolute bottom-[15%] right-[20%] w-56 h-56 border-[4px] shape-border-blue clip-hexagon shape-move-1 bg-transparent">
                        <div className="w-full h-full shape-fill-blue clip-hexagon scale-[0.95]"></div>
                    </div>
                    <div className="absolute top-[45%] left-[15%] w-32 h-32 shape-fill-blue clip-octagon shape-move-3"></div>
                    <div className="absolute bottom-[35%] right-[35%] w-48 h-48 border-[4px] shape-border-blue clip-octagon shape-move-1 bg-transparent">
                         <div className="w-full h-full shape-fill-blue clip-octagon scale-[0.95]"></div>
                    </div>
                    <div className="absolute top-[70%] right-[10%] w-28 h-28 border-[3px] shape-border-blue rotate-45 shape-move-2"></div>
                    <div className="absolute bottom-[10%] left-[40%] w-16 h-16 shape-fill-blue rotate-12 shape-move-3"></div>
                    <div className="absolute top-[10%] right-[40%] w-0 h-0 border-l-[40px] border-l-transparent border-r-[40px] border-r-transparent border-b-[60px] border-b-blue-600/15 shape-move-2"></div>
                    <div className="absolute bottom-[40%] left-[5%] w-0 h-0 border-l-[30px] border-l-transparent border-r-[30px] border-r-transparent border-t-[50px] border-t-blue-600/15 shape-move-1"></div>
                    <div className="absolute top-[30%] right-[5%] w-3 h-48 shape-line-blue rounded-full shape-move-1"></div>
                    <div className="absolute bottom-[20%] left-[25%] w-48 h-3 shape-line-blue-horizontal rounded-full shape-move-3"></div>
                    <div className="absolute top-[5%] right-[5%] w-64 h-64 border-[15px] shape-border-blue rounded-full shape-move-3"></div>
                    <div className="absolute bottom-[5%] right-[30%] w-24 h-24 shape-fill-blue clip-octagon shape-move-1"></div>
                    <div className="absolute top-[55%] left-[30%] w-20 h-20 border-[3px] shape-border-blue rotate-45 shape-move-2"></div>
                    <div className="absolute bottom-[25%] left-[15%] w-0 h-0 border-l-[35px] border-l-transparent border-r-[35px] border-r-transparent border-b-[60px] border-b-blue-600/15 shape-move-3"></div>
                    <div className="absolute top-[85%] right-[10%] w-56 h-2 shape-line-blue-horizontal rounded-full shape-move-1"></div>
                </div>

                {/* LEFT SIDE: Landing Page Info Panel */}
                <div className="hidden lg:flex w-1/2 bg-slate-900 text-white flex-col justify-center px-16 relative overflow-hidden z-10 border-r border-slate-200 shadow-2xl">
                    
                    <div className="absolute inset-0 z-0 overflow-hidden">
                        <img 
                            src="/images/download.jpg" 
                            alt="College of Technology Campus" 
                            className="w-full h-full object-cover opacity-20 animate-slow-zoom origin-center" 
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent"></div>
                    </div>

                    <div 
                        className={`relative z-10 max-w-lg transition-all duration-1000 ease-out ${
                            isLoaded ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-12'
                        }`}
                    >
                        {/* Logo Section */}
                        <div className="flex items-center mb-12">
                            <img 
                                src="/images/3rdLogo.png" 
                                alt="Cotify Logo" 
                                className="w-36 h-36 object-contain -ml-8 -mr-4" 
                            />
                            <div className="-ml-2">
                                <h1 className="font-black text-5xl leading-tight tracking-tighter text-white">Cotify</h1>
                                <p className="text-sm font-bold text-blue-400 uppercase tracking-widest mt-1">Your Campus Portal</p>
                            </div>
                        </div>

                        {/* New Headline */}
                        <h2 className="text-5xl font-black mb-6 leading-[1.1] tracking-tight text-white">
                                Stay Connected.<br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                                Stay Informed.
                            </span>
                        </h2>
                        
                        <p className="text-slate-300 mb-10 leading-relaxed text-lg font-medium">
                            Stay updated with real-time announcements, never miss a campus event, and connect with your community all in one place.
                        </p>

                        <ul className="space-y-6 text-base text-slate-200 font-semibold">
                            <li className="flex items-center gap-5 group">
                                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-400/20 flex items-center justify-center shrink-0 group-hover:bg-blue-500/20 group-hover:scale-105 transition-all">
                                    <i className="fa-regular fa-bell text-blue-400 text-xl"></i>
                                </div>
                                <span>Instant Announcement Alerts</span>
                            </li>
                            <li className="flex items-center gap-5 group">
                                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-400/20 flex items-center justify-center shrink-0 group-hover:bg-blue-500/20 group-hover:scale-105 transition-all">
                                    <i className="fa-regular fa-calendar text-blue-400 text-xl"></i>
                                </div>
                                <span>Comprehensive Event Calendars</span>
                            </li>
                            <li className="flex items-center gap-5 group">
                                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-400/20 flex items-center justify-center shrink-0 group-hover:bg-blue-500/20 group-hover:scale-105 transition-all">
                                    <i className="fa-solid fa-chart-pie text-blue-400 text-xl"></i>
                                </div>
                                <span>Personalized Student Dashboard</span>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* RIGHT SIDE: Login / Access Form */}
                <div className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-12 relative z-10 bg-transparent">
                    
                    <div 
                        className={`w-full max-w-[440px] rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.4)] relative overflow-hidden transition-all duration-1000 ease-out delay-150 ${
                            isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
                        }`}
                    >
                        
                        <div className="absolute inset-0 z-0">
                            <img 
                                src="/images/download.jpg" 
                                alt="Card Background" 
                                className="w-full h-full object-cover opacity-30"
                            />
                            <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md"></div>
                        </div>

                        <div className="relative z-10 p-8 sm:p-12 border border-white/10 rounded-[2.5rem]">
                            
                            <div className="flex lg:hidden items-center mb-10">
                                <img 
                                    src="/images/3rdLogo.png" 
                                    alt="Cotify Logo" 
                                    className="w-24 h-24 object-contain -ml-4 -mr-3" 
                                />
                                <div className="-ml-1">
                                    <h1 className="font-black text-3xl text-white leading-tight tracking-tight">Cotify</h1>
                                    <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Your Campus Portal</p>
                                </div>
                            </div>

                            <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Portal Access</h2>
                            <p className="text-sm font-medium text-slate-300 mb-8">Sign in to your account to continue.</p>

                            {flash.status === 'Your password has been changed. Please log in again.' && (
                                <div
                                    role="status"
                                    aria-live="polite"
                                    className="mb-5 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm font-semibold text-green-300"
                                >
                                    Your password has been changed. Please log in again.
                                </div>
                            )}

                            <Form
                                method="post"
                                action="/auth/login"
                                transform={(data) => ({ ...data, remember: rememberMe })}
                                className="space-y-5"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        {/* Email Field */}
                                        <div>
                                            <label htmlFor="email" className="block text-[11px] font-bold text-slate-300 mb-1.5 uppercase tracking-wider">Email Address</label>
                                            <div className="relative group">
                                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                    <i className="fa-regular fa-envelope text-slate-400 group-focus-within:text-blue-400 transition-colors"></i>
                                                </div>
                                                <input 
                                                    id="email"
                                                    type="email" 
                                                    name="email" 
                                                    autoComplete="username" 
                                                    required 
                                                    placeholder="student@example.com" 
                                                    className="w-full pl-11 pr-4 py-3.5 bg-slate-900/60 rounded-xl border border-slate-600/50 text-white focus:bg-slate-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none transition-all text-sm font-medium"
                                                />
                                            </div>
                                            {errors.email && <p className="mt-1.5 text-xs font-bold text-red-400">{errors.email}</p>}
                                        </div>

                                        {/* Password Field */}
                                        <div>
                                            <div className="flex items-center justify-between mb-1.5">
                                                <label htmlFor="password" className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">Password</label>
                                                <Link href="/forgot-password" className="text-[11px] text-blue-400 hover:text-blue-300 hover:underline font-bold transition-colors">Forgot password?</Link>
                                            </div>
                                            <div className="relative group">
                                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                    <i className="fa-solid fa-lock text-slate-400 group-focus-within:text-blue-400 transition-colors"></i>
                                                </div>
                                                <input 
                                                    id="password"
                                                    type={showPassword ? 'text' : 'password'} 
                                                    name="password" 
                                                    autoComplete="current-password" 
                                                    required 
                                                    placeholder="••••••••" 
                                                    className="w-full pl-11 pr-11 py-3.5 bg-slate-900/60 rounded-xl border border-slate-600/50 text-white focus:bg-slate-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none transition-all text-sm font-medium"
                                                />
                                                <button 
                                                    type="button" 
                                                    onClick={() => setShowPassword(!showPassword)} 
                                                    className="absolute inset-y-0 right-0 pr-4 flex items-center focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-r-xl" 
                                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                >
                                                    <i className={`fa-regular ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-slate-400 hover:text-blue-400 transition-colors`}></i>
                                                </button>
                                            </div>
                                            {errors.password && <p className="mt-1.5 text-xs font-bold text-red-400">{errors.password}</p>}
                                        </div>

                                        {/* Options */}
                                        <div className="flex items-center justify-between text-sm pt-1">
                                            <label className="flex items-center gap-2.5 cursor-pointer group">
                                                <div className="relative flex items-center justify-center">
                                                    <input 
                                                        type="checkbox" 
                                                        name="remember" 
                                                        value="1" 
                                                        checked={rememberMe}
                                                        onChange={(event) => setRememberMe(event.target.checked)}
                                                        className="peer w-5 h-5 appearance-none border-2 border-slate-500/70 rounded-md checked:bg-blue-500 checked:border-blue-500 focus:ring-4 focus:ring-blue-500/20 transition-all cursor-pointer bg-slate-900/60"
                                                    />
                                                    <i className="fa-solid fa-check text-white text-xs absolute opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity"></i>
                                                </div>
                                                <span className="text-slate-300 group-hover:text-white transition-colors text-xs font-bold">Remember me</span>
                                            </label>
                                        </div>

                                        {/* Primary Button */}
                                        <button 
                                            type="submit" 
                                            disabled={processing} 
                                            className="w-full block text-center bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-black text-base py-4 rounded-xl transition-all duration-300 shadow-[0_8px_20px_-6px_rgba(37,99,235,0.5)] hover:-translate-y-0.5 hover:shadow-[0_12px_25px_-6px_rgba(37,99,235,0.6)] mt-4"
                                        >
                                            {processing ? (
                                                <span className="flex items-center justify-center gap-2">
                                                    <i className="fa-solid fa-spinner fa-spin"></i> Authenticating...
                                                </span>
                                            ) : 'Log In to Portal'}
                                        </button>
                                    </>
                                )}
                            </Form>

                            <p className="text-center text-xs font-bold text-slate-400 mt-10">
                                Don't have an account? <Link href="/auth/register" className="text-blue-400 hover:text-blue-300 hover:underline ml-1 transition-colors">Create one now</Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}