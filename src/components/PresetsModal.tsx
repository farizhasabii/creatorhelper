import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  api,
  ApiError,
  type CaptionPreset,
  type Platform,
} from '../api/client';

const PLATFORMS: Array<{ id: Platform; label: string }> = [
  { id: 'youtube', label: 'YouTube' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
];

interface PresetsModalProps {
  presets: CaptionPreset[];
  onClose: () => void;
  onChange: (next: CaptionPreset[]) => void;
  onApply: (preset: CaptionPreset) => void;
}

export function PresetsModal({
  presets,
  onClose,
  onChange,
  onApply,
}: PresetsModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [footerText, setFooterText] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setFooterText('');
    setHashtagsText('');
    setPlatforms([]);
    setError(null);
  }

  function startEdit(preset: CaptionPreset) {
    setEditingId(preset.id);
    setName(preset.name);
    setFooterText(preset.footerText);
    setHashtagsText(preset.defaultHashtags.join(' '));
    setPlatforms(preset.defaultPlatforms);
    setError(null);
  }

  function togglePlatform(p: Platform) {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    const parsedHashtags = hashtagsText
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      if (editingId) {
        const res = await api.updatePreset(editingId, {
          name,
          footerText,
          defaultHashtags: parsedHashtags,
          defaultPlatforms: platforms,
        });
        onChange(presets.map((p) => (p.id === editingId ? res.preset : p)));
      } else {
        const res = await api.createPreset({
          name,
          footerText,
          defaultHashtags: parsedHashtags,
          defaultPlatforms: platforms,
        });
        onChange([res.preset, ...presets]);
      }
      resetForm();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save preset');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      await api.deletePreset(id);
      onChange(presets.filter((p) => p.id !== id));
      if (editingId === id) resetForm();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete preset');
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-wide">
        <div className="ai-review-head">
          <h2>Caption & CTA Presets</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="muted small">
          Save reusable links, subscribe footers, and niche hashtag packs to apply
          in one click.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={(e) => void handleSave(e)} className="preset-form">
          <label className="field">
            <span>Preset Name</span>
            <input
              type="text"
              className="text-input"
              required
              maxLength={80}
              placeholder="e.g. Tech Reviews CTA"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Footer / CTA Text (appended to description)</span>
            <textarea
              className="textarea"
              rows={3}
              placeholder="Links & gear: https://example.com&#10;Follow for daily tips!"
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Default Hashtags (space or comma separated)</span>
            <input
              type="text"
              className="text-input"
              placeholder="#tech #gadgets #desksetup"
              value={hashtagsText}
              onChange={(e) => setHashtagsText(e.target.value)}
            />
          </label>

          <div className="field">
            <span>Default Platforms (optional)</span>
            <div className="checkbox-inline">
              {PLATFORMS.map((p) => (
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

          <div className="settings-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Plus size={15} />
              {saving
                ? 'Saving...'
                : editingId
                  ? 'Update Preset'
                  : 'Create Preset'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-ghost" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        <div className="preset-list">
          {presets.length === 0 ? (
            <div className="empty-slot">No saved presets yet.</div>
          ) : (
            presets.map((preset) => (
              <div key={preset.id} className="preset-item">
                <div className="preset-item-main">
                  <div className="account-name">{preset.name}</div>
                  {preset.footerText && (
                    <div className="muted small preset-snippet">
                      {preset.footerText}
                    </div>
                  )}
                  {preset.defaultHashtags.length > 0 && (
                    <div className="muted small">
                      {preset.defaultHashtags.join(' ')}
                    </div>
                  )}
                </div>
                <div className="table-actions">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      onApply(preset);
                      onClose();
                    }}
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Edit preset"
                    onClick={() => startEdit(preset)}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Delete preset"
                    onClick={() => void handleDelete(preset.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
