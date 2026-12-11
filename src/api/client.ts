import {
  demoApi,
  isDemoMode,
  isEnvDemoMode,
  resetDemoState,
  setDemoModeFlag,
  setDemoSignedIn,
} from './demoBackend';

export {
  isDemoMode,
  isEnvDemoMode,
  resetDemoState,
  setDemoModeFlag,
  setDemoSignedIn,
};

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

export type Platform = 'youtube' | 'instagram' | 'facebook' | 'tiktok';

export interface User {
  id: string;
  email: string;
}

export interface SocialAccount {
  id: string;
  provider: Platform;
  externalAccountId: string;
  accountName: string;
  avatarUrl: string | null;
  tokenExpiresAt: string | null;
  scopes: string[];
  status: string;
  updatedAt: string;
}

export type OAuthProviderKey = 'youtube' | 'meta' | 'tiktok';

export interface OAuthAppStatus {
  configured: boolean;
  source: 'user' | 'server' | 'none';
  clientId: string | null;
  secretMask: string | null;
  redirectUri: string;
}

export interface ConnectionsResponse {
  providers: Record<OAuthProviderKey, OAuthAppStatus>;
  accounts: SocialAccount[];
}

export interface TikTokCreatorInfo {
  creatorNickname: string;
  privacyLevelOptions: string[];
  commentDisabled: boolean;
  duetDisabled: boolean;
  stitchDisabled: boolean;
  maxVideoPostDurationSec: number | null;
}

export interface MetaPendingPage {
  pageId: string;
  pageName: string;
  pageAvatarUrl: string | null;
  instagramAccount: {
    id: string;
    username: string;
    avatarUrl: string | null;
  } | null;
}

export interface MetaPendingResponse {
  selectionId: string;
  pages: MetaPendingPage[];
}

export interface PresignMediaResponse {
  mediaAssetId: string;
  uploadUrl: string;
  headers: Record<string, string>;
  method: 'PUT';
  storageDriver: 'local' | 's3';
  maxVideoBytes: number;
}

export interface CompletedMediaAsset {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  status: 'uploaded';
  storageDriver: 'local' | 's3';
}

export interface PlatformOptimization {
  platform: Platform;
  title: string;
  hashtags: string[];
  tags: string[];
  description: string;
  rationale: string;
}

export interface OptimizeResponse {
  mode: 'gemini' | 'offline';
  keySource?: 'user' | 'server' | 'offline';
  model: string | null;
  trendQuery: string;
  trendsCount: number;
  results: Partial<Record<Platform, PlatformOptimization>>;
}

export interface AiSettings {
  hasPersonalKey: boolean;
  keyMask: string | null;
  model: string;
  hasServerFallbackKey: boolean;
  effectiveSource: 'user' | 'server' | 'offline';
  recommendedModels: string[];
  updatedAt: string | null;
}

export interface CreatePostTargetInput {
  socialAccountId: string;
  provider: Platform;
  title: string;
  description: string;
  hashtags: string[];
  tags: string[];
  platformOptions: Record<string, unknown>;
  scheduledAt?: string | null;
}

export interface PostTargetItem {
  id: string;
  socialAccountId: string;
  provider: Platform;
  accountName: string;
  title: string;
  description: string;
  hashtags: string[];
  tags: string[];
  status:
    | 'scheduled'
    | 'queued'
    | 'uploading'
    | 'processing'
    | 'published'
    | 'failed'
    | 'cancelled';
  scheduledAt: string | null;
  remotePostId: string | null;
  remoteUrl: string | null;
  attempts: number;
  lastError: string | null;
  updatedAt: string;
}

export interface PostItem {
  id: string;
  baseTitle: string;
  baseDescription: string;
  scheduledAt: string | null;
  createdAt: string;
  media: {
    id: string;
    filename: string;
    sizeBytes: number;
    status: string;
  };
  targets: PostTargetItem[];
}

export interface VideoInsightMetrics {
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saves: number | null;
  reach: number | null;
  engagementRate: number | null;
  fetchError: string | null;
  fetchedAt: string;
}

