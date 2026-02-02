const express = require('express');
const crypto = require('crypto');
const { db } = require('./db');
const { authenticateToken, authorizeRole } = require('./middleware');

const router = express.Router();

// --- Crypto Helpers ---
const ALGORITHM = 'aes-256-cbc'; // Encryption Algorithm
const SECRET_KEY = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'my_super_secret_password', 'salt', 32); // 32 bytes
const SIGNING_SECRET = process.env.SIGNATURE_KEY || 'integrity_check_secret';

// Encrypt Text
function encrypt(text) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, SECRET_KEY, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    // Store IV with the encrypted text (iv:encrypted)
    return iv.toString('hex') + ':' + encrypted;
}

// Decrypt Text
function decrypt(text) {
    try {
        const textParts = text.split(':');
        const iv = Buffer.from(textParts.shift(), 'hex');
        const encryptedText = Buffer.from(textParts.join(':'), 'hex');
        const decipher = crypto.createDecipheriv(ALGORITHM, SECRET_KEY, iv);
        let decrypted = decipher.update(encryptedText);
        decrypted = Buffer.concat([decrypted, decipher.final()]);
        return decrypted.toString();
    } catch (err) {
        return '[Decryption Failed or Invalid Key]';
    }
}

// Generate HMAC Signature for Integrity
function signData(data) {
    return crypto.createHmac('sha256', SIGNING_SECRET).update(data).digest('hex');
}

// --- Routes ---

// 1. Submit Claim (Claimant Only)
// Requirement: Encrypt Medical Data, Sign the content
router.post('/submit', authenticateToken, authorizeRole(['Claimant']), (req, res) => {
    const { policy_no, amount, medical_data } = req.body;

    if (!policy_no || !amount || !medical_data) {
        return res.status(400).json({ success: false, error: 'Missing fields' });
    }

    // ENCRYPTION (Lab Req 3)
    const encryptedMedical = encrypt(medical_data);

    // DIGITAL SIGNATURE (Lab Req 4)
    // We sign encryption + amount to ensure no tampering in DB
    const rawDataStr = policy_no + amount.toString() + encryptedMedical;
    const signature = signData(rawDataStr);

    const stmt = db.prepare(`
    INSERT INTO claims (user_id, policy_no, amount, medical_data, signature)
    VALUES (?, ?, ?, ?, ?)
  `);

    try {
        const info = stmt.run(req.user.id, policy_no, amount, encryptedMedical, signature);
        res.json({ success: true, message: 'Claim submitted securely.', claimId: info.lastInsertRowid });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// 2. View Claims (Claimant sees own, Verifier sees all)
router.get('/', authenticateToken, (req, res) => {
    let claims = [];

    if (req.user.role === 'Claimant') {
        claims = db.prepare('SELECT * FROM claims WHERE user_id = ?').all(req.user.id);
    } else if (req.user.role === 'Verifier' || req.user.role === 'Admin') {
        claims = db.prepare('SELECT claims.*, users.username FROM claims JOIN users ON claims.user_id = users.id').all();
    }

    // Process claims for display
    const processedClaims = claims.map(c => {
        // INTEGRITY CHECK (Lab Req 4)
        const currentSig = signData(c.policy_no + c.amount.toString() + c.medical_data);
        const integrityValid = currentSig === c.signature;

        // DECRYPTION (Lab Req 3)
        // Only Verifier should see the plaintext medical data
        // Claimant can also see their own
        let clearTextMedical = '[Encrypted - Restricted Access]';

        if (req.user.role === 'Verifier' || req.user.id === c.user_id) {
            clearTextMedical = decrypt(c.medical_data);
        }

        return {
            id: c.id,
            policy_no: c.policy_no,
            amount: c.amount,
            medical_data: clearTextMedical, // The result of decryption
            medical_data_encrypted: c.medical_data, // Show raw encrypted for Demo
            status: c.status,
            integrity_check: integrityValid ? 'Valid' : 'TAMPERED',
            username: c.username // Only for Verifier/Admin
        };
    });

    res.json({ success: true, claims: processedClaims });
});

// 3. Update Status (Verifier Only)
router.post('/update-status', authenticateToken, authorizeRole(['Verifier']), (req, res) => {
    const { claimId, status } = req.body;
    const stmt = db.prepare('UPDATE claims SET status = ? WHERE id = ?');
    stmt.run(status, claimId);
    res.json({ success: true, message: 'Status updated' });
});

module.exports = router;
