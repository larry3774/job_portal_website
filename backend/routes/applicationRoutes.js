const express = require("express");
const router = express.Router();
const upload = require("../middleware/uploadMiddleware");

const {
  applyForJob,
  getMyApplications,
  getJobApplications,
  updateApplicationStatus
} = require("../controllers/applicationController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

router.post(
  "/:jobId",
  protect,
  authorizeRoles("jobseeker"),
  upload.single("cv"),
  applyForJob
);

router.get(
  "/my-applications",
  protect,
  authorizeRoles("jobseeker"),
  getMyApplications
);

router.get(
  "/job/:jobId",
  protect,
  authorizeRoles("employer"),
  getJobApplications
);

router.put(
  "/:applicationId/status",
  protect,
  authorizeRoles("employer"),
  updateApplicationStatus
);

module.exports = router;