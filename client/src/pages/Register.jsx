import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { User, Mail, Lock, Shield, ArrowRight } from 'lucide-react';

const API_URL = 'http://localhost:3000/api';

export default function Register() {
    const [step, setStep] = useState(1); // 1: Register, 2: Verify Email
    const [formData, setFormData] = useState({ username: '', password: '', email: '', role: 'Claimant' });
    const [otp, setOtp] = useState('');
    const [tempToken, setTempToken] = useState(null);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleRegister = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        try {
            const res = await axios.post(`${API_URL}/auth/register`, formData);
            if (res.data.success && res.data.step === 'verification_required') {
                setTempToken(res.data.tempToken);
                setStep(2);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Registration Failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        try {
            const res = await axios.post(`${API_URL}/auth/verify-registration`, { tempToken, otp });
            if (res.data.success) {
                navigate('/login');
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Verification Failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-[85vh] p-4">
            <div className="w-full max-w-[400px] animate-fade-in relative">
                {/* Panel Container - Strict Width */}
                <div className="sci-fi-panel p-8 bg-[#050b14] border border-[#00f3ff]/30 shadow-2xl shadow-[#00f3ff]/10">
                    <div className="corner-accent corner-tl"></div>
                    <div className="corner-accent corner-tr"></div>
                    <div className="corner-accent corner-bl"></div>
                    <div className="corner-accent corner-br"></div>

                    <div className="text-center mb-6">
                        <h1 className="text-2xl font-bold text-[#00f3ff] mb-1 tracking-widest uppercase font-orbitron">
                            {step === 1 ? 'New User' : 'Verify Email'}
                        </h1>
                        <p className="text-gray-400 text-xs tracking-widest uppercase">
                            {step === 1 ? 'Enter your details below' : 'Enter the code sent to your email'}
                        </p>
                    </div>

                    {error && (
                        <div className="bg-red-900/40 border border-red-500 text-red-200 p-3 mb-4 text-xs font-mono uppercase tracking-wide text-center">
                            {error}
                        </div>
                    )}

                    {step === 1 ? (
                        <form onSubmit={handleRegister} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-[#00f3ff] ml-1 uppercase tracking-wider">Username</label>
                                <div className="relative">
                                    <User size={16} className="absolute left-3 top-3 text-gray-400" />
                                    <input
                                        name="username"
                                        onChange={handleChange}
                                        className="w-full bg-[#0a1220] border border-gray-700 focus:border-[#00f3ff] rounded-none px-4 pl-10 py-2.5 text-white placeholder-gray-600 outline-none transition-colors font-mono"
                                        placeholder="Enter username"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-[#00f3ff] ml-1 uppercase tracking-wider">Email</label>
                                <div className="relative">
                                    <Mail size={16} className="absolute left-3 top-3 text-gray-400" />
                                    <input
                                        type="email"
                                        name="email"
                                        onChange={handleChange}
                                        className="w-full bg-[#0a1220] border border-gray-700 focus:border-[#00f3ff] rounded-none px-4 pl-10 py-2.5 text-white placeholder-gray-600 outline-none transition-colors font-mono"
                                        placeholder="Enter email"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-[#00f3ff] ml-1 uppercase tracking-wider">Password</label>
                                <div className="relative">
                                    <Lock size={16} className="absolute left-3 top-3 text-gray-400" />
                                    <input
                                        type="password"
                                        name="password"
                                        onChange={handleChange}
                                        className="w-full bg-[#0a1220] border border-gray-700 focus:border-[#00f3ff] rounded-none px-4 pl-10 py-2.5 text-white placeholder-gray-600 outline-none transition-colors font-mono"
                                        placeholder="Enter password"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-[#00f3ff] ml-1 uppercase tracking-wider">Role</label>
                                <div className="relative">
                                    <Shield size={16} className="absolute left-3 top-3 text-gray-400" />
                                    <select
                                        name="role"
                                        onChange={handleChange}
                                        className="w-full bg-[#0a1220] border border-gray-700 focus:border-[#00f3ff] rounded-none px-4 pl-10 py-2.5 text-white outline-none transition-colors font-mono appearance-none"
                                    >
                                        <option value="Claimant">Claimant</option>
                                        <option value="Verifier">Verifier</option>
                                        <option value="Admin">Admin</option>
                                    </select>
                                </div>
                            </div>

                            <button disabled={isLoading} className="sci-fi-button w-full mt-6 text-sm flex items-center justify-center gap-2 group bg-[#00f3ff]/10 hover:bg-[#00f3ff] hover:text-black">
                                {isLoading ? 'Processing...' : <>Register <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" /></>}
                            </button>
                        </form>
                    ) : (
                        <form onSubmit={handleVerify} className="space-y-6">
                            <div className="flex justify-center mb-2">
                                <div className="p-4 rounded-full border border-[#00f3ff]/50 bg-[#00f3ff]/10">
                                    <Mail size={32} className="text-[#00f3ff]" />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 text-center block uppercase tracking-widest">One-Time Password</label>
                                <input
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value)}
                                    className="w-full bg-[#0a1220] border border-[#00f3ff] text-center text-2xl tracking-[0.5em] py-3 text-[#00f3ff] outline-none placeholder-gray-700 font-mono focus:shadow-[0_0_15px_rgba(0,243,255,0.2)]"
                                    placeholder="000000"
                                    maxLength={6}
                                    required
                                />
                                <p className="text-[10px] text-gray-500 text-center">Check your inbox for the code</p>
                            </div>

                            <button disabled={isLoading} className="sci-fi-button w-full text-sm bg-[#00f3ff]/10 hover:bg-[#00f3ff] hover:text-black">
                                {isLoading ? 'Verifying...' : 'Confirm Registration'}
                            </button>
                        </form>
                    )}

                    <div className="text-center mt-6">
                        <Link to="/login" className="text-xs text-gray-500 hover:text-[#00f3ff] transition-colors border-b border-transparent hover:border-[#00f3ff]">
                            Already have an account? Login
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
