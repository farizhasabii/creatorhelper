import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Play,
  PlusCircle,
  RefreshCw,
} from 'lucide-react';
import {
  api,
  ApiError,
  type Platform,
  type PostItem,
  type PostTargetItem,
} from '../api/client';
import { AppLayout } from '../components/AppLayout';

const PLATFORM_NAMES: Record<Platform, string> = {
  youtube: 'YouTube Shorts',
  instagram: 'Instagram Reels',
  facebook: 'Facebook Reels',
  tiktok: 'TikTok',
};

type StatusFilter = 'all' | 'scheduled' | 'published' | 'failed';

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function toLocalDateTimeInput(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function isTargetPollingNeeded(target: PostTargetItem): boolean {
  if (
    target.status === 'queued' ||
    target.status === 'uploading' ||
    target.status === 'processing'
  ) {
    return true;
  }
  if (target.status === 'scheduled' && target.scheduledAt) {
    return Date.parse(target.scheduledAt) <= Date.now() + 60_000;
  }
  return false;
}

export function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [busyTargetId, setBusyTargetId] = useState<string | null>(null);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [scheduleInput, setScheduleInput] = useState('');
  const [notice, setNotice] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const loadPosts = useCallback(async () => {
    try {
      const res = await api.listPosts();
      setPosts(res.posts);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to load publish history',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    if (searchParams.get('scheduled')) {
      setFilter('scheduled');
      setNotice({
        type: 'ok',
        text: 'Video scheduled across selected platforms. You can reschedule, publish now, or cancel anytime before it runs.',
      });
      setSearchParams({}, { replace: true });
    } else if (searchParams.get('created')) {
      setNotice({
        type: 'ok',
        text: 'Publish jobs queued. Status updates automatically every 3 seconds.',
      });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const shouldPoll = posts.some((p) =>
    p.targets.some((t) => isTargetPollingNeeded(t))
  );

  useEffect(() => {
    if (!shouldPoll) return;
    const timer = setInterval(() => {
      void loadPosts();
    }, 3000);
    return () => clearInterval(timer);
  }, [shouldPoll, loadPosts]);

  async function handleRetry(targetId: string) {
    setBusyTargetId(targetId);
    setNotice(null);
    try {
      await api.retryPostTarget(targetId);
      setNotice({ type: 'ok', text: 'Target re-queued for publishing.' });
      await loadPosts();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Retry failed',
      });
    } finally {
      setBusyTargetId(null);
    }
  }

  async function handlePublishNow(targetId: string) {
    setBusyTargetId(targetId);
    setNotice(null);
    try {
      await api.publishPostTargetNow(targetId);
      setNotice({ type: 'ok', text: 'Promoted scheduled video to publish now.' });
      await loadPosts();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Publish now failed',
      });
    } finally {
      setBusyTargetId(null);
    }
  }

  async function handleCancel(targetId: string) {
    setBusyTargetId(targetId);
    setNotice(null);
    try {
      await api.cancelPostTarget(targetId);
      setNotice({ type: 'ok', text: 'Scheduled publish cancelled.' });
      await loadPosts();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Cancel failed',
      });
    } finally {
      setBusyTargetId(null);
    }
  }

  async function handleSaveReschedule(targetId: string) {
    const parsed = new Date(scheduleInput);
    if (!Number.isFinite(parsed.getTime()) || parsed.getTime() <= Date.now() + 30_000) {
      setNotice({
        type: 'error',
        text: 'New schedule time must be at least 1 minute in the future.',
      });
      return;
    }
    setBusyTargetId(targetId);
    setNotice(null);
    try {
      await api.reschedulePostTarget(targetId, parsed.toISOString());
      setEditingScheduleId(null);
      setNotice({
        type: 'ok',
        text: `Rescheduled for ${parsed.toLocaleString()}.`,
      });
      await loadPosts();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Reschedule failed',
      });
    } finally {
      setBusyTargetId(null);
    }
  }

  const scheduledCount = posts.reduce(
    (sum, p) => sum + p.targets.filter((t) => t.status === 'scheduled').length,
    0
  );

  const visiblePosts = posts
    .map((p) => ({
      ...p,
      targets:
        filter === 'all'
          ? p.targets
          : p.targets.filter((t) => t.status === filter),
    }))
    .filter((p) => p.targets.length > 0);

  return (
    <AppLayout>
      <div className="page-header history-header">
        <div>
          <h1>Publish Queue & Schedule</h1>
          <p className="muted">
            Track scheduled drops, live publishing progress, and retries across all platforms.
          </p>
        </div>
        <div className="history-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void loadPosts()}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <Link to="/compose" className="btn btn-primary">
            <PlusCircle size={15} /> New / Schedule Post
          </Link>
        </div>
      </div>

      <div className="tabs history-filter-tabs">
        <button
          type="button"
          className={`tab ${filter === 'all' ? 'tab-active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All
        </button>
        <button
          type="button"
          className={`tab ${filter === 'scheduled' ? 'tab-active' : ''}`}
          onClick={() => setFilter('scheduled')}
        >
          Scheduled {scheduledCount > 0 ? `(${scheduledCount})` : ''}
        </button>
        <button
          type="button"
          className={`tab ${filter === 'published' ? 'tab-active' : ''}`}
          onClick={() => setFilter('published')}
        >
          Published
        </button>
        <button
          type="button"
          className={`tab ${filter === 'failed' ? 'tab-active' : ''}`}
          onClick={() => setFilter('failed')}
        >
          Failed
        </button>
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

      {loading ? (
        <div className="card">Loading publish history...</div>
      ) : visiblePosts.length === 0 ? (
        <div className="card empty-history">
          <p className="muted">
            {filter === 'scheduled'
              ? 'No scheduled posts waiting right now.'
              : 'No posts match this filter yet.'}
          </p>
          <Link to="/compose" className="btn btn-primary">
            Upload & Schedule a Video
          </Link>
        </div>
      ) : (
        <div className="history-list">
          {visiblePosts.map((post) => (
            <article key={post.id} className="card post-card">
              <div className="post-head">
                <div>
                  <h2 className="post-filename">{post.media.filename}</h2>
                  <p className="muted small">
                    {formatBytes(post.media.sizeBytes)} · Created{' '}
                    {new Date(post.createdAt).toLocaleString()} ·{' '}
                    {post.media.status === 'deleted'
                      ? 'Temp video cleaned up'
                      : 'Video stored'}
                  </p>
                </div>
              </div>

              {post.baseDescription && (
                <p className="post-desc">{post.baseDescription}</p>
              )}

              <div className="target-list">
                {post.targets.map((target) => {
                  const isBusy = busyTargetId === target.id;
                  const isEditing = editingScheduleId === target.id;

                  return (
                    <div key={target.id} className="target-row">
                      <div className="target-main">
                        <div className="target-title-line">
                          <span className="target-provider">
                            {PLATFORM_NAMES[target.provider]}
                          </span>
                          <span className="muted small">({target.accountName})</span>
                          <StatusBadge
                            status={target.status}
                            scheduledAt={target.scheduledAt}
                          />
                        </div>
                        <div className="small">{target.title}</div>
                        {target.status === 'scheduled' && target.scheduledAt && (
                          <div className="muted small">
                            Scheduled for {new Date(target.scheduledAt).toLocaleString()}
                          </div>
                        )}
                        {target.lastError && (
                          <div className="target-error">{target.lastError}</div>
                        )}

                        {isEditing && (
                          <div className="inline-reschedule">
                            <input
                              type="datetime-local"
                              className="text-input"
                              min={toLocalDateTimeInput(
                                new Date(Date.now() + 2 * 60_000)
                              )}
                              value={scheduleInput}
                              onChange={(e) => setScheduleInput(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn btn-primary"
                              disabled={isBusy}
                              onClick={() => void handleSaveReschedule(target.id)}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => setEditingScheduleId(null)}
                            >
                              Close
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="target-actions">
                        {target.status === 'scheduled' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              disabled={isBusy}
                              onClick={() => void handlePublishNow(target.id)}
                              title="Publish immediately instead of waiting"
                            >
                              <Play size={13} /> Publish Now
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              disabled={isBusy}
                              onClick={() => {
                                setEditingScheduleId(target.id);
                                setScheduleInput(
                                  toLocalDateTimeInput(
                                    target.scheduledAt ??
                                      new Date(Date.now() + 60 * 60_000)
                                  )
                                );
                              }}
                            >
                              <CalendarClock size={13} /> Reschedule
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-ghost"
                              disabled={isBusy}
                              onClick={() => void handleCancel(target.id)}
                              title="Cancel scheduled publish"
                            >
                              <Ban size={14} /> Cancel
                            </button>
                          </>
                        )}

                        {target.status === 'published' && target.remoteUrl && (
                          <a
                            href={target.remoteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-ghost"
                          >
                            <ExternalLink size={14} /> View
                          </a>
                        )}

                        {target.status === 'failed' &&
                          post.media.status === 'uploaded' && (
                            <button
                              type="button"
                              className="btn btn-ghost"
                              disabled={isBusy}
                              onClick={() => void handleRetry(target.id)}
                            >
                              <RefreshCw size={14} />
                              {isBusy ? 'Retrying...' : 'Retry'}
                            </button>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

function StatusBadge({
  status,
  scheduledAt,
}: {
  status: PostTargetItem['status'];
  scheduledAt: string | null;
}) {
  if (status === 'published') {
    return (
      <span className="badge badge-ok badge-inline">
        <CheckCircle2 size={12} /> Published
      </span>
    );
  }
  if (status === 'scheduled') {
    return (
      <span
        className="badge badge-accent badge-inline"
        title={scheduledAt ? new Date(scheduledAt).toLocaleString() : undefined}
      >
        <CalendarClock size={12} /> Scheduled
      </span>
    );
  }
  if (status === 'cancelled') {
    return (
      <span className="badge badge-neutral badge-inline">
        <Ban size={12} /> Cancelled
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="badge badge-err badge-inline">
        <AlertTriangle size={12} /> Failed
      </span>
    );
  }
  if (status === 'uploading' || status === 'processing') {
    return (
      <span className="badge badge-warn badge-inline">
        <Loader2 size={12} className="spin" /> {status}
      </span>
    );
  }
  return (
    <span className="badge badge-neutral badge-inline">
      <Clock size={12} /> Queued
    </span>
  );
}
