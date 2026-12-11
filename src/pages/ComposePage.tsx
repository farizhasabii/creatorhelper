import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  FileText,
  Hash,
  Plus,
  Save,
  Send,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  api,
  ApiError,
  isDemoMode,
  uploadFileWithProgress,
  type CaptionPreset,
  type CompletedMediaAsset,
  type CreatePostTargetInput,
  type OptimizeResponse,
  type Platform,
  type PlatformOptimization,
  type PostDraft,
  type SocialAccount,
  type TikTokCreatorInfo,
} from '../api/client';
import { AppLayout } from '../components/AppLayout';
import { PresetsModal } from '../components/PresetsModal';

const ALL_PLATFORMS: Array<{
  id: Platform;
  label: string;
  maxTitle: number;
}> = [
  { id: 'youtube', label: 'YouTube Shorts', maxTitle: 90 },
  { id: 'instagram', label: 'Instagram Reels', maxTitle: 100 },
  { id: 'facebook', label: 'Facebook Reels', maxTitle: 90 },
  { id: 'tiktok', label: 'TikTok', maxTitle: 80 },
];

const REGIONS = ['US', 'ID', 'GB', 'IN', 'CA', 'AU'];

function composePreviewDescription(
  baseDescription: string,
  hashtags: string[]
): string {
  const trimmed = baseDescription.trim();
  const existing = new Set(
    (trimmed.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((t) => t.toLowerCase())
  );
  const toAppend = hashtags.filter((t) => !existing.has(t.toLowerCase()));
  if (!trimmed) return hashtags.join(' ');
  if (toAppend.length === 0) return trimmed;
  return `${trimmed}\n\n${toAppend.join(' ')}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function defaultScheduleInput(): string {
  return toLocalDateTimeInput(new Date(Date.now() + 60 * 60_000));
}

export function ComposePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = (location.state ?? null) as {
    prefillDescription?: string;
    prefillPlatforms?: Platform[];
  } | null;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(
    () =>
      prefill?.prefillPlatforms && prefill.prefillPlatforms.length > 0
        ? prefill.prefillPlatforms
        : ['youtube', 'instagram', 'facebook', 'tiktok']
  );
  const [activeTab, setActiveTab] = useState<Platform>(
    () => prefill?.prefillPlatforms?.[0] ?? 'youtube'
  );

  // Video upload state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [mediaAsset, setMediaAsset] = useState<CompletedMediaAsset | null>(null);

  // Caption & optimization state
  const [baseDescription, setBaseDescription] = useState(
    () => prefill?.prefillDescription ?? ''
  );
  const [regionCode, setRegionCode] = useState('US');
  const [optimizing, setOptimizing] = useState(false);
  const [optMeta, setOptMeta] = useState<Pick<
    OptimizeResponse,
    'mode' | 'model' | 'trendQuery' | 'trendsCount'
  > | null>(null);
  const [drafts, setDrafts] = useState<
    Partial<Record<Platform, PlatformOptimization>>
  >({});
  const [newTagInput, setNewTagInput] = useState('');

  // Per-platform options
  const [youtubePrivacy, setYoutubePrivacy] = useState<
    'private' | 'unlisted' | 'public'
  >('private');
  const [tiktokPrivacy, setTiktokPrivacy] = useState<
    'SELF_ONLY' | 'MUTUAL_FOLLOW_FRIENDS' | 'PUBLIC_TO_EVERYONE'
  >('SELF_ONLY');
  const [tiktokAllowComment, setTiktokAllowComment] = useState(true);
  const [tiktokAllowDuet, setTiktokAllowDuet] = useState(true);
  const [tiktokAllowStitch, setTiktokAllowStitch] = useState(true);
  const [tiktokBrandOrganic, setTiktokBrandOrganic] = useState(false);
  const [tiktokBrandContent, setTiktokBrandContent] = useState(false);
  const [tiktokCreatorInfo, setTiktokCreatorInfo] =
    useState<TikTokCreatorInfo | null>(null);

  // Scheduling state
  const [scheduleMode, setScheduleMode] = useState<'now' | 'schedule'>('now');
  const [globalScheduleInput, setGlobalScheduleInput] = useState<string>(
    defaultScheduleInput
  );
  const [perPlatformSchedule, setPerPlatformSchedule] = useState(false);
  const [platformScheduleInputs, setPlatformScheduleInputs] = useState<
    Partial<Record<Platform, string>>
  >({});

  // Presets & Drafts state
  const [presets, setPresets] = useState<CaptionPreset[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [showPresetsModal, setShowPresetsModal] = useState(false);
  const [savedDrafts, setSavedDrafts] = useState<PostDraft[]>([]);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [showDraftsPanel, setShowDraftsPanel] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  const [notice, setNotice] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    api
      .getConnections()
      .then((res) => {
        setAccounts(res.accounts);
        const tt = res.accounts.find(
          (a) => a.provider === 'tiktok' && a.status === 'active'
        );
        if (tt) {
          api
            .getTikTokCreatorInfo(tt.id)
            .then((info) => setTiktokCreatorInfo(info.creatorInfo))
            .catch(() => undefined);
        }
      })
      .catch(() => undefined);

    api
      .listPresets()
      .then((res) => setPresets(res.presets))
      .catch(() => undefined);

    api
      .listDrafts()
      .then((res) => setSavedDrafts(res.drafts))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const accountsByProvider = useMemo(() => {
    const map = new Map<Platform, SocialAccount[]>();
    for (const acc of accounts) {
      const list = map.get(acc.provider) ?? [];
      list.push(acc);
      map.set(acc.provider, list);
    }
    return map;
  }, [accounts]);

  function togglePlatform(platform: Platform) {
    setSelectedPlatforms((prev) => {
      const next = prev.includes(platform)
        ? prev.filter((p) => p !== platform)
        : [...prev, platform];
      if (next.length > 0 && !next.includes(activeTab)) {
        setActiveTab(next[0]!);
      }
      return next;
    });
  }

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setNotice(null);

    const mimeType =
      file.type === 'video/quicktime' || file.name.toLowerCase().endsWith('.mov')
        ? 'video/quicktime'
        : 'video/mp4';

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setMediaAsset(null);
    setUploading(true);
    setUploadPercent(0);

    try {
      const presign = await api.presignMedia({
        filename: file.name,
        mimeType,
        sizeBytes: file.size,
      });
      await uploadFileWithProgress(presign, file, setUploadPercent);
      const { mediaAsset: completed } = await api.completeMedia(
        presign.mediaAssetId
      );
      setMediaAsset(completed);
      setNotice({
        type: 'ok',
        text: `Uploaded ${completed.filename} (${formatBytes(completed.sizeBytes)}) via ${completed.storageDriver} storage.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Video upload failed',
      });
      setMediaAsset(null);
    } finally {
      setUploading(false);
    }
  }

  async function handleOptimize() {
    if (selectedPlatforms.length === 0) {
      setNotice({ type: 'error', text: 'Select at least one platform first.' });
      return;
    }
    setNotice(null);
    setOptimizing(true);
    try {
      const res = await api.optimize({
        baseDescription,
        platforms: selectedPlatforms,
        regionCode,
      });
      setDrafts(res.results);
      setOptMeta({
        mode: res.mode,
        model: res.model,
        trendQuery: res.trendQuery,
        trendsCount: res.trendsCount,
      });
      if (!selectedPlatforms.includes(activeTab)) {
        setActiveTab(selectedPlatforms[0]!);
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Optimization failed',
      });
    } finally {
      setOptimizing(false);
    }
  }

  function updateActiveDraft(
    updater: (draft: PlatformOptimization) => PlatformOptimization
  ) {
    setDrafts((prev) => {
      const current = prev[activeTab] ?? {
        platform: activeTab,
        title: '',
        hashtags: activeTab === 'youtube' ? ['#shorts'] : [],
        tags: [],
        description: baseDescription,
        rationale: '',
      };
      return { ...prev, [activeTab]: updater(current) };
    });
  }

  function handleAddHashtag() {
    const cleaned = newTagInput
      .trim()
      .replace(/^#+/, '')
      .replace(/[^\p{L}\p{N}_]/gu, '')
      .toLowerCase();
    if (!cleaned) return;
    const tag = `#${cleaned}`;
    updateActiveDraft((d) => {
      if (d.hashtags.includes(tag) || d.hashtags.length >= 5) return d;
      return { ...d, hashtags: [...d.hashtags, tag] };
    });
    setNewTagInput('');
  }

  const connectedSelectedPlatforms = selectedPlatforms.filter(
    (p) => (accountsByProvider.get(p) ?? []).length > 0
  );

  async function handlePublish() {
    if (!mediaAsset) {
      setNotice({ type: 'error', text: 'Upload a video before publishing.' });
      return;
    }
    if (connectedSelectedPlatforms.length === 0) {
      setNotice({
        type: 'error',
        text: 'Connect at least one selected platform on the Connections page first.',
      });
      return;
    }

    setNotice(null);
    setPublishing(true);
    try {
      let postScheduledAtIso: string | null = null;
      if (scheduleMode === 'schedule' && !perPlatformSchedule) {
        const parsed = new Date(globalScheduleInput);
        if (!Number.isFinite(parsed.getTime()) || parsed.getTime() <= Date.now() + 30_000) {
          throw new ApiError('Schedule time must be at least 1 minute in the future.', 400);
        }
        postScheduledAtIso = parsed.toISOString();
      }

      const targets: CreatePostTargetInput[] = connectedSelectedPlatforms.map(
        (platform) => {
          const account = accountsByProvider.get(platform)![0]!;
          const draft = drafts[platform];
          const hashtags =
            draft?.hashtags ?? (platform === 'youtube' ? ['#shorts'] : []);
          const fallbackTitle =
            baseDescription.split(/\r?\n/)[0]?.trim().slice(0, 80) ||
            mediaAsset.filename.replace(/\.[^.]+$/, '');
          const title = (draft?.title ?? '').trim() || fallbackTitle || 'New Short';
          const description = composePreviewDescription(baseDescription, hashtags);

          let targetScheduledAt: string | null = postScheduledAtIso;
          if (scheduleMode === 'schedule' && perPlatformSchedule) {
            const rawVal = platformScheduleInputs[platform] || globalScheduleInput;
            const parsed = new Date(rawVal);
            if (!Number.isFinite(parsed.getTime()) || parsed.getTime() <= Date.now() + 30_000) {
              throw new ApiError(
                `Schedule time for ${platform} must be at least 1 minute in the future.`,
                400
              );
            }
            targetScheduledAt = parsed.toISOString();
          }

          const platformOptions: Record<string, unknown> =
            platform === 'youtube'
              ? { privacyStatus: youtubePrivacy, categoryId: '22' }
              : platform === 'tiktok'
                ? {
                    privacyLevel: tiktokPrivacy,
                    allowComment: tiktokAllowComment,
                    allowDuet: tiktokAllowDuet,
                    allowStitch: tiktokAllowStitch,
                    brandOrganicToggle: tiktokBrandOrganic,
                    brandContentToggle: tiktokBrandContent,
                  }
                : {};

          return {
            socialAccountId: account.id,
            provider: platform,
            title,
            description,
            hashtags,
            tags: platform === 'youtube' ? (draft?.tags ?? []) : [],
            platformOptions,
            scheduledAt: targetScheduledAt,
          };
        }
      );

      const res = await api.createPost({
        mediaAssetId: mediaAsset.id,
        baseTitle: drafts[activeTab]?.title ?? '',
        baseDescription,
        scheduledAt: postScheduledAtIso,
        targets,
      });

      if (activeDraftId) {
        await api.deleteDraft(activeDraftId).catch(() => undefined);
      }

      const queryKey = scheduleMode === 'schedule' ? 'scheduled' : 'created';
      navigate(`/history?${queryKey}=${encodeURIComponent(res.postId)}`);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to queue publish jobs',
      });
    } finally {
      setPublishing(false);
    }
  }

  function applyPreset(preset: CaptionPreset) {
    if (preset.footerText) {
      setBaseDescription((prev) => {
        const trimmed = prev.trim();
        if (trimmed.includes(preset.footerText)) return prev;
        return trimmed ? `${trimmed}\n\n${preset.footerText}` : preset.footerText;
      });
    }

    if (preset.defaultPlatforms.length > 0) {
      setSelectedPlatforms(preset.defaultPlatforms);
      if (!preset.defaultPlatforms.includes(activeTab)) {
        setActiveTab(preset.defaultPlatforms[0]!);
      }
    }

    if (preset.defaultHashtags.length > 0) {
      const platformsToUpdate =
        preset.defaultPlatforms.length > 0
          ? preset.defaultPlatforms
          : selectedPlatforms;

      setDrafts((prev) => {
        const next = { ...prev };
        for (const p of platformsToUpdate) {
          const existing = next[p] ?? {
            platform: p,
            title: '',
            hashtags: p === 'youtube' ? ['#shorts'] : [],
            tags: [],
            description: baseDescription,
            rationale: '',
          };
          const merged = [...existing.hashtags];
          for (const tag of preset.defaultHashtags) {
            if (p !== 'youtube' && tag.toLowerCase() === '#shorts') continue;
            if (!merged.includes(tag) && merged.length < 5) {
              merged.push(tag);
            }
          }
          next[p] = { ...existing, hashtags: merged };
        }
        return next;
      });
    }

    setNotice({ type: 'ok', text: `Applied preset "${preset.name}".` });
  }

  async function handleSaveDraft() {
    setSavingDraft(true);
    setNotice(null);
    const draftTitle =
      drafts[activeTab]?.title ||
      baseDescription.split(/\r?\n/)[0]?.trim().slice(0, 80) ||
      mediaAsset?.filename ||
      'Untitled Draft';

    const scheduledIso =
      scheduleMode === 'schedule' && globalScheduleInput
        ? new Date(globalScheduleInput).toISOString()
        : null;

    const payload = {
      title: draftTitle,
      baseDescription,
      mediaAssetId: mediaAsset?.id ?? null,
      selectedPlatforms,
      platformDrafts: drafts,
      platformOptions: {
        youtubePrivacy,
        tiktokPrivacy,
        tiktokAllowComment,
        tiktokAllowDuet,
        tiktokAllowStitch,
        tiktokBrandOrganic,
        tiktokBrandContent,
      },
      scheduledAt: scheduledIso,
    };

    try {
      if (activeDraftId) {
        const res = await api.updateDraft(activeDraftId, payload);
        setSavedDrafts((prev) =>
          prev.map((d) => (d.id === activeDraftId ? res.draft : d))
        );
        setNotice({ type: 'ok', text: `Updated draft "${res.draft.title}".` });
      } else {
        const res = await api.createDraft(payload);
        setActiveDraftId(res.draft.id);
        setSavedDrafts((prev) => [res.draft, ...prev]);
        setNotice({ type: 'ok', text: `Saved draft "${res.draft.title}".` });
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to save draft',
      });
    } finally {
      setSavingDraft(false);
    }
  }

  function loadSavedDraft(draft: PostDraft) {
    setActiveDraftId(draft.id);
    setBaseDescription(draft.baseDescription);
    if (draft.selectedPlatforms.length > 0) {
      setSelectedPlatforms(draft.selectedPlatforms);
      setActiveTab(draft.selectedPlatforms[0]!);
    }
    setDrafts(draft.platformDrafts ?? {});
    if (draft.mediaAsset) {
      setMediaAsset({
        ...draft.mediaAsset,
        storageDriver: 'local',
      });
    } else {
      setMediaAsset(null);
    }
    if (draft.scheduledAt) {
      setScheduleMode('schedule');
      setGlobalScheduleInput(toLocalDateTimeInput(new Date(draft.scheduledAt)));
    } else {
      setScheduleMode('now');
    }
    const opts = draft.platformOptions ?? {};
    if (
      opts.youtubePrivacy === 'private' ||
      opts.youtubePrivacy === 'unlisted' ||
      opts.youtubePrivacy === 'public'
    ) {
      setYoutubePrivacy(opts.youtubePrivacy);
    }
    setShowDraftsPanel(false);
    setNotice({ type: 'ok', text: `Loaded draft "${draft.title}".` });
  }

  async function handleDeleteDraft(id: string) {
    try {
      await api.deleteDraft(id);
      setSavedDrafts((prev) => prev.filter((d) => d.id !== id));
      if (activeDraftId === id) setActiveDraftId(null);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to delete draft',
      });
    }
  }

  const activeDraft = drafts[activeTab];
  const activePlatformInfo =
    ALL_PLATFORMS.find((p) => p.id === activeTab) ?? ALL_PLATFORMS[0]!;
  const liveFinalDescription = composePreviewDescription(
    baseDescription,
    activeDraft?.hashtags ?? []
  );

  return (
    <AppLayout>
      <div className="page-header history-header">
        <div>
          <h1>Compose Multi-Platform Short</h1>
          <p className="muted">
            Upload one vertical video, apply saved presets or drafts, optimize titles
            and hashtags, and publish or schedule everywhere.
          </p>
        </div>
        <div className="history-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setShowDraftsPanel((prev) => !prev)}
          >
            <FileText size={15} /> Drafts ({savedDrafts.length})
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={savingDraft}
            onClick={() => void handleSaveDraft()}
          >
            <Save size={15} />
            {savingDraft
              ? 'Saving...'
              : activeDraftId
                ? 'Update Draft'
                : 'Save Draft'}
          </button>
          {activeDraftId && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setActiveDraftId(null);
                setBaseDescription('');
                setDrafts({});
                setMediaAsset(null);
                setPreviewUrl(null);
                setScheduleMode('now');
              }}
            >
              New Blank
            </button>
          )}
        </div>
      </div>

      {showDraftsPanel && (
        <section className="card drafts-drawer">
          <div className="ai-review-head">
            <h2 className="section-title">Saved Drafts</h2>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShowDraftsPanel(false)}
            >
              <X size={16} />
            </button>
          </div>
          {savedDrafts.length === 0 ? (
            <div className="muted small">
              No saved drafts yet. Click "Save Draft" anytime to continue later.
            </div>
          ) : (
            <div className="preset-list">
              {savedDrafts.map((d) => (
                <div
                  key={d.id}
                  className={`preset-item ${
                    activeDraftId === d.id ? 'page-option-active' : ''
                  }`}
                >
                  <div className="preset-item-main">
                    <div className="account-name">{d.title}</div>
                    <div className="muted small">
                      Updated {new Date(d.updatedAt).toLocaleString()}
                      {d.mediaAsset ? ` · Video: ${d.mediaAsset.filename}` : ' · No video attached'}
                    </div>
                  </div>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => loadSavedDraft(d)}
                    >
                      Resume
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title="Delete draft"
                      onClick={() => void handleDeleteDraft(d.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {notice && (
        <div
          className={`alert ${notice.type === 'ok' ? 'alert-ok' : 'alert-error'}`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertTriangle size={16} />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="compose-grid">
        <section className="card compose-col">
          <h2 className="section-title">1. Video & Core Description</h2>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/quicktime,.mp4,.mov"
            className="sr-only"
            onChange={(e) => void handleFileSelected(e)}
          />

          {!previewUrl && !mediaAsset ? (
            <div className="dropzone-group">
              <button
                type="button"
                className="dropzone"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud size={28} />
                <span className="dropzone-title">
                  Select vertical video (.mp4 or .mov)
                </span>
                <span className="muted small">Up to 500 MB · 9:16 recommended</span>
              </button>
              {isDemoMode() && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={async () => {
                    setUploading(true);
                    setUploadPercent(0);
                    const presign = await api.presignMedia({
                      filename: 'sample-cooking-short.mp4',
                      mimeType: 'video/mp4',
                      sizeBytes: 15_600_000,
                    });
                    await uploadFileWithProgress(
                      presign,
                      new File(['demo'], 'sample-cooking-short.mp4', {
                        type: 'video/mp4',
                      }),
                      setUploadPercent
                    );
                    const { mediaAsset: done } = await api.completeMedia(
                      presign.mediaAssetId
                    );
                    setMediaAsset(done);
                    setUploading(false);
                    if (!baseDescription.trim()) {
                      setBaseDescription(
                        'Crispy 3-ingredient honey butter toast in 5 minutes! Save this for breakfast tomorrow.'
                      );
                    }
                    setNotice({
                      type: 'ok',
                      text: 'Loaded sample demo video (15.6 MB). Click "Optimize Title & Hashtags" next!',
                    });
                  }}
                >
                  <Sparkles size={14} /> Use Sample Demo Video (No File Needed)
                </button>
              )}
            </div>
          ) : (
            <div className="video-preview-box">
              {previewUrl ? (
                <video
                  src={previewUrl}
                  controls
                  playsInline
                  className="video-player"
                />
              ) : (
                <div className="demo-video-placeholder">
                  <UploadCloud size={24} />
                  <strong>{mediaAsset?.filename}</strong>
                  <span className="muted small">
                    Sample video attached · ready to optimize, publish, or schedule
                  </span>
                </div>
              )}
              <div className="video-meta-bar">
                {uploading ? (
                  <div className="progress-wrap">
                    <div
                      className="progress-fill"
                      style={{ width: `${uploadPercent}%` }}
                    />
                    <span className="small">Uploading... {uploadPercent}%</span>
                  </div>
                ) : mediaAsset ? (
                  <span className="badge badge-ok">
                    Uploaded · {formatBytes(mediaAsset.sizeBytes)} ({mediaAsset.storageDriver})
                  </span>
                ) : (
                  <span className="badge badge-warn">Upload incomplete</span>
                )}
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace video
                </button>
              </div>
            </div>
          )}

          <div className="preset-bar">
            <select
              className="select"
              value={selectedPresetId}
              onChange={(e) => setSelectedPresetId(e.target.value)}
            >
              <option value="">Select a caption/CTA preset...</option>
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={!selectedPresetId}
              onClick={() => {
                const chosen = presets.find((p) => p.id === selectedPresetId);
                if (chosen) applyPreset(chosen);
              }}
            >
              Apply
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowPresetsModal(true)}
            >
              <Bookmark size={14} /> Presets
            </button>
          </div>

          <label className="field">
            <span>Base Description (preserved verbatim on every platform)</span>
            <textarea
              className="textarea"
              rows={5}
              placeholder="Write your caption or story here... Optimized hashtags will be appended cleanly below it."
              value={baseDescription}
              onChange={(e) => setBaseDescription(e.target.value)}
            />
          </label>

          <div className="field">
            <span>Target Platforms</span>
            <div className="platform-checks">
              {ALL_PLATFORMS.map((p) => {
                const connected = accountsByProvider.get(p.id) ?? [];
                const checked = selectedPlatforms.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`platform-check ${checked ? 'platform-check-active' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePlatform(p.id)}
                    />
                    <div>
                      <div className="platform-check-name">{p.label}</div>
                      <div className="muted small">
                        {connected.length > 0 ? (
                          connected.map((c) => c.accountName).join(', ')
                        ) : (
                          <Link to="/connections">Not connected</Link>
                        )}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="optimize-bar">
            <label className="field region-field">
              <span>Trend Region</span>
              <select
                className="select"
                value={regionCode}
                onChange={(e) => setRegionCode(e.target.value)}
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="btn btn-primary optimize-btn"
              disabled={optimizing || selectedPlatforms.length === 0}
              onClick={() => void handleOptimize()}
            >
              <Sparkles size={16} />
              {optimizing ? 'Optimizing...' : 'Optimize Title & Hashtags'}
            </button>
          </div>
        </section>

        <section className="card compose-col">
          <div className="section-head">
            <h2 className="section-title">2. Platform Optimization & Review</h2>
            {optMeta && (
              <div className="opt-meta-pills">
                <span
                  className={`badge ${
                    optMeta.mode === 'gemini' ? 'badge-ok' : 'badge-warn'
                  }`}
                >
                  {optMeta.mode === 'gemini'
                    ? `Gemini · ${optMeta.trendsCount} trends`
                    : 'Offline preview'}
                </span>
                {optMeta.mode === 'offline' && (
                  <Link to="/settings" className="small">
                    Add Gemini key
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="tabs">
            {ALL_PLATFORMS.filter((p) => selectedPlatforms.includes(p.id)).map(
              (p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`tab ${activeTab === p.id ? 'tab-active' : ''}`}
                  onClick={() => setActiveTab(p.id)}
                >
                  {p.label}
                </button>
              )
            )}
          </div>

          {selectedPlatforms.length === 0 ? (
            <div className="empty-slot">Select at least one platform on the left.</div>
          ) : (
            <div className="tab-body">
              {activeDraft?.rationale && (
                <p className="rationale-box">{activeDraft.rationale}</p>
              )}

              <label className="field">
                <div className="label-row">
                  <span>Optimized Title ({activePlatformInfo.label})</span>
                  <span className="muted small">
                    {(activeDraft?.title ?? '').length}/{activePlatformInfo.maxTitle}
                  </span>
                </div>
                <input
                  type="text"
                  className="text-input"
                  maxLength={activePlatformInfo.maxTitle}
                  placeholder="Click 'Optimize Title & Hashtags' or type a title"
                  value={activeDraft?.title ?? ''}
                  onChange={(e) =>
                    updateActiveDraft((d) => ({ ...d, title: e.target.value }))
                  }
                />
              </label>

              <div className="field">
                <span>Hashtags (3–5 recommended)</span>
                <div className="chip-row">
                  {(activeDraft?.hashtags ?? []).map((tag) => (
                    <span key={tag} className="chip">
                      {tag}
                      <button
                        type="button"
                        className="chip-remove"
                        onClick={() =>
                          updateActiveDraft((d) => ({
                            ...d,
                            hashtags: d.hashtags.filter((t) => t !== tag),
                          }))
                        }
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="add-tag-row">
                  <div className="input-wrap">
                    <Hash size={14} />
                    <input
                      type="text"
                      placeholder="Add hashtag"
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddHashtag();
                        }
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={handleAddHashtag}
                  >
                    <Plus size={15} /> Add
                  </button>
                </div>
              </div>

              {activeTab === 'youtube' && (
                <>
                  <label className="field">
                    <span>YouTube Backend Tags (comma-separated)</span>
                    <input
                      type="text"
                      className="text-input"
                      placeholder="short video tips, cooking hacks, viral recipes"
                      value={(activeDraft?.tags ?? []).join(', ')}
                      onChange={(e) =>
                        updateActiveDraft((d) => ({
                          ...d,
                          tags: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        }))
                      }
                    />
                  </label>

                  <label className="field">
                    <span>YouTube Visibility</span>
                    <select
                      className="select"
                      value={youtubePrivacy}
                      onChange={(e) =>
                        setYoutubePrivacy(
                          e.target.value as 'private' | 'unlisted' | 'public'
                        )
                      }
                    >
                      <option value="private">
                        Private (works before Google OAuth audit)
                      </option>
                      <option value="unlisted">Unlisted</option>
                      <option value="public">
                        Public (requires verified Google OAuth app)
                      </option>
                    </select>
                  </label>
                </>
              )}

              {activeTab === 'tiktok' && (
                <div className="field">
                  <span>TikTok Publishing Controls</span>
                  {tiktokCreatorInfo && (
                    <span className="muted small">
                      Posting as {tiktokCreatorInfo.creatorNickname}
                      {tiktokCreatorInfo.maxVideoPostDurationSec
                        ? ` · max ${tiktokCreatorInfo.maxVideoPostDurationSec}s`
                        : ''}
                    </span>
                  )}
                  <select
                    className="select"
                    value={tiktokPrivacy}
                    onChange={(e) =>
                      setTiktokPrivacy(
                        e.target.value as
                          | 'SELF_ONLY'
                          | 'MUTUAL_FOLLOW_FRIENDS'
                          | 'PUBLIC_TO_EVERYONE'
                      )
                    }
                  >
                    <option value="SELF_ONLY">
                      Only Me / Private (required for unaudited TikTok apps)
                    </option>
                    <option value="MUTUAL_FOLLOW_FRIENDS">Friends</option>
                    <option value="PUBLIC_TO_EVERYONE">Everyone</option>
                  </select>
                  <div className="checkbox-inline">
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        disabled={tiktokCreatorInfo?.commentDisabled}
                        checked={tiktokAllowComment && !tiktokCreatorInfo?.commentDisabled}
                        onChange={(e) => setTiktokAllowComment(e.target.checked)}
                      />
                      <span>Allow comments</span>
                    </label>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        disabled={tiktokCreatorInfo?.duetDisabled}
                        checked={tiktokAllowDuet && !tiktokCreatorInfo?.duetDisabled}
                        onChange={(e) => setTiktokAllowDuet(e.target.checked)}
                      />
                      <span>Allow duet</span>
                    </label>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        disabled={tiktokCreatorInfo?.stitchDisabled}
                        checked={tiktokAllowStitch && !tiktokCreatorInfo?.stitchDisabled}
                        onChange={(e) => setTiktokAllowStitch(e.target.checked)}
                      />
                      <span>Allow stitch</span>
                    </label>
                  </div>
                  <div className="checkbox-inline">
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={tiktokBrandOrganic}
                        onChange={(e) => setTiktokBrandOrganic(e.target.checked)}
                      />
                      <span>Disclose: Your own brand</span>
                    </label>
                    <label className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={tiktokBrandContent}
                        onChange={(e) => setTiktokBrandContent(e.target.checked)}
                      />
                      <span>Disclose: Paid branded content</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="field">
                <span>Final Description Preview</span>
                <pre className="desc-preview">
                  {liveFinalDescription || '(Enter a base description or click Optimize)'}
                </pre>
              </div>
            </div>
          )}

          <div className="schedule-box">
            <div className="schedule-head">
              <span className="schedule-title">
                <CalendarClock size={16} /> Publishing Schedule
              </span>
              <div className="tabs">
                <button
                  type="button"
                  className={`tab ${scheduleMode === 'now' ? 'tab-active' : ''}`}
                  onClick={() => setScheduleMode('now')}
                >
                  Publish now
                </button>
                <button
                  type="button"
                  className={`tab ${scheduleMode === 'schedule' ? 'tab-active' : ''}`}
                  onClick={() => setScheduleMode('schedule')}
                >
                  Schedule for later
                </button>
              </div>
            </div>

            {scheduleMode === 'schedule' && (
              <div className="schedule-controls">
                <label className="field">
                  <div className="label-row">
                    <span>Publish Date & Time (all platforms)</span>
                    <span className="muted small">
                      {Intl.DateTimeFormat().resolvedOptions().timeZone}
                    </span>
                  </div>
                  <input
                    type="datetime-local"
                    className="text-input"
                    min={toLocalDateTimeInput(new Date(Date.now() + 2 * 60_000))}
                    value={globalScheduleInput}
                    onChange={(e) => setGlobalScheduleInput(e.target.value)}
                  />
                </label>

                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={perPlatformSchedule}
                    onChange={(e) => setPerPlatformSchedule(e.target.checked)}
                  />
                  <span>Customize schedule time per platform</span>
                </label>

                {perPlatformSchedule && (
                  <div className="per-platform-schedule">
                    {ALL_PLATFORMS.filter((p) =>
                      selectedPlatforms.includes(p.id)
                    ).map((p) => (
                      <label key={p.id} className="field">
                        <span className="small">{p.label}</span>
                        <input
                          type="datetime-local"
                          className="text-input"
                          min={toLocalDateTimeInput(
                            new Date(Date.now() + 2 * 60_000)
                          )}
                          value={
                            platformScheduleInputs[p.id] ?? globalScheduleInput
                          }
                          onChange={(e) =>
                            setPlatformScheduleInputs((prev) => ({
                              ...prev,
                              [p.id]: e.target.value,
                            }))
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="publish-footer">
            <div className="muted small">
              {!mediaAsset
                ? 'Upload a video first to enable publishing'
                : connectedSelectedPlatforms.length === 0
                  ? 'Connect a selected platform first on Connections'
                  : scheduleMode === 'schedule'
                    ? `Ready to schedule across ${connectedSelectedPlatforms.length} connected platform(s)`
                    : `Ready to publish to ${connectedSelectedPlatforms.length} connected platform(s)`}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                publishing ||
                uploading ||
                !mediaAsset ||
                connectedSelectedPlatforms.length === 0
              }
              onClick={() => void handlePublish()}
            >
              {scheduleMode === 'schedule' ? (
                <CalendarClock size={15} />
              ) : (
                <Send size={15} />
              )}
              {publishing
                ? scheduleMode === 'schedule'
                  ? 'Scheduling...'
                  : 'Queueing...'
                : scheduleMode === 'schedule'
                  ? `Schedule for ${connectedSelectedPlatforms.length} Platform(s)`
                  : `Publish to ${connectedSelectedPlatforms.length} Platform(s)`}
            </button>
          </div>
        </section>
      </div>

      {showPresetsModal && (
        <PresetsModal
          presets={presets}
          onClose={() => setShowPresetsModal(false)}
          onChange={setPresets}
          onApply={applyPreset}
        />
      )}
    </AppLayout>
  );
}
