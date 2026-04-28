import { Router } from "express";
import multer from "multer";
import path from "path";
import { requireAuth } from "../../middleware/auth.middleware.js";
import * as usersController from "./users.controller.js";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, "uploads/");
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WebP and GIF images are allowed"));
    }
  },
});

const router = Router();

router.use(requireAuth);

router.get("/search", usersController.searchUsers);
router.get("/me/telegram", usersController.getTelegramStatus);
router.post("/me/telegram-token", usersController.generateTelegramToken);
router.get("/:id", usersController.getUserById);
router.patch("/me", usersController.updateProfile);
router.post("/me/avatar", upload.single("avatar"), usersController.uploadAvatar);

export default router;
