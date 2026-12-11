import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  Eye,
  Heart,
  LayoutGrid,
  Lightbulb,
  List,
  MessageCircle,
  RefreshCw,
  Share2,
  Sparkles,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  api,
  ApiError,
  type AnalyzeInsightsResponse,
  type InsightsResponse,
  type Platform,
} from '../api/client';
import { AppLayout } from '../components/AppLayout';

const PLATFORMS_ORDER: Platform[] = ['youtube', 'instagram', 'facebook', 'tiktok'];

const PLATFORM_LABELS: Record<Platform, string> = {
  youtube: 'YouTube Shorts',
  instagram: 'Instagram Reels',
  facebook: 'Facebook Reels',
  tiktok: 'TikTok',
};

const FILTER_OPTIONS: Array<{ value: Platform | 'all'; label: string }> = [
  { value: 'all', label: 'All Platforms' },
  { value: 'youtube', label: 'YouTube Shorts' },
  { value: 'instagram', label: 'Instagram Reels' },
  { value: 'facebook', label: 'Facebook Reels' },
  { value: 'tiktok', label: 'TikTok' },
];

function formatNumber(val: number | null | undefined): string {
  if (val === null || val === undefined) return '—';
  return val.toLocaleString();
}

function formatRate(val: number | null | undefined): string {
  if (val === null || val === undefined) return '—';
  return `${val.toFixed(2)}%`;
}

