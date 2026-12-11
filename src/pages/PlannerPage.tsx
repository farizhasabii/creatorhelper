import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  api,
  ApiError,
  type ContentTask,
  type Platform,
} from '../api/client';
import { AppLayout } from '../components/AppLayout';

const ALL_PLATFORMS: Array<{ id: Platform; label: string }> = [
  { id: 'youtube', label: 'YouTube' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
];

type TaskFilter = 'active' | 'urgent' | 'done' | 'all';

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function defaultTomorrowInput(): string {
  return toLocalDateTimeInput(new Date(Date.now() + 24 * 3600_000));
}

function getUrgencyTag(task: ContentTask): {
  label: string;
  tone: 'err' | 'warn' | 'accent' | 'ok' | 'neutral';
  urgent: boolean;
} {
  if (task.status === 'done') {
    return { label: 'Done', tone: 'ok', urgent: false };
  }
  const diffHours = (Date.parse(task.dueAt) - Date.now()) / 3600_000;
  if (diffHours < 0) {
    return { label: 'Overdue (H-0)', tone: 'err', urgent: true };
  }
  if (diffHours <= 6) {
    return { label: 'H-0 Due Today', tone: 'warn', urgent: true };
  }
  if (diffHours <= 30) {
    return { label: 'H-1 Tomorrow', tone: 'accent', urgent: true };
  }
  return { label: 'Upcoming', tone: 'neutral', urgent: false };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export function PlannerPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<ContentTask[]>([]);
  const [filter, setFilter] = useState<TaskFilter>('active');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [dueInput, setDueInput] = useState(defaultTomorrowInput);
  const [platforms, setPlatforms] = useState<Platform[]>([
    'youtube',
    'instagram',
    'facebook',
    'tiktok',
  ]);

  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [enablingPush, setEnablingPush] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const loadTasks = useCallback(async () => {
    try {
      const res = await api.listTasks();
      setTasks(res.tasks);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to load content plan',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  function togglePlatform(p: Platform) {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }

  async function handleEnableNotifications() {
    if (typeof Notification === 'undefined') {
      setNotice({
        type: 'error',
        text: 'Notifications are not supported in this browser.',
      });
      return;
    }

    setEnablingPush(true);
    setNotice(null);
    try {
      const permission = await Notification.requestPermission();
      setNotifPermission(permission);
      if (permission !== 'granted') {
        setNotice({
          type: 'error',
          text: 'Notification permission was blocked. Allow notifications in browser/phone settings.',
        });
        return;
      }

      if ('serviceWorker' in navigator && 'PushManager' in window) {
        const reg = await navigator.serviceWorker.register('/sw.js');
        const vapid = await api.getVapidKey();
        if (vapid.configured && vapid.publicKey) {
          const existing = await reg.pushManager.getSubscription();
          const sub =
            existing ??
            (await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(vapid.publicKey),
            }));
          const json = sub.toJSON();
          if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
            await api.subscribePush({
              endpoint: json.endpoint,
              keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
            });
          }
        }
      }

      setNotice({
        type: 'ok',
        text: 'Phone & browser notifications enabled! You will be alerted at H-1 (tomorrow) and H-0 (due day).',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Could not enable push notifications',
      });
    } finally {
      setEnablingPush(false);
    }
  }

  async function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    const parsedDue = new Date(dueInput);
    if (!Number.isFinite(parsedDue.getTime())) {
      setNotice({ type: 'error', text: 'Pick a valid target date and time.' });
      return;
    }

    setSaving(true);
    try {
      await api.createTask({
        title: title.trim(),
        notes: notes.trim(),
        platforms,
        dueAt: parsedDue.toISOString(),
      });
      setTitle('');
      setNotes('');
      setDueInput(defaultTomorrowInput());
      setNotice({
        type: 'ok',
        text: 'Content task scheduled! H-1 and H-0 reminders are active.',
      });
      await loadTasks();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to create task',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleDone(task: ContentTask) {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    try {
      const res = await api.updateTaskStatus(task.id, nextStatus);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? res.task : t)));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to update task',
      });
    }
  }

  async function handleStatusChange(
    task: ContentTask,
    status: ContentTask['status']
  ) {
    try {
      const res = await api.updateTaskStatus(task.id, status);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? res.task : t)));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to update status',
      });
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to delete task',
      });
    }
  }

  const urgentCount = tasks.filter((t) => getUrgencyTag(t).urgent).length;

  const visibleTasks = tasks.filter((t) => {
    if (filter === 'active') return t.status !== 'done';
    if (filter === 'urgent') return getUrgencyTag(t).urgent;
    if (filter === 'done') return t.status === 'done';
    return true;
  });

  return (
    <AppLayout>
      <div className="page-header history-header">
        <div>
          <h1>Must-Do Content Schedule</h1>
          <p className="muted">
            Plan videos you must film and post. Automatic alerts fire at{' '}
            <strong>H-1</strong> (1 day before) and <strong>H-0</strong> (day of).
          </p>
        </div>

        <div className="history-actions">
          {notifPermission !== 'granted' ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={enablingPush || notifPermission === 'unsupported'}
              onClick={() => void handleEnableNotifications()}
            >
              <BellRing size={15} />
              {enablingPush ? 'Enabling...' : 'Enable H-1 / H-0 Alerts'}
            </button>
          ) : (
            <span className="badge badge-ok badge-inline">
              <Bell size={13} /> Phone Alerts Active
            </span>
          )}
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

      <div className="planner-grid">
        <section className="card">
          <h2 className="section-title" style={{ marginBottom: 14 }}>
            Add Must-Do Content
          </h2>
          <form onSubmit={(e) => void handleCreateTask(e)} className="settings-form">
            <label className="field">
              <span>Content Idea / Must-Do Title</span>
              <input
                type="text"
                className="text-input"
                required
                maxLength={140}
                placeholder="e.g. Film 3-ingredient garlic butter toast"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Target Due Date & Time</span>
              <input
                type="datetime-local"
                className="text-input"
                required
                value={dueInput}
                onChange={(e) => setDueInput(e.target.value)}
              />
            </label>

            <div className="field">
              <span>Target Platforms</span>
              <div className="checkbox-inline">
                {ALL_PLATFORMS.map((p) => (
                  <label key={p.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={platforms.includes(p.id)}
                      onChange={() => togglePlatform(p.id)}
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <label className="field">
              <span>Hook / Script Notes</span>
              <textarea
                className="textarea"
                rows={3}
                placeholder="Opening hook, props needed, CTA..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Plus size={15} />
              {saving ? 'Scheduling...' : 'Add to Content Schedule'}
            </button>
          </form>
        </section>

        <section className="card">
          <div className="insights-table-head">
            <h2 className="section-title">
              <CalendarClock size={17} /> Upcoming Content
            </h2>
            <div className="tabs">
              <button
                type="button"
                className={`tab ${filter === 'active' ? 'tab-active' : ''}`}
                onClick={() => setFilter('active')}
              >
                Active
              </button>
              <button
                type="button"
                className={`tab ${filter === 'urgent' ? 'tab-active' : ''}`}
                onClick={() => setFilter('urgent')}
              >
                H-1 / H-0 {urgentCount > 0 ? `(${urgentCount})` : ''}
              </button>
              <button
                type="button"
                className={`tab ${filter === 'done' ? 'tab-active' : ''}`}
                onClick={() => setFilter('done')}
              >
                Done
              </button>
              <button
                type="button"
                className={`tab ${filter === 'all' ? 'tab-active' : ''}`}
                onClick={() => setFilter('all')}
              >
                All
              </button>
            </div>
          </div>

          {loading ? (
            <div className="muted">Loading schedule...</div>
          ) : visibleTasks.length === 0 ? (
            <div className="empty-slot">
              No content tasks here yet. Add your next video idea on the left.
            </div>
          ) : (
            <div className="task-list">
              {visibleTasks.map((task) => {
                const urgency = getUrgencyTag(task);
                return (
                  <article
                    key={task.id}
                    className={`task-card ${
                      task.status === 'done' ? 'task-card-done' : ''
                    }`}
                  >
                    <div className="task-top">
                      <button
                        type="button"
                        className="icon-btn task-check"
                        onClick={() => void handleToggleDone(task)}
                        title={task.status === 'done' ? 'Mark To Do' : 'Mark Done'}
                      >
                        {task.status === 'done' ? (
                          <CheckCircle2 size={20} color="#4ade80" />
                        ) : (
                          <Circle size={20} />
                        )}
                      </button>

                      <div className="task-body">
                        <div className="task-title-row">
                          <span className="task-title">{task.title}</span>
                          <span className={`badge badge-${urgency.tone}`}>
                            {urgency.label}
                          </span>
                        </div>

                        <div className="muted small task-meta">
                          <Clock size={12} />{' '}
                          {new Date(task.dueAt).toLocaleString()}
                          {task.platforms.length > 0 &&
                            ` · ${task.platforms.join(', ')}`}
                        </div>

                        {task.notes && (
                          <p className="task-notes">{task.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="task-actions">
                      <select
                        className="select select-compact"
                        value={task.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            task,
                            e.target.value as ContentTask['status']
                          )
                        }
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">Filming / Editing</option>
                        <option value="done">Done</option>
                      </select>

                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() =>
                          navigate('/compose', {
                            state: {
                              prefillDescription: task.notes
                                ? `${task.title}\n\n${task.notes}`
                                : task.title,
                              prefillPlatforms:
                                task.platforms.length > 0
                                  ? task.platforms
                                  : undefined,
                            },
                          })
                        }
                      >
                        Compose <ArrowRight size={13} />
                      </button>

                      <button
                        type="button"
                        className="btn btn-danger-ghost"
                        title="Delete task"
                        onClick={() => void handleDelete(task.id)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
