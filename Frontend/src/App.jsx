
import { useEffect, useState } from "react";
import Auth from "./components/Auth";
import UserList from "./components/UserList";
import socket from "./socket";
import api from "./services/api";
import ChatWindow from "./components/ChatWindow";

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(
        Boolean(localStorage.getItem("token"))
    );

    const [selectedUser, setSelectedUser] = useState(() => {
        return JSON.parse(localStorage.getItem("selectedUser")) || null;
    });

    const [selectedConversation, setSelectedConversation] = useState(() => {
        return JSON.parse(localStorage.getItem("selectedConversation")) || null;
    });

    const [onlineUsers, setOnlineUsers] = useState([]);

    // Socket connection
    useEffect(() => {
        if (!isAuthenticated) return;

        const token = localStorage.getItem("token");

        if (!token) {
            setIsAuthenticated(false);
            return;
        }

        socket.auth = { token };

        const handleConnect = () => {
            console.log("Socket Connected:", socket.id);
        };

        const handleConnectError = (error) => {
            console.log("Socket Connection Error:", error.message);
        };

        socket.on("connect", handleConnect);
        socket.on("connect_error", handleConnectError);

        socket.connect();

        return () => {
            socket.off("connect", handleConnect);
            socket.off("connect_error", handleConnectError);
            socket.disconnect();
        };
    }, [isAuthenticated]);

    useEffect(() => {
        const handleOnlineUsers = (users) => {
            console.log("Online Users:", users);
            setOnlineUsers(users);
        };

        socket.on("onlineUsers", handleOnlineUsers);

        return () => {
            socket.off("onlineUsers", handleOnlineUsers);
        };
    }, []);


    useEffect(() => {
        const handleNewMessage = (message) => {
            const currentUser = JSON.parse(localStorage.getItem("user"));

            const senderId =
                message.sender?._id || message.sender;

            // Apne message par notification nahi
            if (senderId?.toString() === currentUser?._id?.toString()) {
                return;
            }

            // Agar wahi conversation open hai toh notification nahi
            if (
                message.conversationId?.toString() ===
                selectedConversation?._id?.toString()
            ) {
                return;
            }

            if (Notification.permission === "granted") {
                new Notification("New Message", {
                    body: message.message,
                    icon: "/vite.svg"
                });
            }
        };

        socket.on("receiveMessage", handleNewMessage);

        return () => {
            socket.off("receiveMessage", handleNewMessage);
        };
    }, [selectedConversation]);


    useEffect(() => {
        if (!("Notification" in window)) {
            console.log("Browser notifications are not supported");
            return;
        }

        if (Notification.permission === "default") {
            Notification.requestPermission();
        }

        console.log("Notification Permission:", Notification.permission);
    }, []);

    // Login
    const handleLogin = () => {
        setIsAuthenticated(true);
    };

    // Logout
    const handleLogout = () => {
        socket.disconnect();

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        localStorage.removeItem("selectedUser");
        localStorage.removeItem("selectedConversation");

        setSelectedUser(null);
        setIsAuthenticated(false);
    };

    // Select User
    const handleSelectUser = async (user) => {
        try {
            const response = await api.post("/conversation/create", {
                userId: user._id
            });

            const conversation = response.data.conversation;

            setSelectedUser(user);
            setSelectedConversation(conversation);

            localStorage.setItem("selectedUser", JSON.stringify(user));
            localStorage.setItem("selectedConversation", JSON.stringify(conversation));

        } catch (error) {
            console.log(error.response?.data?.message || error.message);
        }
    };

    return (
        <div>
            {isAuthenticated ? (
                <div className="min-h-screen bg-gray-100 p-5">

                    <div className="mb-5 flex items-center justify-between">
                        <h1 className="text-2xl font-bold">
                            Welcome to Chat App!
                        </h1>

                        <button
                            onClick={handleLogout}
                            className="rounded-lg bg-red-600 px-5 py-2 text-white hover:bg-red-700"
                        >
                            Logout
                        </button>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">

                        {/* Users List */}
                        <div className="rounded-lg bg-white shadow">
                            <UserList
                                onSelectUser={handleSelectUser}
                                onlineUsers={onlineUsers}
                            />
                        </div>

                        {/* Selected User */}
                        <div className="rounded-lg bg-white shadow">
                            {selectedConversation && selectedUser ? (
                                <>
                                    <div className="border-b p-4">
                                        <h2 className="text-xl font-bold">
                                            {selectedUser.name}
                                        </h2>

                                        <p className="text-sm text-gray-500">
                                            {selectedUser.email}
                                        </p>
                                    </div>

                                    <ChatWindow conversation={selectedConversation} />
                                </>
                            ) : (
                                <p className="p-5 text-gray-500">
                                    Select a user to start chatting
                                </p>
                            )}
                        </div>

                    </div>
                </div>
            ) : (
                <Auth onLogin={handleLogin} />
            )}
        </div>
    );
}

export default App;
