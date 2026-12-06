
import { useEffect, useState } from "react";
import Auth from "./components/Auth";
import socket from "./socket";

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(
        Boolean(localStorage.getItem("token"))
    );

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

    const handleLogin = () => {
        setIsAuthenticated(true);
    };

    const handleLogout = () => {
        socket.disconnect();

        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setIsAuthenticated(false);
    };

    return (
        <div>
            {isAuthenticated ? (
                <div className="min-h-screen flex flex-col items-center justify-center gap-5">
                    <h1 className="text-3xl font-bold">
                        Welcome to Chat App!
                    </h1>

                    <button
                        onClick={handleLogout}
                        className="rounded-lg bg-red-600 px-6 py-3 text-white hover:bg-red-700"
                    >
                        Logout
                    </button>
                </div>
            ) : (
                <Auth onLogin={handleLogin} />
            )}
        </div>
    );
}

export default App;
