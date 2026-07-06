import express from "express";
import { criminalRegister, criminalRecords, getCriminal, searchCriminals } from "../controllers/criminal.js";
import validateSchema from "../middlewares/validateSchema.js";
import { verifyToken, requireRole } from "../middlewares/auth.js";
import { criminalCreateSchema, criminalSearchSchema } from "../schemas/criminalSchema.js";

const criminalRouter = express.Router();

criminalRouter.use(verifyToken, requireRole("police"));
criminalRouter.post("/register", validateSchema(criminalCreateSchema), criminalRegister);
criminalRouter.get("/records", criminalRecords);
criminalRouter.post("/search", validateSchema(criminalSearchSchema), searchCriminals);
criminalRouter.get("/:id", getCriminal);

export default criminalRouter;