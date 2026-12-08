
import { useState } from "react";
import axios from "axios";

function Auth({ onLogin }) {
    const [isLogin, setIsLogin] = useState(true);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: ""
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (isLogin) {
                const response = await axios.post(
                    `${import.meta.env.VITE_API_URL}/api/user/login`,
                    {
                        email: formData.email,
                        password: formData.password
                    }
                );

                const { token, user } = response.data;

                localStorage.setItem("token", token);
                localStorage.setItem("user", JSON.stringify(user));
                console.log("Login User:", user);

                alert(`Welcome ${user.name}!`);

                onLogin();

            } else {
                const response = await axios.post(
                    `${import.meta.env.VITE_API_URL}/api/user/register`,
                    {
                        name: formData.name,
                        email: formData.email,
                        password: formData.password
                    }
                );

                alert(response.data.message);

                setIsLogin(true);
            }

            setFormData({
                name: "",
                email: "",
                password: ""
            });

        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Something went wrong"
            );
        }
    };

    const toggleAuth = () => {
        setIsLogin(!isLogin);

        setFormData({
            name: "",
            email: "",
            password: ""
        });
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

                <h1 className="mb-2 text-center text-3xl font-bold text-gray-800">
                    Chat App
                </h1>

                <p className="mb-8 text-center text-gray-500">
                    {isLogin
                        ? "Welcome back! Login to continue."
                        : "Create your account"}
                </p>

                <form onSubmit={handleSubmit} className="space-y-5">

                    {!isLogin && (
                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Full Name
                            </label>

                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter your name"
                                className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                                required
                            />
                        </div>
                    )}

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Email
                        </label>

                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            placeholder="Enter your email"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                            Password
                        </label>

                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Enter your password"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700"
                    >
                        {isLogin ? "Login" : "Create Account"}
                    </button>

                </form>

                <p className="mt-6 text-center text-sm text-gray-600">
                    {isLogin
                        ? "Don't have an account?"
                        : "Already have an account?"}

                    <button
                        type="button"
                        onClick={toggleAuth}
                        className="ml-2 font-semibold text-blue-600 hover:underline"
                    >
                        {isLogin ? "Sign Up" : "Login"}
                    </button>
                </p>

            </div>
        </div>
    );
}

export default Auth;
