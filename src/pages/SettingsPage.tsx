import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  KeyRound,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { api, ApiError, type AiSettings } from '../api/client';
import { AppLayout } from '../components/AppLayout';

export function SettingsPage() {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [modelSelect, setModelSelect] = useState('gemini-3.5-flash-lite');
  const [customModel, setCustomModel] = useState('');

  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const res = await api.getAiSettings();
      setSettings(res.settings);
      if (res.settings.recommendedModels.includes(res.settings.model)) {
        setModelSelect(res.settings.model);
        setCustomModel('');
      } else {
        setModelSelect('custom');
        setCustomModel(res.settings.model);
      }
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to load AI settings',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const effectiveModel =
    modelSelect === 'custom' ? customModel.trim() : modelSelect;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setNotice(null);

    if (!effectiveModel) {
      setNotice({ type: 'error', text: 'Enter a valid Gemini model name.' });
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateAiSettings({
        geminiApiKey: apiKeyInput.trim() || undefined,
        geminiModel: effectiveModel,
      });
      setSettings(res.settings);
      setApiKeyInput('');
      setShowKey(false);
      setNotice({
        type: 'ok',
        text: apiKeyInput.trim()
          ? 'Gemini API key encrypted and saved.'
          : `Saved Gemini model (${res.settings.model}).`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to save AI settings',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setNotice(null);
    setTesting(true);
    try {
      const res = await api.testAiKey({
        geminiApiKey: apiKeyInput.trim() || undefined,
        geminiModel: effectiveModel || undefined,
      });
      setNotice({
        type: 'ok',
        text: `Gemini API key verified successfully with ${res.model}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Key test failed',
      });
    } finally {
      setTesting(false);
    }
  }

  async function handleRemoveKey() {
    setNotice(null);
    setRemoving(true);
    try {
      const res = await api.deleteAiKey();
      setSettings(res.settings);
      setApiKeyInput('');
      setNotice({
        type: 'ok',
        text: res.settings.hasServerFallbackKey
          ? 'Removed personal Gemini key. Falling back to server key.'
          : 'Removed personal Gemini key. Optimizer will run in offline preview mode.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to remove key',
      });
    } finally {
      setRemoving(false);
    }
  }

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1>AI & Gemini Settings</h1>
          <p className="muted">
            Bring your own Gemini API key to power multi-platform title and hashtag optimization.
          </p>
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

      {loading ? (
        <div className="card">Loading settings...</div>
      ) : (
        <div className="settings-layout">
          <section className="card settings-card">
            <div className="card-head">
              <div>
                <h2 className="section-title">Gemini API Key (BYOK)</h2>
                <p className="muted small">
                  Get a free or paid API key from{' '}
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Google AI Studio <ExternalLink size={12} />
                  </a>
                  .
                </p>
              </div>
              {settings?.effectiveSource === 'user' ? (
                <span className="badge badge-ok">
                  Personal key ({settings.keyMask})
                </span>
              ) : settings?.effectiveSource === 'server' ? (
                <span className="badge badge-ok">Server fallback key</span>
              ) : (
                <span className="badge badge-warn">Offline preview mode</span>
              )}
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="settings-form">
              <label className="field">
                <span>Gemini API Key</span>
                <div className="input-wrap">
                  <KeyRound size={15} />
                  <input
                    type={showKey ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder={
                      settings?.hasPersonalKey
                        ? `Saved (${settings.keyMask}) — enter new key to replace`
                        : 'AIzaSy...'
                    }
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setShowKey((prev) => !prev)}
                    title={showKey ? 'Hide key' : 'Show key'}
                  >
                    {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>

              <label className="field">
                <span>Gemini Model</span>
                <select
                  className="select"
                  value={modelSelect}
                  onChange={(e) => setModelSelect(e.target.value)}
                >
                  {(settings?.recommendedModels ?? ['gemini-3.5-flash-lite']).map(
                    (m) => (
                      <option key={m} value={m}>
                        {m}
                        {m === 'gemini-3.5-flash-lite' ? ' (Recommended)' : ''}
                      </option>
                    )
                  )}
                  <option value="custom">Custom model name...</option>
                </select>
              </label>

              {modelSelect === 'custom' && (
                <label className="field">
                  <span>Custom Model ID</span>
                  <input
                    type="text"
                    className="text-input"
                    placeholder="e.g. gemini-3.5-flash"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value)}
                  />
                </label>
              )}

              <div className="settings-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  <Save size={15} />
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>

                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={
                    testing || (!apiKeyInput.trim() && !settings?.hasPersonalKey)
                  }
                  onClick={() => void handleTest()}
                >
                  <FlaskConical size={15} />
                  {testing ? 'Testing...' : 'Test Key'}
                </button>

                {settings?.hasPersonalKey && (
                  <button
                    type="button"
                    className="btn btn-danger-ghost"
                    disabled={removing}
                    onClick={() => void handleRemoveKey()}
                  >
                    <Trash2 size={15} />
                    {removing ? 'Removing...' : 'Remove Key'}
                  </button>
                )}
              </div>
            </form>

            <div className="security-note">
              <ShieldCheck size={16} />
              <span>
                Your API key is encrypted at rest with AES-256-GCM on the backend
                and is never sent back to the browser after saving. Priority:
                Personal Key &rarr; Server <code>.env</code> Key &rarr; Offline
                Preview.
              </span>
            </div>
          </section>
        </div>
      )}
    </AppLayout>
  );
}
