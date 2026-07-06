import express from "express";
import validateSchema from "../middlewares/validateSchema.js";
import {
  listComplaints,
  createComplaintHandler,
  getComplaint,
  getCitizenComplaints,
  setComplaintSeverity,
  setComplaintStatus,
  addComment,
  getComments,
} from "../controllers/complaint.js";
import {
  complaintCreateSchema,
  complaintCommentCreateSchema,
  complaintStatusSchema,
  complaintSeveritySchema,
  complaintEvidenceUploadSchema,
} from "../schemas/complaintSchema.js";
import { uploadEvidence, uploadPhoto } from "../middlewares/upload.js";
import { uploadComplaintEvidence, getEvidenceByComplaintId } from "../controllers/evidence.js";
import { uploadSinglePhoto } from "../controllers/evidence.js";
import { requireRole, verifyToken } from "../middlewares/auth.js";

const complaintRouter = express.Router();

complaintRouter.use(verifyToken);
complaintRouter.get("/get", requireRole("police"), listComplaints);
complaintRouter.get("/mine", requireRole("citizen"), getCitizenComplaints);
complaintRouter.put("/severity", requireRole("police"), validateSchema(complaintSeveritySchema), setComplaintSeverity)
complaintRouter.get("/:id", requireRole("citizen", "police"), getComplaint);
complaintRouter.post("/create", requireRole("citizen"), validateSchema(complaintCreateSchema), createComplaintHandler);
complaintRouter.put("/status", requireRole("police"), validateSchema(complaintStatusSchema), setComplaintStatus);
complaintRouter.put("/comment", requireRole("police"), validateSchema(complaintCommentCreateSchema), addComment);
complaintRouter.get("/:id/comments", requireRole("police"), getComments);

// Evidence — multer first, Zod second (multer populates req.body for multipart)
complaintRouter.post(
  "/evidence",
  requireRole("citizen", "police"),
  uploadEvidence.array("photos", 5),
  validateSchema(complaintEvidenceUploadSchema),
  uploadComplaintEvidence
);
complaintRouter.get("/:id/evidence", requireRole("citizen", "police"), getEvidenceByComplaintId);
complaintRouter.post("/photo", requireRole("citizen", "police"), uploadPhoto.single("photo"), uploadSinglePhoto);

export default complaintRouter;