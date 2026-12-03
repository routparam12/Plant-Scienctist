'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/apiClient';
import {
  cleanCropDisplayName,
  extractBackendNextSteps,
  formatConfidencePercent,
  validateUploadFile,
} from '@/lib/validation';
import type {
  CropCatalogItem,
  DiagnosticResultResponse,
  UserCropResponse,
} from '@/lib/types';

export default function DiagnosePage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[#182b2a]/8 bg-white p-8 text-[14px] text-[#5e706b]">
          Loading diagnosis workspace...
        </div>
      }
    >
      <DiagnoseWorkspace />
    </Suspense>
  );
}

function DiagnoseWorkspace() {
  const searchParams = useSearchParams();
  const initialCropParam = searchParams.get('crop') || '';

  const [userCrops, setUserCrops] = useState<UserCropResponse[]>([]);
  const [catalog, setCatalog] = useState<CropCatalogItem[]>([]);
  const [history, setHistory] = useState<DiagnosticResultResponse[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [selectedFarmCropId, setSelectedFarmCropId] = useState('');
  const [cropName, setCropName] = useState(initialCropParam);
  const [notes, setNotes] = useState('');
  const [language, setLanguage] = useState<'en' | 'hi' | 'mr'>('en');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<DiagnosticResultResponse | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cropsRes, catalogRes, diagRes] = await Promise.all([
          apiFetchJson<UserCropResponse[]>('/api/proxy/crops').catch(() => []),
          apiFetchJson<CropCatalogItem[]>('/api/proxy/crops/catalog').catch(() => []),
          apiFetchJson<DiagnosticResultResponse[]>('/api/proxy/diagnoses').catch(() => []),
        ]);
        if (!active) return;
        setUserCrops(Array.isArray(cropsRes) ? cropsRes : []);
        setCatalog(Array.isArray(catalogRes) ? catalogRes : []);
        const diagList = Array.isArray(diagRes) ? diagRes : [];
        setHistory(diagList);
        if (diagList.length > 0) {
          setActiveResult((prev) => prev ?? diagList[0]);
        }
      } finally {
        if (active) setLoadingInit(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (file: File | null) => {
    setError(null);
    if (!file) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setImageFile(null);
      setPreviewUrl(null);
      return;
    }
    const validation = validateUploadFile(file.type || 'image/jpeg', file.size, 'image');
    if (!validation.valid) {
      setError(validation.error || 'Invalid image file.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleCropSelectChange = (value: string) => {
    if (value.startsWith('farm:')) {
      const id = value.replace('farm:', '');
      const found = userCrops.find((c) => c.id === id);
      setSelectedFarmCropId(id);
      setCropName(found?.name || '');
    } else if (value.startsWith('catalog:')) {
      setSelectedFarmCropId('');
      setCropName(value.replace('catalog:', ''));
    } else {
      setSelectedFarmCropId('');
      setCropName('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!imageFile && !notes.trim()) {
      setError('Please upload a specimen photograph or add field symptom notes before submitting.');
      return;
    }

    const formData = new FormData();
    if (imageFile) formData.append('image', imageFile, imageFile.name);
    if (notes.trim()) formData.append('notes', notes.trim());
    formData.append('crop', cropName.trim() || 'Crop');
    formData.append('language', language);
    if (selectedFarmCropId) formData.append('farm_crop_id', selectedFarmCropId);

    setSubmitting(true);
    try {
      const result = await apiFetchJson<DiagnosticResultResponse>('/api/proxy/diagnoses', {
        method: 'POST',
        formData,
      });
      setActiveResult(result);
      setHistory((prev) => [result, ...prev.filter((item) => !result.id || item.id !== result.id)]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete diagnosis right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleResolved = async (diagnosis: DiagnosticResultResponse) => {
    if (!diagnosis.id) return;
    setResolvingId(diagnosis.id);
    setError(null);
    try {
      const updated = await apiFetchJson<DiagnosticResultResponse>(
        `/api/proxy/diagnoses/${encodeURIComponent(diagnosis.id)}`,
        {
          method: 'PATCH',
          body: { resolved: !diagnosis.resolved },
        }
      );
      setActiveResult((prev) => (prev?.id === updated.id ? updated : prev));
      setHistory((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update diagnosis status.');
    } finally {
      setResolvingId(null);
    }
  };

  const nextSteps = activeResult ? extractBackendNextSteps(activeResult) : null;
  const confidenceText = activeResult ? formatConfidencePercent(activeResult.confidence_score) : null;

  return (
    <div className="space-y-8">
      <div className="border-b border-[#182b2a]/[0.08] pb-6">
        <p className="text-[13px] font-medium text-[#2d7a56]">Plant Pathology Pipeline</p>
        <h1 className="mt-1 text-[28px] font-bold tracking-tight text-[#182b2a]">
          Specimen diagnosis
        </h1>
        <p className="mt-1.5 max-w-2xl text-[14.5px] text-[#586a65]">
          Upload a clear leaf or stem photograph, associate it with a crop if desired, and review
          the exact structured findings returned by the backend.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Specimen Intake Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-[22px] border border-[#182b2a]/[0.08] bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-[17px] font-semibold text-[#182b2a]">Submit specimen</h2>

          {/* Specimen upload with Image 2 optical brackets preview */}
          <div>
            <span className="block text-[13px] font-medium text-[#2c3f3b]">Specimen photograph</span>
            <div className="mt-2">
              {previewUrl ? (
                <div className="relative overflow-hidden rounded-2xl border border-[#182b2a]/12 bg-[#f3f5f1] p-3">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-white">
                    <img
                      src={previewUrl}
                      alt="Uploaded plant specimen preview"
                      className="h-full w-full object-contain"
                    />
                    <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 h-5 w-5 border-t-2 border-l-2 border-[#4d9346]" />
                    <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 h-5 w-5 border-t-2 border-r-2 border-[#4d9346]" />
                    <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-[#4d9346]" />
                    <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-[#4d9346]" />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[12.5px] text-[#556762]">
                    <span className="truncate">{imageFile?.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        handleFileChange(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="inline-flex items-center gap-1 font-medium text-[#2d7a56] hover:underline"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Replace</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[168px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#182b2a]/22 bg-[#fbfbf8] px-5 py-6 text-center transition-colors hover:border-[#2d7a56] hover:bg-[#f4f7f3]"
                >
                  <Upload className="h-6 w-6 text-[#2d7a56]" aria-hidden="true" />
                  <span className="mt-3 text-[14px] font-semibold text-[#182b2a]">
                    Choose a leaf or plant photo
                  </span>
                  <span className="mt-1 text-[12.5px] text-[#667772]">
                    JPEG, PNG, or WebP · up to 10 MB
                  </span>
                </button>
              )}

              <input
                ref={fileInputRef}
                id="specimen-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
            </div>
          </div>

          {/* Crop or Farm Crop selection */}
          <div>
            <label htmlFor="diag-crop-select" className="block text-[13px] font-medium text-[#2c3f3b]">
              Select crop or tracked farm crop
            </label>
            <select
              id="diag-crop-select"
              value={
                selectedFarmCropId
                  ? `farm:${selectedFarmCropId}`
                  : cropName && catalog.some((c) => c.name === cropName)
                    ? `catalog:${cropName}`
                    : ''
              }
              onChange={(e) => handleCropSelectChange(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
            >
              <option value="">General crop or type below</option>
              {userCrops.length > 0 && (
                <optgroup label="Your tracked crops">
                  {userCrops.map((crop) => (
                    <option key={crop.id} value={`farm:${crop.id}`}>
                      {crop.name} {crop.variety ? `(${crop.variety})` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
              {catalog.length > 0 && (
                <optgroup label="Master crops catalog">
                  {catalog.map((crop) => {
                    const displayCropName = cleanCropDisplayName(crop.name);
                    return (
                      <option key={crop.id} value={`catalog:${displayCropName}`}>
                        {displayCropName}
                      </option>
                    );
                  })}
                </optgroup>
              )}
            </select>

            <label htmlFor="diag-crop-custom" className="mt-3 block text-[12.5px] text-[#60726d]">
              Crop label sent to backend
            </label>
            <input
              id="diag-crop-custom"
              type="text"
              value={cropName}
              onChange={(e) => {
                setCropName(e.target.value);
                setSelectedFarmCropId('');
              }}
              placeholder="e.g., Tomato, Wheat, Chilli"
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/14 bg-[#fbfbf8] px-3 text-[14px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Language & Optional notes */}
          <div>
            <label htmlFor="diag-lang" className="block text-[13px] font-medium text-[#2c3f3b]">
              Response language
            </label>
            <select
              id="diag-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'en' | 'hi' | 'mr')}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
            >
              <option value="en">English (en)</option>
              <option value="hi">Hindi (hi)</option>
              <option value="mr">Marathi (mr)</option>
            </select>
          </div>

          <div>
            <label htmlFor="diag-notes" className="block text-[13px] font-medium text-[#2c3f3b]">
              Field notes (optional)
            </label>
            <textarea
              id="diag-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe leaf discoloration, recent rainfall, irrigation changes, or affected plot area..."
              className="mt-1.5 w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] p-3 text-[14px] focus:border-[#2d7a56] focus:bg-white focus:outline-none"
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
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2d7a56] px-6 text-[14.5px] font-medium text-white transition-colors hover:bg-[#236244] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing specimen...</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Submit diagnosis</span>
              </>
            )}
          </button>
        </form>

        {/* Right: Exact Backend Diagnosis Result */}
        <section className="rounded-[22px] border border-[#182b2a]/[0.08] bg-white p-6 lg:col-span-7">
          {!activeResult ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
              <Camera className="h-8 w-8 text-[#7a8b86]" aria-hidden="true" />
              <h2 className="mt-4 text-[18px] font-semibold text-[#182b2a]">
                No specimen selected
              </h2>
              <p className="mt-1.5 max-w-sm text-[14px] leading-[1.6] text-[#5e706b]">
                Submit a new specimen photograph on the left or pick an existing record from your
                diagnosis history below.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#182b2a]/8 pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#5e706b]">
                    <span>Crop: {activeResult.crop}</span>
                    {activeResult.pathogen_type && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{activeResult.pathogen_type}</span>
                      </>
                    )}
                    {activeResult.severity && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#182b2a]">
                          Severity: {activeResult.severity}
                        </span>
                      </>
                    )}
                    {confidenceText && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">Confidence {confidenceText}</span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-2 text-[24px] font-bold text-[#182b2a]">
                    {activeResult.disease_name}
                  </h2>
                  {activeResult.scientific_name && (
                    <p className="text-[14px] italic text-[#5c6e69]">
                      {activeResult.scientific_name}
                    </p>
                  )}
                </div>

                {activeResult.id && (
                  <button
                    type="button"
                    disabled={resolvingId === activeResult.id}
                    onClick={() => handleToggleResolved(activeResult)}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
                      activeResult.resolved
                        ? 'border border-[#2d7a56]/25 bg-[#edf5ef] text-[#1f5c3e] hover:bg-[#e1efe5]'
                        : 'bg-[#182b2a] text-white hover:bg-[#274341]'
                    }`}
                  >
                    {activeResult.resolved ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>Resolved (mark active)</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {resolvingId === activeResult.id ? 'Updating...' : 'Mark resolved'}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {activeResult.image_url && (
                <div className="overflow-hidden rounded-2xl border border-[#182b2a]/8 bg-[#f5f4ee]">
                  <img
                    src={activeResult.image_url}
                    alt={`Specimen for ${activeResult.disease_name}`}
                    referrerPolicy="no-referrer"
                    className="max-h-[260px] w-full object-contain"
                  />
                </div>
              )}

              {activeResult.advisory_note && (
                <div>
                  <h3 className="text-[14px] font-semibold text-[#182b2a]">Advisory explanation</h3>
                  <p className="mt-1.5 text-[14.5px] leading-[1.68] text-[#3f524e]">
                    {activeResult.advisory_note}
                  </p>
                </div>
              )}

              {Array.isArray(activeResult.symptoms) && activeResult.symptoms.length > 0 && (
                <div>
                  <h3 className="text-[14px] font-semibold text-[#182b2a]">Observed symptoms</h3>
                  <ul className="mt-2 space-y-1.5 text-[14px] text-[#495c57]">
                    {activeResult.symptoms.map((symptom) => (
                      <li key={symptom} className="flex items-start gap-2.5">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2d7a56]" />
                        <span>{symptom}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Render recommended next steps ONLY when returned by backend */}
              {nextSteps?.hasAny && (
                <div className="space-y-4 border-t border-[#182b2a]/8 pt-5">
                  <h3 className="text-[15px] font-semibold text-[#182b2a]">
                    Recommended next steps from backend
                  </h3>

                  {nextSteps.organic.length > 0 && (
                    <div>
                      <p className="text-[13px] font-semibold text-[#2d7a56]">Organic remedies</p>
                      <ul className="mt-1.5 space-y-1 text-[14px] text-[#455753]">
                        {nextSteps.organic.map((step) => (
                          <li key={step}>• {step}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {nextSteps.chemical.length > 0 && (
                    <div>
                      <p className="text-[13px] font-semibold text-[#182b2a]">Chemical treatments</p>
                      <ul className="mt-1.5 space-y-1 text-[14px] text-[#455753]">
                        {nextSteps.chemical.map((step) => (
                          <li key={step}>• {step}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {nextSteps.preventive.length > 0 && (
                    <div>
                      <p className="text-[13px] font-semibold text-[#556762]">Preventive measures</p>
                      <ul className="mt-1.5 space-y-1 text-[14px] text-[#455753]">
                        {nextSteps.preventive.map((step) => (
                          <li key={step}>• {step}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Diagnosis History */}
      <section className="rounded-[22px] border border-[#182b2a]/[0.08] bg-white p-6">
        <h2 className="text-[17px] font-semibold text-[#182b2a]">Diagnosis history</h2>
        {loadingInit ? (
          <div className="mt-4 h-20 animate-pulse rounded-xl bg-[#f0efe8]" />
        ) : history.length === 0 ? (
          <p className="mt-3 text-[14px] text-[#60726d]">
            Past pathology diagnoses will appear here once submitted.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#182b2a]/[0.07]">
            {history.map((item, idx) => {
              const selected = activeResult?.id && item.id === activeResult.id;
              return (
                <div
                  key={item.id || `${item.disease_name}-${idx}`}
                  className={`flex flex-wrap items-center justify-between gap-4 py-3.5 ${
                    selected ? 'bg-[#f4f7f3] -mx-3 px-3 rounded-xl' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveResult(item)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="text-[14.5px] font-semibold text-[#182b2a] hover:text-[#2d7a56]">
                      {item.disease_name}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#60726d]">
                      {item.crop}
                      {item.severity ? ` · ${item.severity}` : ''}
                      {item.created_at
                        ? ` · ${new Date(item.created_at).toLocaleDateString()}`
                        : ''}
                    </p>
                  </button>

                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${
                        item.resolved ? 'text-[#2d7a56]' : 'text-amber-800'
                      }`}
                    >
                      {item.resolved ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{item.resolved ? 'Resolved' : 'Active'}</span>
                    </span>
                    {item.id && (
                      <button
                        type="button"
                        disabled={resolvingId === item.id}
                        onClick={() => handleToggleResolved(item)}
                        className="rounded-lg border border-[#182b2a]/14 px-3 py-1.5 text-[12.5px] font-medium text-[#182b2a] hover:bg-[#f5f4ee]"
                      >
                        {item.resolved ? 'Reopen' : 'Resolve'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
