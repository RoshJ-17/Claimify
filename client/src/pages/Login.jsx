import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../App';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, User, ArrowRight, ShieldCheck } from 'lucide-react';

const API_URL = 'http://localhost:3000/api';

export default function Login() {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({ username: '', password: '', otp: '' });
    const [tempToken, setTempToken] = useState(null);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            const res = await axios.post(`${API_URL}/auth/login`, { username: formData.username, password: formData.password });
            if (res.data.success && res.data.step === 'mfa_required') {
                setTempToken(res.data.tempToken);
                setStep(2);
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Login Failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleMFA = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            const res = await axios.post(`${API_URL}/auth/verify-mfa`, { tempToken, otp: formData.otp });
            if (res.data.success) {
                login(res.data.token, res.data.user);
                navigate('/dashboard');
            }
        } catch (err) {
            setError(err.response?.data?.error || 'MFA Failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-[70vh]">
            <div className="w-full max-w-sm animate-fade-in relative">
                {/* Panel Container */}
                <div className="sci-fi-panel p-8">
                    <div className="corner-accent corner-tl"></div>
                    <div className="corner-accent corner-tr"></div>
                    <div className="corner-accent corner-bl"></div>
                    <div className="corner-accent corner-br"></div>

                    <div className="text-center mb-6">
                        <h1 className="text-2xl font-bold text-[#00f3ff] mb-1 tracking-widest uppercase">
                            {step === 1 ? 'System Login' : 'Security Check'}
                        </h1>
                        <p className="text-gray-400 text-xs tracking-widest uppercase">
                            {step === 1 ? 'Enter credentials to access' : 'Enter 2FA Code'}
                        </p>
                    </div>

                    {error && (
                        <div className="bg-red-500/10 border border-red-500 text-red-400 p-2 mb-4 text-xs font-mono uppercase tracking-wide text-center">
                            {error}
                        </div>
                    )}

                    {step === 1 ? (
                        <form onSubmit={handleLogin} className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 ml-1">Username</label>
                                <div className="relative">
                                    <User size={16} className="absolute left-4 top-3.5 text-[#00f3ff] opacity-70" />
                                    <input name="username" onChange={handleChange} className="sci-fi-input pl-10 py-2.5 text-sm" placeholder="Enter username" required />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-400 ml-1">Password</label>
                                <div className="relative">
                                    <Lock size={16} className="absolute left-4 top-3.5 text-[#00f3ff] opacity-70" />
                                    <input type="password" name="password" onChange={handleChange} className="sci-fi-input pl-10 py-2.5 text-sm" placeholder="Enter password" required />
                                </div>
                            </div>

                            <button disabled={isLoading} className="sci-fi-button w-full mt-6 text-sm flex items-center justify-center gap-2 group">
                                {isLoading ? 'Verifying...' : <>Login <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" /></>}
                            </button>

                            <div className="text-center mt-6">
                                <Link to="/register" className="text-xs text-gray-500 hover:text-[#00f3ff] transition-colors">
                                    Need access? Register
                                </Link>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleMFA} className="space-y-6">
                            <div className="flex justify-center mb-2">
                                <div className="p-4 rounded-full border border-[#00f3ff]/50 bg-[#00f3ff]/10 shadow-[0_0_15px_rgba(0,243,255,0.2)]">
                                    <ShieldCheck size={32} className="text-[#00f3ff]" />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 text-center block">Authentication Token</label>
                                <input
                                    name="otp"
                                    onChange={handleChange}
                                    autoFocus
                                    className="sci-fi-input text-center text-2xl tracking-[0.5em] py-3 text-[#00f3ff]"
                                    placeholder="000000"
                                    maxLength={6}
                                    required
                                />
                                <p className="text-[10px] text-gray-500 text-center uppercase tracking-widest mt-1">Token expires in 300s</p>
                            </div>

                            <button disabled={isLoading} className="sci-fi-button w-full text-sm">
                                {isLoading ? 'Validating...' : 'Verify & Access'}
                            </button>

                            <button type="button" onClick={() => setStep(1)} className="w-full text-gray-500 hover:text-[#00f3ff] text-xs uppercase tracking-widest transition-colors mt-2">
                                &lt; Back
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
