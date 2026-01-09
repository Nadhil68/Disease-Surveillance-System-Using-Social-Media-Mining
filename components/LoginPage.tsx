import React, { useState } from 'react';
import { ShieldAlert, Activity, Globe, Lock, ArrowRight, User as UserIcon, Mail, CheckCircle, Briefcase, AlertCircle, HelpCircle } from 'lucide-react';
import { User, UserRole } from '../types';

interface LoginPageProps {
  onLogin: (user: User) => void;
}

// Internal interface for storing user credentials locally
interface StoredUser extends User {
  password?: string;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [isLoginView, setIsLoginView] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // In-memory "Database" of users. 
  // Pre-populated with a default admin for testing.
  const [registeredUsers, setRegisteredUsers] = useState<StoredUser[]>([
    {
      name: 'Dr. Alex Mercer',
      email: 'admin@episocial.org',
      password: 'password123', // Demo password
      role: 'Admin',
      avatar: 'https://picsum.photos/id/1005/100/100'
    }
  ]);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Analyst' as UserRole
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
    // Clear success message if user starts typing again
    if (successMsg) setSuccessMsg(''); 
  };

  const handleRegister = () => {
    // 1. Validation
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
        setError('All fields are required to request access.');
        setIsLoading(false);
        return;
    }
    
    if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match.');
        setIsLoading(false);
        return;
    }

    if (registeredUsers.some(u => u.email === formData.email)) {
        setError('An account with this email already exists.');
        setIsLoading(false);
        return;
    }

    // 2. Create User
    const newUser: StoredUser = {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(formData.name)}&background=random`
    };

    // 3. Simulate API Call delay
    setTimeout(() => {
        setRegisteredUsers(prev => [...prev, newUser]);
        setIsLoading(false);
        setSuccessMsg('Access request approved! Please sign in with your new credentials.');
        setIsLoginView(true); // Switch to login view
        // Clear sensitive fields
        setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
    }, 1500);
  };

  const handleLogin = () => {
    // 1. Validation
    if (!formData.email || !formData.password) {
        setError('Please enter both email and password.');
        setIsLoading(false);
        return;
    }

    // 2. Simulate Network Request
    setTimeout(() => {
        const foundUser = registeredUsers.find(
            u => u.email === formData.email && u.password === formData.password
        );

        if (foundUser) {
            // Remove password before passing to app state
            const { password, ...userSafeData } = foundUser;
            onLogin(userSafeData);
        } else {
            setError('Invalid credentials. Please try again or request access.');
            setIsLoading(false);
        }
    }, 1000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setIsLoading(true);

    if (isLoginView) {
        handleLogin();
    } else {
        handleRegister();
    }
  };

  const toggleView = () => {
      setIsLoginView(!isLoginView);
      setError('');
      setSuccessMsg('');
      // Reset form but keep email if typed
      setFormData(prev => ({ 
          ...prev, 
          name: '', 
          password: '', 
          confirmPassword: '',
          role: 'Analyst' // Reset default role
      }));
  };

  return (
    <div className="min-h-screen w-full flex bg-white">
      {/* Left Side - Image Background */}
      <div 
        className="hidden lg:flex w-1/2 bg-cover bg-center relative" 
        style={{ 
            // Medical/Data Technology Image
            backgroundImage: 'url("https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&q=80&w=2070")' 
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/90 to-blue-900/80 mix-blend-multiply"></div>
        <div className="absolute inset-0 bg-black/20"></div>
        
        <div className="relative z-10 w-full p-16 flex flex-col justify-between h-full text-white">
            <div>
                <div className="w-16 h-16 bg-blue-500/20 backdrop-blur-md rounded-2xl flex items-center justify-center mb-8 border border-blue-400/30">
                    <ShieldAlert className="text-blue-100 w-8 h-8" />
                </div>
                <h1 className="text-5xl font-bold mb-6 tracking-tight leading-tight">
                    Disease <br/> Surveillance <br/> System
                </h1>
                <p className="text-blue-100 text-lg leading-relaxed max-w-md opacity-90">
                    Harnessing the power of social media mining and AI to detect, track, and predict global health threats in real-time.
                </p>
            </div>
            
            <div className="space-y-6">
                <div className="flex items-center gap-4 text-sm font-medium text-blue-100">
                    <div className="w-10 h-1 bg-blue-500 rounded-full"></div>
                    <span>Secure Access Required</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/10 p-4 rounded-xl border border-white/10 backdrop-blur-md">
                        <Activity className="text-emerald-400 mb-2 h-6 w-6" />
                        <div className="text-xl font-bold">Real-time</div>
                        <div className="text-xs text-blue-200 uppercase tracking-wider">Analysis</div>
                    </div>
                    <div className="bg-white/10 p-4 rounded-xl border border-white/10 backdrop-blur-md">
                        <Globe className="text-indigo-400 mb-2 h-6 w-6" />
                        <div className="text-xl font-bold">Global</div>
                        <div className="text-xs text-blue-200 uppercase tracking-wider">Coverage</div>
                    </div>
                </div>
            </div>
        </div>
      </div>

      {/* Right Side - Dynamic Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-slate-50 overflow-y-auto">
        <div className="w-full max-w-md bg-white p-10 rounded-2xl shadow-xl border border-slate-100 relative">
            
            <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-50 text-blue-600 mb-4 lg:hidden">
                    <ShieldAlert size={24} />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                    {isLoginView ? 'Welcome Back' : 'Request System Access'}
                </h2>
                <p className="text-slate-500 mt-2 text-sm">
                    {isLoginView 
                        ? 'Enter your credentials to access the surveillance dashboard.' 
                        : 'Submit your details to request access to the grid.'}
                </p>
            </div>

            {successMsg && (
                <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 text-sm rounded-lg flex items-start gap-2 border border-emerald-200 animate-in fade-in slide-in-from-top-2">
                    <CheckCircle size={16} className="mt-0.5 shrink-0" />
                    {successMsg}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
                {/* Registration: Name Field */}
                {!isLoginView && (
                    <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Full Name</label>
                        <div className="relative group">
                            <input 
                                type="text" 
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Dr. Jane Doe"
                                className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-slate-700 bg-white pl-10"
                            />
                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors w-4 h-4" />
                        </div>
                    </div>
                )}

                {/* Email Field */}
                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
                    <div className="relative group">
                        <input 
                            type="email" 
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="name@episocial.org"
                            className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-slate-700 bg-white pl-10"
                        />
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors w-4 h-4" />
                    </div>
                </div>
                
                {/* Password Field */}
                <div>
                    <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-semibold text-slate-700">Password</label>
                        {isLoginView && (
                            <button type="button" className="text-xs text-blue-600 hover:text-blue-700 font-medium hover:underline">
                                Forgot Password?
                            </button>
                        )}
                    </div>
                    <div className="relative group">
                        <input 
                            type="password" 
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="••••••••"
                            className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-slate-700 bg-white pl-10"
                        />
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors w-4 h-4" />
                    </div>
                </div>

                {/* Registration: Confirm Password */}
                {!isLoginView && (
                    <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Confirm Password</label>
                        <div className="relative group">
                            <input 
                                type="password" 
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="••••••••"
                                className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-slate-700 bg-white pl-10"
                            />
                            <CheckCircle className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors w-4 h-4" />
                        </div>
                    </div>
                )}

                {/* Role Selection (Registration only) */}
                {!isLoginView && (
                    <div className="pt-2 animate-in fade-in slide-in-from-top-4 duration-300">
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Requested Access Level</label>
                        <div className="relative group">
                            <select
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all text-slate-700 bg-white pl-10 appearance-none cursor-pointer"
                            >
                                <option value="Admin">Admin (Full Access)</option>
                                <option value="Analyst">Analyst (Reporting & Data)</option>
                                <option value="Viewer">Viewer (Read Only)</option>
                            </select>
                            <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors w-4 h-4" />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none border-l-4 border-l-transparent border-t-4 border-t-slate-400 border-r-4 border-r-transparent"></div>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg flex items-center gap-2 border border-red-100 animate-in fade-in slide-in-from-top-2">
                        <AlertCircle size={16} />
                        {error}
                    </div>
                )}

                <button 
                    type="submit" 
                    disabled={isLoading}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-lg shadow-lg hover:shadow-blue-500/30 transition-all flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed mt-2 active:scale-[0.98]"
                >
                    {isLoading ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            {isLoginView ? 'Verifying Credentials...' : 'Processing Request...'}
                        </>
                    ) : (
                        <>
                            {isLoginView ? 'Secure Sign In' : 'Submit Access Request'}
                            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                        </>
                    )}
                </button>
            </form>

            <div className="mt-8 pt-6 border-t border-slate-100 text-center">
                <p className="text-sm text-slate-500">
                    {isLoginView ? "Don't have credentials?" : "Already have an account?"}
                    <button 
                        onClick={toggleView}
                        className="ml-2 text-blue-600 hover:text-blue-700 font-bold focus:outline-none hover:underline transition-all"
                    >
                        {isLoginView ? 'Request Access' : 'Sign In'}
                    </button>
                </p>
                <div className="mt-6 flex flex-col items-center justify-center gap-2">
                     <div className="flex items-center justify-center gap-4 opacity-50 grayscale hover:grayscale-0 transition-all duration-500">
                        {/* Mock Partner Logos */}
                        <div className="text-[10px] font-bold text-slate-400">PARTNERS</div>
                        <div className="h-4 w-12 bg-slate-300 rounded"></div>
                        <div className="h-4 w-12 bg-slate-300 rounded"></div>
                        <div className="h-4 w-12 bg-slate-300 rounded"></div>
                     </div>
                </div>
            </div>
            
            <div className="absolute top-4 right-4 group">
                <button className="text-slate-300 hover:text-blue-500 transition-colors p-2">
                    <HelpCircle size={20} />
                </button>
                <div className="absolute right-0 top-10 w-56 p-4 bg-slate-800 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    <p className="font-bold mb-1">System Help</p>
                    <p className="text-slate-300">Contact IT Support for urgent access issues or password resets.</p>
                    <div className="mt-2 text-blue-300">support@episocial.org</div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;