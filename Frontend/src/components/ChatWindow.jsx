
import { useEffect, useState } from "react";
import api from "../services/api";

function ChatWindow({ conversation }) {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const fetchMessages = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                `/message/${conversation._id}`
            );

            setMessages(response.data.data);

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Failed to fetch messages"
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (conversation?._id) {
            fetchMessages();
        }
    }, [conversation?._id]);

    if (loading) {
        return <p className="p-4">Loading messages...</p>;
    }

    if (error) {
        return <p className="p-4 text-red-500">{error}</p>;
    }

    return (
        <div className="space-y-3 p-4">
            <h2 className="text-xl font-bold">
                Messages
            </h2>

            {messages.length === 0 ? (
                <p className="text-gray-500">
                    No messages yet. Start a conversation!
                </p>
            ) : (
                messages.map((message) => (
                    <div
                        key={message._id}
                        className="rounded-lg bg-gray-100 p-3"
                    >
                        <p className="text-sm font-semibold">
                            {message.sender?.name}
                        </p>

                        <p>{message.message}</p>
                    </div>
                ))
            )}
        </div>
    );
}

export default ChatWindow;
