const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
// Register a new user
exports.registerUser = async (req, res) => {
  try {
    const { fullName, email, password, role, companyName } = req.body;
  if (!fullName || !email || !password || !role) {
    return res.status(400).json({ message: "Please provide all required fields." });
  }
  if (role === "employer" && !companyName) {
    return res.status(400).json({ message: "Company name is required for employers." });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters long." });
  }
  if (!["jobseeker", "employer"].includes(role)) {
    return res.status(400).json({ message: "Invalid role. Must be either 'jobseeker' or 'employer'." });
  }
  const existingUser = await User.findOne({ email: email.toLowerCase().trim()});
  if (existingUser) {
    return res.status(400).json({ message: "Email already exists." });
  }
  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    fullName: fullName.trim(),
    email: email.toLowerCase().trim(),
    password: hashedPassword,
    role: role,
    companyName: role === "employer" ? companyName.trim() : ""
  });
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "1d" });
  res.status(201).json({ message: "User registered successfully.", token, user: { id: user._id, fullName: user.fullName, 
      email: user.email, 
      role: user.role, 
      companyName: user.companyName } 
    });
  } catch (error) {
    console.error("Error registering user:", error);
    res.status(500).json({ message: "Server error. Please try again later." });
  }
};
// Login a user
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Please provide email and password." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials." });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "1d" });
    res.json({ message: "User logged in successfully.", token, user: { id: user._id, fullName: user.fullName, 
        email: user.email, 
        role: user.role, 
        companyName: user.companyName } 
      });
  } catch (error) {
    console.error("Error logging in user:", error);
    res.status(500).json({ message: "Server error. Please try again later." });
  }
};
