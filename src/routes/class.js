// src/routes/class.js
const express = require("express");
const ClassController = require("../controllers/classController");
const { verifyToken, checkRole } = require("../middlewares/auth");

const router = express.Router();

router.post("/", verifyToken, checkRole(["admin", "petugas"]), ClassController.createClass);
router.get("/", verifyToken, checkRole(["admin", "petugas"]), ClassController.getAllClasses);

module.exports = router;