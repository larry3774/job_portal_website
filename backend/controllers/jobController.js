const Job = require("../models/Job");

exports.createJob = async (req, res) => {
  try {
    const {
      title,
      description,
      location,
      jobType,
      salary,
      requirements,
      deadline
    } = req.body;

    if (!title || !description || !location || !jobType) {
      return res.status(400).json({
        message: "Please provide all required job details."
      });
    }

    if (
      deadline &&
      (Number.isNaN(Date.parse(deadline)) ||
        new Date(deadline) <= new Date())
    ) {
      return res.status(400).json({
        message: "Please provide a valid future application deadline."
      });
    }

    const job = await Job.create({
      title,
      companyName: req.user.companyName,
      description,
      location,
      jobType,
      salary: salary || "Negotiable",
      requirements: requirements || [],
      employer: req.user._id,
      deadline: deadline || undefined
    });

    res.status(201).json({
      message: "Job posted successfully!",
      job
    });

  } catch (error) {
    console.error("Create job error:", error);

    res.status(500).json({
      message: "Unable to post job."
    });
  }
};

exports.getJobs = async (req, res) => {
  try {
    const { search, location, jobType } = req.query;

    const filter = {
      status: "Open",
      $or: [
        { deadline: { $exists: false } },
        { deadline: null },
        { deadline: { $gt: new Date() } }
      ]
    };

    if (search) {
      filter.$and = [
        {
          $or: [
            { title: { $regex: search, $options: "i" } },
            { companyName: { $regex: search, $options: "i" } },
            { description: { $regex: search, $options: "i" } }
          ]
        }
      ];
    }

    if (location) {
      filter.location = {
        $regex: location,
        $options: "i"
      };
    }

    if (jobType) {
      filter.jobType = jobType;
    }

    const jobs = await Job.find(filter)
      .populate("employer", "fullName companyName")
      .sort({ createdAt: -1 });

    res.json({
      count: jobs.length,
      jobs
    });

  } catch (error) {
    console.error("Get jobs error:", error);

    res.status(500).json({
      message: "Unable to retrieve jobs."
    });
  }
};

exports.getJobById = async (req, res) => {
  try {
    const job = await Job.findOne({
      _id: req.params.id,
      status: "Open"
    }).populate("employer", "fullName companyName");

    if (!job) {
      return res.status(404).json({
        message: "Job not found or no longer available."
      });
    }

    res.json({ job });

  } catch (error) {
    res.status(500).json({
      message: "Unable to retrieve job."
    });
  }
};

exports.getMyJobs = async (req, res) => {
  try {
    const jobs = await Job.find({
      employer: req.user._id
    }).sort({ createdAt: -1 });

    res.json({
      count: jobs.length,
      jobs
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to retrieve your jobs."
    });
  }
};

exports.updateJob = async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "description",
      "location",
      "jobType",
      "salary",
      "requirements",
      "deadline",
      "status"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const job = await Job.findOneAndUpdate(
      {
        _id: req.params.id,
        employer: req.user._id
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!job) {
      return res.status(404).json({
        message: "Job not found or you do not own this job."
      });
    }

    res.json({
      message: "Job updated successfully!",
      job
    });

  } catch (error) {
    res.status(400).json({
      message: "Unable to update job. Check your details."
    });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findOneAndDelete({
      _id: req.params.id,
      employer: req.user._id
    });

    if (!job) {
      return res.status(404).json({
        message: "Job not found or you do not own this job."
      });
    }

    res.json({
      message: "Job deleted successfully!"
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to delete job."
    });
  }
};