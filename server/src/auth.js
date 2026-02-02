const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { authenticator } = require('otplib');
const qrcode = require('qrcode');
const nodemailer = require('nodemailer');
const { db } = require('./db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_lab_key_123';

// Step 1: Register -> Sends OTP for Email Verification
router.post('/register', async (req, res) => {
    const { username, password, email, role } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Generate MFA Secret for TOTP
        const mfaSecret = authenticator.generateSecret();

        // Check if user exists but unverified? For now, we assume unique username.
        const stmt = db.prepare('INSERT INTO users (username, password, email, role, mfa_secret, is_verified) VALUES (?, ?, ?, ?, ?, 0)');
        const info = stmt.run(username, hashedPassword, email || null, role || 'Claimant', mfaSecret);

        const userId = info.lastInsertRowid;

        // Generate OTP for verification
        const otp = authenticator.generate(mfaSecret);
        console.log(`[LAB REG OTP] OTP for ${username}: ${otp}`);

        if (email && process.env.SMTP_USER) {
            sendEmailOTP(email, otp, 'Confirm Your Registration').catch(console.error);
        }

        // Return temp token for verification step
        const tempToken = jwt.sign({ id: userId, step: 'verify_registration' }, JWT_SECRET, { expiresIn: '10m' });

        res.json({ success: true, step: 'verification_required', tempToken, message: 'Please check your email for the verification code.' });
    } catch (err) {
        console.error(err);
        res.status(400).json({ success: false, error: 'Username already exists or invalid data' });
    }
});

// Step 1.5: Verify Registration OTP
router.post('/verify-registration', (req, res) => {
    const { tempToken, otp } = req.body;
    try {
        const decoded = jwt.verify(tempToken, JWT_SECRET);
        if (decoded.step !== 'verify_registration') return res.status(401).send('Invalid flow');

        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.id);
        if (!user) return res.status(404).send('User not found');

        const isValid = authenticator.verify({ token: otp, secret: user.mfa_secret });
        if (!isValid) return res.status(400).json({ success: false, error: 'Invalid OTP' });

        // Activate User
        db.prepare('UPDATE users SET is_verified = 1 WHERE id = ?').run(user.id);

        res.json({ success: true, message: 'Account verified! You can now login.' });
    } catch (err) {
        res.status(401).json({ success: false, error: 'Token expired or invalid' });
    }
});

// Step 2: Login (Password) -> Returns Temporary Token or triggers OTP
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ success: false, error: 'Invalid Credentials' });
    }

    if (user.is_verified === 0) {
        return res.status(403).json({ success: false, error: 'Account not verified. Please register again or contact support.' });
    }

    // Generate OTP
    const otp = authenticator.generate(user.mfa_secret);
    console.log(`[LAB LOGIN OTP] OTP for ${username}: ${otp}`);

    // Email OTP
    if (user.email && process.env.SMTP_USER) {
        sendEmailOTP(user.email, otp, 'Your Login OTP').catch(console.error);
    }

    const tempToken = jwt.sign({ id: user.id, step: 'mfa_pending' }, JWT_SECRET, { expiresIn: '5m' });

    res.json({ success: true, step: 'mfa_required', tempToken });
});

// Step 3: Verify Login OTP -> Returns Final Session Token
router.post('/verify-mfa', (req, res) => {
    const { tempToken, otp } = req.body;
    try {
        const decoded = jwt.verify(tempToken, JWT_SECRET);
        if (decoded.step !== 'mfa_pending') return res.status(401).send('Invalid flow');

        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(decoded.id);

        const isValid = authenticator.verify({ token: otp, secret: user.mfa_secret });
        if (!isValid) return res.status(400).json({ success: false, error: 'Invalid OTP' });

        // Login Success
        const sessionToken = jwt.sign({ id: user.id, role: user.role, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
        res.json({ success: true, token: sessionToken, user: { username: user.username, role: user.role } });

    } catch (err) {
        res.status(401).json({ success: false, error: 'Token expired or invalid' });
    }
});

async function sendEmailOTP(email, otp) {
    let transporter = nodemailer.createTransport({
        service: 'gmail', // or configured host
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });

    await transporter.sendMail({
        from: '"Claimify Security" <no-reply@claimify.com>',
        to: email,
        subject: 'Your Login OTP',
        text: `Your One-Time Password is: ${otp}`,
    });
}

module.exports = router;
