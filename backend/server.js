const express = require ("express");
const dotenv = require ("dotenv");
const cors = require ("cors");
const connectDB = require ("./config/db.js");
const authRoutes = require("./routes/authRoutes.js");
const jobRoutes = require("./routes/jobRoutes");
const applicationRoutes = require("./routes/applicationRoutes");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);
connectDB();

app.get("/",(req,res)=> {
res.send("Welcome to jobNest API");
});

app.get("/api/health",(req,res)=> {
res.json({message: "jobNest backend is running successfully"});
});
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});