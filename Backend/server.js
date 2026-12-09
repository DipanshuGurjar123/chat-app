const express = require("express");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
require("dotenv").config();
const cors = require("cors");
const userRouter = require("./routes/userRoute");
const conversationRouter = require("./routes/conversationRoute");
const messageRouter = require("./routes/messageRoute");
const mongoose = require("mongoose");
const conversationModel = require("./models/conversationModel");
const { setIO } = require("./config/socket");

const connectDB = require("./config/db")

const app = express();

// Create HTTP server and Socket.IO server //
const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

setIO(io);

// Socket.IO JWT Authentication //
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

io.on("connection", (socket) => {
    console.log("User connected:", socket.id);
    console.log("Authenticated User:", socket.userId);

    // Join Private Chat Room //
    socket.on("joinRoom", async (conversationId) => {

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            socket.emit("joinRoomError", "Invalid conversation ID");
            return;
        }

        const conversation = await conversationModel.findOne({
            _id: conversationId,
            participants: socket.userId
        });

        if (!conversation) {
            socket.emit("joinRoomError", "Conversation not found or unauthorized");
            return;
        }

        socket.join(conversationId);

        console.log(`${socket.userId} joined room: ${conversationId}`);

        socket.emit("joinedRoom", conversationId);
    });

    socket.on("typing", (conversationId) => {
        socket.to(conversationId).emit("userTyping", conversationId);
    });

    socket.on("stopTyping", (conversationId) => {
        socket.to(conversationId).emit("userStoppedTyping", conversationId);
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});


app.use(cors());
app.use(express.json());

app.use("/api/user", userRouter);
app.use("/api/conversation", conversationRouter);
app.use("/api/message", messageRouter)

connectDB();

app.get("/", (req, res) => {
    res.send("Chat App Backend is running");
});

server.listen(process.env.PORT, () => {
    console.log(`Server running on port ${process.env.PORT}`);
});