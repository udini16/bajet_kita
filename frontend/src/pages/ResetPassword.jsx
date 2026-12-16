import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../utils/axios';
import LogoDoodle from '../components/layout/LogoDoodle';
import authBgKampung from '../assets/auth_bg_kampung.jpg';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const email = searchParams.get('email') || '';

  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isMissingParams = !token || !email;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });

    if (password !== passwordConfirmation) {
      setStatus({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post('/reset-password', {
        token,
        email,
        password,
        password_confirmation: passwordConfirmation,
      });
      setStatus({
        type: 'success',
        message: res.data?.message || 'Your password has been reset successfully.',
      });
      setPassword('');
      setPasswordConfirmation('');
    } catch (err) {
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors)[0]?.[0] : null;
      setStatus({
        type: 'error',
        message: firstError || err.response?.data?.message || 'Failed to reset password. The link may have expired.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-200 dark:bg-black flex items-center justify-center p-4 sm:p-8 transition-colors">
      <div className="flex w-full max-w-5xl bg-white dark:bg-[#3a3a3a] rounded-3xl shadow-2xl overflow-hidden min-h-[600px]">
        {/* Left Column - Image */}
        <div className="hidden lg:flex lg:w-1/2 relative bg-gray-900">
          <img
            src={authBgKampung}
            alt="Kampung Welcome Landscape"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute inset-0 flex items-center justify-center z-10 drop-shadow-2xl">
            <LogoDoodle align="center" fontSize="4rem" height="80px" forceTheme="dark" />
          </div>
        </div>

        {/* Right Column - Form */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center py-12 px-8 sm:px-12 lg:px-16 xl:px-20 bg-white dark:bg-[#3a3a3a]">
          <div className="w-full max-w-sm mx-auto">
            <div className="flex flex-col items-center mb-6 text-center">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-bajet-cream">Reset Password</h2>
              {!isMissingParams && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 truncate max-w-full">
                  Resetting password for <span className="font-medium text-gray-700 dark:text-gray-200">{email}</span>
                </p>
              )}
            </div>

            {isMissingParams ? (
              <div className="space-y-6 text-center">
                <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 text-sm">
                  This password reset link is invalid or incomplete. Please request a new reset link.
                </div>
                <Link
                  to="/forgot-password"
                  className="inline-block w-full py-2.5 px-4 rounded-md text-sm font-medium text-white bg-[#0f172a] hover:bg-gray-800 transition-colors"
                >
                  Request New Link
                </Link>
              </div>
            ) : status.type === 'success' ? (
              <div className="space-y-6 text-center">
                <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-[#a3e635] border border-green-200 dark:border-green-800 text-sm">
                  {status.message}
                </div>
                <Link
                  to="/login"
                  className="inline-block w-full py-2.5 px-4 rounded-md shadow-[0_0_15px_rgba(249,115,22,0.4)] text-sm font-medium text-white bg-[#0f172a] hover:bg-gray-800 transition-colors"
                >
                  Go to Login
                </Link>
              </div>
            ) : (
              <>
                {status.message && (
                  <div className="mb-5 p-3 rounded-lg text-sm text-center bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800">
                    {status.message}
                  </div>
                )}

                <form className="space-y-5" onSubmit={handleSubmit}>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">New Password</label>
                    <div className="mt-1">
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="appearance-none block w-full px-3 py-2 border border-gray-300 dark:border-[#4a4a4a] rounded-md shadow-sm placeholder-gray-400 bg-white dark:bg-[#2f2f2f] text-gray-900 dark:text-bajet-cream focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Confirm New Password</label>
                    <div className="mt-1">
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={passwordConfirmation}
                        onChange={(e) => setPasswordConfirmation(e.target.value)}
                        placeholder="Re-enter your new password"
                        className="appearance-none block w-full px-3 py-2 border border-gray-300 dark:border-[#4a4a4a] rounded-md shadow-sm placeholder-gray-400 bg-white dark:bg-[#2f2f2f] text-gray-900 dark:text-bajet-cream focus:outline-none focus:ring-orange-500 focus:border-orange-500 sm:text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md shadow-[0_0_15px_rgba(249,115,22,0.4)] text-sm font-medium text-white bg-[#0f172a] hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 transition-colors disabled:opacity-50"
                  >
                    {isSubmitting ? 'Resetting...' : 'Reset Password'}
                  </button>
                </form>

                <div className="mt-8 text-center">
                  <Link
                    to="/login"
                    className="text-sm font-semibold text-[#0f172a] dark:text-white hover:underline transition-colors"
                  >
                    &larr; Back to Login
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
