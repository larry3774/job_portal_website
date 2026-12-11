const API_BASE_URL = "http://localhost:5000/api";

const $ = (selector) => document.querySelector(selector);

const modalBackdrop = $("#modalBackdrop");
const modalTitle = $("#modalTitle");
const modalIntro = $("#modalIntro");
const modalContent = $("#modalContent");
const modalSwitch = $("#modalSwitch");
const toastElement = $("#toast");

let jobs = [];
let currentUser = JSON.parse(sessionStorage.getItem("cb_user") || "null");
let token = sessionStorage.getItem("cb_token");

let currentModalMode = "";
let selectedJobId = null;
let toastTimer;


async function apiRequest(endpoint, options = {}) {
  const headers = {
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }


  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers["Content-Type"]
  ) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong. Please try again.");
  }

  return data;
}


function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[character];
  });
}

function showToast(message) {
  toastElement.textContent = message;
  toastElement.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toastElement.classList.remove("show");
  }, 3500);
}

function setButtonLoading(button, loading, originalText = "") {
  if (!button) return;

  button.disabled = loading;
  button.textContent = loading ? "Please wait..." : originalText;
}

function saveSession(user, userToken) {
  currentUser = user;
  token = userToken;

  sessionStorage.setItem("cb_user", JSON.stringify(user));
  sessionStorage.setItem("cb_token", userToken);

  updateHeader();
}

function clearSession() {
  currentUser = null;
  token = null;

  sessionStorage.removeItem("cb_user");
  sessionStorage.removeItem("cb_token");

  updateHeader();
}


function updateHeader() {
  const loginButton = $("#openLogin");
  const registerButton = $("#openRegister");
  const postJobButton = $("#postJobBtn");

  if (currentUser) {
    loginButton.textContent = "My Dashboard";
    registerButton.textContent = "Log Out";

    postJobButton.hidden = currentUser.role !== "employer";
  } else {
    loginButton.textContent = "Log In";
    registerButton.textContent = "Get Started";

    postJobButton.hidden = true;
  }
}

const mobileMenuToggle = $("#mobileMenuToggle");
const mainNav = $("#mainNav");

mobileMenuToggle.addEventListener("click", () => {
  const isOpen = mainNav.classList.toggle("open");

  mobileMenuToggle.setAttribute("aria-expanded", String(isOpen));
  mobileMenuToggle.setAttribute(
    "aria-label",
    isOpen ? "Close navigation menu" : "Open navigation menu"
  );
});

function closeMobileMenu() {
  mainNav.classList.remove("open");
  mobileMenuToggle.setAttribute("aria-expanded", "false");
  mobileMenuToggle.setAttribute("aria-label", "Open navigation menu");
}

mainNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMobileMenu);
});



function openModal(title, intro = "") {
  modalTitle.textContent = title;
  modalIntro.textContent = intro;

  modalBackdrop.hidden = false;
  document.body.style.overflow = "hidden";

  $("#closeModal").focus();
}

function closeModal() {
  modalBackdrop.hidden = true;
  document.body.style.overflow = "";

  modalContent.innerHTML = "";
  modalSwitch.innerHTML = "";

  currentModalMode = "";
  selectedJobId = null;
}

$("#closeModal").addEventListener("click", closeModal);

modalBackdrop.addEventListener("click", (event) => {
  if (event.target === modalBackdrop) {
    closeModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modalBackdrop.hidden) {
    closeModal();
  }
});


function showLoginForm() {
  currentModalMode = "login";

  openModal(
    "Welcome Back",
    "Log in to access your CareerBridge account."
  );

  modalContent.innerHTML = `
    <form id="loginForm">

      <div class="form-group">
        <label for="loginEmail">Email Address</label>
        <input
          type="email"
          id="loginEmail"
          name="email"
          placeholder="Enter your email"
          autocomplete="email"
          required
        >
      </div>

      <div class="form-group">
        <label for="loginPassword">Password</label>
        <input
          type="password"
          id="loginPassword"
          name="password"
          placeholder="Enter your password"
          autocomplete="current-password"
          required
        >
      </div>

      <button type="submit" class="btn btn-primary">
        Log In
      </button>

    </form>
  `;

  modalSwitch.innerHTML = `
    Don't have an account?
    <button type="button" id="switchToRegister">Register</button>
  `;

  $("#loginForm").addEventListener("submit", handleLogin);

  $("#switchToRegister").addEventListener("click", showRegisterForm);
}

