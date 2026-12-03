import { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/shared/lib/firebase/firebase.init';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [sent, setSent] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmed = email.trim();
        if (!trimmed) {
            setError('Please enter your email address.');
            return;
        }
        setError('');
        setIsSubmitting(true);
        try {
            await sendPasswordResetEmail(auth, trimmed);
            setSent(true);
        } catch (err) {
            const msg = err?.message || 'Failed to send reset link. Please try again.';
            setError(msg.includes('user-not-found') ? 'No account found with that email.' : msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="w-full max-w-md mx-auto">
            <div className="mb-8">
                <h1 className="text-3xl font-semibold text-gray-900 mb-2">
                    Reset your password
                </h1>
                <p className="text-gray-500 text-sm">
                    Enter your account email and we&apos;ll send a password reset link.
                </p>
            </div>

            {sent ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 space-y-4">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Check your inbox</h2>
                        <p className="text-sm text-gray-600 mt-1">
                            If an account exists for <span className="font-medium text-gray-900">{email.trim()}</span>, a reset link has been sent.
                        </p>
                    </div>
                    <Link
                        to="/login"
                        className="inline-flex items-center justify-center w-full py-3 rounded-xl bg-[#03373D] text-white text-sm font-semibold hover:bg-[#025a63] transition-colors duration-150"
                    >
                        Back to sign in
                    </Link>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                            {error}
                        </div>
                    )}

                    <div>
                        <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700 mb-1.5">
                            Email Address
                        </label>
                        <input
                            id="reset-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50/50 text-gray-800 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#03373D]/30 focus:border-[#03373D] transition-colors duration-150"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full py-3 text-white font-semibold rounded-xl transition-colors duration-150 cursor-pointer text-sm ${
                            isSubmitting
                                ? 'bg-[#03373D]/60 cursor-not-allowed'
                                : 'bg-[#03373D] hover:bg-[#025a63]'
                        }`}
                    >
                        {isSubmitting ? 'Sending...' : 'Send reset link'}
                    </button>

                    <p className="text-center text-sm text-gray-500">
                        Remembered your password?{' '}
                        <Link to="/login" className="font-semibold text-[#03373D] hover:text-[#025a63]">
                            Sign in
                        </Link>
                    </p>
                </form>
            )}
        </div>
    );
};

export default ForgotPassword;
