'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Sprout, Trash2, X } from 'lucide-react';
import { apiFetchJson, ApiError } from '@/lib/apiClient';
import { cleanCropDisplayName } from '@/lib/validation';
import type {
  CropCatalogItem,
  FarmResponse,
  UserCropDetailResponse,
  UserCropResponse,
} from '@/lib/types';

export default function CropsAndFarmsPage() {
  const [crops, setCrops] = useState<UserCropResponse[]>([]);
  const [farms, setFarms] = useState<FarmResponse[]>([]);
  const [catalog, setCatalog] = useState<CropCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAddCrop, setShowAddCrop] = useState(false);
  const [showAddFarm, setShowAddFarm] = useState(false);
  const [detailCrop, setDetailCrop] = useState<UserCropDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Add crop form
  const [cropTypeId, setCropTypeId] = useState('');
  const [customName, setCustomName] = useState('');
  const [variety, setVariety] = useState('');
  const [acreage, setAcreage] = useState('');
  const [plantedDate, setPlantedDate] = useState('');
  const [cropNotes, setCropNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Add farm form
  const [farmName, setFarmName] = useState('');
  const [farmDistrict, setFarmDistrict] = useState('');
  const [farmState, setFarmState] = useState('');
  const [farmAcreage, setFarmAcreage] = useState('2');
  const [farmSoil, setFarmSoil] = useState('Alluvial Loam');

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [cropsData, farmsData, catalogData] = await Promise.all([
        apiFetchJson<UserCropResponse[]>('/api/proxy/crops'),
        apiFetchJson<FarmResponse[]>('/api/proxy/farms'),
        apiFetchJson<CropCatalogItem[]>('/api/proxy/crops/catalog').catch(() => []),
      ]);
      setCrops(Array.isArray(cropsData) ? cropsData : []);
      setFarms(Array.isArray(farmsData) ? farmsData : []);
      setCatalog(Array.isArray(catalogData) ? catalogData : []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load crops and farms.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!cropTypeId && !customName.trim()) {
      setError('Select a crop from the catalog or enter a custom crop name.');
      return;
    }

    setSaving(true);
    try {
      const created = await apiFetchJson<UserCropResponse>('/api/proxy/crops', {
        method: 'POST',
        body: {
          crop_type_id: cropTypeId || undefined,
          custom_name: customName.trim() || undefined,
          variety: variety.trim() || undefined,
          acreage: acreage ? Number(acreage) : undefined,
          planted_date: plantedDate || undefined,
          notes: cropNotes.trim() || undefined,
          source: 'manual',
        },
      });
      setCrops((prev) => [created, ...prev]);
      setShowAddCrop(false);
      setCropTypeId('');
      setCustomName('');
      setVariety('');
      setAcreage('');
      setPlantedDate('');
      setCropNotes('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add crop.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCrop = async (id: string) => {
    setError(null);
    try {
      await apiFetchJson(`/api/proxy/crops/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setCrops((prev) => prev.filter((c) => c.id !== id));
      if (detailCrop?.id === id) setDetailCrop(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to remove crop.');
    }
  };

  const handleInspectCrop = async (id: string) => {
    setLoadingDetail(true);
    setError(null);
    try {
      const detail = await apiFetchJson<UserCropDetailResponse>(
        `/api/proxy/crops/${encodeURIComponent(id)}`
      );
      setDetailCrop(detail);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load crop detail.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCreateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!farmName.trim()) {
      setError('Farm plot name is required.');
      return;
    }
    setSaving(true);
    try {
      const created = await apiFetchJson<FarmResponse>('/api/proxy/farms', {
        method: 'POST',
        body: {
          name: farmName.trim(),
          district: farmDistrict.trim() || undefined,
          state: farmState.trim() || undefined,
          total_acreage: Math.max(0.1, Number(farmAcreage) || 1),
          soil_type: farmSoil.trim() || 'Alluvial Loam',
        },
      });
      setFarms((prev) => [created, ...prev]);
      setShowAddFarm(false);
      setFarmName('');
      setFarmDistrict('');
      setFarmState('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create farm.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#182b2a]/[0.08] pb-6">
        <div>
          <p className="text-[13px] font-medium text-[#2d7a56]">Lifecycle & Plot Registry</p>
          <h1 className="mt-1 text-[28px] font-bold tracking-tight text-[#182b2a]">
            Crops & farms
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowAddFarm((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#182b2a]/16 bg-white px-4 text-[13.5px] font-medium text-[#182b2a] hover:bg-[#f5f4ee]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add farm</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddCrop((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#2d7a56] px-5 text-[13.5px] font-medium text-white hover:bg-[#236244]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add crop</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-900/15 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-900">
          {error}
        </div>
      )}

      {/* Inline Add Crop Form */}
      {showAddCrop && (
        <form
          onSubmit={handleCreateCrop}
          className="rounded-[22px] border border-[#182b2a]/10 bg-white p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold text-[#182b2a]">Register a crop</h2>
            <button
              type="button"
              onClick={() => setShowAddCrop(false)}
              aria-label="Close add crop form"
              className="rounded-full p-2 text-[#5e706b] hover:bg-[#f5f4ee]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="new-crop-catalog" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Master catalog crop
              </label>
              <select
                id="new-crop-catalog"
                value={cropTypeId}
                onChange={(e) => setCropTypeId(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              >
                <option value="">Choose from catalog...</option>
                {catalog.map((item) => (
                  <option key={item.id} value={item.id}>
                    {cleanCropDisplayName(item.name)} ({item.variety})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-crop-custom" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Custom crop name (if not in catalog)
              </label>
              <input
                id="new-crop-custom"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g., Sugarcane"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="new-crop-variety" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Variety (optional)
              </label>
              <input
                id="new-crop-variety"
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder="e.g., Abhinav F1"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="new-crop-date" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Planted date (optional)
              </label>
              <input
                id="new-crop-date"
                type="date"
                value={plantedDate}
                onChange={(e) => setPlantedDate(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="new-crop-acreage" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Acreage (optional)
              </label>
              <input
                id="new-crop-acreage"
                type="number"
                step="0.1"
                min="0.1"
                value={acreage}
                onChange={(e) => setAcreage(e.target.value)}
                placeholder="2.0"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 font-mono text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="new-crop-notes" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Notes (optional)
              </label>
              <input
                id="new-crop-notes"
                type="text"
                value={cropNotes}
                onChange={(e) => setCropNotes(e.target.value)}
                placeholder="Drip irrigation block B"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              />
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#2d7a56] px-6 text-[13.5px] font-medium text-white hover:bg-[#236244] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Save crop</span>
            </button>
          </div>
        </form>
      )}

      {/* Inline Add Farm Form */}
      {showAddFarm && (
        <form
          onSubmit={handleCreateFarm}
          className="rounded-[22px] border border-[#182b2a]/10 bg-white p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-semibold text-[#182b2a]">Create farm plot</h2>
            <button
              type="button"
              onClick={() => setShowAddFarm(false)}
              aria-label="Close add farm form"
              className="rounded-full p-2 text-[#5e706b] hover:bg-[#f5f4ee]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="farm-name" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Farm name
              </label>
              <input
                id="farm-name"
                type="text"
                required
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                placeholder="e.g., North River Plot"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="farm-district" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                District
              </label>
              <input
                id="farm-district"
                type="text"
                value={farmDistrict}
                onChange={(e) => setFarmDistrict(e.target.value)}
                placeholder="e.g., Pune"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="farm-state" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                State
              </label>
              <input
                id="farm-state"
                type="text"
                value={farmState}
                onChange={(e) => setFarmState(e.target.value)}
                placeholder="e.g., Maharashtra"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="farm-acreage" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Total acreage
              </label>
              <input
                id="farm-acreage"
                type="number"
                step="0.1"
                min="0.1"
                value={farmAcreage}
                onChange={(e) => setFarmAcreage(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 font-mono text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="farm-soil" className="block text-[12.5px] font-medium text-[#2c3f3b]">
                Soil type
              </label>
              <input
                id="farm-soil"
                type="text"
                value={farmSoil}
                onChange={(e) => setFarmSoil(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#182b2a]/16 bg-[#fbfbf8] px-3 text-[14px]"
              />
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#182b2a] px-6 text-[13.5px] font-medium text-white hover:bg-[#274341] disabled:opacity-60"
            >
              <span>Create farm</span>
            </button>
          </div>
        </form>
      )}

      {/* Tracked Crops List */}
      <section className="space-y-4">
        <h2 className="text-[18px] font-semibold text-[#182b2a]">Tracked crops ({crops.length})</h2>
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-32 animate-pulse rounded-2xl bg-[#ecebe4]" />
            <div className="h-32 animate-pulse rounded-2xl bg-[#ecebe4]" />
          </div>
        ) : crops.length === 0 ? (
          <div className="rounded-2xl border border-[#182b2a]/[0.08] bg-white p-8 text-center">
            <Sprout className="mx-auto h-6 w-6 text-[#2d7a56]" aria-hidden="true" />
            <p className="mt-3 text-[15px] font-medium text-[#182b2a]">No crops registered yet</p>
            <p className="mt-1 text-[13.5px] text-[#60726d]">
              Add a crop to compute growth stages and attach field diagnoses.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {crops.map((crop) => (
              <article
                key={crop.id}
                className="flex flex-col justify-between rounded-[20px] border border-[#182b2a]/[0.08] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-[12px] text-[#60726d]">
                      <span>{crop.category || 'Crop'}</span>
                      <span aria-hidden="true">·</span>
                      <span className={crop.status === 'needs_care' ? 'font-semibold text-amber-800' : 'text-[#2d7a56]'}>
                        {crop.status === 'needs_care' ? 'Needs care' : 'On track'}
                      </span>
                    </div>
                    <h3 className="mt-1 text-[18px] font-semibold text-[#182b2a]">{crop.name}</h3>
                    {crop.variety && <p className="text-[13px] text-[#5e706b]">{crop.variety}</p>}
                  </div>

                  {typeof crop.percent_complete === 'number' && (
                    <span className="font-mono text-[14px] font-semibold tabular-nums text-[#2d7a56]">
                      {crop.percent_complete}%
                    </span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-[12.5px] text-[#5e706b]">
                  {crop.stage_key && (
                    <span className="capitalize">Stage: {crop.stage_key.replace(/_/g, ' ')}</span>
                  )}
                  {crop.planted_date && <span>Planted: {crop.planted_date}</span>}
                  {typeof crop.acreage === 'number' && (
                    <span className="font-mono tabular-nums">{crop.acreage} ac</span>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#182b2a]/8 pt-3.5">
                  <button
                    type="button"
                    onClick={() => handleInspectCrop(crop.id)}
                    className="text-[13px] font-semibold text-[#2d7a56] hover:underline"
                  >
                    Inspect tasks & diagnoses
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCrop(crop.id)}
                    aria-label={`Delete ${crop.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#6d7f7a] hover:bg-rose-50 hover:text-rose-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Farms List */}
      <section className="space-y-4">
        <h2 className="text-[18px] font-semibold text-[#182b2a]">Farm plots ({farms.length})</h2>
        {!loading && farms.length === 0 ? (
          <div className="rounded-2xl border border-[#182b2a]/[0.08] bg-white p-6 text-[14px] text-[#60726d]">
            No farm plots registered yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {farms.map((farm) => (
              <div
                key={farm.id}
                className="rounded-[20px] border border-[#182b2a]/[0.08] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[17px] font-semibold text-[#182b2a]">{farm.name}</h3>
                    <p className="mt-0.5 text-[13px] text-[#60726d]">
                      {[farm.district, farm.state].filter(Boolean).join(', ') || farm.location || 'Location not set'}
                    </p>
                  </div>
                  <span className="font-mono text-[13px] font-semibold tabular-nums text-[#2d7a56]">
                    {farm.total_acreage} ac
                  </span>
                </div>
                <p className="mt-2 text-[12.5px] text-[#667772]">
                  Soil: {farm.soil_type || 'Standard'} · {farm.crops?.length ?? 0} linked crop(s)
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Crop Detail Modal */}
      {(detailCrop || loadingDetail) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Crop detail view"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#182b2a]/45 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[#182b2a]/12 bg-[#fbfbf8] p-6 shadow-xl">
            {loadingDetail ? (
              <p className="py-8 text-center text-[14px] text-[#5e706b]">Loading crop detail...</p>
            ) : (
              detailCrop && (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-[22px] font-bold text-[#182b2a]">{detailCrop.name}</h3>
                      <p className="text-[13px] text-[#60726d]">
                        {detailCrop.variety || detailCrop.category}
                        {detailCrop.planted_date ? ` · Planted ${detailCrop.planted_date}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailCrop(null)}
                      aria-label="Close crop detail"
                      className="rounded-full border border-[#182b2a]/12 bg-white p-2 text-[#182b2a]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div>
                    <h4 className="text-[14px] font-semibold text-[#182b2a]">
                      Tasks ({detailCrop.tasks.length})
                    </h4>
                    {detailCrop.tasks.length === 0 ? (
                      <p className="mt-1.5 text-[13.5px] text-[#60726d]">No tasks recorded.</p>
                    ) : (
                      <ul className="mt-2 space-y-2 text-[13.5px] text-[#455753]">
                        {detailCrop.tasks.map((task, idx) => (
                          <li key={String(task.id || idx)} className="rounded-xl border border-[#182b2a]/8 bg-white px-3.5 py-2.5">
                            {String(task.title || 'Field task')}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h4 className="text-[14px] font-semibold text-[#182b2a]">
                      Linked diagnoses ({detailCrop.diagnoses.length})
                    </h4>
                    {detailCrop.diagnoses.length === 0 ? (
                      <p className="mt-1.5 text-[13.5px] text-[#60726d]">No diagnoses linked to this crop yet.</p>
                    ) : (
                      <ul className="mt-2 space-y-2 text-[13.5px] text-[#455753]">
                        {detailCrop.diagnoses.map((d, idx) => (
                          <li key={d.id || idx} className="rounded-xl border border-[#182b2a]/8 bg-white px-3.5 py-2.5">
                            <span className="font-semibold text-[#182b2a]">{d.disease_name}</span>
                            {d.severity ? ` · ${d.severity}` : ''}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
