
import { useEffect, useState } from "react";
import api from "../services/api";
import MessageInput from "./MessageInput";
import socket from "../socket";

function ChatWindow({ conversation }) {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchMessages = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                `/message/${conversation._id}`
            );

            setMessages(response.data.data);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to fetch messages"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (conversation?._id) {
            setMessages([]);
            fetchMessages();
        }
    }, [conversation?._id]);

    useEffect(() => {
        if (!conversation?._id) return;

        const handleJoinedRoom = (conversationId) => {
            console.log("Successfully joined room:", conversationId);
        };

        const handleJoinRoomError = (error) => {
            console.log("Room Join Error:", error);
        };

        socket.on("joinedRoom", handleJoinedRoom);
        socket.on("joinRoomError", handleJoinRoomError);

        socket.emit("joinRoom", conversation._id);

        return () => {
            socket.off("joinedRoom", handleJoinedRoom);
            socket.off("joinRoomError", handleJoinRoomError);
        };
    }, [conversation?._id]);

    useEffect(() => {
        const handleReceiveMessage = (newMessage) => {
            console.log("Socket Message ID:", newMessage?._id);

            setMessages((prevMessages) => {
                const alreadyExists = prevMessages.some(
                    (message) => message?._id === newMessage._id
                );

                if (alreadyExists) {
                    return prevMessages;
                }

                return [...prevMessages, newMessage];
            });
        };

        socket.on("receiveMessage", handleReceiveMessage);

        return () => {
            socket.off("receiveMessage", handleReceiveMessage);
        };
    }, []);

    const handleMessageSent = (newMessage) => {
        setMessages((prevMessages) => {
            const alreadyExists = prevMessages.some(
                (message) => message?._id === newMessage._id
            );

            if (alreadyExists) {
                return prevMessages;
            }

            return [...prevMessages, newMessage];
        });
    };

    return (
        <div className="flex h-[500px] flex-col">

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">

                {loading ? (
                    <p>Loading messages...</p>
                ) : error ? (
                    <p className="text-red-500">{error}</p>
                ) : messages.length === 0 ? (
                    <p className="text-gray-500">
                        No messages yet. Start a conversation!
                    </p>
                ) : (
                    messages.filter(Boolean).map((message) => (
                        <div
                            key={message._id}
                            className="rounded-lg bg-gray-100 p-3"
                        >
                            <p className="text-sm font-semibold">
                                {message.sender?.name || "You"}
                            </p>

                            <p>{message.message}</p>
                        </div>
                    ))
                )}

            </div>

            {/* Message Input */}
            <MessageInput
                conversationId={conversation._id}
                onMessageSent={handleMessageSent}
            />

        </div>
    );
}

export default ChatWindow;
