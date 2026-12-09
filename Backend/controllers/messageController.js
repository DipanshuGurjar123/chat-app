const messageModel = require("../models/messageModel");
const conversationModel = require("../models/conversationModel");
const mongoose = require("mongoose");
const { getIO } = require("../config/socket");

const sendMessage = async (req, res) => {
    try {
        const { conversationId, message } = req.body;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID"
            });
        }

        if (!conversationId || !message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Conversation ID and message are required"
            });
        }

        // Check conversation and participant
        const conversation = await conversationModel.findOne({
            _id: conversationId,
            participants: req.userId
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        const newMessage = await messageModel.create({
            conversationId,
            sender: req.userId,
            message: message.trim()
        });

        await newMessage.populate(
            "sender",
            "name email profileImage"
        );

        // Emit message to conversation room //
        const io = getIO();

        io.to(conversationId).emit("receiveMessage", newMessage);

        res.status(201).json({
            success: true,
            message: "Message sent successfully",
            data: newMessage
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

const getMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID"
            });
        }

        // Check whether user belongs to this conversation
        const conversation = await conversationModel.findOne({
            _id: conversationId,
            participants: req.userId
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found"
            });
        }

        const messages = await messageModel.find({
            conversationId
        })
            .populate("sender", "name email profileImage")
            .sort({ createdAt: 1 });

        res.status(200).json({
            success: true,
            message: "Messages retrieved successfully",
            data: messages
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(messageId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid message ID"
            });
        }

        const message = await messageModel.findOne({
            _id: messageId,
            sender: req.userId
        });

        if (!message) {
            return res.status(404).json({
                success: false,
                message: "Message not found or unauthorized"
            });
        }

        await messageModel.findByIdAndDelete(messageId);

        const io = getIO();

        io.to(message.conversationId.toString()).emit("messageDeleted", {
            messageId: message._id,
            conversationId: message.conversationId
        });

        res.status(200).json({
            success: true,
            message: "Message deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const editMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { message } = req.body;

        if (!mongoose.Types.ObjectId.isValid(messageId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid message ID"
            });
        }

        if (!message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Message cannot be empty"
            });
        }

        const updatedMessage = await messageModel.findOneAndUpdate(
            {
                _id: messageId,
                sender: req.userId
            },
            {
                message: message.trim(),
                isEdited: true
            },
            {
                returnDocument: "after"
            }
        );


        if (!updatedMessage) {
            return res.status(404).json({
                success: false,
                message: "Message not found or unauthorized"
            });
        }

        await updatedMessage.populate(
            "sender",
            "name email profileImage"
        );

        const io = getIO();

        io.to(updatedMessage.conversationId.toString()).emit(
            "messageEdited",
            updatedMessage
        );

        res.status(200).json({
            success: true,
            message: "Message updated successfully",
            data: updatedMessage
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = { sendMessage, getMessages, deleteMessage, editMessage }