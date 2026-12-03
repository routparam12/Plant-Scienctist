'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, LogOut, RefreshCw, Save } from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/botanicalData';
import type { ProfileResponse } from '@/lib/types';

export default function ProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');
  const [village, setVillage] = useState('');
  const [totalAcreage, setTotalAcreage] = useState('');

  useEffect(() => {
    let active = true;
    apiFetchJson<ProfileResponse>('/api/proxy/me')
      .then((profile) => {
        if (!active) return;
        setFullName(profile.full_name || '');
        setPhone(profile.phone || '');
        setPreferredLanguage(profile.preferred_language || 'en');
        setStateName(profile.state || '');
        setDistrict(profile.district || '');
        setVillage(profile.village || '');
        setTotalAcreage(profile.total_acreage ? String(profile.total_acreage) : '');
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof ApiError ? err.message : 'Unable to load profile.');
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
    setStatusMsg(null);
    setSaving(true);
    try {
      await apiFetchJson<ProfileResponse>('/api/proxy/me', {
        method: 'PATCH',
        body: {
          full_name: fullName.trim() || undefined,
          phone: phone.trim() || undefined,
          preferred_language: preferredLanguage,
          state: stateName.trim() || undefined,
          district: district.trim() || undefined,
          village: village.trim() || undefined,
          total_acreage: totalAcreage.trim() ? Number(totalAcreage) : undefined,
        },
      });
      setStatusMsg('Farmer profile updated successfully.');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshSession = async () => {
    setRefreshing(true);
    setError(null);
    setStatusMsg(null);
    try {
      await apiFetchJson('/api/auth/refresh', { method: 'POST' });
      setStatusMsg('Session tokens refreshed securely.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Session refresh failed.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleLogout = async () => {
    await apiFetchJson('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    router.replace('/login');
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#182b2a]/[0.08] pb-6">
        <p className="text-[13px] font-medium text-[#2d7a56]">GET / PATCH /v1/me</p>
        <h1 className="mt-1 text-[28px] font-bold tracking-tight text-[#182b2a]">
          Farmer profile & session
        </h1>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-[22px] bg-[#ecebe4]" />
      ) : (
        <form
          onSubmit={handleSave}
          className="max-w-2xl space-y-5 rounded-[22px] border border-[#182b2a]/[0.08] bg-white p-6 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-[13px] font-medium text-[#2c3f3b]">
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px]"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-[13px] font-medium text-[#2c3f3b]">
                Phone number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px]"
              />
            </div>

            <div>
              <label htmlFor="prof-lang" className="block text-[13px] font-medium text-[#2c3f3b]">
                Preferred language
              </label>
              <select
                id="prof-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px]"
              >
                <option value="en">English (en)</option>
                <option value="hi">Hindi (hi)</option>
                <option value="mr">Marathi (mr)</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-acreage" className="block text-[13px] font-medium text-[#2c3f3b]">
                Total acreage
              </label>
              <input
                id="prof-acreage"
                type="number"
                step="0.1"
                min="0"
                value={totalAcreage}
                onChange={(e) => setTotalAcreage(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 font-mono text-[14.5px] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="prof-state" className="block text-[13px] font-medium text-[#2c3f3b]">
                State
              </label>
              <input
                id="prof-state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px]"
              />
            </div>

            <div>
              <label htmlFor="prof-district" className="block text-[13px] font-medium text-[#2c3f3b]">
                District
              </label>
              <input
                id="prof-district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-village" className="block text-[13px] font-medium text-[#2c3f3b]">
              Village / Town
            </label>
            <input
              id="prof-village"
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px]"
            />
          </div>

          {statusMsg && (
            <div role="status" className="flex items-center gap-2 rounded-xl border border-[#2d7a56]/20 bg-[#edf5ef] px-4 py-3 text-[13.5px] text-[#1f573c]">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMsg}</span>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl border border-rose-900/15 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-900">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#182b2a]/8 pt-5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#2d7a56] px-6 text-[14px] font-medium text-white hover:bg-[#236244] disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save profile'}</span>
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleRefreshSession}
                disabled={refreshing}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#182b2a]/14 px-4 text-[13px] font-medium text-[#182b2a] hover:bg-[#f5f4ee]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{refreshing ? 'Refreshing...' : 'Refresh session'}</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-rose-900/20 px-4 text-[13px] font-medium text-rose-800 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
