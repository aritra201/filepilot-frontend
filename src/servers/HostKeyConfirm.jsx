import { Button } from '../ui/Button';

/**
 * First-connection SSH host key confirmation (P1 #9). The backend refuses
 * to send the password until the user confirms the fingerprint shown here;
 * confirming re-submits with trustHostKey + the exact fingerprint.
 */
export function HostKeyConfirm({ fingerprint, changed, loading, onTrust }) {
  if (changed) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
        <p className="font-semibold">SSH host key has changed.</p>
        <p className="mt-1">
          This server presented a different host key than the one previously
          trusted. The connection was refused and your password was not sent.
          If the server was legitimately rebuilt, remove it and add it again
          to trust the new key.
        </p>
        {changed.presented && (
          <p className="mt-2 break-all font-mono">Presented: {changed.presented}</p>
        )}
      </div>
    );
  }

  if (!fingerprint) return null;

  return (
    <div className="rounded-xl border border-border bg-surface-low p-3 text-xs text-on-surface-variant">
      <p className="font-semibold text-on-surface">Verify the SSH host key</p>
      <p className="mt-1">
        First connection to this server. Confirm this fingerprint matches the
        server (for example via <span className="font-mono">ssh-keygen -lf</span> on
        the server) before trusting it. Your password has not been sent yet.
      </p>
      <p className="mt-2 break-all font-mono text-on-surface">{fingerprint}</p>
      <Button
        type="button"
        size="sm"
        className="mt-3"
        loading={loading}
        onClick={onTrust}
      >
        Trust this host key and connect
      </Button>
    </div>
  );
}

/** Extract host-key trust details from an API error, if present. */
export function hostKeyErrorDetails(err) {
  const data = err?.response?.data;
  if (data?.code === 'HOST_KEY_CONFIRMATION_REQUIRED') {
    return { fingerprint: data.hostKeyFingerprint || null, changed: null };
  }
  if (data?.code === 'HOST_KEY_CHANGED') {
    return {
      fingerprint: null,
      changed: {
        expected: data.expectedHostKeyFingerprint || null,
        presented: data.presentedHostKeyFingerprint || null,
      },
    };
  }
  return null;
}