async function handleLogin(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const originalText = button.textContent;

  const email = $("#loginEmail").value.trim();
  const password = $("#loginPassword").value;

  setButtonLoading(button, true, originalText);

  try {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    });

    saveSession(data.user, data.token);

    closeModal();
    showToast("Login successful. Welcome back!");

    if (currentUser.role === "employer") {
      showDashboard();
    } else {
      loadJobs();
    }
  } catch (error) {
    showToast(error.message);
  } finally {
    setButtonLoading(button, false, originalText);
  }
}



function showRegisterForm(selectedRole = "") {
  currentModalMode = "register";

  openModal(
    "Create Your Account",
    "Join CareerBridge and get started."
  );

  modalContent.innerHTML = `
    <form id="registerForm">

      <div class="form-group">
        <label for="registerName">Full Name</label>
        <input
          type="text"
          id="registerName"
          name="fullName"
          placeholder="Enter your full name"
          autocomplete="name"
          required
        >
      </div>

      <div class="form-group">
        <label for="registerEmail">Email Address</label>
        <input
          type="email"
          id="registerEmail"
          name="email"
          placeholder="Enter your email"
          autocomplete="email"
          required
        >
      </div>

      <div class="form-group">
        <label for="registerPassword">Password</label>
        <input
          type="password"
          id="registerPassword"
          name="password"
          placeholder="Create a password"
          autocomplete="new-password"
          minlength="6"
          required
        >
      </div>

      <div class="form-group">
        <label for="registerRole">I want to:</label>
        <select id="registerRole" name="role" required>
          <option value="">Select account type</option>
          <option value="jobseeker">Find a Job</option>
          <option value="employer">Hire Employees</option>
        </select>
      </div>

      <div class="form-group" id="companyNameGroup" hidden>
        <label for="companyName">Company Name</label>
        <input
          type="text"
          id="companyName"
          name="companyName"
          placeholder="Enter your company name"
        >
      </div>

      <button type="submit" class="btn btn-primary">
        Create Account
      </button>

    </form>
  `;

  modalSwitch.innerHTML = `
    Already have an account?
    <button type="button" id="switchToLogin">Log In</button>
  `;

  const roleSelect = $("#registerRole");

  if (selectedRole) {
    roleSelect.value = selectedRole;
  }

  updateCompanyField();

  roleSelect.addEventListener("change", updateCompanyField);

  $("#registerForm").addEventListener("submit", handleRegister);

  $("#switchToLogin").addEventListener("click", showLoginForm);
}

function updateCompanyField() {
  const role = $("#registerRole").value;
  const companyGroup = $("#companyNameGroup");
  const companyInput = $("#companyName");

  companyGroup.hidden = role !== "employer";
  companyInput.required = role === "employer";
}

async function handleRegister(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const originalText = button.textContent;

  const fullName = $("#registerName").value.trim();
  const email = $("#registerEmail").value.trim();
  const password = $("#registerPassword").value;
  const role = $("#registerRole").value;
  const companyName = $("#companyName").value.trim();

  if (role === "employer" && !companyName) {
    showToast("Please enter your company name.");
    return;
  }

  const registrationData = {
    fullName,
    email,
    password,
    role
  };

  if (role === "employer") {
    registrationData.companyName = companyName;
  }

  setButtonLoading(button, true, originalText);

  try {
    const data = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(registrationData)
    });


    if (data.token && data.user) {
      saveSession(data.user, data.token);
      closeModal();
      showToast("Account created successfully!");

      if (currentUser.role === "employer") {
        showDashboard();
      } else {
        loadJobs();
      }
    } else {
      showToast(data.message || "Registration successful. Please log in.");
      showLoginForm();
    }
  } catch (error) {
    showToast(error.message);
  } finally {
    setButtonLoading(button, false, originalText);
  }
}


