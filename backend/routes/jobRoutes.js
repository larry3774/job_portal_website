const express = require("express");
const router = express.Router();

const {
  createJob,
  getJobs,
  getJobById,
  getMyJobs,
  updateJob,
  deleteJob
} = require("../controllers/jobController");

const {
  protect,
  authorizeRoles
} = require("../Middleware/authMiddleware");

router.get("/", getJobs);

router.get(
  "/my-jobs",
  protect,
  authorizeRoles("employer"),
  getMyJobs
);

router.get("/:id", getJobById);

router.post(
  "/",
  protect,
  authorizeRoles("employer"),
  createJob
);

router.put(
  "/:id",
  protect,
  authorizeRoles("employer"),
  updateJob
);

router.delete(
  "/:id",
  protect,
  authorizeRoles("employer"),
  deleteJob
);

module.exports = router;