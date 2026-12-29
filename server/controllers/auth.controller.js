import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import User from '../models/user.model.js';
import Company from '../models/company.model.js';


export const registerController = async (req, res) => {
    let newCompany;
  try {
    const { name, email, password, companyName } = req.body || {};

        if (!name || !email || !password || !companyName) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || typeof companyName !== 'string') {
        return res.status(400).json({
            success: false,
            message: "All fields must be valid strings",
        });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email format",
      });
    }

    if (password.length < 8 || password.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Password must be between 8 and 100 characters long",
      });
    }

    if (name.trim().length > 100 || companyName.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name and company name cannot exceed 100 characters",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    newCompany = await Company.create({
        name: companyName,
    });

    const newUser = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      companyId: newCompany._id,
      role: 'owner',
    });

    const token = jwt.sign(
        {
            userId: newUser._id,
            companyId: newCompany._id,
            role: newUser.role,
        },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    )

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(201).json({
      success: true,
      message: "Company registered successfully!",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        companyId: newUser.companyId,
    },
    company: {
        id: newCompany._id,
        name: newCompany.name,
        },
    }); 

  } catch (error) {
    if (newCompany) {
        try {
            await Company.findByIdAndDelete(newCompany._id);
        } catch (cleanupError) {
            console.error("Error deleting company after registration failure:", cleanupError);
        }
    }
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const loginController = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({
            success: false,
            message: "Email and password must be valid strings",
        });
    }

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: "Invalid email format",
        });
    }

    if (password.length < 8 || password.length > 100) {
        return res.status(400).json({
            success: false,
            message: "Password must be between 8 and 100 characters long",
        });
    }

    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
        companyId: user.companyId,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
      },
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const logoutController = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
    });

    return res.status(200).json({
        success: true,
        message: "Logged out successfully",
    });
};


export const getMeController = (req, res) => {
    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            companyId: req.user.companyId,
        },
    });
};