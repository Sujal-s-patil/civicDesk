import express from "express";
import {
  getTeamInfo, policeLogin, policeRegister,
  assignPolice, unassignPolice, getUserById,
} from "../controllers/police.js";
import validateSchema from "../middlewares/validateSchema.js";
import { verifyToken, requireRole } from "../middlewares/auth.js";
import { loginSchema, registerSchema, assignPoliceSchema, unassignPoliceSchema } from "../schemas/policeSchema.js";
import { authLimiter } from "../middlewares/rateLimiter.js"

const policeRouter = express.Router();
policeRouter.post("/login", authLimiter, validateSchema(loginSchema), policeLogin);
policeRouter.post("/register", authLimiter, validateSchema(registerSchema), policeRegister);
policeRouter.use(verifyToken)
policeRouter.get("/team", requireRole("police"), getTeamInfo);
policeRouter.put("/assign", requireRole("police"), validateSchema(assignPoliceSchema), assignPolice);
policeRouter.put("/unassign", requireRole("police"), validateSchema(unassignPoliceSchema), unassignPolice);
policeRouter.get("/:id", requireRole("police"), getUserById);

export default policeRouter;