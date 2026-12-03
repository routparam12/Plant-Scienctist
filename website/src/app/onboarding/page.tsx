'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { apiFetchJson, ApiError } from '@/lib/apiClient';
import { sanitizeRedirectPath } from '@/lib/validation';
import type { ProfileResponse } from '@/lib/types';

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f5f4ee] px-5">
          <p className="text-[14px] text-[#556762]">Loading farmer setup...</p>
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeRedirectPath(searchParams.get('next'), '/app');

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');
  const [village, setVillage] = useState('');
  const [totalAcreage, setTotalAcreage] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const profile = await apiFetchJson<ProfileResponse>('/api/proxy/me');
        if (!active) return;
        if (profile.onboarding_completed && profile.full_name) {
          router.replace(safeNext);
          return;
        }
        setFullName(profile.full_name || '');
        setPreferredLanguage(profile.preferred_language || 'en');
        setStateName(profile.state || '');
        setDistrict(profile.district || '');
        setVillage(profile.village || '');
        if (profile.total_acreage) setTotalAcreage(String(profile.total_acreage));
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace('/login?next=/onboarding');
          return;
        }
        setError(err instanceof Error ? err.message : 'Unable to load profile.');
      } finally {
        if (active) setLoadingProfile(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [router, safeNext]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !stateName.trim() || !district.trim()) {
      setError('Full name, state, and district are required to complete onboarding.');
      return;
    }

    const parsedAcreage = totalAcreage.trim() ? Number(totalAcreage) : undefined;
    if (parsedAcreage !== undefined && (Number.isNaN(parsedAcreage) || parsedAcreage < 0)) {
      setError('Total acreage must be a valid non-negative number.');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetchJson<ProfileResponse>('/api/proxy/me', {
        method: 'PATCH',
        body: {
          full_name: fullName.trim(),
          preferred_language: preferredLanguage,
          state: stateName.trim(),
          district: district.trim(),
          village: village.trim() || undefined,
          total_acreage: parsedAcreage,
        },
      });
      await apiFetchJson<ProfileResponse>('/api/proxy/me/onboarding/complete', {
        method: 'POST',
      });
      router.replace(safeNext);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not complete onboarding.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f4ee] px-5">
        <p className="text-[14px] text-[#556762]">Restoring your Plant Scientist profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f4ee] px-5 py-12 text-[#182b2a] sm:px-8">
      <div className="mx-auto max-w-xl rounded-[24px] border border-[#182b2a]/[0.09] bg-white p-7 sm:p-10">
        <div className="flex items-center gap-2.5 text-[#2d7a56]">
          <BrandLogo size={28} />
          <span className="text-[13px] font-semibold">Farmer Profile Setup</span>
        </div>

        <h1 className="mt-3 text-[28px] font-bold tracking-tight text-[#182b2a]">
          Complete your field profile
        </h1>
        <p className="mt-2 text-[14.5px] leading-[1.6] text-[#586a65]">
          Regional location and language help Plant Scientist tailor pathology explanations and
          agronomy guidance to your farm.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="ob-name" className="block text-[13px] font-medium text-[#2c3f3b]">
              Full name
            </label>
            <input
              id="ob-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Rajesh Kulkarni"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ob-lang" className="block text-[13px] font-medium text-[#2c3f3b]">
                Preferred language
              </label>
              <select
                id="ob-lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
              >
                <option value="en">English (en)</option>
                <option value="hi">Hindi (hi)</option>
                <option value="mr">Marathi (mr)</option>
              </select>
            </div>

            <div>
              <label htmlFor="ob-acreage" className="block text-[13px] font-medium text-[#2c3f3b]">
                Total acreage (optional)
              </label>
              <input
                id="ob-acreage"
                type="number"
                step="0.1"
                min="0"
                value={totalAcreage}
                onChange={(e) => setTotalAcreage(e.target.value)}
                placeholder="e.g., 4.5"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 font-mono text-[14.5px] tabular-nums focus:border-[#2d7a56] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ob-state" className="block text-[13px] font-medium text-[#2c3f3b]">
                State
              </label>
              <input
                id="ob-state"
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g., Maharashtra"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="ob-district" className="block text-[13px] font-medium text-[#2c3f3b]">
                District
              </label>
              <input
                id="ob-district"
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g., Nashik"
                className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ob-village" className="block text-[13px] font-medium text-[#2c3f3b]">
              Village / Town (optional)
            </label>
            <input
              id="ob-village"
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="e.g., Niphad"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3.5 text-[14.5px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
            />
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
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2d7a56] px-6 text-[15px] font-medium text-white transition-colors hover:bg-[#236244] disabled:opacity-60"
          >
            <span>{submitting ? 'Saving profile...' : 'Finish setup and open workspace'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
