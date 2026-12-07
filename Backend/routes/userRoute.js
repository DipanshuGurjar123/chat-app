const express = require("express");
const { registerUser, loginUser, getProfile, getAllUsers } = require("../controllers/userController");

const authMiddleware = require("../middleware/auth");

const userRouter = express.Router();

userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);

userRouter.get("/profile", authMiddleware, getProfile, (req, res) => {
    res.json({
        success: true,
        message: "You can access protected route",
        userId: req.userId
    });
});

userRouter.get("/all", authMiddleware, getAllUsers);

module.exports = userRouter;