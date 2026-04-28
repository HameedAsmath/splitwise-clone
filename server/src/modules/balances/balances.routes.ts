import { Router } from "express";
import { requireGroupMembership } from "../../middleware/auth.middleware.js";
import * as balancesController from "./balances.controller.js";

// Mounted under /api/groups/:groupId — requireAuth from parent
const router = Router({ mergeParams: true });

router.get("/balances", requireGroupMembership(), balancesController.getGroupBalances);
router.post("/settle", requireGroupMembership(), balancesController.recordSettlement);

export default router;
