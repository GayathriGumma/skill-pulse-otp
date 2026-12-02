const pool = require("../config/db");
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
const { randomInt } = require("crypto");

// Email transporter
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Register user and send OTP
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const existingUser = await pool.query(
            "SELECT id, is_verified FROM users WHERE email = $1",
            [email]
        );

        if (existingUser.rows.length > 0 &&
            existingUser.rows[0].is_verified) {
            return res.status(409).json({
                message: "This email is already registered"
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const userResult = await pool.query(
            `INSERT INTO users (full_name, email, password_hash)
             VALUES ($1, $2, $3)
             ON CONFLICT (email)
             DO UPDATE SET
                full_name = EXCLUDED.full_name,
                password_hash = EXCLUDED.password_hash
             RETURNING id`,
            [name, email, passwordHash]
        );

        const userId = userResult.rows[0].id;

        const otp = randomInt(100000, 1000000).toString();
        const otpHash = await bcrypt.hash(otp, 10);

        await pool.query(
            "UPDATE otps SET is_used = TRUE WHERE user_id = $1 AND is_used = FALSE",
            [userId]
        );

        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await pool.query(
            `INSERT INTO otps (user_id, otp_hash, expires_at)
             VALUES ($1, $2, $3)`,
            [userId, otpHash, expiresAt]
        );

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: "Your Skills Pulse Verification OTP",
            text: `Your OTP is ${otp}. It is valid for 5 minutes.`
        });

        return res.status(200).json({
            message: "Registration started. OTP sent to your email."
        });

    } catch (error) {
        console.error("Registration error:", error);
        return res.status(500).json({
            message: "Registration failed"
        });
    }
};

// Send OTP again
const sendOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const userResult = await pool.query(
            "SELECT id, is_verified FROM users WHERE email = $1",
            [email]
        );

        if (userResult.rows.length === 0 ||
            userResult.rows[0].is_verified) {
            return res.status(400).json({
                message: "User not found or already verified"
            });
        }

        const userId = userResult.rows[0].id;
        const otp = randomInt(100000, 1000000).toString();
        const otpHash = await bcrypt.hash(otp, 10);

        await pool.query(
            "UPDATE otps SET is_used = TRUE WHERE user_id = $1 AND is_used = FALSE",
            [userId]
        );

        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await pool.query(
            `INSERT INTO otps (user_id, otp_hash, expires_at)
             VALUES ($1, $2, $3)`,
            [userId, otpHash, expiresAt]
        );

        await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: "Your Skills Pulse Verification OTP",
            text: `Your OTP is ${otp}. It is valid for 5 minutes.`
        });

        return res.status(200).json({
            message: "OTP sent successfully. Please check your email."
        });

    } catch (error) {
        console.error("Send OTP error:", error);
        return res.status(500).json({
            message: "Failed to send OTP"
        });
    }
};

// Verify OTP
const verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                message: "Email and OTP are required"
            });
        }

        const userResult = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [email]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const userId = userResult.rows[0].id;

        const otpResult = await pool.query(
            `SELECT * FROM otps
             WHERE user_id = $1 AND is_used = FALSE
             ORDER BY created_at DESC
             LIMIT 1`,
            [userId]
        );

        if (otpResult.rows.length === 0) {
            return res.status(400).json({
                message: "No active OTP found. Please request a new OTP."
            });
        }

        const savedOTP = otpResult.rows[0];

        if (new Date() > new Date(savedOTP.expires_at)) {
            await pool.query(
                "UPDATE otps SET is_used = TRUE WHERE id = $1",
                [savedOTP.id]
            );

            return res.status(400).json({
                message: "OTP has expired. Please request a new OTP."
            });
        }

        const isMatch = await bcrypt.compare(
            otp.toString(),
            savedOTP.otp_hash
        );

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid OTP"
            });
        }

        await pool.query(
            "UPDATE otps SET is_used = TRUE WHERE id = $1",
            [savedOTP.id]
        );

        await pool.query(
            "UPDATE users SET is_verified = TRUE WHERE id = $1",
            [userId]
        );

        return res.status(200).json({
            message: "Email verified successfully!"
        });

    } catch (error) {
        console.error("Verify OTP error:", error);
        return res.status(500).json({
            message: "OTP verification failed"
        });
    }
};

module.exports = { registerUser, sendOTP, verifyOTP };