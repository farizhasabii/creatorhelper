import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Link2,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  api,
  ApiError,
  type ConnectionsResponse,
  type MetaPendingPage,
  type OAuthProviderKey,
  type SocialAccount,
} from '../api/client';
import { AppLayout } from '../components/AppLayout';
import { OAuthSetupModal } from '../components/OAuthSetupModal';

const ERROR_MESSAGES: Record<string, string> = {
  access_denied: 'OAuth authorization was cancelled.',
  invalid_state: 'OAuth session expired or invalid. Please try connecting again.',
  missing_code: 'Provider did not return an authorization code.',
  meta_no_pages:
    'No Facebook Pages found on this Meta account. Link your Instagram Business/Creator account to a Facebook Page first.',
  youtube_exchange_failed: 'Failed to finish YouTube OAuth handshake.',
  youtube_token_failed:
    'Google rejected the OAuth token exchange. Re-import your client_secret.json and check the exact Redirect URI in Google Cloud.',
  youtube_api_disabled:
    'YouTube Data API v3 is not enabled in your Google Cloud project (or YouTube permissions were not ticked on the consent screen). Enable YouTube Data API v3 in the same project, then retry.',
  youtube_no_channel:
    'No YouTube channel was found on that Google account. Create a channel on youtube.com first, or pick the Google account that owns your channel.',
  meta_exchange_failed: 'Failed to finish Meta OAuth handshake.',
  tiktok_exchange_failed: 'Failed to finish TikTok OAuth handshake.',
};

