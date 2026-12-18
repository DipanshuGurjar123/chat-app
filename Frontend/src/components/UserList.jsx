
import { useEffect, useState, useCallback } from "react";
import api from "../services/api";
import socket from "../socket";
import UserItem from "./UserItem";

function UserList({ onSelectUser, onlineUsers = [] }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const currentUser = JSON.parse(
        localStorage.getItem("user") || "null"
    );

    const currentUserId = (
        currentUser?._id || currentUser?.id
    )?.toString();

    const fetchUsers = useCallback(async () => {
        try {
            const [usersResponse, conversationsResponse] =
                await Promise.all([
                    api.get("/user/all"),
                    api.get("/conversation")
                ]);

            console.log("Users API:", usersResponse.data);
            console.log("Conversations API:", conversationsResponse.data);

            const fetchedUsers = usersResponse.data.users || [];
            const conversations =
                conversationsResponse.data.conversations || [];

            console.log("Current User ID:", currentUserId);

            console.log("Conversations:", conversations);

            conversations.forEach((conversation) => {
                console.log("Participants:", conversation.participants);
                console.log("Last Message From API:", conversation.lastMessage);
            });

            const conversationMap = {};

            conversations.forEach((conversation) => {
                const otherUser = conversation.participants.find(
                    (participant) =>
                        participant._id.toString() !== currentUserId
                );

                if (otherUser) {
                    conversationMap[otherUser._id.toString()] = {
                        lastMessage: conversation.lastMessage,
                        unreadCount: conversation.unreadCount || 0
                    };
                }
            });

            const updatedUsers = fetchedUsers.map((user) => {
                const conversation =
                    conversationMap[user._id.toString()];

                return {
                    ...user,
                    lastMessage: conversation?.lastMessage || null,
                    unreadCount: conversation?.unreadCount || 0
                };
            });

            // Sort by latest message
            updatedUsers.sort((a, b) => {
                const timeA = a.lastMessage
                    ? new Date(a.lastMessage.createdAt).getTime()
                    : 0;

                const timeB = b.lastMessage
                    ? new Date(b.lastMessage.createdAt).getTime()
                    : 0;

                return timeB - timeA;
            });

            setUsers(updatedUsers);
            setError("");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to fetch users"
            );
        } finally {
            setLoading(false);
        }
    }, [currentUserId]);

    useEffect(() => {
        fetchUsers();

        const handleOnlineUsers = () => fetchUsers();
        const handleReceiveMessage = () => fetchUsers();
        const handleMessagesSeen = () => fetchUsers();
        const handleMessageStatusUpdated = () => fetchUsers();
        const handleMessageDeleted = () => fetchUsers();
        const handleMessageEdited = () => fetchUsers();

        socket.on("onlineUsers", handleOnlineUsers);
        socket.on("receiveMessage", handleReceiveMessage);
        socket.on("messagesSeen", handleMessagesSeen);
        socket.on("messageStatusUpdated", handleMessageStatusUpdated);
        socket.on("messageDeleted", handleMessageDeleted);
        socket.on("messageEdited", handleMessageEdited);

        return () => {
            socket.off("onlineUsers", handleOnlineUsers);
            socket.off("receiveMessage", handleReceiveMessage);
            socket.off("messagesSeen", handleMessagesSeen);
            socket.off("messageStatusUpdated", handleMessageStatusUpdated);
            socket.off("messageDeleted", handleMessageDeleted);
            socket.off("messageEdited", handleMessageEdited);
        };
    }, [fetchUsers]);

    const filteredUsers = users.filter((user) => {
        const query = search.toLowerCase().trim();

        return (
            user.name?.toLowerCase().includes(query) ||
            user.email?.toLowerCase().includes(query)
        );
    });

    if (loading) {
        return <p className="p-4">Loading users...</p>;
    }

    if (error) {
        return <p className="p-4 text-red-500">{error}</p>;
    }

    return (
        <div className="p-4">

            <h2 className="mb-4 text-xl font-bold">
                Chats
            </h2>

            <input
                type="text"
                placeholder="Search users..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="mb-4 w-full rounded-lg border border-gray-300 px-4 py-2 outline-none focus:border-blue-500"
            />

            {filteredUsers.length === 0 ? (
                <p className="text-gray-500">
                    No users found
                </p>
            ) : (
                <div className="space-y-1">
                    {filteredUsers.map((user) => (
                        <UserItem
                            key={user._id}
                            user={user}
                            onSelectUser={onSelectUser}
                            isOnline={onlineUsers.includes(user._id)}
                            unreadCount={user.unreadCount}
                            lastMessage={user.lastMessage}
                            currentUserId={currentUserId}
                        />
                    ))}
                </div>
            )}

        </div>
    );
}

export default UserList;