export interface PlatformInsightSummary {
  provider: Platform;
  publishedCount: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  avgEngagementRate: number | null;
}

export interface VideoInsightItem {
  postTargetId: string;
  postId: string;
  provider: Platform;
  accountName: string;
  title: string;
  baseDescription?: string;
  filename: string;
  remotePostId: string | null;
  remoteUrl: string | null;
  publishedAt: string;
  insights: VideoInsightMetrics | null;
}

export interface VideoComparisonGroup {
  postId: string;
  filename: string;
  baseDescription: string;
  publishedAt: string;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalSaves: number;
  avgEngagementRate: number | null;
  winnerProvider: Platform | null;
  platforms: Partial<Record<Platform, VideoInsightItem>>;
}

export interface PerformanceAnalysis {
  summary: string;
  whatWorked: string[];
  improvements: string[];
  nextHookIdeas: string[];
}

export interface AnalyzeInsightsResponse {
  mode: 'gemini' | 'offline';
  keySource: 'user' | 'server' | 'offline';
  model: string | null;
  postId: string | null;
  analysis: PerformanceAnalysis;
}

export interface InsightsResponse {
  summary: {
    publishedCount: number;
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    totalShares: number;
    totalSaves: number;
    avgEngagementRate: number | null;
  };
  byPlatform: PlatformInsightSummary[];
  byVideo: VideoComparisonGroup[];
  items: VideoInsightItem[];
}

export interface CaptionPreset {
  id: string;
  name: string;
  footerText: string;
  defaultHashtags: string[];
  defaultPlatforms: Platform[];
  createdAt: string;
  updatedAt: string;
}

export interface PostDraft {
  id: string;
  title: string;
  baseDescription: string;
  mediaAsset: {
    id: string;
    filename: string;
    mimeType: string;
    sizeBytes: number;
    status: 'uploaded';
  } | null;
  selectedPlatforms: Platform[];
  platformDrafts: Partial<Record<Platform, PlatformOptimization>>;
  platformOptions: Record<string, unknown>;
  scheduledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentTask {
  id: string;
  title: string;
  notes: string;
  platforms: Platform[];
  dueAt: string;
  status: 'todo' | 'in_progress' | 'done';
  h1NotifiedAt: string | null;
  h0NotifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  taskId: string | null;
  kind: 'h_minus_1' | 'h_day' | 'system';
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export function uploadFileWithProgress(
  presign: PresignMediaResponse,
  file: File,
  onProgress: (percent: number) => void
): Promise<void> {
  if (isDemoMode() || presign.uploadUrl.startsWith('demo://')) {
    return demoApi.simulateUpload(onProgress);
  }
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const isLocalProxy = presign.storageDriver === 'local' && !API_BASE;
    const targetUrl = isLocalProxy
      ? `/api/v1/media/${encodeURIComponent(presign.mediaAssetId)}/upload`
      : presign.uploadUrl;

    xhr.open('PUT', targetUrl);
    xhr.withCredentials = presign.storageDriver === 'local';

    for (const [key, value] of Object.entries(presign.headers)) {
      xhr.setRequestHeader(key, value);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        let message = `Upload failed (${xhr.status})`;
        try {
          const parsed = JSON.parse(xhr.responseText) as { error?: string };
          if (parsed.error) message = parsed.error;
        } catch {
          // keep default message
        }
        reject(new ApiError(message, xhr.status));
      }
    };

    xhr.onerror = () => reject(new ApiError('Network error during video upload', 0));
    xhr.send(file);
  });
}