export function ConnectionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<ConnectionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyProvider, setBusyProvider] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Meta account picker modal state
  const [metaSelectionId, setMetaSelectionId] = useState<string | null>(null);
  const [metaPages, setMetaPages] = useState<MetaPendingPage[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>('');
  const [connectFacebook, setConnectFacebook] = useState(true);
  const [connectInstagram, setConnectInstagram] = useState(true);
  const [savingMeta, setSavingMeta] = useState(false);
  const [setupProvider, setSetupProvider] = useState<OAuthProviderKey | null>(
    null
  );

  const loadConnections = useCallback(async () => {
    try {
      const res = await api.getConnections();
      setData(res);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to load connections',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConnections();
  }, [loadConnections]);

  useEffect(() => {
    const connected = searchParams.get('connected');
    const errorCode = searchParams.get('error');
    const metaSelect = searchParams.get('meta_select');

    if (connected) {
      setNotice({
        type: 'ok',
        text: `Connected ${connected.toUpperCase()} account successfully.`,
      });
      setSearchParams({}, { replace: true });
      void loadConnections();
    } else if (errorCode) {
      setNotice({
        type: 'error',
        text: ERROR_MESSAGES[errorCode] ?? `Connection failed (${errorCode}).`,
      });
      setSearchParams({}, { replace: true });
    } else if (metaSelect) {
      setSearchParams({}, { replace: true });
      api
        .getMetaPending(metaSelect)
        .then((res) => {
          setMetaSelectionId(res.selectionId);
          setMetaPages(res.pages);
          const first = res.pages[0];
          if (first) {
            setSelectedPageId(first.pageId);
            setConnectInstagram(Boolean(first.instagramAccount));
            setConnectFacebook(true);
          }
        })
        .catch((err) => {
          setNotice({
            type: 'error',
            text:
              err instanceof ApiError
                ? err.message
                : 'Failed to load Meta pages.',
          });
        });
    }
  }, [searchParams, setSearchParams, loadConnections]);

  async function launchOAuthRedirect(provider: OAuthProviderKey) {
    setNotice(null);
    setBusyProvider(provider);
    try {
      const { authUrl } = await api.startOAuth(provider);
      window.location.href = authUrl;
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to start OAuth flow',
      });
      setBusyProvider(null);
    }
  }

  async function handleConnect(provider: OAuthProviderKey) {
    if (!data?.providers[provider]?.configured) {
      setSetupProvider(provider);
      return;
    }
    await launchOAuthRedirect(provider);
  }

  async function handleDisconnect(account: SocialAccount) {
    setNotice(null);
    try {
      await api.disconnectAccount(account.id);
      setNotice({
        type: 'ok',
        text: `Disconnected ${account.accountName}.`,
      });
      await loadConnections();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to disconnect',
      });
    }
  }

  async function handleConfirmMetaSelection() {
    if (!metaSelectionId || !selectedPageId) return;
    setSavingMeta(true);
    setNotice(null);
    try {
      const res = await api.selectMetaAccounts({
        selectionId: metaSelectionId,
        pageId: selectedPageId,
        connectFacebook,
        connectInstagram,
      });
      setData((prev) => (prev ? { ...prev, accounts: res.accounts } : prev));
      setMetaSelectionId(null);
      setMetaPages([]);
      setNotice({
        type: 'ok',
        text: 'Meta accounts linked successfully.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to link Meta accounts',
      });
    } finally {
      setSavingMeta(false);
    }
  }

  const accountsByProvider = (provider: SocialAccount['provider']) =>
    (data?.accounts ?? []).filter((a) => a.provider === provider);

  const selectedMetaPage = metaPages.find((p) => p.pageId === selectedPageId);

  return (
    <AppLayout>
        <div className="page-header">
          <div>
            <h1>Connected Platforms</h1>
            <p className="muted">
              Complete OAuth handshakes to authorize publishing. All tokens are
              encrypted at rest with AES-256-GCM on the backend.
            </p>
          </div>
        </div>

        {notice && (
          <div className={`alert ${notice.type === 'ok' ? 'alert-ok' : 'alert-error'}`}>
            {notice.type === 'ok' ? (
              <CheckCircle2 size={16} />
            ) : (
              <AlertTriangle size={16} />
            )}
            <span>{notice.text}</span>
          </div>
        )}

        {loading ? (
          <div className="card">Loading connections...</div>
        ) : (
          <div className="provider-grid">
            <PlatformCard
              title="YouTube Shorts"
              subtitle="Google OAuth 2.0 (youtube.upload + youtube.readonly)"
              badge={data?.providers.youtube.configured ? 'Ready' : 'Setup keys'}
              badgeTone={data?.providers.youtube.configured ? 'ok' : 'warn'}
              accounts={accountsByProvider('youtube')}
              busy={busyProvider === 'youtube'}
              connectLabel={
                data?.providers.youtube.configured
                  ? 'Connect YouTube'
                  : 'Setup & Connect YouTube'
              }
              onConnect={() => void handleConnect('youtube')}
              onConfigure={() => setSetupProvider('youtube')}
              onDisconnect={(acc) => void handleDisconnect(acc)}
            />

            <PlatformCard
              title="Instagram Reels"
              subtitle="Meta OAuth (Business/Creator account linked to a Facebook Page)"
              badge={data?.providers.meta.configured ? 'Ready' : 'Setup keys'}
              badgeTone={data?.providers.meta.configured ? 'ok' : 'warn'}
              accounts={accountsByProvider('instagram')}
              busy={busyProvider === 'meta'}
              connectLabel={
                data?.providers.meta.configured
                  ? 'Connect via Meta'
                  : 'Setup & Connect Meta'
              }
              onConnect={() => void handleConnect('meta')}
              onConfigure={() => setSetupProvider('meta')}
              onDisconnect={(acc) => void handleDisconnect(acc)}
            />

            <PlatformCard
              title="Facebook Reels"
              subtitle="Meta OAuth (Publishes Reels to your managed Facebook Page)"
              badge={data?.providers.meta.configured ? 'Ready' : 'Setup keys'}
              badgeTone={data?.providers.meta.configured ? 'ok' : 'warn'}
              accounts={accountsByProvider('facebook')}
              busy={busyProvider === 'meta'}
              connectLabel={
                data?.providers.meta.configured
                  ? 'Connect via Meta'
                  : 'Setup & Connect Meta'
              }
              onConnect={() => void handleConnect('meta')}
              onConfigure={() => setSetupProvider('meta')}
              onDisconnect={(acc) => void handleDisconnect(acc)}
            />

            <PlatformCard
              title="TikTok"
              subtitle="TikTok Login Kit + Content Posting API v2 (PKCE OAuth)"
              badge={data?.providers.tiktok.configured ? 'Ready' : 'Setup keys'}
              badgeTone={data?.providers.tiktok.configured ? 'ok' : 'warn'}
              accounts={accountsByProvider('tiktok')}
              busy={busyProvider === 'tiktok'}
              connectLabel={
                data?.providers.tiktok.configured
                  ? 'Connect TikTok'
                  : 'Setup & Connect TikTok'
              }
              onConnect={() => void handleConnect('tiktok')}
              onConfigure={() => setSetupProvider('tiktok')}
              onDisconnect={(acc) => void handleDisconnect(acc)}
            />
          </div>
        )}

      {metaSelectionId && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2>Select Facebook Page & Instagram Account</h2>
            <p className="muted">
              Choose which Meta Page and linked Instagram Business/Creator account to bind.
            </p>

            <div className="page-list">
              {metaPages.map((page) => (
                <label
                  key={page.pageId}
                  className={`page-option ${
                    selectedPageId === page.pageId ? 'page-option-active' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="metaPage"
                    checked={selectedPageId === page.pageId}
                    onChange={() => {
                      setSelectedPageId(page.pageId);
                      setConnectInstagram(Boolean(page.instagramAccount));
                    }}
                  />
                  <div>
                    <div className="page-option-title">{page.pageName}</div>
                    <div className="muted small">
                      {page.instagramAccount
                        ? `Linked Instagram: @${page.instagramAccount.username}`
                        : 'No linked Instagram Business/Creator account'}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            {selectedMetaPage && (
              <div className="checkbox-group">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={connectFacebook}
                    onChange={(e) => setConnectFacebook(e.target.checked)}
                  />
                  <span>Connect Facebook Page ({selectedMetaPage.pageName})</span>
                </label>
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    disabled={!selectedMetaPage.instagramAccount}
                    checked={connectInstagram && Boolean(selectedMetaPage.instagramAccount)}
                    onChange={(e) => setConnectInstagram(e.target.checked)}
                  />
                  <span>
                    {selectedMetaPage.instagramAccount
                      ? `Connect Instagram (@${selectedMetaPage.instagramAccount.username})`
                      : 'Instagram unavailable on this Page'}
                  </span>
                </label>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setMetaSelectionId(null);
                  setMetaPages([]);
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={savingMeta || (!connectFacebook && !connectInstagram)}
                onClick={() => void handleConfirmMetaSelection()}
              >
                {savingMeta ? 'Connecting...' : 'Save Selected Accounts'}
              </button>
            </div>
          </div>
        </div>
      )}
      {setupProvider && data?.providers[setupProvider] && (
        <OAuthSetupModal
          provider={setupProvider}
          status={data.providers[setupProvider]}
          onClose={() => setSetupProvider(null)}
          onSaved={(nextProviders, launchOAuth) => {
            const targetProvider = setupProvider;
            setData((prev) =>
              prev ? { ...prev, providers: nextProviders } : prev
            );
            setSetupProvider(null);
            if (launchOAuth) {
              void launchOAuthRedirect(targetProvider);
            } else {
              setNotice({
                type: 'ok',
                text: `Updated ${targetProvider.toUpperCase()} OAuth app credentials.`,
              });
            }
          }}
        />
      )}
    </AppLayout>
  );
}

interface PlatformCardProps {
  title: string;
  subtitle: string;
  badge: string;
  badgeTone: 'ok' | 'warn' | 'neutral';
  accounts: SocialAccount[];
  busy: boolean;
  disabled?: boolean;
  connectLabel: string;
  onConnect: () => void;
  onConfigure: () => void;
  onDisconnect: (account: SocialAccount) => void;
}

function PlatformCard({
  title,
  subtitle,
  badge,
  badgeTone,
  accounts,
  busy,
  disabled,
  connectLabel,
  onConnect,
  onConfigure,
  onDisconnect,
}: PlatformCardProps) {
  return (
    <section className="card platform-card">
      <div className="card-head">
        <div>
          <h3>{title}</h3>
          <p className="muted small">{subtitle}</p>
        </div>
        <span className={`badge badge-${badgeTone}`}>{badge}</span>
      </div>

      {accounts.length > 0 ? (
        <ul className="account-list">
          {accounts.map((account) => (
            <li key={account.id} className="account-row">
              <div className="account-info">
                <Link2 size={15} />
                <div>
                  <div className="account-name">
                    {account.accountName}{' '}
                    {account.status === 'needs_reauth' && (
                      <span className="badge badge-warn">Needs re-auth</span>
                    )}
                  </div>
                  <div className="muted small">
                    ID: {account.externalAccountId}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-danger-ghost"
                title="Disconnect account"
                onClick={() => onDisconnect(account)}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-slot">Not connected yet</div>
      )}

      <div className="card-foot card-foot-row">
        <button
          type="button"
          className="btn btn-primary"
          disabled={disabled || busy}
          onClick={onConnect}
        >
          <ExternalLink size={15} />
          {busy ? 'Redirecting...' : connectLabel}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          disabled={disabled || busy}
          onClick={onConfigure}
          title="Configure OAuth Client ID & Secret"
        >
          <KeyRound size={15} /> Keys
        </button>
      </div>
    </section>
  );
}
