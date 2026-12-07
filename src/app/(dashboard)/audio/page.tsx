"use client";

import React, { useState, useRef } from "react";
import { useBusiness } from "@/context/BusinessContext";
import { api, API_BASE_URL, AudioAsset, getAccessToken, getActiveBusinessId } from "@/services/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
  Volume2,
  Plus,
  Play,
  Square,
  Download,
  Trash2,
  CloudUpload,
  FileAudio,
  X,
  Radio,
} from "lucide-react";

export default function AudioLibraryPage() {
  const { audioAssets, addAudioAsset, deleteAudioAsset, showToast } = useBusiness();
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<AudioAsset | null>(null);
  const [newFileName, setNewFileName] = useState("");
  const [newCategory, setNewCategory] = useState<"ivr_prompt" | "hold_music" | "voicemail">("ivr_prompt");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [playbackTime, setPlaybackTime] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);

  // Upload preview & trim state
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [previewDuration, setPreviewDuration] = useState(0);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewTime, setPreviewTime] = useState(0);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || waveformPeaks.length === 0 || !previewDuration) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const barW = w / waveformPeaks.length;
    const startRatio = trimStart / previewDuration;
    const endRatio = trimEnd / previewDuration;
    const playRatio = previewTime / previewDuration;

    waveformPeaks.forEach((peak, i) => {
      const ratio = i / waveformPeaks.length;
      const inRange = ratio >= startRatio && ratio <= endRatio;
      const played = ratio <= playRatio && inRange;
      ctx.fillStyle = !inRange ? "#3f3f46" : played ? "#9a55ff" : "#e4e4e7";
      const barH = Math.max(4, peak * (h - 10));
      const x = i * barW + 1;
      const y = (h - barH) / 2;
      ctx.fillRect(x, y, Math.max(2, barW - 2), barH);
    });

    // Playhead line
    const px = Math.max(0, Math.min(w - 2, playRatio * w));
    ctx.fillStyle = "#6366f1";
    ctx.fillRect(px, 2, 2, h - 4);
  }, [waveformPeaks, previewDuration, trimStart, trimEnd, previewTime]);

  // Close modals on Escape and cleanup audio on unmount
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUploadModalOpen(false);
        setAssetToDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  const filtered = audioAssets.filter((a) => {
    if (categoryFilter === "all") return true;
    return a.category === categoryFilter;
  });

  const fetchAuthenticatedBlob = async (id: string): Promise<Blob> => {
    const token = getAccessToken();
    const bizId = getActiveBusinessId();
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (bizId) headers["X-Business-ID"] = bizId;
    if (API_BASE_URL.includes("ngrok")) headers["ngrok-skip-browser-warning"] = "true";
    const res = await fetch(api.audio.getStreamUrl(id), { headers, credentials: "include" });
    if (!res.ok) {
      throw new Error(`Audio stream unavailable (HTTP ${res.status})`);
    }
    return await res.blob();
  };

  const togglePlayback = async (id: string) => {
    if (playingId === id) {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      setPlayingId(null);
      return;
    }

    try {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      setPlayingId(id);
      const blob = await fetchAuthenticatedBlob(id);
      const url = URL.createObjectURL(blob);
      blobUrlRef.current = url;
      const audio = new Audio(url);
      audioElRef.current = audio;
      setPlaybackTime(0);
      setPlaybackDuration(0);
      audio.onloadedmetadata = () => setPlaybackDuration(audio.duration || 0);
      audio.ontimeupdate = () => setPlaybackTime(audio.currentTime || 0);
      audio.onended = () => {
        setPlayingId(null);
        setPlaybackTime(0);
      };
      audio.onerror = () => {
        setPlayingId(null);
        showToast("Browser could not decode audio format", "error");
      };
      await audio.play();
    } catch (err: any) {
      setPlayingId(null);
      showToast(err?.message || "Failed to stream audio asset", "error");
    }
  };

  const handleDownload = async (id: string, name: string) => {
    try {
      const blob = await fetchAuthenticatedBlob(id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name || `audio_${id}.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Downloading "${name}"`, "success");
    } catch (err: any) {
      showToast(err?.message || `Failed to download "${name}"`, "error");
    }
  };

  const handleDelete = (id: string) => {
    if (playingId === id && audioElRef.current) {
      audioElRef.current.pause();
      setPlayingId(null);
    }
    deleteAudioAsset(id);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast("Please select a WAV or MP3 file to upload.", "error");
      return;
    }
    const rawBase = newFileName.trim() || selectedFile.name.replace(/\.[^/.]+$/, "");
    const label = rawBase.replace(/\./g, "").trim() || "audio";
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("name", label);
      formData.append("category", newCategory);
      formData.append("file", selectedFile);
      if (previewDuration > 0 && (trimStart > 0.05 || trimEnd < previewDuration - 0.05)) {
        formData.append("trim_start", trimStart.toFixed(1));
        formData.append("trim_end", trimEnd.toFixed(1));
      }
      const created = await api.audio.upload(formData);
      const sizeBytes = Number(created.file_size ?? created.fileSizeBytes ?? selectedFile.size);
      const formattedSize =
        sizeBytes >= 1024 * 1024
          ? `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
      addAudioAsset({
        id: String(created.id),
        name: created.name || label,
        category: (created.category || newCategory) as AudioAsset["category"],
        durationSec: Number(created.durationSec ?? created.duration ?? 0),
        fileSizeBytes: sizeBytes,
        fileSizeFormatted: created.fileSizeFormatted || formattedSize,
        url: created.url || api.audio.getStreamUrl(created.id),
        codec: created.codec || (selectedFile.name.split(".").pop()?.toUpperCase() || "WAV"),
        createdAt: (created.createdAt || new Date().toISOString()).split("T")[0],
      });
      showToast(`Uploaded "${created.name || label}"`, "success");
      setUploadModalOpen(false);
      setNewFileName("");
      setSelectedFile(null);
    } catch (err: any) {
      showToast(err?.message || "Audio upload failed.", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col w-full space-y-6 pb-16">
      {/* 1. Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-white shadow-md shadow-purple-500/20">
            <Volume2 size={20} />
          </span>
          Audio
        </h1>

        <button
          onClick={() => setUploadModalOpen(true)}
          className="btn-gradient-primary text-white text-xs sm:text-sm px-4 py-2.5 rounded-full inline-flex items-center gap-2 font-bold shadow-md hover:shadow-lg active:scale-95 transition-all cursor-pointer"
          type="button"
        >
          <CloudUpload size={16} />
          <span>Upload Audio</span>
        </button>
      </div>

      {/* 2. Signature Metric Cards (Pure White Light, Dark Grey #141417, Purple Watermark) */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
              Storage used
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-[#9a55ff]/10 dark:bg-[#9a55ff]/20 flex items-center justify-center text-[#9a55ff]">
              <Radio size={14} />
            </span>
          </div>
          <div className="mt-1 z-10 flex items-baseline justify-between">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-zinc-50 tracking-tight">
              {(() => {
                const totalBytes = audioAssets.reduce((sum, a) => sum + (a.fileSizeBytes || 0), 0);
                if (totalBytes === 0) return "0 KB";
                if (totalBytes < 1024 * 1024) return `${(totalBytes / 1024).toFixed(1)} KB`;
                return `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`;
              })()}
            </div>
            <span className="font-mono text-[10px] sm:text-[11px] font-semibold bg-[#9a55ff]/10 dark:bg-[#9a55ff]/20 text-[#9a55ff] px-2 py-0.5 rounded-full border border-[#9a55ff]/20">
              {audioAssets.length} {audioAssets.length === 1 ? "file" : "files"}
            </span>
          </div>
        </div>

        <div className="card-img-holder bg-white dark:bg-[#141417] text-gray-950 dark:text-zinc-100 py-2.5 px-3 sm:py-3 sm:px-3.5 rounded-lg border border-gray-200/90 dark:border-zinc-800/80 shadow-xs relative overflow-hidden flex flex-col justify-between transition-transform hover:-translate-y-0.5">
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-semibold text-gray-600 dark:text-zinc-400">
              Total audio files
            </span>
            <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <FileAudio size={14} />
            </span>
          </div>
          <div className="mt-1 z-10 flex items-baseline justify-between">
            <div className="text-xl sm:text-2xl font-bold text-gray-950 dark:text-zinc-50 tracking-tight">
              {audioAssets.length}
            </div>
            <span className="font-mono text-[10px] sm:text-[11px] font-semibold bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/20">
              Ready
            </span>
          </div>
        </div>
      </div>

      {/* 3. Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 bg-surface-container-low p-1.5 rounded-full w-fit border border-outline-variant/30">
        {[
          { id: "all", label: `All (${audioAssets.length})` },
          { id: "ivr_prompt", label: "Prompts" },
          { id: "hold_music", label: "Hold Music" },
          { id: "voicemail", label: "Voicemail" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setCategoryFilter(tab.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
              categoryFilter === tab.id
                ? "btn-gradient-primary text-white shadow-xs"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4. Audio Table */}
      <div className="bg-white dark:bg-[#121215] rounded-2xl border border-outline-variant/30 dark:border-zinc-800/80 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse" style={{ minWidth: "750px" }}>
            <thead>
              <tr className="bg-surface-container-low/70 border-b border-outline-variant/20 text-on-surface-variant text-xs font-semibold">
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5">Duration</th>
                <th className="py-3 px-5 min-w-[180px]">Preview player</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/15 text-sm text-on-surface">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-purple-500/[0.03] transition-colors">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-[#9a55ff] border border-purple-500/20 flex items-center justify-center shrink-0 shadow-2xs">
                        <FileAudio size={18} />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-on-surface">{item.name}</span>
                        <span className="text-xs text-on-surface-variant font-mono">
                          {item.fileSizeFormatted} / {item.codec}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-5">
                    <span className="badge-inverse-info capitalize text-xs font-bold">
                      {item.category.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-4 px-5 font-mono text-xs text-on-surface-variant">
                    00:{Number(item.durationSec || 0).toFixed(1)}s
                  </td>
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-2.5 bg-surface-container-low px-3 py-1.5 rounded-full w-fit border border-outline-variant/30 shadow-2xs">
                      <button
                        onClick={() => togglePlayback(item.id)}
                        className="w-7 h-7 rounded-full btn-gradient-primary text-white flex items-center justify-center hover:opacity-90 transition shadow-2xs cursor-pointer shrink-0"
                        type="button"
                      >
                        {playingId === item.id ? <Square size={13} /> : <Play size={13} className="ml-0.5" />}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={playingId === item.id && playbackDuration > 0 ? playbackDuration : Math.max(1, Number(item.durationSec) || 1)}
                        step={0.1}
                        value={playingId === item.id ? playbackTime : 0}
                        disabled={playingId !== item.id}
                        onChange={(e) => {
                          const t = Number(e.target.value);
                          setPlaybackTime(t);
                          if (audioElRef.current) audioElRef.current.currentTime = t;
                        }}
                        className="w-28 sm:w-36 accent-[#9a55ff] cursor-pointer disabled:opacity-50"
                        aria-label="Seek audio"
                      />
                      <span className="text-xs font-mono text-on-surface-variant tabular-nums shrink-0">
                        {playingId === item.id
                          ? `${formatTime(playbackTime)} / ${formatTime(playbackDuration || Number(item.durationSec) || 0)}`
                          : `0:00 / ${formatTime(Number(item.durationSec) || 0)}`}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => handleDownload(item.id, item.name)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-[#9a55ff] hover:bg-surface-container transition cursor-pointer"
                        title="Download"
                        aria-label="Download Audio"
                        type="button"
                      >
                        <Download size={15} />
                      </button>
                      <button
                        onClick={() => setAssetToDelete(item)}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                        title="Delete"
                        aria-label="Delete Audio"
                        type="button"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload Audio Modal */}
      {uploadModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setUploadModalOpen(false);
          }}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#18181b] rounded-2xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 dark:border-zinc-800 space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/20 pb-3">
              <h3 className="text-lg font-bold text-on-surface">
                Upload Audio File
              </h3>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="p-1 rounded-lg text-on-surface-variant hover:text-on-surface"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  File Name
                </label>
                <input
                  type="text"
                  required
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value.replace(/\./g, ""))}
                  placeholder="e.g. holiday_greeting_2026"
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff]"
                />
              </div>

              <div>
                <label className="block text-on-surface font-semibold mb-1">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as typeof newCategory)
                  }
                  className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl p-2.5 font-semibold text-on-surface focus:outline-none focus:border-[#9a55ff] cursor-pointer"
                >
                  <option value="ivr_prompt">IVR Voice Prompt</option>
                  <option value="hold_music">Hold Music</option>
                  <option value="voicemail">Voicemail Announcement</option>
                </select>
              </div>

              {selectedFile && previewDuration > 0 && (
                <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/30 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-on-surface">Preview &amp; Crop</span>
                    <span className="font-mono text-[#9a55ff] font-bold">
                      {Math.max(0, trimEnd - trimStart).toFixed(1)}s selected
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!previewAudioRef.current) return;
                        if (previewPlaying) {
                          previewAudioRef.current.pause();
                          setPreviewPlaying(false);
                        } else {
                          if (previewAudioRef.current.currentTime < trimStart || previewAudioRef.current.currentTime >= trimEnd) {
                            previewAudioRef.current.currentTime = trimStart;
                          }
                          await previewAudioRef.current.play();
                          setPreviewPlaying(true);
                        }
                      }}
                      className="w-8 h-8 rounded-full btn-gradient-primary text-white flex items-center justify-center shrink-0 hover:opacity-90 cursor-pointer"
                    >
                      {previewPlaying ? <Square size={13} /> : <Play size={13} className="ml-0.5" />}
                    </button>
                    <input
                      type="range"
                      min={trimStart}
                      max={Math.max(trimStart + 0.1, trimEnd)}
                      step={0.05}
                      value={Math.min(trimEnd, Math.max(trimStart, previewTime))}
                      onChange={(e) => {
                        const t = Number(e.target.value);
                        setPreviewTime(t);
                        if (previewAudioRef.current) previewAudioRef.current.currentTime = t;
                      }}
                      className="w-full accent-[#9a55ff] cursor-pointer"
                      aria-label="Preview cropped audio"
                    />
                    <span className="text-[11px] font-mono text-on-surface-variant tabular-nums shrink-0">
                      {formatTime(Math.max(0, previewTime - trimStart))} / {formatTime(Math.max(0, trimEnd - trimStart))}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-[11px] text-on-surface-variant">
                    <label className="flex flex-col gap-1">
                      <span className="flex items-center justify-between font-mono font-semibold">
                        <span>Start (s)</span>
                        <input
                          type="number"
                          min={0}
                          max={Math.max(0, trimEnd - 0.1)}
                          step={0.1}
                          value={Number(trimStart.toFixed(1))}
                          onChange={(e) => {
                            const raw = parseFloat(e.target.value);
                            if (Number.isNaN(raw)) return;
                            const v = Math.max(0, Math.min(raw, Math.max(0, trimEnd - 0.1)));
                            setTrimStart(v);
                            if (previewAudioRef.current && previewAudioRef.current.currentTime < v) {
                              previewAudioRef.current.currentTime = v;
                              setPreviewTime(v);
                            }
                          }}
                          className="w-16 px-1.5 py-0.5 rounded bg-white dark:bg-[#18181b] border border-outline-variant/30 text-right font-mono text-[11px] text-on-surface focus:outline-none focus:border-[#9a55ff]"
                        />
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, trimEnd - 0.2)}
                        step={0.05}
                        value={trimStart}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setTrimStart(v);
                          if (previewAudioRef.current && previewAudioRef.current.currentTime < v) {
                            previewAudioRef.current.currentTime = v;
                            setPreviewTime(v);
                          }
                        }}
                        className="accent-[#9a55ff] cursor-pointer"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="flex items-center justify-between font-mono font-semibold">
                        <span>End (s)</span>
                        <input
                          type="number"
                          min={Math.min(previewDuration, trimStart + 0.1)}
                          max={previewDuration}
                          step={0.1}
                          value={Number(trimEnd.toFixed(1))}
                          onChange={(e) => {
                            const raw = parseFloat(e.target.value);
                            if (Number.isNaN(raw)) return;
                            const v = Math.min(previewDuration, Math.max(raw, Math.min(previewDuration, trimStart + 0.1)));
                            setTrimEnd(v);
                          }}
                          className="w-16 px-1.5 py-0.5 rounded bg-white dark:bg-[#18181b] border border-outline-variant/30 text-right font-mono text-[11px] text-on-surface focus:outline-none focus:border-[#9a55ff]"
                        />
                      </span>
                      <input
                        type="range"
                        min={Math.min(previewDuration, trimStart + 0.2)}
                        max={previewDuration}
                        step={0.05}
                        value={trimEnd}
                        onChange={(e) => setTrimEnd(Number(e.target.value))}
                        className="accent-[#9a55ff] cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              )}

              <label className="p-6 border-2 border-dashed border-outline-variant rounded-xl text-center flex flex-col items-center justify-center gap-2 bg-surface-container-low/50 cursor-pointer hover:border-[#9a55ff]/60 transition-colors">
                <input
                  type="file"
                  accept=".wav,.mp3,audio/wav,audio/mpeg"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0] || null;
                    setSelectedFile(file);
                    setPreviewPlaying(false);
                    if (previewAudioRef.current) {
                      previewAudioRef.current.pause();
                      previewAudioRef.current = null;
                    }
                    if (previewUrlRef.current) {
                      URL.revokeObjectURL(previewUrlRef.current);
                      previewUrlRef.current = null;
                    }
                    if (!file) {
                      setWaveformPeaks([]);
                      setPreviewDuration(0);
                      return;
                    }
                    if (!newFileName.trim()) {
                      setNewFileName(file.name.replace(/\.[^/.]+$/, "").replace(/\./g, ""));
                    }
                    try {
                      const url = URL.createObjectURL(file);
                      previewUrlRef.current = url;
                      const pAudio = new Audio(url);
                      previewAudioRef.current = pAudio;
                      pAudio.ontimeupdate = () => {
                        setPreviewTime(pAudio.currentTime);
                        if (pAudio.currentTime >= trimEnd && trimEnd > 0) {
                          pAudio.pause();
                          setPreviewPlaying(false);
                        }
                      };
                      pAudio.onended = () => setPreviewPlaying(false);

                      const arrayBuf = await file.arrayBuffer();
                      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
                      const ctx = new AudioCtx();
                      const decoded = await ctx.decodeAudioData(arrayBuf);
                      await ctx.close().catch(() => {});
                      const ch = decoded.getChannelData(0);
                      const bars = 72;
                      const step = Math.max(1, Math.floor(ch.length / bars));
                      const peaks: number[] = [];
                      for (let i = 0; i < bars; i++) {
                        let max = 0;
                        for (let j = 0; j < step; j++) {
                          const v = Math.abs(ch[i * step + j] || 0);
                          if (v > max) max = v;
                        }
                        peaks.push(Math.max(0.08, Math.min(1, max)));
                      }
                      const roundedDur = Math.round(decoded.duration * 10) / 10;
                      setWaveformPeaks(peaks);
                      setPreviewDuration(roundedDur);
                      setTrimStart(0);
                      setTrimEnd(roundedDur);
                      setPreviewTime(0);
                    } catch {
                      setWaveformPeaks([]);
                      setPreviewDuration(0);
                    }
                  }}
                />
                <CloudUpload size={28} className="text-[#9a55ff]" />
                <span className="font-semibold text-on-surface">
                  {selectedFile ? selectedFile.name : "Click to select an audio file"}
                </span>
                <span className="text-xs text-on-surface-variant">
                  {selectedFile
                    ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB ready to upload`
                    : "Supports WAV, MP3, OGG, M4A, WEBM (max 20 MB)"}
                </span>
              </label>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => {
                    setUploadModalOpen(false);
                    setSelectedFile(null);
                  }}
                  className="px-4 py-2 rounded-full border border-outline-variant/30 text-on-surface hover:bg-surface-container font-semibold text-xs cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="btn-gradient-primary text-white font-bold text-xs px-5 py-2 rounded-full shadow-md hover:shadow-lg transition cursor-pointer disabled:opacity-50"
                >
                  {uploading ? "Uploading..." : "Upload File"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!assetToDelete}
        onClose={() => setAssetToDelete(null)}
        onConfirm={() => {
          if (assetToDelete) {
            handleDelete(assetToDelete.id);
            setAssetToDelete(null);
          }
        }}
        title="Delete Audio Asset"
        description={`Are you sure you want to delete "${assetToDelete?.name}"? Any active IVR menu using this recording will fall back to default TTS.`}
        confirmText="Delete Audio"
        variant="danger"
        icon="delete"
      />
    </div>
  );
}
