import { useState, useRef, useEffect } from "react";
import api from "../services/api";
import socket from "../socket";

function MessageInput({ conversationId, onMessageSent }) {
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    const typingTimeout = useRef(null);

    const handleSendMessage = async (e) => {
        e.preventDefault();

        if (!message.trim()) return;

        try {
            setLoading(true);

            const response = await api.post("/message/send", {
                conversationId,
                message
            });

            console.log("Full API Response:", response.data);
            console.log("Actual Message:", response.data.data);

            onMessageSent(response.data.data);

            setMessage("");

        } catch (error) {
            console.log(
                error.response?.data?.message || error.message
            );
        } finally {
            setLoading(false);
        }
    };

    const handleTyping = () => {
        console.log("Typing User:", conversationId);

        socket.emit("typing", conversationId);

        clearTimeout(typingTimeout.current);

        typingTimeout.current = setTimeout(() => {
            socket.emit("stopTyping", conversationId);
        }, 1000);
    };

    useEffect(() => {
        return () => {
            clearTimeout(typingTimeout.current);
            socket.emit("stopTyping", conversationId);
        };
    }, [conversationId]);

    return (
        <form
            onSubmit={handleSendMessage}
            className="flex gap-2 border-t p-3"
        >
            <input
                type="text"
                value={message}
                onChange={(e) => {
                    setMessage(e.target.value);
                    handleTyping();
                }}
                placeholder="Type a message..."
                className="flex-1 rounded-lg border px-4 py-2 outline-none focus:border-blue-500"
            />

            <button
                type="submit"
                disabled={loading || !message.trim()}
                className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
                {loading ? "Sending..." : "Send"}
            </button>
        </form>
    );
}

export default MessageInput;
