import { useState, useEffect } from 'react';
import axios from 'axios';
import QRCode from 'qrcode';
import { useAuth } from '../App';
import { Shield, FileText, CheckCircle, Lock, Unlock, Activity, ShieldCheck } from 'lucide-react';

const API_URL = 'http://localhost:3000/api';

export default function Dashboard() {
    const { user } = useAuth();

    return (
        <div className="animate-fade-in max-w-7xl mx-auto pb-10">
            {/* Header Stats */}
            <div className="mb-10 flex flex-col md:flex-row justify-between items-end gap-4 border-b border-[#00f3ff]/30 pb-4">
                <div>
                    <h1 className="text-4xl font-bold text-[#00f3ff] mb-1 tracking-widest uppercase" style={{ textShadow: '0 0 10px rgba(0, 243, 255, 0.5)' }}>
                        Command Center
                    </h1>
                    <p className="text-gray-400 text-xs tracking-[0.2em] uppercase">
                        Operator: <span className="text-white font-bold">{user.username}</span> | Clearance: <span className="text-[#00f3ff]">{user.role}</span>
                    </p>
                </div>
                <div className="flex gap-2">
                    <div className="h-2 w-2 bg-[#00f3ff] rounded-full animate-pulse"></div>
                    <div className="text-[10px] text-[#00f3ff] tracking-widest uppercase">System Online</div>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-10">
                <StatCard icon={<Shield size={24} />} label="Security Protocol" value="AES-256 ENABLED" color="text-[#00f3ff]" border="border-[#00f3ff]" />
                <StatCard icon={<Activity size={24} />} label="System Status" value="OPERATIONAL" color="text-green-400" border="border-green-400" />
                <StatCard icon={<CheckCircle size={24} />} label="Auth Method" value="MFA ACTIVE" color="text-purple-400" border="border-purple-400" />
            </div>

            {/* Role Based Views */}
            {user.role === 'Claimant' && <ClaimantView />}
            {(user.role === 'Verifier' || user.role === 'Admin') && <VerifierView user={user} />}

            {/* Policy Card (Lab Req 5) */}
            <div className="mt-12 sci-fi-panel p-8 relative overflow-hidden">
                <div className="corner-accent corner-tl"></div>
                <div className="corner-accent corner-br"></div>

                <h3 className="text-xl font-bold mb-6 flex items-center gap-3 text-white uppercase tracking-widest">
                    <FileText className="text-[#00f3ff]" /> Digital Identity Card
                </h3>
                <PolicyCard user={user} />
            </div>
        </div>
    );
}

function StatCard({ icon, label, value, color, border }) {
    return (
        <div className={`relative bg-[#050b14]/80 p-6 flex items-center gap-4 border-l-4 ${border} overflow-hidden group`}>
            <div className={`absolute inset-0 bg-gradient-to-r from-${color.split('-')[1]}-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity`}></div>
            <div className={`p-3 rounded-full bg-slate-900 border border-slate-700 ${color} shadow-[0_0_15px_rgba(0,0,0,0.5)]`}>
                {icon}
            </div>
            <div>
                <div className="text-gray-500 text-[10px] uppercase tracking-widest font-bold">{label}</div>
                <div className={`text-xl font-bold ${color} font-orbitron tracking-wider`}>{value}</div>
            </div>
        </div>
    );
}

