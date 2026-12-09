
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
            const response = await api.get("/user/all");
            setUsers(response.data.users);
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

        socket.on("onlineUsers", handleOnlineUsers);

        return () => {
            socket.off("onlineUsers", handleOnlineUsers);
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
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default UserList;