export const api = {
  getMe: () =>
    isDemoMode() ? demoApi.getMe() : request<{ user: User }>('/api/v1/auth/me'),

  register: (email: string, password: string) =>
    isDemoMode()
      ? demoApi.register(email)
      : request<{ user: User }>('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }),

  login: (email: string, password: string) =>
    isDemoMode()
      ? demoApi.login(email)
      : request<{ user: User }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        }),

  logout: () =>
    isDemoMode()
      ? demoApi.logout()
      : request<{ ok: boolean }>('/api/v1/auth/logout', { method: 'POST' }),

  getConnections: () =>
    isDemoMode()
      ? demoApi.getConnections()
      : request<ConnectionsResponse>('/api/v1/connections'),

  startOAuth: (provider: OAuthProviderKey) =>
    isDemoMode()
      ? demoApi.startOAuth(provider)
      : request<{ authUrl: string }>(`/api/v1/oauth/${provider}/start`, {
          method: 'POST',
        }),

  saveOAuthApp: (
    provider: OAuthProviderKey,
    payload: { clientId: string; clientSecret?: string }
  ) =>
    isDemoMode()
      ? demoApi.saveOAuthApp(provider, payload)
      : request<{
          ok: boolean;
          providers: Record<OAuthProviderKey, OAuthAppStatus>;
        }>(`/api/v1/connections/oauth-apps/${provider}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),

  deleteOAuthApp: (provider: OAuthProviderKey) =>
    isDemoMode()
      ? demoApi.deleteOAuthApp(provider)
      : request<{
          ok: boolean;
          providers: Record<OAuthProviderKey, OAuthAppStatus>;
        }>(`/api/v1/connections/oauth-apps/${provider}`, {
          method: 'DELETE',
        }),

  getTikTokCreatorInfo: (accountId: string) =>
    isDemoMode()
      ? demoApi.getTikTokCreatorInfo()
      : request<{ creatorInfo: TikTokCreatorInfo }>(
          `/api/v1/connections/tiktok/${encodeURIComponent(accountId)}/creator-info`
        ),

  getMetaPending: (selectionId: string) =>
    isDemoMode()
      ? demoApi.getMetaPending(selectionId)
      : request<MetaPendingResponse>(
          `/api/v1/connections/meta/pending/${encodeURIComponent(selectionId)}`
        ),

  selectMetaAccounts: (payload: {
    selectionId: string;
    pageId: string;
    connectFacebook: boolean;
    connectInstagram: boolean;
  }) =>
    isDemoMode()
      ? demoApi.selectMetaAccounts(payload)
      : request<{ accounts: SocialAccount[] }>('/api/v1/connections/meta/select', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  disconnectAccount: (id: string) =>
    isDemoMode()
      ? demoApi.disconnectAccount(id)
      : request<{ ok: boolean }>(`/api/v1/connections/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        }),

  presignMedia: (payload: {
    filename: string;
    mimeType: string;
    sizeBytes: number;
  }) =>
    isDemoMode()
      ? demoApi.presignMedia(payload)
      : request<PresignMediaResponse>('/api/v1/media/presign', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  completeMedia: (mediaAssetId: string) =>
    isDemoMode()
      ? demoApi.completeMedia(mediaAssetId)
      : request<{ mediaAsset: CompletedMediaAsset }>(
          `/api/v1/media/${encodeURIComponent(mediaAssetId)}/complete`,
          { method: 'POST' }
        ),

  optimize: (payload: {
    baseDescription: string;
    platforms: Platform[];
    regionCode: string;
  }) =>
    isDemoMode()
      ? demoApi.optimize(payload)
      : request<OptimizeResponse>('/api/v1/optimize', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  createPost: (payload: {
    mediaAssetId: string;
    baseTitle: string;
    baseDescription: string;
    scheduledAt?: string | null;
    targets: CreatePostTargetInput[];
  }) =>
    isDemoMode()
      ? demoApi.createPost(payload)
      : request<{
          postId: string;
          targets: Array<{
            id: string;
            provider: string;
            status: string;
            scheduledAt: string | null;
          }>;
        }>('/api/v1/posts', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  listPosts: () =>
    isDemoMode() ? demoApi.listPosts() : request<{ posts: PostItem[] }>('/api/v1/posts'),

  retryPostTarget: (targetId: string) =>
    isDemoMode()
      ? demoApi.retryPostTarget(targetId)
      : request<{ ok: boolean; id: string; status: string }>(
          `/api/v1/post-targets/${encodeURIComponent(targetId)}/retry`,
          { method: 'POST' }
        ),

  reschedulePostTarget: (targetId: string, scheduledAt: string) =>
    isDemoMode()
      ? demoApi.reschedulePostTarget(targetId, scheduledAt)
      : request<{ ok: boolean; id: string; status: string; scheduledAt: string }>(
          `/api/v1/post-targets/${encodeURIComponent(targetId)}/schedule`,
          {
            method: 'PATCH',
            body: JSON.stringify({ scheduledAt }),
          }
        ),

  publishPostTargetNow: (targetId: string) =>
    isDemoMode()
      ? demoApi.publishPostTargetNow(targetId)
      : request<{ ok: boolean; id: string; status: string }>(
          `/api/v1/post-targets/${encodeURIComponent(targetId)}/publish-now`,
          { method: 'POST' }
        ),

  cancelPostTarget: (targetId: string) =>
    isDemoMode()
      ? demoApi.cancelPostTarget(targetId)
      : request<{ ok: boolean; id: string; status: string }>(
          `/api/v1/post-targets/${encodeURIComponent(targetId)}/cancel`,
          { method: 'POST' }
        ),

  getInsights: (provider?: Platform) =>
    isDemoMode()
      ? demoApi.getInsights(provider)
      : request<InsightsResponse>(
          provider
            ? `/api/v1/insights?provider=${encodeURIComponent(provider)}`
            : '/api/v1/insights'
        ),

  refreshInsights: (postTargetId?: string) =>
    isDemoMode()
      ? demoApi.refreshInsights(postTargetId)
      : request<{ refreshedCount: number; failedCount: number }>(
          '/api/v1/insights/refresh',
          {
            method: 'POST',
            body: JSON.stringify(postTargetId ? { postTargetId } : {}),
          }
        ),

  getAiSettings: () =>
    isDemoMode()
      ? demoApi.getAiSettings()
      : request<{ settings: AiSettings }>('/api/v1/settings/ai'),

  updateAiSettings: (payload: {
    geminiApiKey?: string;
    geminiModel?: string;
  }) =>
    isDemoMode()
      ? demoApi.updateAiSettings(payload)
      : request<{ settings: AiSettings }>('/api/v1/settings/ai', {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),

  testAiKey: (payload?: { geminiApiKey?: string; geminiModel?: string }) =>
    isDemoMode()
      ? demoApi.testAiKey(payload)
      : request<{ ok: boolean; model: string }>('/api/v1/settings/ai/test', {
          method: 'POST',
          body: JSON.stringify(payload ?? {}),
        }),

  deleteAiKey: () =>
    isDemoMode()
      ? demoApi.deleteAiKey()
      : request<{ settings: AiSettings }>('/api/v1/settings/ai/key', {
          method: 'DELETE',
        }),

  analyzeInsights: (postId?: string) =>
    isDemoMode()
      ? demoApi.analyzeInsights(postId)
      : request<AnalyzeInsightsResponse>('/api/v1/insights/analyze', {
          method: 'POST',
          body: JSON.stringify(postId ? { postId } : {}),
        }),

  listPresets: () =>
    isDemoMode()
      ? demoApi.listPresets()
      : request<{ presets: CaptionPreset[] }>('/api/v1/presets'),

  createPreset: (payload: {
    name: string;
    footerText: string;
    defaultHashtags: string[];
    defaultPlatforms: Platform[];
  }) =>
    isDemoMode()
      ? demoApi.createPreset(payload)
      : request<{ preset: CaptionPreset }>('/api/v1/presets', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  updatePreset: (
    id: string,
    payload: {
      name: string;
      footerText: string;
      defaultHashtags: string[];
      defaultPlatforms: Platform[];
    }
  ) =>
    isDemoMode()
      ? demoApi.updatePreset(id, payload)
      : request<{ preset: CaptionPreset }>(
          `/api/v1/presets/${encodeURIComponent(id)}`,
          {
            method: 'PUT',
            body: JSON.stringify(payload),
          }
        ),

  deletePreset: (id: string) =>
    isDemoMode()
      ? demoApi.deletePreset(id)
      : request<{ ok: boolean }>(`/api/v1/presets/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        }),

  listDrafts: () =>
    isDemoMode()
      ? demoApi.listDrafts()
      : request<{ drafts: PostDraft[] }>('/api/v1/drafts'),

  createDraft: (payload: {
    title: string;
    baseDescription: string;
    mediaAssetId?: string | null;
    selectedPlatforms: Platform[];
    platformDrafts: Partial<Record<Platform, PlatformOptimization>>;
    platformOptions: Record<string, unknown>;
    scheduledAt?: string | null;
  }) =>
    isDemoMode()
      ? demoApi.createDraft(payload)
      : request<{ draft: PostDraft }>('/api/v1/drafts', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  updateDraft: (
    id: string,
    payload: {
      title: string;
      baseDescription: string;
      mediaAssetId?: string | null;
      selectedPlatforms: Platform[];
      platformDrafts: Partial<Record<Platform, PlatformOptimization>>;
      platformOptions: Record<string, unknown>;
      scheduledAt?: string | null;
    }
  ) =>
    isDemoMode()
      ? demoApi.updateDraft(id, payload)
      : request<{ draft: PostDraft }>(`/api/v1/drafts/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),

  deleteDraft: (id: string) =>
    isDemoMode()
      ? demoApi.deleteDraft(id)
      : request<{ ok: boolean }>(`/api/v1/drafts/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        }),

  listTasks: () =>
    isDemoMode()
      ? demoApi.listTasks()
      : request<{ tasks: ContentTask[] }>('/api/v1/tasks'),

  createTask: (payload: {
    title: string;
    notes: string;
    platforms: Platform[];
    dueAt: string;
  }) =>
    isDemoMode()
      ? demoApi.createTask(payload)
      : request<{ task: ContentTask }>('/api/v1/tasks', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  updateTask: (
    id: string,
    payload: {
      title: string;
      notes: string;
      platforms: Platform[];
      dueAt: string;
      status?: 'todo' | 'in_progress' | 'done';
    }
  ) =>
    isDemoMode()
      ? demoApi.updateTask(id, payload)
      : request<{ task: ContentTask }>(`/api/v1/tasks/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),

  updateTaskStatus: (id: string, status: 'todo' | 'in_progress' | 'done') =>
    isDemoMode()
      ? demoApi.updateTaskStatus(id, status)
      : request<{ task: ContentTask }>(
          `/api/v1/tasks/${encodeURIComponent(id)}/status`,
          {
            method: 'PATCH',
            body: JSON.stringify({ status }),
          }
        ),

  deleteTask: (id: string) =>
    isDemoMode()
      ? demoApi.deleteTask(id)
      : request<{ ok: boolean }>(`/api/v1/tasks/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        }),

  listNotifications: () =>
    isDemoMode()
      ? demoApi.listNotifications()
      : request<{ unreadCount: number; notifications: AppNotification[] }>(
          '/api/v1/notifications'
        ),

  markNotificationRead: (id: string) =>
    isDemoMode()
      ? demoApi.markNotificationRead(id)
      : request<{ ok: boolean }>(
          `/api/v1/notifications/${encodeURIComponent(id)}/read`,
          { method: 'POST' }
        ),

  markAllNotificationsRead: () =>
    isDemoMode()
      ? demoApi.markAllNotificationsRead()
      : request<{ ok: boolean }>('/api/v1/notifications/read-all', {
          method: 'POST',
        }),

  getVapidKey: () =>
    isDemoMode()
      ? Promise.resolve({ configured: false, publicKey: null })
      : request<{ configured: boolean; publicKey: string | null }>(
          '/api/v1/push/vapid-key'
        ),

  subscribePush: (payload: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }) =>
    isDemoMode()
      ? Promise.resolve({ ok: true })
      : request<{ ok: boolean }>('/api/v1/push/subscribe', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
};