async function loadJobs() {
  const jobGrid = $("#jobGrid");
  const jobCount = $("#jobCount");

  jobGrid.innerHTML = "";
  jobCount.textContent = "Loading available jobs...";

  try {
    const data = await apiRequest("/jobs");

    jobs = Array.isArray(data.jobs) ? data.jobs : [];

    renderJobs();
  } catch (error) {
    jobCount.textContent = "Unable to load jobs.";

    jobGrid.innerHTML = `
      <div class="empty-state">
        <h3>Could not load jobs</h3>
        <p>${escapeHTML(error.message)}</p>
        <button type="button" class="btn btn-outline" id="retryJobs">
          Try Again
        </button>
      </div>
    `;

    $("#retryJobs").addEventListener("click", loadJobs);
  }
}

function renderJobs() {
  const jobGrid = $("#jobGrid");
  const emptyState = $("#emptyState");
  const jobCount = $("#jobCount");

  const keyword = $("#searchInput").value.trim().toLowerCase();
  const location = $("#locationFilter").value.trim().toLowerCase();
  const type = $("#typeFilter").value;
  const sortOrder = $("#sortJobs").value;

  let filteredJobs = jobs.filter((job) => {
    const matchesKeyword =
      !keyword ||
      `${job.title || ""} ${job.companyName || ""} ${job.description || ""}`
        .toLowerCase()
        .includes(keyword);

    const matchesLocation =
      !location ||
      (job.location || "").toLowerCase().includes(location);

    const matchesType =
      !type || job.jobType === type;

    return matchesKeyword && matchesLocation && matchesType;
  });

  filteredJobs.sort((a, b) => {
    const dateA = new Date(a.createdAt || 0);
    const dateB = new Date(b.createdAt || 0);

    return sortOrder === "newest"
      ? dateB - dateA
      : dateA - dateB;
  });

  jobCount.textContent =
    `${filteredJobs.length} job${filteredJobs.length === 1 ? "" : "s"} found`;

  if (filteredJobs.length === 0) {
    jobGrid.innerHTML = "";
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  jobGrid.innerHTML = filteredJobs.map((job) => {
    const jobId = escapeHTML(job._id);
    const title = escapeHTML(job.title);
    const company = escapeHTML(job.companyName);
    const locationName = escapeHTML(job.location);
    const jobType = escapeHTML(job.jobType);
    const salary = escapeHTML(job.salary || "Negotiable");
    const description = escapeHTML(job.description || "");

    const applyButton = currentUser?.role === "jobseeker"
      ? `<button type="button" class="btn btn-primary apply-job" data-id="${jobId}">Apply Now</button>`
      : !currentUser
        ? `<button type="button" class="btn btn-primary login-to-apply">Apply Now</button>`
        : "";

    return `
      <article class="job-card">

        <h3>${title}</h3>

        <p class="job-company">${company}</p>

        <p>${locationName}</p>

        <div class="job-meta">
          <span>${jobType}</span>
          <span>${salary}</span>
        </div>

        <p>${description}</p>

        <div class="job-card-actions">
          ${applyButton}
          <button
            type="button"
            class="btn btn-outline view-job"
            data-id="${jobId}"
          >
            View Details
          </button>
        </div>

      </article>
    `;
  }).join("");
}

function showJobDetails(jobId) {
  const job = jobs.find((item) => item._id === jobId);

  if (!job) {
    showToast("Job details could not be found.");
    return;
  }

  openModal(
    job.title,
    `${job.companyName || ""} · ${job.location || ""}`
  );

  modalContent.innerHTML = `
    <div class="dashboard">

      <div class="dashboard-card">
        <h3>Job Description</h3>
        <p>${escapeHTML(job.description || "No description provided.")}</p>
      </div>

      <div class="dashboard-card">
        <h3>Job Information</h3>
        <p><strong>Company:</strong> ${escapeHTML(job.companyName)}</p>
        <p><strong>Location:</strong> ${escapeHTML(job.location)}</p>
        <p><strong>Job Type:</strong> ${escapeHTML(job.jobType)}</p>
        <p><strong>Salary:</strong> ${escapeHTML(job.salary || "Negotiable")}</p>
        <p><strong>Status:</strong> ${escapeHTML(job.status || "Open")}</p>
      </div>

      <div class="dashboard-card">
        <h3>Requirements</h3>
        <p>${
          Array.isArray(job.requirements)
            ? escapeHTML(job.requirements.join(", "))
            : "No requirements listed."
        }</p>
      </div>

      ${
        currentUser?.role === "jobseeker"
          ? `<button type="button" class="btn btn-primary" id="detailsApplyButton">Apply for This Job</button>`
          : !currentUser
            ? `<button type="button" class="btn btn-primary" id="detailsLoginButton">Log In to Apply</button>`
            : ""
      }

    </div>
  `;

  if ($("#detailsApplyButton")) {
    $("#detailsApplyButton").addEventListener("click", () => {
      showApplyForm(jobId);
    });
  }

  if ($("#detailsLoginButton")) {
    $("#detailsLoginButton").addEventListener("click", showLoginForm);
  }
}


function showApplyForm(jobId) {
  if (!currentUser) {
    showToast("Please log in to apply for this job.");
    showLoginForm();
    return;
  }

  if (currentUser.role !== "jobseeker") {
    showToast("Only job seekers can apply for jobs.");
    return;
  }

  selectedJobId = jobId;
  currentModalMode = "apply";

  const job = jobs.find((item) => item._id === jobId);

  openModal(
    "Apply for Job",
    `Submit your application for ${job?.title || "this position"}.`
  );

  modalContent.innerHTML = `
    <form id="applyForm">

      <div class="form-group">
        <label for="coverLetter">Cover Letter</label>
        <textarea
          id="coverLetter"
          name="coverLetter"
          placeholder="Tell the employer why you are suitable for this job..."
          required
        ></textarea>
      </div>

      <div class="form-group">
        <label for="cv">Upload Your CV</label>
        <input
          type="file"
          id="cv"
          name="cv"
          accept=".pdf,.doc,.docx"
          required
        >
        <span class="form-help">
          Upload your CV in an accepted format.
        </span>
      </div>

      <button type="submit" class="btn btn-primary">
        Submit Application
      </button>

    </form>
  `;

  modalSwitch.innerHTML = "";

  $("#applyForm").addEventListener("submit", handleApply);
}

async function handleApply(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const originalText = button.textContent;

  const coverLetter = $("#coverLetter").value.trim();
  const cvFile = $("#cv").files[0];

  if (!coverLetter) {
    showToast("Please enter your cover letter.");
    return;
  }

  if (!cvFile) {
    showToast("Please select your CV.");
    return;
  }

  const allowedExtensions = ["pdf", "doc", "docx"];
  const extension = cvFile.name.split(".").pop().toLowerCase();

  if (!allowedExtensions.includes(extension)) {
    showToast("Please upload a PDF, DOC or DOCX file.");
    return;
  }

  const formData = new FormData();

  formData.append("coverLetter", coverLetter);
  formData.append("cv", cvFile);

  setButtonLoading(button, true, originalText);

  try {
    const data = await apiRequest(
      `/applications/${encodeURIComponent(selectedJobId)}`,
      {
        method: "POST",
        body: formData
      }
    );

    closeModal();
    showToast(data.message || "Your application was submitted successfully!");
  } catch (error) {
    showToast(error.message);
  } finally {
    setButtonLoading(button, false, originalText);
  }
}


function showPostJobForm() {
  if (!currentUser || currentUser.role !== "employer") {
    showToast("Please log in as an employer to post a job.");
    return;
  }

  currentModalMode = "post";

  openModal(
    "Post a New Job",
    "Provide the details of the opportunity you are offering."
  );

  modalContent.innerHTML = `
    <form id="postJobForm">

      <div class="form-group">
        <label for="jobTitle">Job Title</label>
        <input
          type="text"
          id="jobTitle"
          name="title"
          placeholder="e.g. Frontend Developer"
          required
        >
      </div>

      <div class="form-group">
        <label for="jobLocation">Location</label>
        <input
          type="text"
          id="jobLocation"
          name="location"
          placeholder="e.g. Lagos"
          required
        >
      </div>

      <div class="form-group">
        <label for="jobType">Job Type</label>
        <select id="jobType" name="jobType" required>
          <option value="">Select job type</option>
          <option value="Full-time">Full-time</option>
          <option value="Part-time">Part-time</option>
          <option value="Contract">Contract</option>
          <option value="Internship">Internship</option>
        </select>
      </div>

      <div class="form-group">
        <label for="jobSalary">Salary</label>
        <input
          type="text"
          id="jobSalary"
          name="salary"
          placeholder="e.g. ₦250,000 monthly"
        >
      </div>

      <div class="form-group">
        <label for="jobDescription">Job Description</label>
        <textarea
          id="jobDescription"
          name="description"
          placeholder="Describe the job responsibilities..."
          required
        ></textarea>
      </div>

      <div class="form-group">
        <label for="jobRequirements">Requirements</label>
        <textarea
          id="jobRequirements"
          name="requirements"
          placeholder="Enter each requirement on a new line."
        ></textarea>
      </div>

      <div class="form-group">
        <label for="jobDeadline">Application Deadline</label>
        <input
          type="date"
          id="jobDeadline"
          name="deadline"
        >
      </div>

      <button type="submit" class="btn btn-primary">
        Publish Job
      </button>

    </form>
  `;

  $("#postJobForm").addEventListener("submit", handlePostJob);
}

async function handlePostJob(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const originalText = button.textContent;

  const requirementsText = $("#jobRequirements").value.trim();

  const jobData = {
    title: $("#jobTitle").value.trim(),
    location: $("#jobLocation").value.trim(),
    jobType: $("#jobType").value,
    salary: $("#jobSalary").value.trim() || "Negotiable",
    description: $("#jobDescription").value.trim(),
    requirements: requirementsText
      ? requirementsText.split("\n").map((item) => item.trim()).filter(Boolean)
      : []
  };

  const deadline = $("#jobDeadline").value;

  if (deadline) {
    jobData.deadline = deadline;
  }

  setButtonLoading(button, true, originalText);

  try {
    const data = await apiRequest("/jobs", {
      method: "POST",
      body: JSON.stringify(jobData)
    });

    closeModal();
    showToast(data.message || "Job posted successfully!");

    await loadJobs();
  } catch (error) {
    showToast(error.message);
  } finally {
    setButtonLoading(button, false, originalText);
  }
}


async function showDashboard() {
  if (!currentUser) {
    showLoginForm();
    return;
  }

  openModal(
    "My Dashboard",
    `Welcome, ${currentUser.fullName || "User"}.`
  );

  modalContent.innerHTML = `
    <div class="dashboard">
      <div class="dashboard-card">
        <h3>${escapeHTML(currentUser.fullName || "")}</h3>
        <p>${escapeHTML(currentUser.email || "")}</p>
        <p>Account type: ${escapeHTML(currentUser.role)}</p>
        ${
          currentUser.companyName
            ? `<p>Company: ${escapeHTML(currentUser.companyName)}</p>`
            : ""
        }
      </div>

      <div id="dashboardContent">
        <p>Loading your dashboard...</p>
      </div>

      <div class="dashboard-actions">
        ${
          currentUser.role === "employer"
            ? `<button type="button" class="btn btn-primary" id="dashboardPostJob">Post a Job</button>`
            : ""
        }

        <button type="button" class="btn btn-outline" id="dashboardLogout">
          Log Out
        </button>
      </div>
    </div>
  `;

  $("#dashboardLogout").addEventListener("click", () => {
    clearSession();
    closeModal();
    showToast("You have logged out.");
    loadJobs();
  });

  if ($("#dashboardPostJob")) {
    $("#dashboardPostJob").addEventListener("click", showPostJobForm);
  }

  if (currentUser.role === "jobseeker") {
    await loadMyApplications();
  } else {
    await loadMyJobs();
  }
}


async function loadMyApplications() {
  const container = $("#dashboardContent");

  try {
    const data = await apiRequest("/applications/my-applications");

    const applications = Array.isArray(data.applications)
      ? data.applications
      : Array.isArray(data)
        ? data
        : [];

    if (applications.length === 0) {
      container.innerHTML = `
        <div class="dashboard-card">
          <h3>My Applications</h3>
          <p>You have not applied for any jobs yet.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="dashboard-card">
        <h3>My Applications</h3>

        ${applications.map((application) => {
          const job = application.job || {};
          const jobTitle = typeof application.job === "string"
            ? "Job application"
            : job.title || "Job application";

          return `
            <div class="application-item">
              <h3>${escapeHTML(jobTitle)}</h3>
              <p>Status:</p>
              <span class="application-status">
                ${escapeHTML(application.status || "Pending")}
              </span>
            </div>
          `;
        }).join("")}
      </div>
    `;
  } catch (error) {
    container.innerHTML = `
      <div class="dashboard-card">
        <h3>My Applications</h3>
        <p>${escapeHTML(error.message)}</p>
      </div>
    `;
  }
}


async function loadMyJobs() {
  const container = $("#dashboardContent");

  try {
    const data = await apiRequest("/jobs/my-jobs");

    const employerJobs = Array.isArray(data.jobs)
      ? data.jobs
      : [];

    if (employerJobs.length === 0) {
      container.innerHTML = `
        <div class="dashboard-card">
          <h3>My Job Posts</h3>
          <p>You have not posted any jobs yet.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="dashboard-card">
        <h3>My Job Posts</h3>

        ${employerJobs.map((job) => `
          <div class="application-item">
            <h3>${escapeHTML(job.title)}</h3>
            <p>${escapeHTML(job.location || "")}</p>
            <p>Status: ${escapeHTML(job.status || "Open")}</p>

            <button
              type="button"
              class="btn btn-outline view-applications"
              data-id="${escapeHTML(job._id)}"
            >
              View Applications
            </button>
          </div>
        `).join("")}
      </div>
    `;

    container.querySelectorAll(".view-applications").forEach((button) => {
      button.addEventListener("click", () => {
        loadJobApplications(button.dataset.id);
      });
    });
  } catch (error) {
    container.innerHTML = `
      <div class="dashboard-card">
        <h3>My Job Posts</h3>
        <p>${escapeHTML(error.message)}</p>
      </div>
    `;
  }
}

async function loadJobApplications(jobId) {
  const container = $("#dashboardContent");

  container.innerHTML = `
    <div class="dashboard-card">
      <h3>Loading applications...</h3>
    </div>
  `;

  try {
    const data = await apiRequest(
      `/applications/job/${encodeURIComponent(jobId)}`
    );

    const applications = Array.isArray(data.applications)
      ? data.applications
      : [];

    if (applications.length === 0) {
      container.innerHTML = `
        <div class="dashboard-card">
          <h3>Applications</h3>
          <p>No applications have been submitted for this job yet.</p>
          <button type="button" class="btn btn-outline" id="backToJobs">
            Back to My Jobs
          </button>
        </div>
      `;

      $("#backToJobs").addEventListener("click", loadMyJobs);
      return;
    }

    container.innerHTML = `
      <div class="dashboard-card">
        <h3>Applications Received</h3>

        ${applications.map((application) => {
          const applicant = application.applicant || {};

          return `
            <div class="application-item">
              <h3>${escapeHTML(applicant.fullName || "Applicant")}</h3>
              <p>${escapeHTML(applicant.email || "")}</p>
              <p>Cover Letter: ${escapeHTML(application.coverLetter || "")}</p>

              <p>
                Current Status:
                <strong>${escapeHTML(application.status || "Pending")}</strong>
              </p>

              <div class="form-group">
                <label for="status-${escapeHTML(application._id)}">
                  Update Application Status
                </label>

                <select
                  id="status-${escapeHTML(application._id)}"
                  class="application-status-select"
                >
                  <option value="Pending">Pending</option>
                  <option value="Reviewed">Reviewed</option>
                  <option value="Shortlisted">Shortlisted</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <button
                type="button"
                class="btn btn-primary update-application-status"
                data-id="${escapeHTML(application._id)}"
              >
                Update Status
              </button>
            </div>
          `;
        }).join("")}

        <button type="button" class="btn btn-outline" id="backToJobs">
          Back to My Jobs
        </button>
      </div>
    `;

    applications.forEach((application) => {
      const statusSelect = $(`#status-${application._id}`);

      if (statusSelect) {
        statusSelect.value = application.status || "Pending";
      }
    });

    container.querySelectorAll(".update-application-status").forEach((button) => {
      button.addEventListener("click", () => {
        updateApplicationStatus(button.dataset.id, button);
      });
    });

    $("#backToJobs").addEventListener("click", loadMyJobs);
  } catch (error) {
    container.innerHTML = `
      <div class="dashboard-card">
        <p>${escapeHTML(error.message)}</p>
        <button type="button" class="btn btn-outline" id="backToJobs">
          Back to My Jobs
        </button>
      </div>
    `;

    $("#backToJobs").addEventListener("click", loadMyJobs);
  }
}

async function updateApplicationStatus(applicationId, button) {
  const statusSelect = $(`#status-${applicationId}`);

  if (!statusSelect) return;

  const status = statusSelect.value;
  const originalText = button.textContent;

  setButtonLoading(button, true, originalText);

  try {
    const data = await apiRequest(
      `/applications/${encodeURIComponent(applicationId)}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status })
      }
    );

    const applicationItem = button.closest(".application-item");
    const statusText = applicationItem.querySelector("p strong");
    if (statusText) {
      statusText.textContent = status;
    }
    showToast(data.message || "Application status updated successfully.");

    const jobId = $("#backToJobs") ? null : undefined;
  
    if (jobId === null) {
      const currentHeading = containerHeading();
      if (currentHeading) {
      }
    }
  } catch (error) {
    showToast(error.message);
  } finally {
    setButtonLoading(button, false, originalText);
  }
}

function containerHeading() {
  return $("#dashboardContent h3")?.textContent || "";
}


$("#openLogin").addEventListener("click", () => {
  closeMobileMenu();

  if (currentUser) {
    showDashboard();
  } else {
    showLoginForm();
  }
});

$("#openRegister").addEventListener("click", () => {
  closeMobileMenu();

  if (currentUser) {
    clearSession();
    showToast("You have logged out.");
    loadJobs();
  } else {
    showRegisterForm();
  }
});

$("#heroEmployer").addEventListener("click", () => {
  showRegisterForm("employer");
});

$("#seekerRegister").addEventListener("click", () => {
  showRegisterForm("jobseeker");
});

$("#employerRegister").addEventListener("click", () => {
  showRegisterForm("employer");
});

$("#postJobBtn").addEventListener("click", showPostJobForm);

$("#searchBtn").addEventListener("click", renderJobs);

$("#searchInput").addEventListener("input", renderJobs);

$("#locationFilter").addEventListener("input", renderJobs);

$("#typeFilter").addEventListener("change", renderJobs);

$("#sortJobs").addEventListener("change", renderJobs);

$("#clearFilters").addEventListener("click", () => {
  $("#searchInput").value = "";
  $("#locationFilter").value = "";
  $("#typeFilter").value = "";
  $("#sortJobs").value = "newest";

  renderJobs();
});

$("#jobGrid").addEventListener("click", (event) => {
  const applyButton = event.target.closest(".apply-job");
  const viewButton = event.target.closest(".view-job");
  const loginButton = event.target.closest(".login-to-apply");

  if (applyButton) {
    showApplyForm(applyButton.dataset.id);
  }

  if (viewButton) {
    showJobDetails(viewButton.dataset.id);
  }

  if (loginButton) {
    showLoginForm();
  }
});


$("#year").textContent = new Date().getFullYear();

updateHeader();
loadJobs();