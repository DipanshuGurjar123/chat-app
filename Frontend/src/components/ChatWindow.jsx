
import { useEffect, useState } from "react";
import api from "../services/api";
import MessageInput from "./MessageInput";
import socket from "../socket";

function ChatWindow({ conversation }) {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const currentUser = JSON.parse(
        localStorage.getItem("user") || "null"
    );

    console.log("Complete Current User Object:", currentUser);

    // Fetch previous messages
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

    // Load messages when conversation changes
    useEffect(() => {
        if (conversation?._id) {
            setMessages([]);
            fetchMessages();
        }
    }, [conversation?._id]);

    // Prevent duplicate messages
    const handleMessageSent = (newMessage) => {
        if (!newMessage) return;

        setMessages((prevMessages) => {
            const alreadyExists = prevMessages.some(
                (message) => message?._id === newMessage._id
            );

            if (alreadyExists) return prevMessages;

            return [...prevMessages, newMessage];
        });
    };

    // Delete message API
    const handleDeleteMessage = async (messageId) => {
        try {
            const response = await api.delete(
                `/message/${messageId}`
            );

            console.log(response.data.message);
        } catch (error) {
            console.log(
                error.response?.data?.message || error.message
            );
        }
    };

    // Join conversation room
    useEffect(() => {
        if (!conversation?._id) return;

        const handleJoinedRoom = (conversationId) => {
            console.log("Joined Room:", conversationId);
        };

        const handleJoinRoomError = (error) => {
            console.log("Room Error:", error);
        };

        socket.on("joinedRoom", handleJoinedRoom);
        socket.on("joinRoomError", handleJoinRoomError);

        socket.emit("joinRoom", conversation._id);

        return () => {
            socket.off("joinedRoom", handleJoinedRoom);
            socket.off("joinRoomError", handleJoinRoomError);
        };
    }, [conversation?._id]);

    // Receive real-time messages
    useEffect(() => {
        const handleReceiveMessage = (newMessage) => {
            setMessages((prevMessages) => {
                const alreadyExists = prevMessages.some(
                    (message) => message?._id === newMessage._id
                );

                if (alreadyExists) return prevMessages;

                return [...prevMessages, newMessage];
            });
        };

        socket.on("receiveMessage", handleReceiveMessage);

        return () => {
            socket.off("receiveMessage", handleReceiveMessage);
        };
    }, []);

    // Receive real-time deletion
    useEffect(() => {
        const handleMessageDeleted = (data) => {
            setMessages((prevMessages) =>
                prevMessages.filter(
                    (message) => message._id !== data.messageId
                )
            );
        };

        socket.on("messageDeleted", handleMessageDeleted);

        return () => {
            socket.off("messageDeleted", handleMessageDeleted);
        };
    }, []);

    // Debug user and sender IDs
    console.log("Current User:", currentUser);

    return (
        <div className="flex h-[500px] flex-col rounded-lg border bg-white">

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">

                {loading ? (
                    <p>Loading messages...</p>
                ) : error ? (
                    <p className="text-red-500">{error}</p>
                ) : messages.length === 0 ? (
                    <p className="text-gray-500">
                        No messages yet...
                    </p>
                ) : (
                    messages.filter(Boolean).map((message) => {

                        const senderId =
                            message.sender?._id?.toString() ||
                            message.sender?.toString();

                        const currentUserId =
                            currentUser?.id?.toString();

                        const isMyMessage =
                            senderId === currentUserId;

                        console.log("Sender ID:", senderId);
                        console.log("Current User ID:", currentUserId);

                        return (
                            <div
                                key={message._id}
                                className="rounded-lg bg-gray-100 p-3"
                            >
                                <p className="text-sm font-semibold">
                                    {message.sender?.name || "Unknown"}
                                </p>

                                <p>{message.message}</p>

                                {isMyMessage && (
                                    <button
                                        onClick={() =>
                                            handleDeleteMessage(message._id)
                                        }
                                        className="mt-2 rounded bg-red-500 px-3 py-1 text-sm text-white hover:bg-red-600"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                        );
                    })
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
