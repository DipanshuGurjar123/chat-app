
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

    // Track whether messages are loaded and room is joined
    const messagesLoadedRef = useRef(false);
    const roomJoinedRef = useRef(false);

    const currentUser = JSON.parse(
        localStorage.getItem("user") || "null"
    );

    // Mark received messages as delivered
    const markMessageDelivered = (message) => {
        const senderId =
            message.sender?._id?.toString() ||
            message.sender?.toString();

        const currentUserId = (
            currentUser?._id || currentUser?.id
        )?.toString();

        if (
            senderId !== currentUserId &&
            message.status === "sent"
        ) {
            socket.emit("messageDelivered", message._id);
        }
    };

    // Mark incoming messages as seen
    const markMessagesAsSeen = () => {
        if (
            conversation?._id &&
            messagesLoadedRef.current &&
            roomJoinedRef.current
        ) {
            socket.emit("messageSeen", conversation._id);
        }
    };

    // Fetch messages
    const fetchMessages = async () => {
        if (!conversation?._id) return;

        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                `/message/${conversation._id}`
            );

            const fetchedMessages = response.data.data || [];

            setMessages(fetchedMessages);

            // Messages are now loaded
            messagesLoadedRef.current = true;

            // Mark incoming messages as delivered
            fetchedMessages.forEach((message) => {
                markMessageDelivered(message);
            });

            // Mark messages as seen if room is already joined
            markMessagesAsSeen();

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to load messages"
            );
        } finally {
            setLoading(false);
        }
    };

    // Fetch messages when conversation changes
    useEffect(() => {
        messagesLoadedRef.current = false;
        roomJoinedRef.current = false;

        setMessages([]);
        setEditingMessageId(null);
        setEditedText("");
        setIsTyping(false);

        fetchMessages();
    }, [conversation?._id]);

    // Join conversation room
    useEffect(() => {
        if (!conversation?._id) return;

        const handleJoinedRoom = (conversationId) => {
            if (
                conversationId?.toString() !==
                conversation?._id?.toString()
            ) {
                return;
            }

            console.log("Joined room:", conversationId);

            roomJoinedRef.current = true;

            // Now mark incoming messages as seen
            markMessagesAsSeen();
        };

        const handleJoinError = (message) => {
            console.error("Room error:", message);
        };

        socket.on("joinedRoom", handleJoinedRoom);
        socket.on("joinRoomError", handleJoinError);

        socket.emit("joinRoom", conversation._id);

        return () => {
            roomJoinedRef.current = false;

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

            // Mark received message as delivered
            markMessageDelivered(newMessage);

            setMessages((prevMessages) => {
                const alreadyExists = prevMessages.some(
                    (message) => message._id === newMessage._id
                );

                if (alreadyExists) return prevMessages;

                return [...prevMessages, newMessage];
            });

            // Mark incoming messages as seen
            markMessagesAsSeen();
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
                    (message) =>
                        message._id.toString() !== messageId.toString()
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

    // Update delivered status in real time
    useEffect(() => {
        const handleMessageStatusUpdated = (updatedStatus) => {
            setMessages((prevMessages) =>
                prevMessages.map((message) =>
                    message._id.toString() ===
                    updatedStatus.messageId.toString()
                        ? {
                            ...message,
                            status: updatedStatus.status,
                            deliveredAt: updatedStatus.deliveredAt,
                            seenAt: updatedStatus.seenAt
                        }
                        : message
                )
            );
        };

        socket.on(
            "messageStatusUpdated",
            handleMessageStatusUpdated
        );

        return () => {
            socket.off(
                "messageStatusUpdated",
                handleMessageStatusUpdated
            );
        };
    }, []);

    // Update messages when they are seen
    useEffect(() => {
        const handleMessagesSeen = ({
            conversationId,
            messageIds,
            seenAt
        }) => {
            if (
                conversationId?.toString() !==
                conversation?._id?.toString()
            ) {
                return;
            }

            setMessages((prevMessages) =>
                prevMessages.map((message) =>
                    messageIds.some(
                        (id) => id.toString() === message._id.toString()
                    )
                        ? {
                            ...message,
                            status: "seen",
                            seenAt
                        }
                        : message
                )
            );
        };

        socket.on("messagesSeen", handleMessagesSeen);

        return () => {
            socket.off("messagesSeen", handleMessagesSeen);
        };
    }, [conversation?._id]);

    // Auto scroll
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    // Typing indicator
    useEffect(() => {
        const handleUserTyping = (conversationId) => {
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
                error.response?.data?.message ||
                "Failed to delete message"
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
                error.response?.data?.message ||
                "Failed to edit message"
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
                            participant._id?.toString() !==
                            (currentUser?._id || currentUser?.id)?.toString()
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

                    const currentUserId = (
                        currentUser?._id || currentUser?.id
                    )?.toString();

                    const isMyMessage = senderId === currentUserId;

                    return (
                        <div
                            key={message._id}
                            className={`flex ${
                                isMyMessage
                                    ? "justify-end"
                                    : "justify-start"
                            }`}
                        >
                            <div
                                className={`max-w-[75%] rounded-xl p-3 shadow-sm ${
                                    isMyMessage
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
                                            <div className="mt-2 flex justify-end items-center gap-3 text-xs">

                                                {/* Message Status */}
                                                <span
                                                    className={
                                                        message.status === "seen"
                                                            ? "text-sky-200 font-semibold"
                                                            : "text-white/80"
                                                    }
                                                >
                                                    {message.status === "seen"
                                                        ? "✓✓ Seen"
                                                        : message.status === "delivered"
                                                            ? "✓✓ Delivered"
                                                            : "✓ Sent"}
                                                </span>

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

                <div ref={messagesEndRef}></div>
            </div>

            {/* Typing indicator */}
            {isTyping && (
                <p className="p-2 text-sm italic text-gray-500">
                    Typing...
                </p>
            )}

            {/* Message Input */}
            <MessageInput
                conversationId={conversation._id}
                onMessageSent={handleMessageSent}
            />
        </div>
    );
}

export default ChatWindow;