function ClaimantView() {
    const [claims, setClaims] = useState([]);
    const [form, setForm] = useState({ policy_no: '', amount: '', medical_data: '' });
    const [status, setStatus] = useState({ type: '', msg: '' });

    const fetchClaims = async () => {
        const res = await axios.get(`${API_URL}/claims`);
        if (res.data.success) setClaims(res.data.claims);
    };

    useEffect(() => { fetchClaims(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus({ type: 'loading', msg: 'ENCRYPTING & SIGNING PACKET...' });
        try {
            await axios.post(`${API_URL}/claims/submit`, form);
            setStatus({ type: 'success', msg: 'PACKET SENT SECURELY' });
            setForm({ policy_no: '', amount: '', medical_data: '' });
            fetchClaims();
            setTimeout(() => setStatus({ type: '', msg: '' }), 3000);
        } catch (err) {
            setStatus({ type: 'error', msg: 'TRANSMISSION FAILED' });
        }
    };

    return (
        <div className="grid lg:grid-cols-2 gap-8">
            {/* Submission Form */}
            <div className="sci-fi-panel p-8">
                <div className="corner-accent corner-tr"></div>
                <div className="corner-accent corner-bl"></div>

                <h3 className="text-lg font-bold mb-6 text-[#00f3ff] flex items-center gap-2 uppercase tracking-widest border-b border-[#00f3ff]/20 pb-2">
                    <Lock size={18} /> Secure Submission Uplink
                </h3>

                {status.msg && (
                    <div className={`p-3 mb-4 text-xs font-mono uppercase border-l-4 ${status.type === 'success' ? 'bg-green-900/20 border-green-500 text-green-400' : status.type === 'error' ? 'bg-red-900/20 border-red-500 text-red-400' : 'bg-blue-900/20 border-blue-500 text-blue-400'}`}>
                        [{status.type.toUpperCase()}]: {status.msg}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="text-[10px] text-[#00f3ff] uppercase tracking-widest mb-1 block">Policy ID_</label>
                        <input className="sci-fi-input" value={form.policy_no} onChange={e => setForm({ ...form, policy_no: e.target.value })} required placeholder="POL-XXXXX" />
                    </div>
                    <div>
                        <label className="text-[10px] text-[#00f3ff] uppercase tracking-widest mb-1 block">Claim Amount ($)_</label>
                        <input className="sci-fi-input" type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required placeholder="0.00" />
                    </div>
                    <div>
                        <label className="text-[10px] text-[#00f3ff] uppercase tracking-widest mb-1 block">Sensitive Data (Encrypted)_</label>
                        <textarea className="sci-fi-input h-32 resize-none" value={form.medical_data} onChange={e => setForm({ ...form, medical_data: e.target.value })} required placeholder="Enter confidential details..." />
                    </div>
                    <button className="sci-fi-button w-full">Initiate Secure Transfer</button>
                </form>
            </div>

            {/* List */}
            <div>
                <h3 className="text-lg font-bold mb-6 text-gray-400 uppercase tracking-widest">History Log</h3>
                <ClaimsList claims={claims} />
            </div>
        </div>
    );
}

function VerifierView({ user }) {
    const [claims, setClaims] = useState([]);

    const fetchClaims = async () => {
        const res = await axios.get(`${API_URL}/claims`);
        if (res.data.success) setClaims(res.data.claims);
    };

    useEffect(() => { fetchClaims(); }, []);

    const approveClaim = async (id) => {
        if (user.role !== 'Verifier') return;
        await axios.post(`${API_URL}/claims/update-status`, { claimId: id, status: 'Approved' });
        fetchClaims();
    };

    return (
        <div className="sci-fi-panel p-8">
            <h3 className="text-2xl font-bold mb-6 text-[#00f3ff] flex items-center gap-2 uppercase tracking-widest">
                <Unlock size={24} /> Verification Console
            </h3>
            <p className="text-gray-400 text-xs mb-8 uppercase tracking-widest font-mono">
                Decryption Key Active. Authorized Personnel Only.
            </p>
            <div className="grid gap-4">
                <ClaimsList claims={claims} isVerifier={true} onApprove={approveClaim} userRole={user.role} />
            </div>
        </div>
    );
}

function ClaimsList({ claims, isVerifier, onApprove, userRole }) {
    if (claims.length === 0) return <div className="text-gray-600 text-xs uppercase tracking-widest p-4 border border-dashed border-gray-800 rounded">No active records found.</div>;

    return (
        <div className="space-y-4">
            {claims.map(claim => (
                <div key={claim.id} className="relative bg-[#0a1220] border-l-2 border-[#00f3ff]/30 p-5 hover:bg-[#0f1a2e] transition-all group overflow-hidden">
                    {/* Hover Glow Effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#00f3ff]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

                    <div className="relative z-10">
                        <div className="flex justify-between items-start mb-3">
                            <div>
                                <div className="flex items-center gap-3">
                                    <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider border ${claim.status === 'Approved' ? 'border-green-500 text-green-400 bg-green-500/10' : 'border-yellow-500 text-yellow-400 bg-yellow-500/10'}`}>
                                        [{claim.status}]
                                    </span>
                                    <span className="font-mono text-[#00f3ff] text-xs">ID: {claim.policy_no}</span>
                                </div>
                                <div className="text-2xl font-bold mt-2 text-white font-orbitron">${claim.amount}</div>
                                {claim.username && <div className="text-[10px] text-gray-500 mt-1 uppercase">User: {claim.username}</div>}
                            </div>

                            <div className={`flex items-center gap-2 text-[10px] font-bold px-2 py-1 border ${claim.integrity_check === 'Valid' ? 'border-green-500/30 text-green-400' : 'border-red-500/30 text-red-500'}`}>
                                <ShieldCheck size={12} /> INTEGRITY: {claim.integrity_check.toUpperCase()}
                            </div>
                        </div>

                        <div className="bg-black/40 p-3 border border-[#00f3ff]/10 relative mt-4">
                            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f3ff]"></div>
                            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00f3ff]"></div>

                            <div className="text-[10px] text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                                {isVerifier ? <Unlock size={10} className="text-pink-500" /> : <Lock size={10} className="text-[#00f3ff]" />}
                                {isVerifier ? 'Decrypted Payload' : 'Encrypted Payload'}
                            </div>
                            <p className="text-[#00f3ff] text-sm font-mono leading-relaxed opacity-90">{claim.medical_data}</p>
                        </div>

                        <div className="mt-2 flex items-center gap-2 text-[8px] text-gray-600 font-mono break-all">
                            <Lock size={8} /> HASH: {claim.medical_data_encrypted.substring(0, 40)}...
                        </div>

                        {isVerifier && userRole === 'Verifier' && claim.status === 'Pending' && (
                            <button onClick={() => onApprove(claim.id)} className="mt-4 w-full bg-[#00f3ff]/10 hover:bg-[#00f3ff]/20 text-[#00f3ff] border border-[#00f3ff] font-bold py-2 text-xs uppercase tracking-widest transition-all hover:shadow-[0_0_15px_rgba(0,243,255,0.3)]">
                                Authorize Claim
                            </button>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}

function PolicyCard({ user }) {
    const [src, setSrc] = useState('');

    useEffect(() => {
        const data = JSON.stringify({ id: user.id, user: user.username, role: user.role, valid: true });
        QRCode.toDataURL(data, {
            color: {
                dark: '#00f3ff', // Neon Blue
                light: '#00000000' // Transparent
            },
            width: 200,
            margin: 2
        }).then(setSrc);
    }, [user]);

    return (
        <div className="flex flex-col md:flex-row items-center gap-10">
            <div className="bg-[#050b14] p-2 border border-[#00f3ff] shadow-[0_0_20px_rgba(0,243,255,0.2)] relative">
                <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-[#00f3ff]"></div>
                <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-[#00f3ff]"></div>
                {src && <img src={src} alt="Policy QR" className="opacity-90" />}
            </div>
            <div>
                <div className="text-4xl font-bold text-white mb-2 font-orbitron tracking-widest">{user.username}</div>
                <div className="inline-block px-4 py-1 bg-[#00f3ff]/10 text-[#00f3ff] border border-[#00f3ff] text-xs uppercase tracking-[0.3em] mb-6">
                    {user.role} Class
                </div>
                <p className="text-gray-400 text-xs uppercase tracking-widest max-w-sm leading-6">
                    Scan this QR code at authorized terminals to instantly verify insurance eligibility and policy status within the Claimify Network.
                </p>
            </div>
        </div>
    );
}
