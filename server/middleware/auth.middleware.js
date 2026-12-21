import jwt from "jsonwebtoken";
import User from "../models/user.model.js";


export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
        req.user = user;
        next();
        return res.status(401).json({
            success: false,
            message: "User no longer exists",
        });
    }

  } catch (error) {
    if (
        error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError"
    ) {
        return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
        });
    }

    console.error("Authentication error:", error);

    return res.status(500).json({
        success: false,
        message: "Internal server error",
      });
    }
};