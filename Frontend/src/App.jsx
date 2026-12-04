import { useEffect } from "react";
import socket from "./socket";

function App() {

    useEffect(() => {
        console.log("App component loaded");

        socket.on("connect", () => {
            console.log("Connected:", socket.id);
        });

        socket.on("connect_error", (error) => {
            console.log("Connection Error:", error.message);
        });

        socket.on("disconnect", () => {
            console.log("Disconnected");
        });

        return () => {
            socket.off("connect");
            socket.off("connect_error");
            socket.off("disconnect");
        };

    }, []);

    return <h1>Chat App</h1>;
}

export default App;