export function InsightsPage() {
  const [viewMode, setViewMode] = useState<'compare' | 'table'>('compare');
  const [providerFilter, setProviderFilter] = useState<Platform | 'all'>('all');
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] =
    useState<AnalyzeInsightsResponse | null>(null);
  const [notice, setNotice] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const loadInsights = useCallback(async (filter: Platform | 'all') => {
    try {
      const res = await api.getInsights(filter === 'all' ? undefined : filter);
      setData(res);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to load insights',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInsights(providerFilter);
  }, [providerFilter, loadInsights]);

  async function handleRefreshAll() {
    setRefreshingAll(true);
    setNotice(null);
    try {
      const res = await api.refreshInsights();
      setNotice({
        type: res.failedCount > 0 && res.refreshedCount === 0 ? 'error' : 'ok',
        text: `Refreshed ${res.refreshedCount} video(s)${
          res.failedCount > 0 ? ` (${res.failedCount} could not be fetched)` : ''
        }.`,
      });
      await loadInsights(providerFilter);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to refresh insights',
      });
    } finally {
      setRefreshingAll(false);
    }
  }

  async function handleRefreshOne(postTargetId: string) {
    setRefreshingId(postTargetId);
    setNotice(null);
    try {
      const res = await api.refreshInsights(postTargetId);
      setNotice({
        type: res.failedCount > 0 ? 'error' : 'ok',
        text:
          res.failedCount > 0
            ? 'Could not fetch live stats for this video; check error note below.'
            : 'Updated video insights.',
      });
      await loadInsights(providerFilter);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to refresh video insights',
      });
    } finally {
      setRefreshingId(null);
    }
  }

  async function handleAnalyze(postId?: string) {
    setAnalyzingId(postId ?? 'all');
    setNotice(null);
    try {
      const res = await api.analyzeInsights(postId);
      setAnalysisResult(res);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'AI analysis failed',
      });
    } finally {
      setAnalyzingId(null);
    }
  }

  const totalViews = data?.summary.totalViews ?? 0;

  return (
    <AppLayout>
      <div className="page-header history-header">
        <div>
          <h1>Video Insights</h1>
          <p className="muted">
            Compare the same video side-by-side across YouTube Shorts, Instagram Reels,
            Facebook Reels, and TikTok, plus get AI performance coaching.
          </p>
        </div>
        <div className="history-actions">
          <button
            type="button"
            className="btn btn-ghost"
            disabled={analyzingId !== null || loading}
            onClick={() => void handleAnalyze()}
          >
            <Sparkles size={15} />
            {analyzingId === 'all' ? 'Analyzing...' : 'AI Performance Review'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={refreshingAll || loading}
            onClick={() => void handleRefreshAll()}
          >
            <RefreshCw size={15} className={refreshingAll ? 'spin' : ''} />
            {refreshingAll ? 'Refreshing...' : 'Refresh All Insights'}
          </button>
        </div>
      </div>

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

      {analysisResult && (
        <section className="card ai-review-card">
          <div className="ai-review-head">
            <div className="ai-review-title">
              <Sparkles size={17} />
              <h2>
                {analysisResult.postId
                  ? 'AI Single-Video Comparison Review'
                  : 'AI Overall Channel Review'}
              </h2>
              <span
                className={`badge ${
                  analysisResult.mode === 'gemini' ? 'badge-ok' : 'badge-warn'
                }`}
              >
                {analysisResult.mode === 'gemini'
                  ? `Gemini (${analysisResult.model})`
                  : 'Offline summary'}
              </span>
              {analysisResult.mode === 'offline' && (
                <Link to="/settings" className="small">
                  Add Gemini key
                </Link>
              )}
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setAnalysisResult(null)}
              title="Dismiss analysis"
            >
              <X size={16} />
            </button>
          </div>

          <p className="ai-summary-text">{analysisResult.analysis.summary}</p>

          <div className="ai-columns">
            <div className="ai-col">
              <h3>
                <Trophy size={14} /> What Worked
              </h3>
              <ul>
                {analysisResult.analysis.whatWorked.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="ai-col">
              <h3>
                <TrendingUp size={14} /> Improvements
              </h3>
              <ul>
                {analysisResult.analysis.improvements.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="ai-col">
              <h3>
                <Lightbulb size={14} /> Next 3 Hook Ideas
              </h3>
              <ul>
                {analysisResult.analysis.nextHookIdeas.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {loading ? (
        <div className="card">Loading insights...</div>
      ) : (
        <div className="insights-stack">
          <section className="kpi-grid">
            <div className="card kpi-card">
              <div className="kpi-label">
                <Eye size={15} /> Total Views
              </div>
              <div className="kpi-value">
                {formatNumber(data?.summary.totalViews ?? 0)}
              </div>
              <div className="muted small">
                Across {data?.summary.publishedCount ?? 0} published video(s)
              </div>
            </div>

            <div className="card kpi-card">
              <div className="kpi-label">
                <Heart size={15} /> Total Likes
              </div>
              <div className="kpi-value">
                {formatNumber(data?.summary.totalLikes ?? 0)}
              </div>
              <div className="muted small">All connected platforms</div>
            </div>

            <div className="card kpi-card">
              <div className="kpi-label">
                <MessageCircle size={15} /> Total Comments
              </div>
              <div className="kpi-value">
                {formatNumber(data?.summary.totalComments ?? 0)}
              </div>
              <div className="muted small">Viewer replies</div>
            </div>

            <div className="card kpi-card">
              <div className="kpi-label">
                <Share2 size={15} /> Shares & Saves
              </div>
              <div className="kpi-value">
                {formatNumber(
                  (data?.summary.totalShares ?? 0) + (data?.summary.totalSaves ?? 0)
                )}
              </div>
              <div className="muted small">
                {formatNumber(data?.summary.totalShares ?? 0)} shares ·{' '}
                {formatNumber(data?.summary.totalSaves ?? 0)} saves
              </div>
            </div>

            <div className="card kpi-card">
              <div className="kpi-label">
                <TrendingUp size={15} /> Avg Engagement
              </div>
              <div className="kpi-value">
                {formatRate(data?.summary.avgEngagementRate)}
              </div>
              <div className="muted small">
                (likes + comments + shares + saves) / views
              </div>
            </div>
          </section>

          <section className="platform-insight-grid">
            {(data?.byPlatform ?? []).map((p) => {
              const sharePct =
                totalViews > 0 ? Math.round((p.views / totalViews) * 100) : 0;
              const isSelected = providerFilter === p.provider;
              return (
                <button
                  key={p.provider}
                  type="button"
                  className={`card platform-insight-card ${
                    isSelected ? 'platform-insight-card-active' : ''
                  }`}
                  onClick={() => {
                    setViewMode('table');
                    setProviderFilter(isSelected ? 'all' : p.provider);
                  }}
                >
                  <div className="platform-insight-head">
                    <span className="platform-insight-title">
                      {PLATFORM_LABELS[p.provider]}
                    </span>
                    <span className="badge badge-neutral">
                      {p.publishedCount} video(s)
                    </span>
                  </div>

                  <div className="platform-insight-views">
                    <strong>{formatNumber(p.views)}</strong>{' '}
                    <span className="muted small">views ({sharePct}%)</span>
                  </div>

                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${sharePct}%` }}
                    />
                  </div>

                  <div className="platform-insight-sub">
                    <span>Likes: {formatNumber(p.likes)}</span>
                    <span>Comments: {formatNumber(p.comments)}</span>
                    <span>Eng: {formatRate(p.avgEngagementRate)}</span>
                  </div>
                </button>
              );
            })}
          </section>

          <section className="card">
            <div className="insights-table-head">
              <h2 className="section-title">
                <BarChart3 size={17} /> Published Video Performance
              </h2>

              <div className="tabs">
                <button
                  type="button"
                  className={`tab ${viewMode === 'compare' ? 'tab-active' : ''}`}
                  onClick={() => setViewMode('compare')}
                >
                  <LayoutGrid size={13} /> Side-by-Side
                </button>
                <button
                  type="button"
                  className={`tab ${viewMode === 'table' ? 'tab-active' : ''}`}
                  onClick={() => setViewMode('table')}
                >
                  <List size={13} /> All Platform Rows
                </button>
              </div>
            </div>

            {viewMode === 'compare' ? (
              !data || data.byVideo.length === 0 ? (
                <div className="empty-history">
                  <p className="muted">No published videos yet.</p>
                  <Link to="/compose" className="btn btn-primary">
                    Publish a Short
                  </Link>
                </div>
              ) : (
                <div className="compare-list">
                  {data.byVideo.map((group) => (
                    <article key={group.postId} className="compare-card">
                      <div className="compare-head">
                        <div>
                          <div className="compare-title-row">
                            <h3>{group.filename}</h3>
                            {group.winnerProvider && (
                              <span className="badge badge-ok badge-inline">
                                <Trophy size={12} /> Winner:{' '}
                                {PLATFORM_LABELS[group.winnerProvider]}
                              </span>
                            )}
                          </div>
                          <p className="muted small">
                            Combined: <strong>{formatNumber(group.totalViews)}</strong>{' '}
                            views · {formatNumber(group.totalLikes)} likes · Eng:{' '}
                            {formatRate(group.avgEngagementRate)}
                          </p>
                        </div>

                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={analyzingId !== null}
                          onClick={() => void handleAnalyze(group.postId)}
                        >
                          <Sparkles size={14} />
                          {analyzingId === group.postId
                            ? 'Analyzing...'
                            : 'Analyze Winner'}
                        </button>
                      </div>

                      <div className="compare-platforms">
                        {PLATFORMS_ORDER.map((provider) => {
                          const entry = group.platforms[provider];
                          const isWinner = group.winnerProvider === provider;
                          return (
                            <div
                              key={provider}
                              className={`compare-slot ${
                                isWinner ? 'compare-slot-winner' : ''
                              }`}
                            >
                              <div className="compare-slot-head">
                                <span className="compare-slot-name">
                                  {PLATFORM_LABELS[provider]}
                                </span>
                                {entry && (
                                  <div className="table-actions">
                                    <button
                                      type="button"
                                      className="icon-btn"
                                      disabled={refreshingId === entry.postTargetId}
                                      onClick={() =>
                                        void handleRefreshOne(entry.postTargetId)
                                      }
                                      title="Refresh stats"
                                    >
                                      <RefreshCw
                                        size={13}
                                        className={
                                          refreshingId === entry.postTargetId
                                            ? 'spin'
                                            : ''
                                        }
                                      />
                                    </button>
                                    {entry.remoteUrl && (
                                      <a
                                        href={entry.remoteUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="icon-btn"
                                        title="Open video"
                                      >
                                        <ExternalLink size={13} />
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>

                              {!entry ? (
                                <div className="muted small">Not published here</div>
                              ) : (
                                <>
                                  <div className="compare-slot-title">
                                    {entry.title}
                                  </div>
                                  <div className="compare-metrics">
                                    <span>
                                      Views: <strong>{formatNumber(entry.insights?.views)}</strong>
                                    </span>
                                    <span>Likes: {formatNumber(entry.insights?.likes)}</span>
                                    <span>
                                      Comments: {formatNumber(entry.insights?.comments)}
                                    </span>
                                    <span>
                                      Eng: {formatRate(entry.insights?.engagementRate)}
                                    </span>
                                  </div>
                                  {entry.insights?.fetchError && (
                                    <div className="target-error">
                                      {entry.insights.fetchError}
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : (
              <>
                <div className="tabs history-filter-tabs">
                  {FILTER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`tab ${
                        providerFilter === opt.value ? 'tab-active' : ''
                      }`}
                      onClick={() => setProviderFilter(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {!data || data.items.length === 0 ? (
                  <div className="empty-history">
                    <p className="muted">
                      No published videos found for this filter yet.
                    </p>
                    <Link to="/compose" className="btn btn-primary">
                      Publish a Short
                    </Link>
                  </div>
                ) : (
                  <div className="table-scroll">
                    <table className="insights-table">
                      <thead>
                        <tr>
                          <th>Video & Platform</th>
                          <th>Views</th>
                          <th>Likes</th>
                          <th>Comments</th>
                          <th>Shares</th>
                          <th>Saves</th>
                          <th>Engagement</th>
                          <th>Updated</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.items.map((item) => (
                          <tr key={item.postTargetId}>
                            <td>
                              <div className="video-cell-title">{item.title}</div>
                              <div className="muted small">
                                {PLATFORM_LABELS[item.provider]} · {item.accountName} ·{' '}
                                {new Date(item.publishedAt).toLocaleDateString()}
                              </div>
                              {item.insights?.fetchError && (
                                <div className="target-error">
                                  {item.insights.fetchError}
                                </div>
                              )}
                            </td>
                            <td>{formatNumber(item.insights?.views)}</td>
                            <td>{formatNumber(item.insights?.likes)}</td>
                            <td>{formatNumber(item.insights?.comments)}</td>
                            <td>{formatNumber(item.insights?.shares)}</td>
                            <td>{formatNumber(item.insights?.saves)}</td>
                            <td>{formatRate(item.insights?.engagementRate)}</td>
                            <td className="muted small">
                              {item.insights?.fetchedAt
                                ? new Date(item.insights.fetchedAt).toLocaleTimeString()
                                : 'Not fetched'}
                            </td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="btn btn-ghost"
                                  disabled={refreshingId === item.postTargetId}
                                  onClick={() =>
                                    void handleRefreshOne(item.postTargetId)
                                  }
                                  title="Fetch latest stats from platform"
                                >
                                  <RefreshCw
                                    size={13}
                                    className={
                                      refreshingId === item.postTargetId
                                        ? 'spin'
                                        : ''
                                    }
                                  />
                                </button>
                                {item.remoteUrl && (
                                  <a
                                    href={item.remoteUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn btn-ghost"
                                    title="Open published video"
                                  >
                                    <ExternalLink size={13} />
                                  </a>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </AppLayout>
  );
}
