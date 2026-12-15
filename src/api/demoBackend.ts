import type {
  AiSettings,
  AnalyzeInsightsResponse,
  AppNotification,
  CaptionPreset,
  CompletedMediaAsset,
  ConnectionsResponse,
  ContentTask,
  CreatePostTargetInput,
  InsightsResponse,
  MetaPendingResponse,
  OptimizeResponse,
  Platform,
  PlatformInsightSummary,
  PlatformOptimization,
  PostDraft,
  PostItem,
  PresignMediaResponse,
  SocialAccount,
  TikTokCreatorInfo,
  User,
  VideoComparisonGroup,
  VideoInsightItem,
} from './client';

const DEMO_FLAG_KEY = 'sp_demo_mode';
const DEMO_SIGNED_IN_KEY = 'sp_demo_signed_in';
const ENV_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';
let memoryDemoMode = ENV_DEMO_MODE;
let memorySignedIn = false;

export function isEnvDemoMode(): boolean {
  return ENV_DEMO_MODE;
}

export function isDemoMode(): boolean {
  if (ENV_DEMO_MODE || memoryDemoMode) return true;
  try {
    return localStorage.getItem(DEMO_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function setDemoModeFlag(enabled: boolean): void {
  memoryDemoMode = enabled || ENV_DEMO_MODE;
  try {
    if (enabled) {
      localStorage.setItem(DEMO_FLAG_KEY, '1');
    } else {
      localStorage.removeItem(DEMO_FLAG_KEY);
    }
  } catch {
    // ignore storage errors; memoryDemoMode remains active
  }
}

function isDemoSignedIn(): boolean {
  if (memorySignedIn) return true;
  try {
    return sessionStorage.getItem(DEMO_SIGNED_IN_KEY) === '1';
  } catch {
    return false;
  }
}

export function setDemoSignedIn(signedIn: boolean): void {
  memorySignedIn = signedIn;
  try {
    if (signedIn) {
      sessionStorage.setItem(DEMO_SIGNED_IN_KEY, '1');
    } else {
      sessionStorage.removeItem(DEMO_SIGNED_IN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

const DEMO_USER: User = {
  id: 'demo-user-0001',
  email: 'creator@demo.local',
};

interface DemoMediaRecord {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

interface DemoState {
  accounts: SocialAccount[];
  media: Map<string, DemoMediaRecord>;
  posts: PostItem[];
  insightsByTarget: Map<
    string,
    {
      views: number;
      likes: number;
      comments: number;
      shares: number | null;
      saves: number | null;
      reach: number | null;
      fetchedAt: string;
    }
  >;
  presets: CaptionPreset[];
  drafts: PostDraft[];
  tasks: ContentTask[];
  notifications: AppNotification[];
  aiSettings: AiSettings;
}

function calcEng(m: {
  views: number;
  likes: number;
  comments: number;
  shares: number | null;
  saves: number | null;
}): number | null {
  if (m.views <= 0) return null;
  const total = m.likes + m.comments + (m.shares ?? 0) + (m.saves ?? 0);
  return Math.round((total / m.views) * 10_000) / 100;
}

function createInitialState(): DemoState {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
  const hoursFromNow = (h: number) => new Date(now + h * 3600_000).toISOString();

  const accounts: SocialAccount[] = [
    {
      id: 'demo-acc-yt',
      provider: 'youtube',
      externalAccountId: 'UC_DEMO_CREATOR_01',
      accountName: 'Fariz Creates (YouTube)',
      avatarUrl: null,
      tokenExpiresAt: hoursFromNow(1),
      scopes: ['youtube.upload', 'youtube.readonly'],
      status: 'active',
      updatedAt: hoursAgo(48),
    },
    {
      id: 'demo-acc-ig',
      provider: 'instagram',
      externalAccountId: '17841400999111',
      accountName: '@fariz.creates',
      avatarUrl: null,
      tokenExpiresAt: hoursFromNow(24 * 50),
      scopes: ['instagram_basic', 'instagram_content_publish', 'instagram_manage_insights'],
      status: 'active',
      updatedAt: hoursAgo(48),
    },
    {
      id: 'demo-acc-fb',
      provider: 'facebook',
      externalAccountId: '104455667788',
      accountName: 'Fariz Creates Page',
      avatarUrl: null,
      tokenExpiresAt: hoursFromNow(24 * 50),
      scopes: ['pages_manage_posts', 'read_insights'],
      status: 'active',
      updatedAt: hoursAgo(48),
    },
    {
      id: 'demo-acc-tt',
      provider: 'tiktok',
      externalAccountId: 'open_demo_77221',
      accountName: '@farizcreates',
      avatarUrl: null,
      tokenExpiresAt: hoursFromNow(20),
      scopes: ['user.info.basic', 'video.list', 'video.publish'],
      status: 'active',
      updatedAt: hoursAgo(48),
    },
  ];

  const posts: PostItem[] = [
    {
      id: 'demo-post-1',
      baseTitle: 'Crispy 15-Minute Garlic Butter Potatoes',
      baseDescription:
        'Made crispy 3-ingredient garlic butter potatoes in 15 minutes! Save this for dinner tonight.',
      scheduledAt: null,
      createdAt: hoursAgo(26),
      media: {
        id: 'demo-media-1',
        filename: 'garlic-butter-potatoes.mp4',
        sizeBytes: 18_450_000,
        status: 'deleted',
      },
      targets: [
        {
          id: 'demo-tgt-1-yt',
          socialAccountId: 'demo-acc-yt',
          provider: 'youtube',
          accountName: 'Fariz Creates (YouTube)',
          title: 'Crispy 15-Min Garlic Butter Potatoes (3 Ingredients!)',
          description:
            'Made crispy 3-ingredient garlic butter potatoes in 15 minutes! Save this for dinner tonight.\n\n#shorts #garlicpotatoes #easyrecipes #cookinghacks',
          hashtags: ['#shorts', '#garlicpotatoes', '#easyrecipes', '#cookinghacks'],
          tags: ['garlic potatoes', 'easy dinner', 'youtube shorts recipe'],
          status: 'published',
          scheduledAt: null,
          remotePostId: 'yt_demo_001',
          remoteUrl: 'https://youtube.com/shorts/demo001',
          attempts: 1,
          lastError: null,
          updatedAt: hoursAgo(25),
        },
        {
          id: 'demo-tgt-1-ig',
          socialAccountId: 'demo-acc-ig',
          provider: 'instagram',
          accountName: '@fariz.creates',
          title: '3-Ingredient Crispy Garlic Potatoes',
          description:
            'Made crispy 3-ingredient garlic butter potatoes in 15 minutes! Save this for dinner tonight.\n\n#reels #garlicpotatoes #quickdinner #homecooking',
          hashtags: ['#reels', '#garlicpotatoes', '#quickdinner', '#homecooking'],
          tags: [],
          status: 'published',
          scheduledAt: null,
          remotePostId: 'ig_demo_001',
          remoteUrl: 'https://www.instagram.com/reel/demo001/',
          attempts: 1,
          lastError: null,
          updatedAt: hoursAgo(25),
        },
        {
          id: 'demo-tgt-1-fb',
          socialAccountId: 'demo-acc-fb',
          provider: 'facebook',
          accountName: 'Fariz Creates Page',
          title: '15-Minute Garlic Butter Potatoes Trick',
          description:
            'Made crispy 3-ingredient garlic butter potatoes in 15 minutes! Save this for dinner tonight.\n\n#reels #easyrecipes #dinnerideas',
          hashtags: ['#reels', '#easyrecipes', '#dinnerideas'],
          tags: [],
          status: 'published',
          scheduledAt: null,
          remotePostId: 'fb_demo_001',
          remoteUrl: 'https://www.facebook.com/reel/demo001',
          attempts: 1,
          lastError: null,
          updatedAt: hoursAgo(25),
        },
        {
          id: 'demo-tgt-1-tt',
          socialAccountId: 'demo-acc-tt',
          provider: 'tiktok',
          accountName: '@farizcreates',
          title: 'Stop boiling potatoes — try this 15-min garlic butter hack',
          description:
            'Made crispy 3-ingredient garlic butter potatoes in 15 minutes! Save this for dinner tonight.\n\n#garlicpotatoes #easyrecipe #foodtok #dinnerhack',
          hashtags: ['#garlicpotatoes', '#easyrecipe', '#foodtok', '#dinnerhack'],
          tags: [],
          status: 'published',
          scheduledAt: null,
          remotePostId: '744901234567',
          remoteUrl: 'https://www.tiktok.com/@/video/744901234567',
          attempts: 1,
          lastError: null,
          updatedAt: hoursAgo(25),
        },
      ],
    },
    {
      id: 'demo-post-2',
      baseTitle: 'Minimal Desk Setup Tour 2026',
      baseDescription:
        'My clean dual-monitor desk setup for editing Shorts faster. Full gear list in the links below!',
      scheduledAt: hoursFromNow(3),
      createdAt: hoursAgo(2),
      media: {
        id: 'demo-media-2',
        filename: 'desk-setup-tour-9x16.mp4',
        sizeBytes: 24_900_000,
        status: 'uploaded',
      },
      targets: [
        {
          id: 'demo-tgt-2-yt',
          socialAccountId: 'demo-acc-yt',
          provider: 'youtube',
          accountName: 'Fariz Creates (YouTube)',
          title: 'Cleanest Creator Desk Setup for Fast Editing',
          description:
            'My clean dual-monitor desk setup for editing Shorts faster. Full gear list in the links below!\n\n#shorts #desksetup #techsetup #creatorsetup',
          hashtags: ['#shorts', '#desksetup', '#techsetup', '#creatorsetup'],
          tags: ['desk setup', 'creator studio', 'video editing'],
          status: 'scheduled',
          scheduledAt: hoursFromNow(3),
          remotePostId: null,
          remoteUrl: null,
          attempts: 0,
          lastError: null,
          updatedAt: hoursAgo(2),
        },
        {
          id: 'demo-tgt-2-ig',
          socialAccountId: 'demo-acc-ig',
          provider: 'instagram',
          accountName: '@fariz.creates',
          title: 'Minimal Creator Desk Setup 2026',
          description:
            'My clean dual-monitor desk setup for editing Shorts faster. Full gear list in the links below!\n\n#desksetup #workspace #minimalsetup',
          hashtags: ['#desksetup', '#workspace', '#minimalsetup'],
          tags: [],
          status: 'scheduled',
          scheduledAt: hoursFromNow(4),
          remotePostId: null,
          remoteUrl: null,
          attempts: 0,
          lastError: null,
          updatedAt: hoursAgo(2),
        },
        {
          id: 'demo-tgt-2-tt',
          socialAccountId: 'demo-acc-tt',
          provider: 'tiktok',
          accountName: '@farizcreates',
          title: 'My 2026 Editing Desk Setup (Zero Cable Clutter)',
          description:
            'My clean dual-monitor desk setup for editing Shorts faster. Full gear list in the links below!\n\n#desksetup #techtok #editingsetup',
          hashtags: ['#desksetup', '#techtok', '#editingsetup'],
          tags: [],
          status: 'failed',
          scheduledAt: null,
          remotePostId: null,
          remoteUrl: null,
          attempts: 3,
          lastError: 'Demo simulated transient rate limit — click Retry to publish!',
          updatedAt: hoursAgo(1),
        },
      ],
    },
  ];

  const insightsByTarget = new Map([
    [
      'demo-tgt-1-yt',
      {
        views: 14_200,
        likes: 1_180,
        comments: 64,
        shares: null,
        saves: null,
        reach: null,
        fetchedAt: hoursAgo(1),
      },
    ],
    [
      'demo-tgt-1-ig',
      {
        views: 29_450,
        likes: 2_640,
        comments: 142,
        shares: 410,
        saves: 890,
        reach: 24_100,
        fetchedAt: hoursAgo(1),
      },
    ],
    [
      'demo-tgt-1-fb',
      {
        views: 6_820,
        likes: 340,
        comments: 29,
        shares: 75,
        saves: null,
        reach: 5_900,
        fetchedAt: hoursAgo(1),
      },
    ],
    [
      'demo-tgt-1-tt',
      {
        views: 54_800,
        likes: 6_120,
        comments: 285,
        shares: 940,
        saves: null,
        reach: null,
        fetchedAt: hoursAgo(1),
      },
    ],
  ]);

  const presets: CaptionPreset[] = [
    {
      id: 'demo-preset-1',
      name: 'Cooking Recipe CTA',
      footerText: 'Full ingredients & recipe PDF in bio!\nFollow for 15-minute meals every week.',
      defaultHashtags: ['#easyrecipes', '#quickdinner', '#cookinghacks'],
      defaultPlatforms: ['youtube', 'instagram', 'facebook', 'tiktok'],
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(72),
    },
    {
      id: 'demo-preset-2',
      name: 'Tech & Gear Affiliate Footer',
      footerText: 'All gear links in my profile!\nComment "GEAR" and I will reply with the list.',
      defaultHashtags: ['#techsetup', '#desksetup', '#creatorgear'],
      defaultPlatforms: ['youtube', 'instagram', 'tiktok'],
      createdAt: hoursAgo(40),
      updatedAt: hoursAgo(40),
    },
  ];

  const drafts: PostDraft[] = [
    {
      id: 'demo-draft-1',
      title: '3 Camera Settings Every Beginner Misses',
      baseDescription:
        'Stop shooting on Auto! Switch these 3 settings on your phone camera for instant cinematic Reels.',
      mediaAsset: null,
      selectedPlatforms: ['youtube', 'instagram', 'tiktok'],
      platformDrafts: {
        youtube: {
          platform: 'youtube',
          title: '3 Phone Camera Settings for Instant Cinematic Shorts',
          hashtags: ['#shorts', '#camerasettings', '#videotips', '#filmmaking'],
          tags: ['camera settings', 'phone videography', 'youtube shorts tips'],
          description:
            'Stop shooting on Auto! Switch these 3 settings on your phone camera for instant cinematic Reels.\n\n#shorts #camerasettings #videotips #filmmaking',
          rationale: 'Strong curiosity hook + searchable primary keyword.',
        },
      },
      platformOptions: { youtubePrivacy: 'private' },
      scheduledAt: null,
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(5),
    },
  ];

  const aiSettings: AiSettings = {
    hasPersonalKey: true,
    keyMask: '••••••••DEMO',
    model: 'gemini-3.5-flash-lite',
    hasServerFallbackKey: false,
    effectiveSource: 'user',
    recommendedModels: [
      'gemini-3.5-flash-lite',
      'gemini-3.5-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.5-pro',
    ],
    updatedAt: hoursAgo(10),
  };

  const tasks: ContentTask[] = [
    {
      id: 'demo-task-1',
      title: 'Film 3-Ingredient Honey Butter Toast',
      notes: 'Hook: Start with crunchy toast close-up in first 2 seconds.',
      platforms: ['youtube', 'instagram', 'tiktok'],
      dueAt: hoursFromNow(3),
      status: 'in_progress',
      h1NotifiedAt: hoursAgo(20),
      h0NotifiedAt: hoursAgo(1),
      createdAt: hoursAgo(48),
      updatedAt: hoursAgo(1),
    },
    {
      id: 'demo-task-2',
      title: 'Record Morning Desk Workflow Timelapse',
      notes: 'Show dual-monitor editing setup + mic tip.',
      platforms: ['youtube', 'instagram', 'facebook', 'tiktok'],
      dueAt: hoursFromNow(22),
      status: 'todo',
      h1NotifiedAt: hoursAgo(1),
      h0NotifiedAt: null,
      createdAt: hoursAgo(24),
      updatedAt: hoursAgo(1),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'demo-notif-1',
      taskId: 'demo-task-1',
      kind: 'h_day',
      title: 'H-0 Due Today: Film 3-Ingredient Honey Butter Toast',
      body: 'Due in 3 hours (youtube, instagram, tiktok). Time to film, upload, or publish!',
      readAt: null,
      createdAt: hoursAgo(1),
    },
    {
      id: 'demo-notif-2',
      taskId: 'demo-task-2',
      kind: 'h_minus_1',
      title: 'H-1 Reminder: Record Morning Desk Workflow Timelapse',
      body: 'Due tomorrow (youtube, instagram, facebook, tiktok). Prep your clip and hook!',
      readAt: null,
      createdAt: hoursAgo(1),
    },
  ];

  return {
    accounts,
    media: new Map(),
    posts,
    insightsByTarget,
    presets,
    drafts,
    tasks,
    notifications,
    aiSettings,
  };
}

let state: DemoState = createInitialState();

export function resetDemoState(): void {
  state = createInitialState();
}

function delay(ms = 180): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractDemoKeywords(text: string): string[] {
  const stop = new Set([
    'the', 'and', 'for', 'with', 'this', 'that', 'from', 'your', 'you', 'are',
    'have', 'just', 'make', 'made', 'into', 'more', 'here', 'every', 'save',
  ]);
  const words = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w));
  return [...new Set(words)].slice(0, 4);
}

function composeDesc(base: string, tags: string[]): string {
  const t = base.trim();
  const suffix = tags.join(' ');
  if (!t) return suffix;
  return suffix ? `${t}\n\n${suffix}` : t;
}

export const demoApi = {
  getMe: async (): Promise<{ user: User }> => {
    await delay(50);
    if (!isDemoSignedIn()) {
      throw new Error('Not signed in');
    }
    return { user: { ...DEMO_USER } };
  },

  login: async (email?: string): Promise<{ user: User }> => {
    setDemoModeFlag(true);
    setDemoSignedIn(true);
    if (email && email.trim()) {
      DEMO_USER.email = email.trim().toLowerCase();
    }
    await delay(100);
    return { user: { ...DEMO_USER } };
  },

  register: async (email?: string): Promise<{ user: User }> => {
    setDemoModeFlag(true);
    setDemoSignedIn(true);
    if (email && email.trim()) {
      DEMO_USER.email = email.trim().toLowerCase();
    }
    await delay(100);
    return { user: { ...DEMO_USER } };
  },

  logout: async (): Promise<{ ok: boolean }> => {
    setDemoSignedIn(false);
    setDemoModeFlag(false);
    resetDemoState();
    return { ok: true };
  },

  getConnections: async (): Promise<ConnectionsResponse> => {
    await delay(100);
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
    return {
      providers: {
        youtube: {
          configured: true,
          source: 'user',
          clientId: 'demo-youtube-client.apps.googleusercontent.com',
          secretMask: '••••••••DEMO',
          redirectUri: `${origin}/api/v1/oauth/youtube/callback`,
        },
        meta: {
          configured: true,
          source: 'user',
          clientId: '123456789012345',
          secretMask: '••••••••DEMO',
          redirectUri: `${origin}/api/v1/oauth/meta/callback`,
        },
        tiktok: {
          configured: true,
          source: 'user',
          clientId: 'aw_demo_tiktok_key',
          secretMask: '••••••••DEMO',
          redirectUri: `${origin}/api/v1/oauth/tiktok/callback`,
        },
      },
      accounts: [...state.accounts],
    };
  },

  saveOAuthApp: async (
    _provider: 'youtube' | 'meta' | 'tiktok',
    _payload: { clientId: string; clientSecret?: string }
  ) => {
    const conn = await demoApi.getConnections();
    return { ok: true, providers: conn.providers };
  },

  deleteOAuthApp: async (_provider: 'youtube' | 'meta' | 'tiktok') => {
    const conn = await demoApi.getConnections();
    return { ok: true, providers: conn.providers };
  },

  startOAuth: async (
    provider: 'youtube' | 'meta' | 'tiktok'
  ): Promise<{ authUrl: string }> => {
    await delay(180);
    if (provider === 'meta') {
      return { authUrl: '/connections?meta_select=demo-meta-selection' };
    }
    if (!state.accounts.some((a) => a.provider === provider)) {
      state.accounts.push({
        id: `demo-acc-${provider}-${Date.now()}`,
        provider,
        externalAccountId: `${provider}_demo_reconnected`,
        accountName:
          provider === 'youtube' ? 'Fariz Creates (YouTube)' : '@farizcreates',
        avatarUrl: null,
        tokenExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
        scopes: [provider],
        status: 'active',
        updatedAt: new Date().toISOString(),
      });
    }
    return { authUrl: `/connections?connected=${provider}` };
  },

  getMetaPending: async (selectionId: string): Promise<MetaPendingResponse> => {
    await delay(100);
    return {
      selectionId,
      pages: [
        {
          pageId: '104455667788',
          pageName: 'Fariz Creates Page',
          pageAvatarUrl: null,
          instagramAccount: {
            id: '17841400999111',
            username: 'fariz.creates',
            avatarUrl: null,
          },
        },
        {
          pageId: '109988776655',
          pageName: 'Fariz Tech Lab',
          pageAvatarUrl: null,
          instagramAccount: {
            id: '17841400999222',
            username: 'fariz.techlab',
            avatarUrl: null,
          },
        },
      ],
    };
  },

  selectMetaAccounts: async (payload: {
    selectionId: string;
    pageId: string;
    connectFacebook: boolean;
    connectInstagram: boolean;
  }): Promise<{ accounts: SocialAccount[] }> => {
    await delay(150);
    const isSecond = payload.pageId === '109988776655';
    const pageName = isSecond ? 'Fariz Tech Lab' : 'Fariz Creates Page';
    const igHandle = isSecond ? '@fariz.techlab' : '@fariz.creates';
    const igId = isSecond ? '17841400999222' : '17841400999111';

    if (
      payload.connectFacebook &&
      !state.accounts.some(
        (a) => a.provider === 'facebook' && a.externalAccountId === payload.pageId
      )
    ) {
      state.accounts.push({
        id: `demo-acc-fb-${Date.now()}`,
        provider: 'facebook',
        externalAccountId: payload.pageId,
        accountName: pageName,
        avatarUrl: null,
        tokenExpiresAt: new Date(Date.now() + 50 * 86_400_000).toISOString(),
        scopes: ['pages_manage_posts', 'read_insights'],
        status: 'active',
        updatedAt: new Date().toISOString(),
      });
    }
    if (
      payload.connectInstagram &&
      !state.accounts.some(
        (a) => a.provider === 'instagram' && a.externalAccountId === igId
      )
    ) {
      state.accounts.push({
        id: `demo-acc-ig-${Date.now()}`,
        provider: 'instagram',
        externalAccountId: igId,
        accountName: igHandle,
        avatarUrl: null,
        tokenExpiresAt: new Date(Date.now() + 50 * 86_400_000).toISOString(),
        scopes: ['instagram_content_publish', 'instagram_manage_insights'],
        status: 'active',
        updatedAt: new Date().toISOString(),
      });
    }
    return { accounts: [...state.accounts] };
  },

  disconnectAccount: async (id: string): Promise<{ ok: boolean }> => {
    await delay(120);
    state.accounts = state.accounts.filter((a) => a.id !== id);
    return { ok: true };
  },

  getTikTokCreatorInfo: async (): Promise<{ creatorInfo: TikTokCreatorInfo }> => {
    await delay(100);
    return {
      creatorInfo: {
        creatorNickname: 'Fariz Creates',
        privacyLevelOptions: [
          'SELF_ONLY',
          'MUTUAL_FOLLOW_FRIENDS',
          'PUBLIC_TO_EVERYONE',
        ],
        commentDisabled: false,
        duetDisabled: false,
        stitchDisabled: false,
        maxVideoPostDurationSec: 180,
      },
    };
  },

  presignMedia: async (payload: {
    filename: string;
    mimeType: string;
    sizeBytes: number;
  }): Promise<PresignMediaResponse> => {
    await delay(120);
    const id = `demo-media-${Date.now()}`;
    state.media.set(id, { id, ...payload });
    return {
      mediaAssetId: id,
      uploadUrl: `demo://upload/${id}`,
      headers: { 'Content-Type': payload.mimeType },
      method: 'PUT',
      storageDriver: 'local',
      maxVideoBytes: 500 * 1024 * 1024,
    };
  },

  simulateUpload: async (onProgress: (percent: number) => void): Promise<void> => {
    for (const p of [20, 50, 80, 100]) {
      await delay(90);
      onProgress(p);
    }
  },

  completeMedia: async (
    mediaAssetId: string
  ): Promise<{ mediaAsset: CompletedMediaAsset }> => {
    await delay(100);
    const rec = state.media.get(mediaAssetId) ?? {
      id: mediaAssetId,
      filename: 'demo-short.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 12_400_000,
    };
    return {
      mediaAsset: {
        ...rec,
        status: 'uploaded',
        storageDriver: 'local',
      },
    };
  },

  optimize: async (payload: {
    baseDescription: string;
    platforms: Platform[];
    regionCode: string;
  }): Promise<OptimizeResponse> => {
    await delay(420);
    const kw = extractDemoKeywords(payload.baseDescription);
    const topic = kw.slice(0, 2).join(' ') || 'creator workflow';
    const baseLine =
      payload.baseDescription.split(/\r?\n/)[0]?.trim().slice(0, 62) ||
      `The Fastest ${topic} Trick`;

    const results: Partial<Record<Platform, PlatformOptimization>> = {};
    for (const p of payload.platforms) {
      if (p === 'youtube') {
        const tags = ['#shorts', ...kw.slice(0, 3).map((w) => `#${w}`), '#viralhacks'].slice(0, 5);
        results.youtube = {
          platform: 'youtube',
          title: `${baseLine} (Try This!)`.slice(0, 90),
          hashtags: tags,
          tags: [...kw, `${topic} shorts`, 'youtube shorts tips'],
          description: composeDesc(payload.baseDescription, tags),
          rationale:
            'Demo Gemini + 6 YouTube Shorts trends: hook-first title under 70 chars with #shorts + searchable niche tags.',
        };
      } else if (p === 'instagram') {
        const tags = ['#reels', ...kw.slice(0, 3).map((w) => `#${w}`), '#creatorreels'].slice(0, 5);
        results.instagram = {
          platform: 'instagram',
          title: `${baseLine} — Save For Later`,
          hashtags: tags,
          tags: [],
          description: composeDesc(payload.baseDescription, tags),
          rationale: 'Save-focused Reels hook with 4 targeted discovery hashtags.',
        };
      } else if (p === 'facebook') {
        const tags = ['#reels', ...kw.slice(0, 3).map((w) => `#${w}`)].slice(0, 5);
        results.facebook = {
          platform: 'facebook',
          title: `Wait Until You See This: ${baseLine}`.slice(0, 90),
          hashtags: tags,
          tags: [],
          description: composeDesc(payload.baseDescription, tags),
          rationale: 'Scroll-stopping Facebook Reels opener built for shares.',
        };
      } else {
        const tags = [...kw.slice(0, 3).map((w) => `#${w}`), '#learnontiktok', '#creatortok'].slice(0, 5);
        results.tiktok = {
          platform: 'tiktok',
          title: `Stop scrolling — ${baseLine}`.slice(0, 80),
          hashtags: tags,
          tags: [],
          description: composeDesc(payload.baseDescription, tags),
          rationale: 'High-retention TikTok pattern interrupt + niche search tags.',
        };
      }
    }

    return {
      mode: 'gemini',
      keySource: 'user',
      model: state.aiSettings.model,
      trendQuery: kw.join(' ') || 'creator tips',
      trendsCount: 6,
      results,
    };
  },

  createPost: async (payload: {
    mediaAssetId: string;
    baseTitle: string;
    baseDescription: string;
    scheduledAt?: string | null;
    targets: CreatePostTargetInput[];
  }) => {
    await delay(200);
    const postId = `demo-post-${Date.now()}`;
    const media = state.media.get(payload.mediaAssetId) ?? {
      id: payload.mediaAssetId,
      filename: 'uploaded-short.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 14_200_000,
    };
    const nowIso = new Date().toISOString();

    const targets = payload.targets.map((t, idx) => {
      const acc = state.accounts.find((a) => a.id === t.socialAccountId);
      const sched = t.scheduledAt ?? payload.scheduledAt ?? null;
      return {
        id: `demo-tgt-${Date.now()}-${idx}`,
        socialAccountId: t.socialAccountId,
        provider: t.provider,
        accountName: acc?.accountName ?? t.provider,
        title: t.title,
        description: t.description,
        hashtags: t.hashtags,
        tags: t.tags,
        status: (sched ? 'scheduled' : 'queued') as 'scheduled' | 'queued',
        scheduledAt: sched,
        remotePostId: null,
        remoteUrl: null,
        attempts: 0,
        lastError: null,
        updatedAt: nowIso,
      };
    });

    const newPost: PostItem = {
      id: postId,
      baseTitle: payload.baseTitle,
      baseDescription: payload.baseDescription,
      scheduledAt: payload.scheduledAt ?? null,
      createdAt: nowIso,
      media: {
        id: media.id,
        filename: media.filename,
        sizeBytes: media.sizeBytes,
        status: 'uploaded',
      },
      targets,
    };

    state.posts = [newPost, ...state.posts];

    // Simulate live worker publishing for non-scheduled targets
    for (const tgt of targets) {
      if (tgt.status === 'queued') {
        scheduleSimulatedPublish(postId, tgt.id);
      }
    }

    return {
      postId,
      targets: targets.map((t) => ({
        id: t.id,
        provider: t.provider,
        status: t.status,
        scheduledAt: t.scheduledAt,
      })),
    };
  },

  listPosts: async (): Promise<{ posts: PostItem[] }> => {
    await delay(100);
    return { posts: structuredClone(state.posts) };
  },

  retryPostTarget: async (targetId: string) => {
    await delay(120);
    for (const p of state.posts) {
      const t = p.targets.find((item) => item.id === targetId);
      if (t) {
        t.status = 'queued';
        t.lastError = null;
        t.updatedAt = new Date().toISOString();
        scheduleSimulatedPublish(p.id, t.id);
        return { ok: true, id: targetId, status: 'queued' };
      }
    }
    throw new Error('Target not found');
  },

  reschedulePostTarget: async (targetId: string, scheduledAt: string) => {
    await delay(120);
    for (const p of state.posts) {
      const t = p.targets.find((item) => item.id === targetId);
      if (t) {
        t.status = 'scheduled';
        t.scheduledAt = scheduledAt;
        t.updatedAt = new Date().toISOString();
        return { ok: true, id: targetId, status: 'scheduled', scheduledAt };
      }
    }
    throw new Error('Target not found');
  },

  publishPostTargetNow: async (targetId: string) => {
    await delay(120);
    for (const p of state.posts) {
      const t = p.targets.find((item) => item.id === targetId);
      if (t) {
        t.status = 'queued';
        t.scheduledAt = null;
        t.updatedAt = new Date().toISOString();
        scheduleSimulatedPublish(p.id, t.id);
        return { ok: true, id: targetId, status: 'queued' };
      }
    }
    throw new Error('Target not found');
  },

  cancelPostTarget: async (targetId: string) => {
    await delay(120);
    for (const p of state.posts) {
      const t = p.targets.find((item) => item.id === targetId);
      if (t) {
        t.status = 'cancelled';
        t.updatedAt = new Date().toISOString();
        return { ok: true, id: targetId, status: 'cancelled' };
      }
    }
    throw new Error('Target not found');
  },

  getInsights: async (provider?: Platform): Promise<InsightsResponse> => {
    await delay(120);
    const allItems: VideoInsightItem[] = [];
    for (const p of state.posts) {
      for (const t of p.targets) {
        if (t.status !== 'published') continue;
        const m = state.insightsByTarget.get(t.id);
        allItems.push({
          postTargetId: t.id,
          postId: p.id,
          provider: t.provider,
          accountName: t.accountName,
          title: t.title,
          baseDescription: p.baseDescription,
          filename: p.media.filename,
          remotePostId: t.remotePostId,
          remoteUrl: t.remoteUrl,
          publishedAt: t.updatedAt,
          insights: m
            ? {
                ...m,
                engagementRate: calcEng(m),
                fetchError: null,
              }
            : null,
        });
      }
    }

    const platforms: Platform[] = ['youtube', 'instagram', 'facebook', 'tiktok'];
    const buckets = new Map<Platform, PlatformInsightSummary>();
    for (const p of platforms) {
      buckets.set(p, {
        provider: p,
        publishedCount: 0,
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        saves: 0,
        avgEngagementRate: null,
      });
    }

    let totalViews = 0;
    let totalLikes = 0;
    let totalComments = 0;
    let totalShares = 0;
    let totalSaves = 0;

    const byVideoMap = new Map<string, VideoComparisonGroup>();

    for (const item of allItems) {
      const b = buckets.get(item.provider)!;
      b.publishedCount += 1;
      const v = item.insights?.views ?? 0;
      const l = item.insights?.likes ?? 0;
      const c = item.insights?.comments ?? 0;
      const sh = item.insights?.shares ?? 0;
      const sv = item.insights?.saves ?? 0;

      b.views += v;
      b.likes += l;
      b.comments += c;
      b.shares += sh;
      b.saves += sv;

      totalViews += v;
      totalLikes += l;
      totalComments += c;
      totalShares += sh;
      totalSaves += sv;

      let g = byVideoMap.get(item.postId);
      if (!g) {
        g = {
          postId: item.postId,
          filename: item.filename,
          baseDescription: item.baseDescription ?? '',
          publishedAt: item.publishedAt,
          totalViews: 0,
          totalLikes: 0,
          totalComments: 0,
          totalShares: 0,
          totalSaves: 0,
          avgEngagementRate: null,
          winnerProvider: null,
          platforms: {},
        };
        byVideoMap.set(item.postId, g);
      }
      g.platforms[item.provider] = item;
      g.totalViews += v;
      g.totalLikes += l;
      g.totalComments += c;
      g.totalShares += sh;
      g.totalSaves += sv;
    }

    const byPlatform = platforms.map((p) => {
      const b = buckets.get(p)!;
      b.avgEngagementRate = calcEng({
        views: b.views,
        likes: b.likes,
        comments: b.comments,
        shares: b.shares,
        saves: b.saves,
      });
      return b;
    });

    const byVideo = [...byVideoMap.values()].map((g) => {
      g.avgEngagementRate = calcEng({
        views: g.totalViews,
        likes: g.totalLikes,
        comments: g.totalComments,
        shares: g.totalShares,
        saves: g.totalSaves,
      });
      let best: Platform | null = null;
      let bestViews = -1;
      for (const entry of Object.values(g.platforms)) {
        if ((entry?.insights?.views ?? -1) > bestViews) {
          bestViews = entry!.insights!.views!;
          best = entry!.provider;
        }
      }
      g.winnerProvider = bestViews > 0 ? best : null;
      return g;
    });

    return {
      summary: {
        publishedCount: allItems.length,
        totalViews,
        totalLikes,
        totalComments,
        totalShares,
        totalSaves,
        avgEngagementRate: calcEng({
          views: totalViews,
          likes: totalLikes,
          comments: totalComments,
          shares: totalShares,
          saves: totalSaves,
        }),
      },
      byPlatform,
      byVideo,
      items: provider
        ? allItems.filter((i) => i.provider === provider)
        : allItems,
    };
  },

  refreshInsights: async (postTargetId?: string) => {
    await delay(280);
    let refreshedCount = 0;
    const nowIso = new Date().toISOString();

    for (const p of state.posts) {
      for (const t of p.targets) {
        if (t.status !== 'published') continue;
        if (postTargetId && t.id !== postTargetId) continue;
        const current = state.insightsByTarget.get(t.id) ?? {
          views: 1_200,
          likes: 95,
          comments: 11,
          shares: t.provider === 'youtube' ? null : 24,
          saves: t.provider === 'instagram' ? 48 : null,
          reach: t.provider === 'instagram' || t.provider === 'facebook' ? 1_050 : null,
          fetchedAt: nowIso,
        };
        const bump = Math.floor(Math.random() * 450) + 80;
        current.views += bump;
        current.likes += Math.floor(bump * 0.09);
        current.comments += Math.floor(bump * 0.008);
        if (current.shares !== null) current.shares += Math.floor(bump * 0.02);
        current.fetchedAt = nowIso;
        state.insightsByTarget.set(t.id, current);
        refreshedCount += 1;
      }
    }

    return { refreshedCount, failedCount: 0 };
  },

  analyzeInsights: async (postId?: string): Promise<AnalyzeInsightsResponse> => {
    await delay(420);
    return {
      mode: 'gemini',
      keySource: 'user',
      model: state.aiSettings.model,
      postId: postId ?? null,
      analysis: {
        summary:
          'TikTok led with 54,800 views and 13.4% engagement thanks to the pattern-interrupt hook ("Stop boiling potatoes"), while Instagram Reels drove 890 saves — strong evergreen recipe value.',
        whatWorked: [
          'Action-oriented opener ("Stop boiling potatoes") boosted TikTok reach 3.8x over YouTube Shorts.',
          'High save-to-view ratio on Instagram Reels (3.0%) signals strong recipe bookmarking intent.',
          'Preserving the crisp 15-minute promise across all descriptions kept engagement above 8% everywhere.',
        ],
        improvements: [
          'Front-load the payoff keyword ("Crispy Garlic Potatoes") in the first 30 chars on YouTube Shorts for search.',
          'Test a share-driven question in Facebook Reels captions to lift Facebook reach above 6.8k.',
          'Stagger TikTok and YouTube posting by 2 hours so you can reuse the winning hook on the second drop.',
        ],
        nextHookIdeas: [
          'Stop buying crispy fries — this 10-minute garlic butter trick is 10x better',
          '3 mistakes making your roasted potatoes soggy (fix #2 takes 5 seconds)',
          'I tested 3-ingredient garlic potatoes in an air fryer vs skillet — clear winner',
        ],
      },
    };
  },

  getAiSettings: async (): Promise<{ settings: AiSettings }> => {
    await delay(80);
    return { settings: { ...state.aiSettings } };
  },

  updateAiSettings: async (payload: {
    geminiApiKey?: string;
    geminiModel?: string;
  }): Promise<{ settings: AiSettings }> => {
    await delay(150);
    if (payload.geminiApiKey) {
      state.aiSettings.hasPersonalKey = true;
      state.aiSettings.keyMask = `••••••••${payload.geminiApiKey.slice(-4)}`;
      state.aiSettings.effectiveSource = 'user';
    }
    if (payload.geminiModel) {
      state.aiSettings.model = payload.geminiModel;
    }
    state.aiSettings.updatedAt = new Date().toISOString();
    return { settings: { ...state.aiSettings } };
  },

  testAiKey: async (payload?: { geminiModel?: string }) => {
    await delay(250);
    return { ok: true, model: payload?.geminiModel || state.aiSettings.model };
  },

  deleteAiKey: async (): Promise<{ settings: AiSettings }> => {
    await delay(120);
    state.aiSettings.hasPersonalKey = false;
    state.aiSettings.keyMask = null;
    state.aiSettings.effectiveSource = 'offline';
    state.aiSettings.updatedAt = new Date().toISOString();
    return { settings: { ...state.aiSettings } };
  },

  listPresets: async () => {
    await delay(80);
    return { presets: [...state.presets] };
  },

  createPreset: async (payload: {
    name: string;
    footerText: string;
    defaultHashtags: string[];
    defaultPlatforms: Platform[];
  }) => {
    await delay(120);
    const nowIso = new Date().toISOString();
    const preset: CaptionPreset = {
      id: `demo-preset-${Date.now()}`,
      name: payload.name,
      footerText: payload.footerText,
      defaultHashtags: payload.defaultHashtags.map((t) =>
        t.startsWith('#') ? t.toLowerCase() : `#${t.toLowerCase()}`
      ),
      defaultPlatforms: payload.defaultPlatforms,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    state.presets = [preset, ...state.presets];
    return { preset };
  },

  updatePreset: async (
    id: string,
    payload: {
      name: string;
      footerText: string;
      defaultHashtags: string[];
      defaultPlatforms: Platform[];
    }
  ) => {
    await delay(120);
    const existing = state.presets.find((p) => p.id === id);
    const updated: CaptionPreset = {
      id,
      name: payload.name,
      footerText: payload.footerText,
      defaultHashtags: payload.defaultHashtags.map((t) =>
        t.startsWith('#') ? t.toLowerCase() : `#${t.toLowerCase()}`
      ),
      defaultPlatforms: payload.defaultPlatforms,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.presets = state.presets.map((p) => (p.id === id ? updated : p));
    return { preset: updated };
  },

  deletePreset: async (id: string) => {
    await delay(100);
    state.presets = state.presets.filter((p) => p.id !== id);
    return { ok: true };
  },

  listDrafts: async () => {
    await delay(80);
    return { drafts: [...state.drafts] };
  },

  createDraft: async (payload: {
    title: string;
    baseDescription: string;
    mediaAssetId?: string | null;
    selectedPlatforms: Platform[];
    platformDrafts: Partial<Record<Platform, PlatformOptimization>>;
    platformOptions: Record<string, unknown>;
    scheduledAt?: string | null;
  }) => {
    await delay(120);
    const nowIso = new Date().toISOString();
    const media = payload.mediaAssetId ? state.media.get(payload.mediaAssetId) : undefined;
    const draft: PostDraft = {
      id: `demo-draft-${Date.now()}`,
      title: payload.title || 'Untitled Draft',
      baseDescription: payload.baseDescription,
      mediaAsset: media ? { ...media, status: 'uploaded' } : null,
      selectedPlatforms: payload.selectedPlatforms,
      platformDrafts: payload.platformDrafts,
      platformOptions: payload.platformOptions,
      scheduledAt: payload.scheduledAt ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    state.drafts = [draft, ...state.drafts];
    return { draft };
  },

  updateDraft: async (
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
  ) => {
    await delay(120);
    const existing = state.drafts.find((d) => d.id === id);
    const media = payload.mediaAssetId ? state.media.get(payload.mediaAssetId) : undefined;
    const updated: PostDraft = {
      id,
      title: payload.title || 'Untitled Draft',
      baseDescription: payload.baseDescription,
      mediaAsset: media
        ? { ...media, status: 'uploaded' }
        : (existing?.mediaAsset ?? null),
      selectedPlatforms: payload.selectedPlatforms,
      platformDrafts: payload.platformDrafts,
      platformOptions: payload.platformOptions,
      scheduledAt: payload.scheduledAt ?? null,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.drafts = state.drafts.map((d) => (d.id === id ? updated : d));
    return { draft: updated };
  },

  deleteDraft: async (id: string) => {
    await delay(100);
    state.drafts = state.drafts.filter((d) => d.id !== id);
    return { ok: true };
  },

  listTasks: async () => {
    await delay(80);
    return { tasks: [...state.tasks] };
  },

  createTask: async (payload: {
    title: string;
    notes: string;
    platforms: Platform[];
    dueAt: string;
  }) => {
    await delay(120);
    const nowIso = new Date().toISOString();
    const task: ContentTask = {
      id: `demo-task-${Date.now()}`,
      title: payload.title,
      notes: payload.notes,
      platforms: payload.platforms,
      dueAt: payload.dueAt,
      status: 'todo',
      h1NotifiedAt: null,
      h0NotifiedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    state.tasks = [task, ...state.tasks];
    const diffHours = (Date.parse(payload.dueAt) - Date.now()) / 3600_000;
    if (diffHours <= 6) {
      state.notifications = [
        {
          id: `demo-notif-${Date.now()}`,
          taskId: task.id,
          kind: 'h_day',
          title: `H-0 Due Today: ${task.title}`,
          body: 'Due today! Time to film, upload, or publish.',
          readAt: null,
          createdAt: nowIso,
        },
        ...state.notifications,
      ];
    } else if (diffHours <= 30) {
      state.notifications = [
        {
          id: `demo-notif-${Date.now()}`,
          taskId: task.id,
          kind: 'h_minus_1',
          title: `H-1 Reminder: ${task.title}`,
          body: 'Due tomorrow! Prep your clip, hook, and caption.',
          readAt: null,
          createdAt: nowIso,
        },
        ...state.notifications,
      ];
    }
    return { task };
  },

  updateTask: async (
    id: string,
    payload: {
      title: string;
      notes: string;
      platforms: Platform[];
      dueAt: string;
      status?: 'todo' | 'in_progress' | 'done';
    }
  ) => {
    await delay(100);
    const existing = state.tasks.find((t) => t.id === id);
    const updated: ContentTask = {
      id,
      title: payload.title,
      notes: payload.notes,
      platforms: payload.platforms,
      dueAt: payload.dueAt,
      status: payload.status ?? existing?.status ?? 'todo',
      h1NotifiedAt: existing?.h1NotifiedAt ?? null,
      h0NotifiedAt: existing?.h0NotifiedAt ?? null,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.tasks = state.tasks.map((t) => (t.id === id ? updated : t));
    return { task: updated };
  },

  updateTaskStatus: async (
    id: string,
    status: 'todo' | 'in_progress' | 'done'
  ) => {
    await delay(80);
    state.tasks = state.tasks.map((t) =>
      t.id === id ? { ...t, status, updatedAt: new Date().toISOString() } : t
    );
    const task = state.tasks.find((t) => t.id === id)!;
    return { task };
  },

  deleteTask: async (id: string) => {
    await delay(80);
    state.tasks = state.tasks.filter((t) => t.id !== id);
    state.notifications = state.notifications.filter((n) => n.taskId !== id);
    return { ok: true };
  },

  listNotifications: async () => {
    await delay(80);
    const unreadCount = state.notifications.filter((n) => !n.readAt).length;
    return { unreadCount, notifications: [...state.notifications] };
  },

  markNotificationRead: async (id: string) => {
    const nowIso = new Date().toISOString();
    state.notifications = state.notifications.map((n) =>
      n.id === id ? { ...n, readAt: nowIso } : n
    );
    return { ok: true };
  },

  markAllNotificationsRead: async () => {
    const nowIso = new Date().toISOString();
    state.notifications = state.notifications.map((n) => ({
      ...n,
      readAt: n.readAt ?? nowIso,
    }));
    return { ok: true };
  },
};

function scheduleSimulatedPublish(postId: string, targetId: string): void {
  setTimeout(() => {
    const post = state.posts.find((p) => p.id === postId);
    const target = post?.targets.find((t) => t.id === targetId);
    if (!target || target.status !== 'queued') return;
    target.status = 'uploading';
    target.updatedAt = new Date().toISOString();

    setTimeout(() => {
      if (target.status !== 'uploading') return;
      const fakeId = String(Math.floor(Math.random() * 900_000) + 100_000);
      target.status = 'published';
      target.remotePostId = fakeId;
      target.remoteUrl =
        target.provider === 'youtube'
          ? `https://youtube.com/shorts/demo_${fakeId}`
          : target.provider === 'instagram'
            ? `https://www.instagram.com/reel/demo_${fakeId}/`
            : target.provider === 'facebook'
              ? `https://www.facebook.com/reel/demo_${fakeId}`
              : `https://www.tiktok.com/@/video/${fakeId}`;
      target.updatedAt = new Date().toISOString();

      state.insightsByTarget.set(target.id, {
        views: Math.floor(Math.random() * 4_500) + 500,
        likes: Math.floor(Math.random() * 350) + 45,
        comments: Math.floor(Math.random() * 25) + 3,
        shares: target.provider === 'youtube' ? null : Math.floor(Math.random() * 60) + 5,
        saves: target.provider === 'instagram' ? Math.floor(Math.random() * 90) + 10 : null,
        reach:
          target.provider === 'instagram' || target.provider === 'facebook'
            ? Math.floor(Math.random() * 3_500) + 400
            : null,
        fetchedAt: new Date().toISOString(),
      });
    }, 1600);
  }, 1100);
}
