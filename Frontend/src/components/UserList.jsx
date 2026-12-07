
import { useEffect, useState } from "react";
import api from "../services/api";

function UserList({ onSelectUser }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchUsers = async () => {
        try {
            const response = await api.get("/user/all");

            setUsers(response.data.users);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to fetch users"
            );

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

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
                        <div
                            key={user._id}
                            onClick={() => onSelectUser(user)}
                            className="flex cursor-pointer items-center gap-3 rounded-lg border p-3"
                        >
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600">
                                {user.name.charAt(0).toUpperCase()}
                            </div>

                            <div>
                                <h3 className="font-semibold">
                                    {user.name}
                                </h3>

                                <p className="text-sm text-gray-500">
                                    {user.email}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default UserList;
