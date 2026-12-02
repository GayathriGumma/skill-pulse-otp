const express = require("express");
const router = express.Router();

const {
    registerUser,
    sendOTP,
    verifyOTP
} = require("../Controllers/otpController");

// Register user
router.post("/register", registerUser);

// Resend OTP
router.post("/send", sendOTP);

// Verify OTP
router.post("/verify", verifyOTP);

module.exports = router;