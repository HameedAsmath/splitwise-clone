import { Router } from "express";
import { requireAuth, requireGroupMembership } from "../../middleware/auth.middleware.js";
import { validate } from "../../middleware/validate.middleware.js";
import { createGroupSchema, updateGroupSchema, addMemberSchema } from "./groups.schema.js";
import * as groupsController from "./groups.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", groupsController.getMyGroups);
router.post("/", validate(createGroupSchema), groupsController.createGroup);

router.get("/:groupId", requireGroupMembership(), groupsController.getGroupById);
router.patch("/:groupId", requireGroupMembership("ADMIN"), validate(updateGroupSchema), groupsController.updateGroup);
router.delete("/:groupId", requireGroupMembership("ADMIN"), groupsController.deleteGroup);

router.post("/:groupId/members", requireGroupMembership("ADMIN"), validate(addMemberSchema), groupsController.addMember);
router.delete("/:groupId/members/:userId", requireGroupMembership("ADMIN"), groupsController.removeMember);

export default router;
