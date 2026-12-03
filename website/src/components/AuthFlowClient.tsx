'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, KeyRound, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/botanicalData';
import { isValidEmail, isValidOtp, sanitizeRedirectPath } from '@/lib/session';
import type { AuthUser, ProfileResponse } from '@/lib/types';

interface AuthFlowClientProps {
  nextPath: string;
  sessionExpired?: boolean;
}

export function AuthFlowClient({ nextPath, sessionExpired = false }: AuthFlowClientProps) {
  const safeNext = sanitizeRedirectPath(nextPath, '/app');

  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(
    sessionExpired ? 'Your previous session expired. Sign in again to restore your workspace.' : null
  );

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const normalized = email.trim().toLowerCase();
    if (!isValidEmail(normalized)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await apiFetchJson<{ success: boolean; message: string }>('/api/auth/otp-request', {
        method: 'POST',
        body: { email: normalized },
      });
      setEmail(normalized);
      setStep('otp');
      setNotice(`We sent a 6-digit verification code to ${normalized}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send OTP right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUseExistingCode = () => {
    setError(null);
    const normalized = email.trim().toLowerCase();
    if (!isValidEmail(normalized)) {
      setError('Enter your email address first, then enter your 6-digit verification code.');
      return;
    }
    setEmail(normalized);
    setStep('otp');
    setNotice(`Enter the 6-digit verification code already sent to ${normalized}.`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanCode = otp.trim();
    if (!isValidOtp(cleanCode)) {
      setError('Please enter the 6-digit numeric code from your email.');
      return;
    }

    setLoading(true);
    try {
      const result = await apiFetchJson<{
        user: AuthUser;
        is_new_user: boolean;
        profile: ProfileResponse | null;
      }>('/api/auth/otp-verify', {
        method: 'POST',
        body: { email: email.trim().toLowerCase(), token: cleanCode },
      });

      const target = result.is_new_user
        ? `/onboarding?next=${encodeURIComponent(safeNext)}`
        : safeNext;

      window.location.assign(target);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Invalid or expired verification code.');
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await apiFetchJson('/api/auth/otp-request', {
        method: 'POST',
        body: { email: email.trim().toLowerCase() },
      });
      setNotice('A fresh 6-digit code has been sent to your inbox.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-[1120px] grid-cols-1 items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:py-20">
      {/* Left editorial context */}
      <div className="lg:col-span-6">
        <p className="text-[13px] font-medium text-[#2d7a56]">
          Passwordless Email OTP Sign In
        </p>
        <h1
          className="mt-3 text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#182b2a]"
          style={{ textWrap: 'balance' }}
        >
          Continue with your Plant Scientist account.
        </h1>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.68] text-[#546661]">
          Already using the Plant Scientist mobile app? Sign in with the same email address — your
          farms, crops, profile, and past diagnoses restore automatically without re-registering.
        </p>

        <div className="mt-8 overflow-hidden rounded-[22px] border border-[#182b2a]/[0.08] bg-white p-4">
          <div className="aspect-[16/9] overflow-hidden rounded-[14px] bg-[#f4f3ec]">
            <img
              src="/images/hero_botanical_leaf.jpg"
              alt="Botanical leaf specimen"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="mt-3 flex items-center gap-2 text-[12.5px] text-[#556762]">
            <ShieldCheck className="h-4 w-4 text-[#2d7a56]" aria-hidden="true" />
            <span>Tokens are sealed in encrypted HttpOnly server cookies and never stored in browser storage.</span>
          </div>
        </div>
      </div>

      {/* Right auth card */}
      <div className="lg:col-span-6">
        <div className="rounded-[24px] border border-[#182b2a]/[0.09] bg-white p-7 sm:p-9">
          {step === 'email' ? (
            <form onSubmit={handleRequestOtp} noValidate className="space-y-5">
              <div>
                <h2 className="text-[22px] font-semibold text-[#182b2a]">Sign in or create account</h2>
                <p className="mt-1.5 text-[14px] text-[#5c6e69]">
                  Enter your email to receive a one-time 6-digit verification code.
                </p>
              </div>

              {notice && (
                <div
                  role="status"
                  className="rounded-xl border border-[#2d7a56]/20 bg-[#edf5ef] px-4 py-3 text-[13.5px] text-[#1f573c]"
                >
                  {notice}
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-[13px] font-medium text-[#2c3f3b]">
                  Email address
                </label>
                <div className="relative mt-2">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6d7f7a]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="grower@example.com"
                    className="min-h-[48px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] py-2.5 pr-4 pl-10 text-[15px] text-[#182b2a] placeholder:text-[#869691] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-900/15 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-900"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2d7a56] px-6 text-[15px] font-medium text-white transition-colors hover:bg-[#236244] disabled:opacity-60"
              >
                <span>{loading ? 'Sending verification code...' : 'Send verification code'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleUseExistingCode}
                  className="text-[13px] font-medium text-[#2d7a56] hover:text-[#1e573c] hover:underline disabled:opacity-50"
                >
                  Already received a 6-digit code? Enter it here
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} noValidate className="space-y-5">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setOtp('');
                    setError(null);
                    setNotice(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5c6e69] hover:text-[#182b2a]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Change email</span>
                </button>
                <h2 className="mt-3 text-[22px] font-semibold text-[#182b2a]">Verify your email</h2>
                <p className="mt-1 text-[14px] text-[#5c6e69]">
                  Enter the 6-digit OTP sent to <span className="font-medium text-[#182b2a]">{email}</span>.
                </p>
              </div>

              {notice && (
                <div
                  role="status"
                  className="rounded-xl border border-[#2d7a56]/20 bg-[#edf5ef] px-4 py-3 text-[13.5px] text-[#1f573c]"
                >
                  {notice}
                </div>
              )}

              <div>
                <label htmlFor="auth-otp" className="block text-[13px] font-medium text-[#2c3f3b]">
                  6-digit verification code
                </label>
                <div className="relative mt-2">
                  <KeyRound
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6d7f7a]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="min-h-[48px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] py-2.5 pr-4 pl-10 font-mono text-[18px] tracking-[0.25em] text-[#182b2a] placeholder:tracking-normal placeholder:text-[#869691] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-900/15 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-900"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2d7a56] px-6 text-[15px] font-medium text-white transition-colors hover:bg-[#236244] disabled:opacity-60"
              >
                <span>{loading ? 'Verifying code...' : 'Verify and continue'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center justify-between pt-2 text-[13px]">
                <span className="text-[#667772]">Did not receive the code?</span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#2d7a56] hover:text-[#1e573c] disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resend OTP</span>
                </button>
              </div>
            </form>
          )}

          <div className="mt-7 border-t border-[#182b2a]/8 pt-5 text-center text-[13px] text-[#667772]">
            Want to browse crops first?{' '}
            <Link href="/explore" className="font-semibold text-[#2d7a56] hover:underline">
              Explore the botanical atlas
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
