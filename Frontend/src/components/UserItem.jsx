
function UserItem({
    user,
    onSelectUser,
    isOnline,
    unreadCount = 0
}) {

    const formatLastSeen = (lastSeen) => {
        if (!lastSeen) return "Offline";

        const now = new Date();
        const lastSeenDate = new Date(lastSeen);

        const diff = now - lastSeenDate;

        const minutes = Math.floor(diff / (1000 * 60));
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));

        if (minutes < 1) return "Last seen just now";

        if (minutes < 60) {
            return `Last seen ${minutes} minutes ago`;
        }

        if (hours < 24) {
            return `Last seen ${hours} hours ago`;
        }

        if (days === 1) {
            return "Last seen yesterday";
        }

        return `Last seen ${lastSeenDate.toLocaleDateString("en-IN")}`;
    };

    return (
        <div
            onClick={() => onSelectUser(user)}
            className="flex cursor-pointer items-center gap-3 border-b p-4 transition hover:bg-gray-100"
        >
            {/* Profile Image */}
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-500 text-lg font-bold text-white">

                {user.profileImage ? (
                    <img
                        src={user.profileImage}
                        alt={user.name}
                        className="h-full w-full rounded-full object-cover"
                    />
                ) : (
                    user.name?.charAt(0).toUpperCase()
                )}

                {/* Online Indicator */}
                <span
                    className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                        isOnline ? "bg-green-500" : "bg-gray-400"
                    }`}
                />
            </div>

            {/* User Details */}
            <div className="min-w-0 flex-1">

                <div className="flex items-center justify-between gap-2">

                    <h3 className="truncate font-semibold text-gray-800">
                        {user.name}
                    </h3>

                    {/* Unread Message Count */}
                    {unreadCount > 0 && (
                        <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-green-500 px-2 text-xs font-bold text-white">
                            {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                    )}

                </div>

                <p className="truncate text-sm text-gray-500">
                    {user.email}
                </p>

                {isOnline ? (
                    <p className="text-xs text-green-600">
                        Online
                    </p>
                ) : (
                    <p className="text-xs text-gray-500">
                        {user.lastSeen
                            ? formatLastSeen(user.lastSeen)
                            : "Offline"}
                    </p>
                )}

            </div>
        </div>
    );
}

export default UserItem;
