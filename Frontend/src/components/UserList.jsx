
import { useEffect, useState, useCallback } from "react";
import api from "../services/api";
import socket from "../socket";
import UserItem from "./UserItem";

function UserList({ onSelectUser, onlineUsers = [] }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchUsers = useCallback(async () => {
        try {
            const [usersResponse, conversationsResponse] =
                await Promise.all([
                    api.get("/user/all"),
                    api.get("/conversation")
                ]);

            const fetchedUsers = usersResponse.data.users || [];
            const conversations =
                conversationsResponse.data.conversations || [];

            const currentUser = JSON.parse(
                localStorage.getItem("user") || "null"
            );

            const currentUserId = (
                currentUser?._id || currentUser?.id
            )?.toString();

            // Create unread count map
            const unreadCounts = {};

            conversations.forEach((conversation) => {
                const otherUser = conversation.participants.find(
                    (participant) =>
                        participant._id.toString() !== currentUserId
                );

                if (otherUser) {
                    unreadCounts[otherUser._id.toString()] =
                        conversation.unreadCount || 0;
                }
            });

            // Attach unread count to every user
            const updatedUsers = fetchedUsers.map((user) => ({
                ...user,
                unreadCount: unreadCounts[user._id.toString()] || 0
            }));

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
    }, []);

    useEffect(() => {
        fetchUsers();

        const handleOnlineUsers = () => {
            fetchUsers();
        };

        const handleReceiveMessage = () => {
            fetchUsers();
        };

        const handleMessagesSeen = () => {
            fetchUsers();
        };

        const handleMessageDeleted = () => {
            fetchUsers();
        };

        socket.on("onlineUsers", handleOnlineUsers);
        socket.on("receiveMessage", handleReceiveMessage);
        socket.on("messagesSeen", handleMessagesSeen);
        socket.on("messageDeleted", handleMessageDeleted);

        return () => {
            socket.off("onlineUsers", handleOnlineUsers);
            socket.off("receiveMessage", handleReceiveMessage);
            socket.off("messagesSeen", handleMessagesSeen);
            socket.off("messageDeleted", handleMessageDeleted);
        };
    }, [fetchUsers]);

    if (loading) {
        return <p className="p-4">Loading users...</p>;
    }

    if (error) {
        return <p className="p-4 text-red-500">{error}</p>;
    }

    return (
        <div className="p-4">
            <h2 className="mb-4 text-xl font-bold">
                Users
            </h2>

            {users.length === 0 ? (
                <p className="text-gray-500">
                    No users found
                </p>
            ) : (
                <div className="space-y-3">
                    {users.map((user) => (
                        <UserItem
                            key={user._id}
                            user={user}
                            onSelectUser={onSelectUser}
                            isOnline={onlineUsers.includes(user._id)}
                            unreadCount={user.unreadCount}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default UserList;
