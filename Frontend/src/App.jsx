import { useEffect } from "react";
import socket from "./socket";

function App() {
    const conversationId = "6b15471db1fed29c41ccfe87";

    useEffect(() => {
    const joinRoom = () => {
        console.log("Socket Connected:", socket.id);
        socket.emit("joinRoom", conversationId);
    };

    const joinedRoom = (roomId) => {
        console.log("Successfully joined room:", roomId);
    };

    const joinRoomError = (error) => {
        console.log("Room Join Error:", error);
    };

    const receiveMessage = (newMessage) => {
        console.log("New Message Received:", newMessage);
    };

    socket.on("connect", joinRoom);
    socket.on("joinedRoom", joinedRoom);
    socket.on("joinRoomError", joinRoomError);
    socket.on("receiveMessage", receiveMessage);

    socket.connect();

    return () => {
        socket.off("connect", joinRoom);
        socket.off("joinedRoom", joinedRoom);
        socket.off("joinRoomError", joinRoomError);
        socket.off("receiveMessage", receiveMessage);
    };
}, []);

    return <h1>Chat App</h1>;
}

export default App;