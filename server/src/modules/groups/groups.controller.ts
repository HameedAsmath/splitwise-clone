import type { Request, Response, NextFunction } from "express";
import * as groupsService from "./groups.service.js";
import { ok } from "../../utils/ApiResponse.js";

function groupId(req: Request): string {
  return req.params["groupId"] as string;
}

export async function createGroup(req: Request, res: Response, next: NextFunction) {
  try {
    const group = await groupsService.createGroup(req.body, req.user!.id);
    res.status(201).json(ok(group, "Group created"));
  } catch (err) {
    next(err);
  }
}

export async function getMyGroups(req: Request, res: Response, next: NextFunction) {
  try {
    const groups = await groupsService.getMyGroups(req.user!.id);
    res.json(ok(groups));
  } catch (err) {
    next(err);
  }
}

export async function getGroupById(req: Request, res: Response, next: NextFunction) {
  try {
    const group = await groupsService.getGroupById(groupId(req));
    res.json(ok(group));
  } catch (err) {
    next(err);
  }
}

export async function updateGroup(req: Request, res: Response, next: NextFunction) {
  try {
    const group = await groupsService.updateGroup(groupId(req), req.body);
    res.json(ok(group, "Group updated"));
  } catch (err) {
    next(err);
  }
}

export async function deleteGroup(req: Request, res: Response, next: NextFunction) {
  try {
    await groupsService.deleteGroup(groupId(req));
    res.json(ok(null, "Group deleted"));
  } catch (err) {
    next(err);
  }
}

export async function addMember(req: Request, res: Response, next: NextFunction) {
  try {
    const member = await groupsService.addMember(groupId(req), req.body.email as string);
    res.status(201).json(ok(member, "Member added"));
  } catch (err) {
    next(err);
  }
}

export async function removeMember(req: Request, res: Response, next: NextFunction) {
  try {
    await groupsService.removeMember(
      groupId(req),
      req.params["userId"] as string,
      req.user!.id
    );
    res.json(ok(null, "Member removed"));
  } catch (err) {
    next(err);
  }
}
