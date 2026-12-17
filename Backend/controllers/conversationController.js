
const conversationModel = require("../models/conversationModel");
const messageModel = require("../models/messageModel");

const createConversation = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "User ID is required"
            });
        }

        if (userId === req.userId.toString()) {
            return res.status(400).json({
                success: false,
                message: "You cannot create a conversation with yourself"
            });
        }

        const existingConversation = await conversationModel.findOne({
            participants: {
                $all: [req.userId, userId],
                $size: 2
            }
        });

        if (existingConversation) {
            return res.status(200).json({
                success: true,
                message: "Conversation already exists",
                conversation: existingConversation
            });
        }

        const conversation = await conversationModel.create({
            participants: [req.userId, userId]
        });

        res.status(201).json({
            success: true,
            message: "Conversation created successfully",
            conversation
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


const getConversations = async (req, res) => {
    try {
        const conversations = await conversationModel.find({
            participants: req.userId
        })
            .populate("participants", "name email profileImage")
            .sort({ updatedAt: -1 });

        const conversationsWithDetails = await Promise.all(
            conversations.map(async (conversation) => {

                const lastMessage = await messageModel
                    .findOne({
                        conversationId: conversation._id
                    })
                    .populate("sender", "name email profileImage")
                    .sort({ createdAt: -1 });

                // Count unread messages
                const unreadCount = await messageModel.countDocuments({
                    conversationId: conversation._id,
                    sender: { $ne: req.userId },
                    status: { $ne: "seen" }
                });

                return {
                    ...conversation._doc,
                    lastMessage,
                    unreadCount
                };
            })
        );

        res.status(200).json({
            success: true,
            message: "Conversations retrieved successfully",
            conversations: conversationsWithDetails
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createConversation,
    getConversations
};
