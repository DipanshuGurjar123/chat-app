
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
    {
        conversationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Conversation",
            required: true
        },

        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        message: {
            type: String,
            required: true,
            trim: true
        },

        isEdited: {
            type: Boolean,
            default: false
        },
        
        status: {
            type: String,
            enum: ["sent", "delivered", "seen"],
            default: "sent"
        },

        deliveredAt: {
            type: Date,
            default: null
        },

        seenAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

const messageModel = mongoose.model("Message", messageSchema);

module.exports = messageModel;
