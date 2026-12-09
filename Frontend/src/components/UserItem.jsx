
function UserItem({ user, onSelectUser, isOnline }) {
    return (
        <div
            onClick={() => onSelectUser(user)}
            className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition hover:bg-gray-50"
        >
            {/* Profile */}
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600">
                {user.name.charAt(0).toUpperCase()}

                {/* Online / Offline Dot */}
                <span
                    className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                        isOnline ? "bg-green-500" : "bg-gray-400"
                    }`}
                />
            </div>

            {/* User Details */}
            <div className="min-w-0 flex-1">
                <h3 className="font-semibold">
                    {user.name}
                </h3>

                <p className="truncate text-sm text-gray-500">
                    {user.email}
                </p>

                <p className={`text-xs ${
                    isOnline ? "text-green-600" : "text-gray-400"
                }`}>
                    {isOnline ? "Online" : "Offline"}
                </p>
            </div>
        </div>
    );
}

export default UserItem;
