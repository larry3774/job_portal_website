const Application = require("../models/Application");
const Job = require("../models/Job");

const cloudinary = require("../config/cloudinary");
const { Readable } = require("stream");

exports.applyForJob = async (req, res) => {
  try {
    const { coverLetter } = req.body;
    const { jobId } = req.params;

    if (!coverLetter || !coverLetter.trim()) {
      return res.status(400).json({
        message: "Please provide a cover letter."
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please upload your CV in PDF or DOCX format."
      });
    }

    const job = await Job.findOne({
      _id: jobId,
      status: "Open",
      $or: [
        { deadline: { $exists: false } },
        { deadline: null },
        { deadline: { $gt: new Date() } }
      ]
    });

    if (!job) {
      return res.status(404).json({
        message: "This job is unavailable or its deadline has passed."
      });
    }

    const existingApplication = await Application.findOne({
      job: job._id,
      applicant: req.user._id
    });

    if (existingApplication) {
      return res.status(409).json({
        message: "You have already applied for this job."
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "jobNest_cvs",
          resource_type: "raw"
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      Readable.from(req.file.buffer).pipe(uploadStream);
    });

    const application = await Application.create({
      job: job._id,
      applicant: req.user._id,
      coverLetter: coverLetter.trim(),
      cvUrl: uploadResult.secure_url
    });

    res.status(201).json({
      message: "Your application was submitted successfully!",
      application
    });

  } catch (error) {
    console.error("Application error:", error);

    res.status(500).json({
      message: "Unable to submit your application."
    });
  }
};

// Job seeker views their own applications
exports.getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({
      applicant: req.user._id
    })
      .populate("job")
      .sort({ createdAt: -1 });

    res.json({
      count: applications.length,
      applications
    });

  } catch (error) {
    console.error("Get applications error:", error);

    res.status(500).json({
      message: "Unable to retrieve your applications."
    });
  }
};


// Employer views applications for a particular job
exports.getJobApplications = async (req, res) => {
  try {
    const job = await Job.findOne({
      _id: req.params.jobId,
      employer: req.user._id
    });

    if (!job) {
      return res.status(404).json({
        message: "Job not found or you do not own this job."
      });
    }

    const applications = await Application.find({
      job: job._id
    })
      .populate("applicant", "fullName email")
      .populate("job", "title companyName")
      .sort({ createdAt: -1 });

    res.json({
      count: applications.length,
      applications
    });

  } catch (error) {
    console.error("Get job applications error:", error);

    res.status(500).json({
      message: "Unable to retrieve job applications."
    });
  }
};


exports.updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Reviewed",
      "Shortlisted",
      "Rejected"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid application status."
      });
    }

    const application = await Application.findById(
      req.params.applicationId
    ).populate("job");

    if (!application) {
      return res.status(404).json({
        message: "Application not found."
      });
    }

    if (
      !application.job ||
      application.job.employer.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "You are not authorized to update this application."
      });
    }

    application.status = status;
    await application.save();

    res.json({
      message: "Application status updated successfully!",
      application
    });

  } catch (error) {
    console.error("Update application status error:", error);

    res.status(500).json({
      message: "Unable to update application status."
    });
  }
}; 