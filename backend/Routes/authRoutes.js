const express = require("express");
const router = express.Router();

const { loginUser } = require("../Controllers/authController");

// Login API
router.post("/login", loginUser);

module.exports = router;