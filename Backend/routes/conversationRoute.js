const express = require("express");

const { createConversation, getConversations } = require("../controllers/conversationController");

const authMiddleware = require("../middleware/auth");

const conversationRouter = express.Router();

conversationRouter.post("/create", authMiddleware, createConversation);
conversationRouter.get("/", authMiddleware, getConversations);

module.exports = conversationRouter