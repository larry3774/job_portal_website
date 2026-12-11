# CareerBridge Job Portal (Front-end demo)

## Run it
1. Download and unzip `careerbridge-job-portal.zip`.
2. Open the `job_portal` folder in Visual Studio Code.
3. Open `index.html` in your browser. For a smoother development workflow, install the **Live Server** extension in VS Code, right-click `index.html`, and choose **Open with Live Server**.

## What works in this demo
- Search and filter sample job listings by keyword, location, and job type.
- Create demo accounts as a job seeker or employer.
- Log in and view a role-specific dashboard.
- Employers can publish demo job listings and browse registered job-seeker profiles.
- Job seekers can apply to listings and view their applications.
- Data is stored in the current browser using `localStorage`.

## Important limitations
This is a front-end learning prototype, not a production hiring service. It does **not** have a real server, secure authentication, shared online database, email notifications, or private CV storage. Demo accounts and job listings are only stored in the browser where they were created, and passwords are stored insecurely for demonstration. Do not enter real passwords or personal information.

For a real public job portal, connect the UI to a backend (for example Node.js + Express), a database (for example PostgreSQL or MongoDB), secure password hashing and sessions/JWT, server-side validation, access controls, and safe CV upload storage. Never trust browser-only role checks for employer-only actions.
