const express = require("express");

const { sendMessage, getMessages, deleteMessage, editMessage, updateMessageStatus } = require("../controllers/messageController");

const authMiddleware = require("../middleware/auth");

const messageRouter = express.Router();

messageRouter.post("/send", authMiddleware, sendMessage);
messageRouter.get("/:conversationId", authMiddleware, getMessages);
messageRouter.delete("/:messageId", authMiddleware, deleteMessage);
messageRouter.patch("/:messageId", authMiddleware, editMessage);
messageRouter.patch("/:messageId/status", authMiddleware, updateMessageStatus);

module.exports = messageRouter;