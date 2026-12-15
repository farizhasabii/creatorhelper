import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileJson,
  KeyRound,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  api,
  ApiError,
  type OAuthAppStatus,
  type OAuthProviderKey,
} from '../api/client';

const PROVIDER_META: Record<
  OAuthProviderKey,
  {
    title: string;
    portalLabel: string;
    portalUrl: string;
    idLabel: string;
    secretLabel: string;
    idPlaceholder: string;
    steps: string[];
  }
> = {
  youtube: {
    title: 'YouTube Shorts (Google Cloud OAuth)',
    portalLabel: 'Open Google Cloud Credentials',
    portalUrl: 'https://console.cloud.google.com/apis/credentials',
    idLabel: 'Google Client ID',
    secretLabel: 'Google Client Secret',
    idPlaceholder: '123456789-xxxx.apps.googleusercontent.com',
    steps: [
      'Enable "YouTube Data API v3" in Google Cloud Library.',
      'In OAuth consent screen → Audience, add your Google email as a Test user.',
      'Create a Web Application OAuth Client ID and paste the Redirect URI below.',
    ],
  },
  meta: {
    title: 'Instagram Reels & Facebook Reels (Meta App)',
    portalLabel: 'Open Meta App Dashboard',
    portalUrl: 'https://developers.facebook.com/apps/',
    idLabel: 'Meta App ID',
    secretLabel: 'Meta App Secret',
    idPlaceholder: '123456789012345',
    steps: [
      'Create a Meta Business app and add Facebook Login + Instagram Graph API.',
      'Paste the Redirect URI below under Facebook Login → Settings → Valid OAuth Redirect URIs.',
      'Copy App ID and App Secret from App Settings → Basic.',
    ],
  },
  tiktok: {
    title: 'TikTok (TikTok for Developers)',
    portalLabel: 'Open TikTok Developer Portal',
    portalUrl: 'https://developers.tiktok.com/apps',
    idLabel: 'TikTok Client Key',
    secretLabel: 'TikTok Client Secret',
    idPlaceholder: 'aw1234567890abcdef',
    steps: [
      'Create an app and add Login Kit, Content Posting API, and Display API.',
      'Paste the Redirect URI below under Login Kit → Redirect URI.',
      'Copy Client Key and Client Secret into the fields below.',
    ],
  },
};

interface OAuthSetupModalProps {
  provider: OAuthProviderKey;
  status: OAuthAppStatus;
  onClose: () => void;
  onSaved: (
    providers: Record<OAuthProviderKey, OAuthAppStatus>,
    launchOAuth: boolean
  ) => void;
}

export function OAuthSetupModal({
  provider,
  status,
  onClose,
  onSaved,
}: OAuthSetupModalProps) {
  const meta = PROVIDER_META[provider];
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const [clientId, setClientId] = useState(
    status.source === 'user' && status.clientId ? status.clientId : ''
  );
  const [clientSecret, setClientSecret] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [copied, setCopied] = useState(false);
  const [jsonLoaded, setJsonLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleJsonUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setJsonLoaded(false);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        web?: { client_id?: string; client_secret?: string };
        installed?: { client_id?: string; client_secret?: string };
      };
      const block = parsed.web ?? parsed.installed;
      if (!block?.client_id || !block?.client_secret) {
        setError(
          'JSON file is missing client_id or client_secret. Download the OAuth Client JSON from Google Cloud.'
        );
        return;
      }
      setClientId(block.client_id.trim());
      setClientSecret(block.client_secret.trim());
      setJsonLoaded(true);
    } catch {
      setError('Could not read JSON file. Make sure you uploaded the Google client_secret_*.json file.');
    } finally {
      event.target.value = '';
    }
  }

  async function handleCopyRedirect() {
    try {
      await navigator.clipboard.writeText(status.redirectUri);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function saveCredentials(launchOAuth: boolean) {
    setError(null);
    if (!clientId.trim()) {
      setError(`${meta.idLabel} is required.`);
      return;
    }
    if (status.source !== 'user' && !clientSecret.trim()) {
      setError(`${meta.secretLabel} is required.`);
      return;
    }

    setBusy(true);
    try {
      const res = await api.saveOAuthApp(provider, {
        clientId: clientId.trim(),
        clientSecret: clientSecret.trim() || undefined,
      });
      onSaved(res.providers, launchOAuth);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to save OAuth keys'
      );
      setBusy(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await saveCredentials(true);
  }

  async function handleRemove() {
    setError(null);
    setBusy(true);
    try {
      const res = await api.deleteOAuthApp(provider);
      onSaved(res.providers, false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to remove OAuth keys'
      );
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="modal-card modal-wide">
        <div className="ai-review-head">
          <h2>{meta.title}</h2>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <ol className="oauth-steps">
          {meta.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>

        <div className="oauth-portal-row">
          <a
            href={meta.portalUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-ghost"
          >
            <ExternalLink size={14} /> {meta.portalLabel}
          </a>
          {provider === 'youtube' && (
            <>
              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => void handleGoogleJsonUpload(e)}
              />
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => jsonInputRef.current?.click()}
              >
                <FileJson size={14} /> Import Google JSON
              </button>
            </>
          )}
        </div>

        {jsonLoaded && (
          <div className="alert alert-ok" style={{ marginTop: 12 }}>
            <span>
              Loaded Client ID &amp; Secret from Google JSON! Click &ldquo;Save &amp; Connect Now&rdquo; below.
            </span>
          </div>
        )}

        <div className="field" style={{ marginTop: 14 }}>
          <span>Redirect URI (paste this exact URL in the developer portal)</span>
          <div className="copy-row">
            <input
              type="text"
              readOnly
              className="text-input"
              value={status.redirectUri}
            />
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => void handleCopyRedirect()}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginTop: 12 }}>
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="settings-form"
          style={{ marginTop: 14 }}
        >
          <label className="field">
            <span>{meta.idLabel}</span>
            <input
              type="text"
              className="text-input"
              required
              autoComplete="off"
              spellCheck={false}
              placeholder={meta.idPlaceholder}
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            />
          </label>

          <label className="field">
            <span>{meta.secretLabel}</span>
            <div className="input-wrap">
              <KeyRound size={15} />
              <input
                type={showSecret ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                placeholder={
                  status.source === 'user' && status.secretMask
                    ? `Saved (${status.secretMask}) — leave blank to keep`
                    : `Paste ${meta.secretLabel}`
                }
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowSecret((prev) => !prev)}
                title={showSecret ? 'Hide secret' : 'Show secret'}
              >
                {showSecret ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          <div className="settings-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <ExternalLink size={15} />
              {busy ? 'Saving...' : 'Save & Connect Now'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => void saveCredentials(false)}
            >
              Save Only
            </button>
            {status.source === 'user' && (
              <button
                type="button"
                className="btn btn-danger-ghost"
                disabled={busy}
                onClick={() => void handleRemove()}
              >
                <Trash2 size={14} /> Remove Keys
              </button>
            )}
          </div>
        </form>

        <div className="security-note" style={{ marginTop: 14 }}>
          <ShieldCheck size={16} />
          <span>
            Secrets are encrypted with AES-256-GCM in Supabase Postgres and take
            effect immediately without touching Vercel env vars or redeploying.
          </span>
        </div>
      </div>
    </div>
  );
}
