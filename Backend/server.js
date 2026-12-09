
const express = require("express");
const http = require("http");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const userModel = require("./models/userModel");

require("dotenv").config();

// Routes
const userRouter = require("./routes/userRoute");
const conversationRouter = require("./routes/conversationRoute");
const messageRouter = require("./routes/messageRoute");

// Models and Config
const conversationModel = require("./models/conversationModel");
const connectDB = require("./config/db");
const { setIO } = require("./config/socket");

// Express App
const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());

// Socket.IO
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PATCH", "DELETE"]
    }
});

setIO(io);

// Online Users Tracking
const onlineUsers = new Map();

// Socket Authentication
io.use((socket, next) => {
    const token = socket.handshake.auth?.token;

    if (!token) {
        return next(new Error("Authentication error: Token missing"));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        socket.userId = decoded.userId;

        next();
    } catch (error) {
        next(new Error("Authentication error: Invalid or expired token"));
    }
});

// Socket Connection
io.on("connection", (socket) => {
    console.log("User connected:", socket.userId);

    const userId = socket.userId.toString();

    // Add user to online users
    if (!onlineUsers.has(userId)) {
        onlineUsers.set(userId, new Set());
    }

    onlineUsers.get(userId).add(socket.id);

    // Send online users list
    io.emit("onlineUsers", Array.from(onlineUsers.keys()));

    // Join Conversation Room
    socket.on("joinRoom", async (conversationId) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(conversationId)) {
                socket.emit("joinRoomError", "Invalid conversation ID");
                return;
            }

            const conversation = await conversationModel.findOne({
                _id: conversationId,
                participants: socket.userId
            });

            if (!conversation) {
                socket.emit(
                    "joinRoomError",
                    "Conversation not found or unauthorized"
                );
                return;
            }

            socket.join(conversationId.toString());

            socket.emit("joinedRoom", conversationId);

        } catch (error) {
            console.log("Join room error:", error.message);
            socket.emit("joinRoomError", "Unable to join conversation");
        }
    });

    // Typing Event
    socket.on("typing", (conversationId) => {
        const roomId = conversationId?.toString();

        if (roomId && socket.rooms.has(roomId)) {
            socket.to(roomId).emit("userTyping", roomId);
        }
    });

    // Stop Typing Event
    socket.on("stopTyping", (conversationId) => {
        const roomId = conversationId?.toString();

        if (roomId && socket.rooms.has(roomId)) {
            socket.to(roomId).emit("userStoppedTyping", roomId);
        }
    });

    // User Disconnection
    socket.on("disconnect", async () => {
        const userId = socket.userId;

        if (!userId) return;

        const userSockets = onlineUsers.get(userId);

        if (userSockets) {
            userSockets.delete(socket.id);

            if (userSockets.size === 0) {
                onlineUsers.delete(userId);

                await userModel.findByIdAndUpdate(userId, {
                    lastSeen: new Date()
                });
            }
        }

        io.emit("onlineUsers", Array.from(onlineUsers.keys()));
    });
});

// API Routes
app.use("/api/user", userRouter);
app.use("/api/conversation", conversationRouter);
app.use("/api/message", messageRouter);

// Default Route
app.get("/", (req, res) => {
    res.send("Chat App Backend is running");
});

// Database Connection and Server Start
const PORT = process.env.PORT || 5000;

connectDB();

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
