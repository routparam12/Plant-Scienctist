'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  MessageSquare,
  RotateCcw,
  ScanLine,
  Sprout,
  Upload,
  X,
} from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/botanicalData';
import {
  extractBackendNextSteps,
  formatConfidencePercent,
  validateUploadFile,
} from '@/lib/session';
import type { DiagnosticResultResponse, UserCropResponse } from '@/lib/types';
import { formatDisplayDate, resolveMediaProxyUrl } from '../dashboardUtils';

interface IdentifyClientProps {
  initialCrops: UserCropResponse[];
  initialDiagnoses: DiagnosticResultResponse[];
  initialCropId: string;
  defaultLanguage: 'en' | 'hi';
}

export function IdentifyClient({
  initialCrops,
  initialDiagnoses,
  initialCropId,
  defaultLanguage,
}: IdentifyClientProps) {
  const [crops, setCrops] = useState<UserCropResponse[]>(initialCrops);
  const [diagnoses, setDiagnoses] = useState<DiagnosticResultResponse[]>(initialDiagnoses);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [selectedCropId, setSelectedCropId] = useState<string>(initialCropId);
  const [customCropName, setCustomCropName] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi'>(defaultLanguage);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [stageText, setStageText] = useState<'uploading' | 'analyzing'>('uploading');
  const [slowWakeup, setSlowWakeup] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeResult, setActiveResult] = useState<DiagnosticResultResponse | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [savingToPlants, setSavingToPlants] = useState(false);
  const [savedPlantId, setSavedPlantId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!submitting) {
      setSlowWakeup(false);
      return;
    }
    const stageTimer = setTimeout(() => setStageText('analyzing'), 900);
    const slowTimer = setTimeout(() => setSlowWakeup(true), 5000);
    return () => {
      clearTimeout(stageTimer);
      clearTimeout(slowTimer);
    };
  }, [submitting]);

  const handleSelectFile = (file: File | null) => {
    setError(null);
    if (!file) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      return;
    }

    const validation = validateUploadFile(file.type || 'image/jpeg', file.size, 'image');
    if (!validation.valid) {
      setError(validation.error || 'Please upload a valid JPEG, PNG, or WebP image (max 10 MB).');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    if (file) handleSelectFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaveError(null);

    if (!selectedFile) {
      setError('Select or capture a clear leaf photograph before running diagnosis.');
      return;
    }

    const matchedCrop = crops.find((c) => c.id === selectedCropId) ?? null;
    const cropHint = matchedCrop?.name || customCropName.trim() || 'Crop';

    const fd = new FormData();
    fd.append('image', selectedFile, selectedFile.name || 'specimen.jpg');
    fd.append('crop', cropHint);
    fd.append('language', language);
    if (notes.trim()) fd.append('notes', notes.trim());
    if (selectedCropId) fd.append('farm_crop_id', selectedCropId);

    setSubmitting(true);
    setStageText('uploading');
    setSavedPlantId(null);

    try {
      const result = await apiFetchJson<DiagnosticResultResponse>('/api/proxy/diagnoses', {
        method: 'POST',
        formData: fd,
      });
      setActiveResult(result);
      setDiagnoses((prev) => [result, ...prev.filter((d) => !result.id || d.id !== result.id)]);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Diagnosis request failed. Please verify your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleResolved = async (diag: DiagnosticResultResponse) => {
    if (!diag.id) return;
    setResolvingId(diag.id);
    setError(null);
    try {
      const updated = await apiFetchJson<DiagnosticResultResponse>(
        `/api/proxy/diagnoses/${encodeURIComponent(diag.id)}`,
        {
          method: 'PATCH',
          body: { resolved: !diag.resolved },
        }
      );
      setDiagnoses((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      if (activeResult?.id === updated.id) {
        setActiveResult(updated);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to update diagnosis status.');
    } finally {
      setResolvingId(null);
    }
  };

  const handleSaveToMyPlants = async () => {
    if (!activeResult || savingToPlants || savedPlantId) return;
    setSavingToPlants(true);
    setSaveError(null);

    const suggestedCropTypeId =
      activeResult.crop_suggestion &&
      typeof activeResult.crop_suggestion.crop_type_id === 'string'
        ? activeResult.crop_suggestion.crop_type_id
        : undefined;

    const plantName = activeResult.crop?.trim() || 'Scanned Plant';

    try {
      const created = await apiFetchJson<UserCropResponse>('/api/proxy/crops', {
        method: 'POST',
        body: {
          crop_type_id: suggestedCropTypeId,
          custom_name: plantName,
          notes: activeResult.disease_name
            ? `Saved from pathology scan: ${activeResult.disease_name}`
            : undefined,
          source: 'diagnosis',
        },
      });
      setCrops((prev) => [created, ...prev]);
      setSavedPlantId(created.id);
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Unable to save plant to My Plants.');
    } finally {
      setSavingToPlants(false);
    }
  };

  const handleScanAnother = () => {
    handleSelectFile(null);
    setNotes('');
    setCustomCropName('');
    setActiveResult(null);
    setSavedPlantId(null);
    setSaveError(null);
    setError(null);
  };

  const nextSteps = activeResult ? extractBackendNextSteps(activeResult) : null;
  const confidenceText = activeResult ? formatConfidencePercent(activeResult.confidence_score) : null;
  const activeResultThumb = activeResult
    ? resolveMediaProxyUrl(activeResult.image_path, activeResult.image_url) || previewUrl
    : null;

  const assistantHref = activeResult
    ? `/app/assistant?${new URLSearchParams({
        ...(selectedCropId || savedPlantId ? { crop_id: savedPlantId || selectedCropId } : {}),
        prompt: `Explain the ${activeResult.disease_name} result on my ${activeResult.crop || 'plant'} and what I should check next.`,
      }).toString()}`
    : '/app/assistant';

  return (
    <div className="space-y-7">
      {/* Header */}
      <header className="border-b border-[#E5E8E3] pb-5">
        <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#202B25] sm:text-[26px]">
          Scan &amp; Diagnose
        </h1>
        <p className="mt-1 text-[14px] leading-6 text-[#747D76]">
          Upload a clear leaf or plant photo for AI pathology diagnosis.
        </p>
      </header>

      {/* 2-Column Diagnostic Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Input */}
        <section
          aria-label="Specimen upload"
          className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-5 lg:col-span-5"
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <p className="text-[12px] font-medium text-[#202B25]">Specimen photo</p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
                className="sr-only"
                aria-label="Upload specimen photo"
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
                className="sr-only"
                aria-label="Capture specimen photo with camera"
              />

              {previewUrl ? (
                <div className="mt-2 space-y-2.5">
                  <div className="overflow-hidden rounded-md border border-[#E5E8E3] bg-[#F7F7F3]">
                    <img
                      src={previewUrl}
                      alt="Selected specimen preview"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[12px] text-[#747D76]">
                      {selectedFile?.name}
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={submitting}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[12px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] disabled:opacity-50"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                        <span>Replace</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectFile(null)}
                        disabled={submitting}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[12px] font-medium text-[#747D76] transition-colors duration-150 hover:bg-[#F1F4EF] hover:text-[#202B25] disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  className={`mt-2 flex flex-col items-center justify-center rounded-md border border-dashed px-4 py-8 text-center transition-colors duration-150 ${
                    dragActive
                      ? 'border-[#285B43] bg-[#E9F0E9]/40'
                      : 'border-[#E5E8E3] bg-[#F7F7F3]/60'
                  }`}
                >
                  <ImagePlus className="h-5 w-5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                  <p className="mt-2.5 text-[14px] font-medium text-[#202B25]">
                    Drop a leaf image here, or browse
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#747D76]">
                    JPEG, PNG, or WebP up to 10 MB
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF]"
                    >
                      <Upload className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Choose file</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF]"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                      <span>Use camera</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Plant / Crop selector */}
            <div>
              <label htmlFor="diag-crop-select" className="block text-[12px] font-medium text-[#202B25]">
                Plant / crop (optional)
              </label>
              <select
                id="diag-crop-select"
                value={selectedCropId}
                onChange={(e) => setSelectedCropId(e.target.value)}
                disabled={submitting}
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none disabled:opacity-60"
              >
                <option value="">None / specify manually</option>
                {crops.map((crop) => (
                  <option key={crop.id} value={crop.id}>
                    {crop.name}
                    {crop.variety ? ` (${crop.variety})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {!selectedCropId && (
              <div>
                <label htmlFor="diag-crop-name" className="block text-[12px] font-medium text-[#202B25]">
                  Plant name hint (optional)
                </label>
                <input
                  id="diag-crop-name"
                  type="text"
                  value={customCropName}
                  onChange={(e) => setCustomCropName(e.target.value)}
                  disabled={submitting}
                  placeholder="e.g., Tomato, Wheat, Chilli"
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] placeholder:text-[#747D76] focus:border-[#285B43] focus:outline-none disabled:opacity-60"
                />
              </div>
            )}

            {/* Response language */}
            <div>
              <label htmlFor="diag-language" className="block text-[12px] font-medium text-[#202B25]">
                Response language
              </label>
              <select
                id="diag-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value === 'hi' ? 'hi' : 'en')}
                disabled={submitting}
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 text-[14px] text-[#202B25] focus:border-[#285B43] focus:outline-none disabled:opacity-60"
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
              </select>
            </div>

            {/* Optional field notes */}
            <div>
              <label htmlFor="diag-notes" className="block text-[12px] font-medium text-[#202B25]">
                Field notes (optional)
              </label>
              <textarea
                id="diag-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={submitting}
                placeholder="Describe visible symptoms, affected leaf position, or recent weather..."
                className="mt-1.5 w-full rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3 py-2 text-[14px] leading-6 text-[#202B25] placeholder:text-[#747D76] focus:border-[#285B43] focus:outline-none disabled:opacity-60"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-[13px] text-red-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedFile}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#285B43] px-4 text-[14px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#285B43] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {stageText === 'uploading' ? 'Uploading specimen...' : 'Running diagnosis...'}
                  </span>
                </>
              ) : (
                <>
                  <ScanLine className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Run pathology diagnosis</span>
                </>
              )}
            </button>
          </form>
        </section>

        {/* Right Column: Guidance / Loading / Backend Result */}
        <section
          aria-label="Diagnostic result"
          className="rounded-lg border border-[#E5E8E3] bg-[#FFFFFF] p-5 sm:p-6 lg:col-span-7"
        >
          {submitting ? (
            <div className="flex min-h-[320px] flex-col justify-center space-y-4 py-6">
              <div className="flex items-center gap-2.5 text-[#202B25]">
                <Loader2 className="h-4 w-4 animate-spin text-[#285B43]" strokeWidth={1.75} aria-hidden="true" />
                <p className="text-[16px] font-semibold">
                  {stageText === 'uploading'
                    ? 'Uploading specimen image'
                    : 'Analyzing leaf pathology'}
                </p>
              </div>
              <p className="text-[14px] leading-6 text-[#747D76]">
                Inspecting foliar symptoms, lesion patterns, and plant context via the Plant Scientist backend.
              </p>

              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-2 text-[13px] text-[#285B43]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#285B43]" aria-hidden="true" />
                  <span>Image validated and transmitted</span>
                </div>
                <div
                  className={`flex items-center gap-2 text-[13px] ${
                    stageText === 'analyzing' ? 'text-[#202B25]' : 'text-[#747D76]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      stageText === 'analyzing' ? 'bg-[#285B43]' : 'bg-[#E5E8E3]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>Generating structured pathology assessment</span>
                </div>
              </div>

              {slowWakeup && (
                <div
                  role="status"
                  className="rounded-md border border-[#E5E8E3] bg-[#F7F7F3] px-3.5 py-3 text-[13px] text-[#747D76]"
                >
                  The Render backend is waking up from idle. Your request is still active and usually completes within 30–50 seconds on a cold start.
                </div>
              )}
            </div>
          ) : activeResult ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E8E3] pb-4">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-[#747D76]">
                    {activeResult.crop || 'Plant specimen'}
                    {activeResult.pathogen_type ? ` · ${activeResult.pathogen_type}` : ''}
                  </p>
                  <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.01em] text-[#202B25]">
                    {activeResult.disease_name}
                  </h2>
                  {activeResult.scientific_name && (
                    <p className="mt-0.5 text-[13px] italic text-[#747D76]">
                      {activeResult.scientific_name}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeResult.severity && (
                    <span className="inline-flex items-center rounded border border-[#8A4B08]/20 bg-[#FBF3E7] px-2 py-0.5 text-[12px] font-medium text-[#8A4B08]">
                      Severity: {activeResult.severity}
                    </span>
                  )}
                  {confidenceText && (
                    <span className="inline-flex items-center rounded border border-[#E5E8E3] bg-[#F7F7F3] px-2 py-0.5 text-[12px] font-medium tabular-nums text-[#202B25]">
                      {confidenceText} confidence
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium ${
                      activeResult.resolved
                        ? 'border border-[#285B43]/15 bg-[#E9F0E9] text-[#285B43]'
                        : 'border border-[#E5E8E3] bg-[#F1F4EF] text-[#202B25]'
                    }`}
                  >
                    {activeResult.resolved ? 'Resolved' : 'Active'}
                  </span>
                </div>
              </div>

              {activeResultThumb && (
                <div className="overflow-hidden rounded-md border border-[#E5E8E3] bg-[#F7F7F3]">
                  <img
                    src={activeResultThumb}
                    alt={`${activeResult.crop || 'Plant'} diagnosis specimen`}
                    referrerPolicy="no-referrer"
                    className="aspect-[3/2] max-h-60 w-full object-cover"
                  />
                </div>
              )}

              {activeResult.advisory_note && (
                <div>
                  <h3 className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#747D76]">
                    Explanation
                  </h3>
                  <p className="mt-1.5 whitespace-pre-wrap text-[14px] leading-6 text-[#202B25]">
                    {activeResult.advisory_note}
                  </p>
                </div>
              )}

              {Array.isArray(activeResult.symptoms) && activeResult.symptoms.length > 0 && (
                <div>
                  <h3 className="text-[12px] font-medium uppercase tracking-[0.04em] text-[#747D76]">
                    Observed symptoms
                  </h3>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14px] leading-6 text-[#202B25]">
                    {activeResult.symptoms.map((symptom, idx) => (
                      <li key={idx}>{symptom}</li>
                    ))}
                  </ul>
                </div>
              )}

              {nextSteps?.hasAny && (
                <div className="space-y-4 border-t border-[#E5E8E3] pt-4">
                  <h3 className="text-[16px] font-semibold text-[#202B25]">Recommended actions</h3>

                  {nextSteps.organic.length > 0 && (
                    <div>
                      <p className="text-[12px] font-medium text-[#285B43]">Organic &amp; cultural care</p>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-[14px] leading-6 text-[#202B25]">
                        {nextSteps.organic.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {nextSteps.chemical.length > 0 && (
                    <div>
                      <p className="text-[12px] font-medium text-[#202B25]">Targeted treatments</p>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-[14px] leading-6 text-[#202B25]">
                        {nextSteps.chemical.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {nextSteps.preventive.length > 0 && (
                    <div>
                      <p className="text-[12px] font-medium text-[#747D76]">Preventive measures</p>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-[14px] leading-6 text-[#202B25]">
                        {nextSteps.preventive.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {saveError && (
                <div
                  role="alert"
                  className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800"
                >
                  {saveError}
                </div>
              )}

              {/* Follow-up Actions */}
              <div className="flex flex-wrap items-center gap-2.5 border-t border-[#E5E8E3] pt-4">
                <Link
                  href={assistantHref}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#285B43] px-3.5 text-[13px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1f4935]"
                >
                  <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Ask AI about this result</span>
                </Link>

                {savedPlantId ? (
                  <Link
                    href={`/app/my-plants/${encodeURIComponent(savedPlantId)}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#285B43]/25 bg-[#E9F0E9] px-3.5 text-[13px] font-medium text-[#285B43]"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Saved to My Plants</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveToMyPlants}
                    disabled={savingToPlants}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] disabled:opacity-60"
                  >
                    <Sprout className="h-3.5 w-3.5 text-[#285B43]" strokeWidth={1.75} aria-hidden="true" />
                    <span>{savingToPlants ? 'Saving...' : 'Save to My Plants'}</span>
                  </button>
                )}

                {activeResult.id && (
                  <button
                    type="button"
                    onClick={() => handleToggleResolved(activeResult)}
                    disabled={resolvingId === activeResult.id}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] disabled:opacity-60"
                  >
                    <Check className="h-3.5 w-3.5 text-[#747D76]" strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      {resolvingId === activeResult.id
                        ? 'Updating...'
                        : activeResult.resolved
                          ? 'Mark active'
                          : 'Mark resolved'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleScanAnother}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-3.5 text-[13px] font-medium text-[#747D76] transition-colors duration-150 hover:bg-[#F1F4EF] hover:text-[#202B25]"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Scan another</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[300px] flex-col justify-center">
              <h2 className="text-[16px] font-semibold text-[#202B25]">
                Photo guidance for accurate diagnosis
              </h2>
              <p className="mt-1 text-[14px] leading-6 text-[#747D76]">
                Results appear here directly from the backend pathology model. For the clearest reading:
              </p>
              <ul className="mt-4 space-y-2.5 text-[14px] leading-6 text-[#202B25]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#285B43]" aria-hidden="true" />
                  <span>Use even natural daylight and avoid harsh shadows or direct flash glare.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#285B43]" aria-hidden="true" />
                  <span>Keep the affected leaf surface, spots, or margins in sharp focus.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#285B43]" aria-hidden="true" />
                  <span>Frame a single subject filling most of the shot against a clean background.</span>
                </li>
              </ul>
            </div>
          )}
        </section>
      </div>

      {/* Past Diagnoses History (Real backend records only) */}
      {diagnoses.length > 0 && (
        <section aria-labelledby="diagnosis-history-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2
              id="diagnosis-history-heading"
              className="text-[16px] font-semibold tracking-[-0.01em] text-[#202B25]"
            >
              Diagnosis history
            </h2>
            <span className="text-[12px] font-medium tabular-nums text-[#747D76]">
              {diagnoses.length} {diagnoses.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#E5E8E3] bg-[#FFFFFF]">
            <ul className="divide-y divide-[#E5E8E3]">
              {diagnoses.map((item, idx) => {
                const thumb = resolveMediaProxyUrl(item.image_path, item.image_url);
                const isSelected = activeResult?.id && item.id && activeResult.id === item.id;
                return (
                  <li
                    key={item.id || `${item.disease_name}-${idx}`}
                    className={`flex flex-wrap items-center justify-between gap-4 px-4 py-3 transition-colors duration-150 ${
                      isSelected ? 'bg-[#E9F0E9]/45' : 'hover:bg-[#F1F4EF]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveResult(item);
                        setSavedPlantId(null);
                        setSaveError(null);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={`${item.crop || 'Plant'} specimen`}
                          referrerPolicy="no-referrer"
                          className="h-9 w-12 shrink-0 rounded border border-[#E5E8E3] bg-[#F7F7F3] object-cover"
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="flex h-9 w-12 shrink-0 items-center justify-center rounded border border-[#E5E8E3] bg-[#F7F7F3] text-[#747D76]"
                        >
                          <ScanLine className="h-4 w-4" strokeWidth={1.75} />
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[#202B25]">
                          {item.disease_name}
                        </p>
                        <p className="truncate text-[12px] text-[#747D76]">
                          {item.crop || 'Plant specimen'}
                          {item.severity ? ` · ${item.severity}` : ''}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={`inline-flex items-center rounded px-2 py-0.5 text-[12px] font-medium ${
                          item.resolved
                            ? 'border border-[#285B43]/15 bg-[#E9F0E9] text-[#285B43]'
                            : 'border border-[#8A4B08]/20 bg-[#FBF3E7] text-[#8A4B08]'
                        }`}
                      >
                        {item.resolved ? 'Resolved' : 'Active'}
                      </span>

                      <span className="hidden w-24 text-right text-[12px] font-medium tabular-nums text-[#747D76] sm:inline-block">
                        {formatDisplayDate(item.created_at)}
                      </span>

                      {item.id && (
                        <button
                          type="button"
                          onClick={() => handleToggleResolved(item)}
                          disabled={resolvingId === item.id}
                          className="inline-flex h-8 items-center rounded-md border border-[#E5E8E3] bg-[#FFFFFF] px-2.5 text-[12px] font-medium text-[#202B25] transition-colors duration-150 hover:bg-[#F1F4EF] disabled:opacity-50"
                        >
                          {resolvingId === item.id
                            ? '...'
                            : item.resolved
                              ? 'Reopen'
                              : 'Resolve'}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
