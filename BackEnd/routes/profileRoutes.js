
import express from "express";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Profile route working",
    user: req.user
  });
});

router.put("/", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Profile update route working"
  });
});

export default router;
