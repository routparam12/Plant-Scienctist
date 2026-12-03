'use client';

import React, { useEffect, useState } from 'react';
import { Check, LogOut, RefreshCw } from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/botanicalData';
import type { ProfileResponse } from '@/lib/types';

export default function AppSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [phone, setPhone] = useState('');
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');

  useEffect(() => {
    let active = true;
    apiFetchJson<ProfileResponse>('/api/proxy/me')
      .then((profile) => {
        if (!active) return;
        setFullName(profile.full_name || '');
        setPreferredLanguage(profile.preferred_language || 'en');
        setPhone(profile.phone || '');
        setStateName(profile.state || '');
        setDistrict(profile.district || '');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load account settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);
    setSaving(true);
    try {
      await apiFetchJson<ProfileResponse>('/api/proxy/me', {
        method: 'PATCH',
        body: {
          full_name: fullName.trim() || undefined,
          preferred_language: preferredLanguage,
          phone: phone.trim() || undefined,
          state: stateName.trim() || undefined,
          district: district.trim() || undefined,
        },
      });
      setSavedMessage('Account settings saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshSession = async () => {
    setRefreshing(true);
    setError(null);
    setSavedMessage(null);
    try {
      await apiFetchJson('/api/auth/refresh', { method: 'POST' });
      setSavedMessage('Session token refreshed.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to refresh session.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetchJson('/api/auth/logout', { method: 'POST' });
    } catch {
      // Cookie cleared server-side even on upstream error
    } finally {
      window.location.assign('/login');
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#E5E8E3] pb-5">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[#202B25] sm:text-[26px]">
          Settings
        </h1>
        <p className="mt-1 text-[14px] leading-6 text-[#747D76]">
          Manage your account profile, preferred language, and active session.
        </p>
      </header>

      {loading ? (
        <div className="max-w-xl rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-6">
          <div className="h-4 w-32 rounded bg-[#F1F4EF]" />
          <div className="mt-4 space-y-3">
            <div className="h-10 rounded-md bg-[#F1F4EF]" />
            <div className="h-10 rounded-md bg-[#F1F4EF]" />
          </div>
        </div>
      ) : (
        <div className="max-w-xl space-y-5">
          <form
            onSubmit={handleSave}
            className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-6 space-y-4"
          >
            <h2 className="text-[16px] font-semibold text-[#202B25]">Account & language</h2>

            <div>
              <label htmlFor="settings-name" className="block text-[12px] font-medium text-[#202B25]">
                Full name
              </label>
              <input
                id="settings-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] placeholder:text-[#747D76] focus:border-[#285B43] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-language" className="block text-[12px] font-medium text-[#202B25]">
                  Preferred language
                </label>
                <select
                  id="settings-language"
                  value={preferredLanguage === 'hi' ? 'hi' : 'en'}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                </select>
              </div>

              <div>
                <label htmlFor="settings-phone" className="block text-[12px] font-medium text-[#202B25]">
                  Phone (optional)
                </label>
                <input
                  id="settings-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] placeholder:text-[#747D76] focus:border-[#285B43] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="settings-state" className="block text-[12px] font-medium text-[#202B25]">
                  State (optional)
                </label>
                <input
                  id="settings-state"
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="settings-district" className="block text-[12px] font-medium text-[#202B25]">
                  District (optional)
                </label>
                <input
                  id="settings-district"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none"
                />
              </div>
            </div>

            {savedMessage && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-md border border-[#E5E8E3] bg-[#E9F0E9] px-3 py-2 text-[13px] font-medium text-[#285B43]"
              >
                <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{savedMessage}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800"
              >
                {error}
              </div>
            )}

            <div className="border-t border-[#E5E8E3] pt-4">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center justify-center rounded-md bg-[#285B43] px-4 text-[14px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>

          <section className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-6">
            <h2 className="text-[16px] font-semibold text-[#202B25]">Session</h2>
            <p className="mt-1 text-[14px] leading-6 text-[#747D76]">
              Your access and refresh tokens are stored in an encrypted server-side cookie.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRefreshSession}
                disabled={refreshing}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] disabled:opacity-60"
              >
                <RefreshCw className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                <span>{refreshing ? 'Refreshing...' : 'Refresh session'}</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43]"
              >
                <LogOut className="h-4 w-4 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                <span>Log out</span>
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
