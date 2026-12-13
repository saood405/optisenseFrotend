"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2, MapPin, Navigation } from "lucide-react";
import { api } from "@/lib/api";
import type { AgeGroup } from "@/lib/types";

export default function NewSurveyPage() {
  const router = useRouter();
  const [ageGroups, setAgeGroups] = useState<AgeGroup[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [instituteName, setInstituteName] = useState("");
  const [title, setTitle] = useState("");
  const [prefix, setPrefix] = useState("OTP");

  // GPS state
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [locationLabel, setLocationLabel] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Selected age groups: map ageGroupId -> participant count
  const [selectedCounts, setSelectedCounts] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listAgeGroups()
      .then((ags) => {
        setAgeGroups(ags);
      })
      .finally(() => setLoading(false));
  }, []);

  const captureGps = () => {
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by this browser.");
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setAccuracy(Math.round(pos.coords.accuracy));
        setGpsLoading(false);
      },
      (err) => {
        setGpsError(err.message || "Unable to fetch GPS location. Please allow location access.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  const toggleAgeGroup = (id: number) => {
    setSelectedCounts((prev) => {
      const next = { ...prev };
      if (next[id] !== undefined) {
        delete next[id];
      } else {
        next[id] = 5;
      }
      return next;
    });
  };

  const updateCount = (id: number, count: number) => {
    const safe = Math.max(1, Math.min(5000, count || 1));
    setSelectedCounts((prev) => ({ ...prev, [id]: safe }));
  };

  const totalParticipants = Object.values(selectedCounts).reduce((sum, n) => sum + n, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instituteName.trim()) {
      setSubmitError("Please enter the institute name.");
      return;
    }
    const entries = Object.entries(selectedCounts);
    if (entries.length === 0) {
      setSubmitError("Please select at least one age group.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await api.createSurvey({
        institute_name: instituteName.trim(),
        title: title.trim() || undefined,
        participant_prefix: (prefix || "OTP").trim().toUpperCase(),
        latitude,
        longitude,
        location_accuracy: accuracy,
        location_label: locationLabel.trim() || undefined,
        age_groups: entries.map(([agId, target]) => ({
          age_group_id: Number(agId),
          target_participants: target,
        })),
      });
      router.push(`/surveys/${created.id}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to create survey.");
      setSubmitting(false);
    }
  };

  const cleanPrefix = (prefix || "OTP").trim().toUpperCase();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">Create Field Survey</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Set the institute, capture live GPS coordinates, choose age groups & participant counts, and start interviewing.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Institute & Numbering */}
        <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
              1
            </span>
            <h2 className="text-base font-semibold text-zinc-950">Institute & Participant Numbering</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Institute Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Beaconhouse School Campus / City Hospital"
                value={instituteName}
                onChange={(e) => setInstituteName(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Survey Title (optional)
              </label>
              <input
                type="text"
                placeholder="Auto-generated if left blank"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                Participant Code Prefix
              </label>
              <input
                type="text"
                maxLength={12}
                value={prefix}
                onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 font-mono text-sm uppercase outline-none focus:border-zinc-950"
              />
              <p className="mt-1 text-[11px] text-zinc-500">
                Generates {cleanPrefix}-01, {cleanPrefix}-02, {cleanPrefix}-03...
              </p>
            </div>
          </div>
        </div>

        {/* Step 2: Runtime GPS */}
        <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
                2
              </span>
              <h2 className="text-base font-semibold text-zinc-950">Runtime GPS Location</h2>
            </div>

            <button
              type="button"
              onClick={captureGps}
              disabled={gpsLoading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-zinc-800 disabled:bg-zinc-400 sm:w-auto"
            >
              {gpsLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Locating...
                </>
              ) : (
                <>
                  <Navigation className="h-3.5 w-3.5" />
                  Capture GPS Location
                </>
              )}
            </button>
          </div>

          {latitude != null && longitude != null ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 font-medium text-zinc-900">
                <MapPin className="h-4 w-4 text-zinc-950" />
                <span>
                  Lat: <strong className="font-mono">{latitude.toFixed(6)}</strong> · Lng:{" "}
                  <strong className="font-mono">{longitude.toFixed(6)}</strong>
                  {accuracy != null && ` (±${accuracy}m)`}
                </span>
              </div>
              <a
                href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-zinc-950 underline"
              >
                View on Map
              </a>
            </div>
          ) : (
            <p className="text-xs text-zinc-500">
              Click &ldquo;Capture GPS Location&rdquo; to attach live coordinates to this field survey.
            </p>
          )}

          {gpsError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              {gpsError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
              Location Note / Landmark (optional)
            </label>
            <input
              type="text"
              placeholder="e.g., Main Block Ground Floor"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm outline-none focus:border-zinc-950"
            />
          </div>
        </div>

        {/* Step 3: Age Groups & Participants */}
        <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-xs font-bold text-white">
              3
            </span>
            <h2 className="text-base font-semibold text-zinc-950">
              Select Age Groups & Participants per Group
            </h2>
          </div>

          {loading ? (
            <p className="text-xs text-zinc-500">Loading age groups...</p>
          ) : (
            <div className="space-y-2.5">
              {ageGroups.map((ag) => {
                const isSelected = selectedCounts[ag.id] !== undefined;
                const count = selectedCounts[ag.id] ?? 5;
                return (
                  <div
                    key={ag.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors sm:flex-row sm:items-center ${
                      isSelected
                        ? "border-zinc-950 bg-zinc-50/70"
                        : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleAgeGroup(ag.id)}
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                          isSelected
                            ? "border-zinc-950 bg-zinc-950 text-white"
                            : "border-zinc-300 bg-white"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-zinc-950">{ag.name}</p>
                        <p className="text-xs text-zinc-500">
                          {ag.question_count} question{ag.question_count === 1 ? "" : "s"} available
                        </p>
                      </div>
                    </button>

                    {isSelected && (
                      <div className="flex items-center justify-between gap-3 border-t border-zinc-200/70 pt-3 sm:border-t-0 sm:pt-0">
                        <label className="text-xs font-medium text-zinc-600">Participants:</label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateCount(ag.id, count - 1)}
                            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-base font-semibold text-zinc-800 hover:border-zinc-950"
                            aria-label="Decrease participants"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={5000}
                            value={count}
                            onChange={(e) => updateCount(ag.id, Number(e.target.value))}
                            className="h-10 w-16 rounded-lg border border-zinc-300 bg-white px-2 text-center text-sm font-semibold outline-none focus:border-zinc-950"
                          />
                          <button
                            type="button"
                            onClick={() => updateCount(ag.id, count + 1)}
                            className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-white text-base font-semibold text-zinc-800 hover:border-zinc-950"
                            aria-label="Increase participants"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {submitError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {submitError}
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white px-6 py-4 sm:flex-row">
          <div className="text-xs text-zinc-600">
            {totalParticipants > 0 ? (
              <span>
                Ready to generate{" "}
                <strong className="text-zinc-950">
                  {totalParticipants} participant{totalParticipants === 1 ? "" : "s"}
                </strong>{" "}
                ({cleanPrefix}-01 to {cleanPrefix}-{String(totalParticipants).padStart(2, "0")})
              </span>
            ) : (
              <span>Select at least one age group to continue</span>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || totalParticipants === 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300 sm:w-auto"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Survey...
              </>
            ) : (
              <>
                Create & Start Survey
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
