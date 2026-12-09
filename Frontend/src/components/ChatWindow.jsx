import { useEffect, useState, useRef } from "react";
import api from "../services/api";
import socket from "../socket";
import MessageInput from "./MessageInput";

function ChatWindow({ conversation }) {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [editingMessageId, setEditingMessageId] = useState(null);
    const [editedText, setEditedText] = useState("");

    const [isTyping, setIsTyping] = useState(false);

    const messagesEndRef = useRef(null);

    const currentUser = JSON.parse(
        localStorage.getItem("user") || "null"
    );

    // Fetch messages
    const fetchMessages = async () => {
        if (!conversation?._id) return;

        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                `/message/${conversation._id}`
            );

            setMessages(response.data.data || []);
        } catch (error) {
            setError(
                error.response?.data?.message || "Failed to load messages"
            );
        } finally {
            setLoading(false);
        }
    };

    // Fetch messages when conversation changes
    useEffect(() => {
        setMessages([]);
        setEditingMessageId(null);
        setEditedText("");

        fetchMessages();
    }, [conversation?._id]);

    // Join conversation room
    useEffect(() => {
        if (!conversation?._id) return;

        const handleJoinedRoom = (conversationId) => {
            console.log("Joined room:", conversationId);
        };

        const handleJoinError = (message) => {
            console.error("Room error:", message);
        };

        socket.on("joinedRoom", handleJoinedRoom);
        socket.on("joinRoomError", handleJoinError);

        socket.emit("joinRoom", conversation._id);

        return () => {
            socket.off("joinedRoom", handleJoinedRoom);
            socket.off("joinRoomError", handleJoinError);
        };
    }, [conversation?._id]);

    // Receive new messages
    useEffect(() => {
        const handleReceiveMessage = (newMessage) => {
            if (
                newMessage.conversationId?.toString() !==
                conversation?._id?.toString()
            ) {
                return;
            }

            setMessages((prevMessages) => {
                const alreadyExists = prevMessages.some(
                    (message) => message._id === newMessage._id
                );

                if (alreadyExists) return prevMessages;

                return [...prevMessages, newMessage];
            });
        };

        socket.on("receiveMessage", handleReceiveMessage);

        return () => {
            socket.off("receiveMessage", handleReceiveMessage);
        };
    }, [conversation?._id]);

    // Delete message in real time
    useEffect(() => {
        const handleMessageDeleted = ({ messageId, conversationId }) => {
            if (
                conversationId?.toString() !==
                conversation?._id?.toString()
            ) {
                return;
            }

            setMessages((prevMessages) =>
                prevMessages.filter(
                    (message) => message._id !== messageId.toString()
                )
            );
        };

        socket.on("messageDeleted", handleMessageDeleted);

        return () => {
            socket.off("messageDeleted", handleMessageDeleted);
        };
    }, [conversation?._id]);

    // Update edited message in real time
    useEffect(() => {
        const handleMessageEdited = (updatedMessage) => {
            if (
                updatedMessage.conversationId?.toString() !==
                conversation?._id?.toString()
            ) {
                return;
            }

            setMessages((prevMessages) =>
                prevMessages.map((message) =>
                    message._id === updatedMessage._id
                        ? updatedMessage
                        : message
                )
            );
        };

        socket.on("messageEdited", handleMessageEdited);

        return () => {
            socket.off("messageEdited", handleMessageEdited);
        };
    }, [conversation?._id]);


    // Auto scroll to the latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    // Typing indicator
    useEffect(() => {
        const handleUserTyping = (conversationId) => {
            console.log("Typing event received:", conversationId);
            console.log("Current conversation:", conversation?._id);

            if (
                conversationId?.toString() ===
                conversation?._id?.toString()
            ) {
                setIsTyping(true);
            }
        };

        const handleUserStoppedTyping = (conversationId) => {
            if (
                conversationId?.toString() ===
                conversation?._id?.toString()
            ) {
                setIsTyping(false);
            }
        };

        socket.on("userTyping", handleUserTyping);
        socket.on("userStoppedTyping", handleUserStoppedTyping);

        return () => {
            socket.off("userTyping", handleUserTyping);
            socket.off("userStoppedTyping", handleUserStoppedTyping);
        };
    }, [conversation?._id]);

    // Handle newly sent message
    const handleMessageSent = (newMessage) => {
        setMessages((prevMessages) => {
            const alreadyExists = prevMessages.some(
                (message) => message._id === newMessage._id
            );

            if (alreadyExists) return prevMessages;

            return [...prevMessages, newMessage];
        });
    };

    // Delete message
    const handleDeleteMessage = async (messageId) => {
        try {
            await api.delete(`/message/${messageId}`);
        } catch (error) {
            console.error(
                error.response?.data?.message || "Failed to delete message"
            );
        }
    };

    // Start editing
    const handleEditClick = (message) => {
        setEditingMessageId(message._id);
        setEditedText(message.message);
    };

    // Save edited message
    const handleSaveEdit = async (messageId) => {
        if (!editedText.trim()) return;

        try {
            const response = await api.patch(
                `/message/${messageId}`,
                {
                    message: editedText
                }
            );

            setMessages((prevMessages) =>
                prevMessages.map((message) =>
                    message._id === messageId
                        ? response.data.data
                        : message
                )
            );

            setEditingMessageId(null);
            setEditedText("");
        } catch (error) {
            console.error(
                error.response?.data?.message || "Failed to edit message"
            );
        }
    };

    if (!conversation) {
        return (
            <div className="flex h-full items-center justify-center text-gray-500">
                Select a user to start chatting
            </div>
        );
    }

    return (
        <div className="flex h-full flex-col bg-gray-50">

            {/* Chat Header */}
            <div className="border-b bg-white p-4">
                <h2 className="font-semibold text-lg">
                    {conversation.participants?.find(
                        (participant) =>
                            participant._id !== currentUser?.id
                    )?.name || "Chat"}
                </h2>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">

                {loading && (
                    <p className="text-center text-gray-500">
                        Loading messages...
                    </p>
                )}

                {error && (
                    <p className="text-center text-red-500">
                        {error}
                    </p>
                )}

                {!loading && messages.length === 0 && (
                    <p className="text-center text-gray-400">
                        No messages yet. Start a conversation!
                    </p>
                )}

                {messages.map((message) => {
                    const senderId =
                        message.sender?._id?.toString() ||
                        message.sender?.toString();

                    const currentUserId = currentUser?.id?.toString();

                    const isMyMessage = senderId === currentUserId;

                    return (
                        <div
                            key={message._id}
                            className={`flex ${isMyMessage
                                ? "justify-end"
                                : "justify-start"
                                }`}
                        >
                            <div
                                className={`max-w-[75%] rounded-xl p-3 shadow-sm ${isMyMessage
                                    ? "bg-blue-500 text-white"
                                    : "bg-white text-gray-800"
                                    }`}
                            >
                                {editingMessageId === message._id ? (
                                    <div className="space-y-2">
                                        <input
                                            type="text"
                                            value={editedText}
                                            onChange={(e) =>
                                                setEditedText(e.target.value)
                                            }
                                            className="w-full rounded border px-2 py-1 text-black outline-none"
                                        />

                                        <div className="flex gap-2">
                                            <button
                                                onClick={() =>
                                                    handleSaveEdit(message._id)
                                                }
                                                className="rounded bg-green-600 px-3 py-1 text-white"
                                            >
                                                Save
                                            </button>

                                            <button
                                                onClick={() => {
                                                    setEditingMessageId(null);
                                                    setEditedText("");
                                                }}
                                                className="rounded bg-gray-500 px-3 py-1 text-white"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <p className="break-words">
                                            {message.message}
                                        </p>

                                        <div className="mt-1 flex items-center gap-2">
                                            {message.createdAt && (
                                                <span className="text-xs opacity-70">
                                                    {new Date(
                                                        message.createdAt
                                                    ).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit"
                                                    })}
                                                </span>
                                            )}

                                            {message.isEdited && (
                                                <span className="text-xs italic opacity-70">
                                                    Edited
                                                </span>
                                            )}
                                        </div>

                                        {isMyMessage && (
                                            <div className="mt-2 flex justify-end gap-3 text-xs">
                                                <button
                                                    onClick={() =>
                                                        handleEditClick(message)
                                                    }
                                                    className="hover:underline"
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        handleDeleteMessage(
                                                            message._id
                                                        )
                                                    }
                                                    className="hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* typing indicator */}
            {isTyping && (
                <p className="text-sm italic text-gray-500">
                    Typing...
                </p>
            )}

            {/* auto scroll to the latest message */}
            <div ref={messagesEndRef}></div>

            {/* Message Input */}
            <MessageInput
                conversationId={conversation._id}
                onMessageSent={handleMessageSent}
            />
        </div>
    );
}

export default ChatWindow;
