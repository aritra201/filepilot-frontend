import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { apiErrorMessage } from '../api/client';
import { useReconnectServer, useServers } from '../hooks/useServers';
import { useUiStore } from '../store/uiStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { HostKeyConfirm, hostKeyErrorDetails } from './HostKeyConfirm';

export function ReconnectModal() {
  const reconnect = useUiStore((s) => s.reconnect);
  const closeReconnect = useUiStore((s) => s.closeReconnect);
  const { data: servers = [] } = useServers();
  const mutation = useReconnectServer();
  const server = servers.find((s) => s.id === reconnect.serverId);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pendingFingerprint, setPendingFingerprint] = useState(null);
  const [hostKeyChanged, setHostKeyChanged] = useState(null);

  useEffect(() => {
    if (server) setUsername(server.last_username || '');
  }, [server]);

  const attemptReconnect = async (trust) => {
    try {
      await mutation.mutateAsync({
        id: reconnect.serverId,
        username,
        password,
        ...(trust
          ? { trustHostKey: true, hostKeyFingerprint: pendingFingerprint }
          : {}),
      });
      toast.success('Reconnected');
      closeReconnect();
      setPassword('');
      setPendingFingerprint(null);
      setHostKeyChanged(null);
    } catch (err) {
      const hostKey = hostKeyErrorDetails(err);
      if (hostKey?.fingerprint) {
        setPendingFingerprint(hostKey.fingerprint);
        setHostKeyChanged(null);
        return;
      }
      if (hostKey?.changed) {
        setHostKeyChanged(hostKey.changed);
        setPendingFingerprint(null);
        return;
      }
      toast.error(apiErrorMessage(err, 'Reconnect failed'));
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    await attemptReconnect(false);
  };

  return (
    <Modal
      open={reconnect.open}
      onClose={closeReconnect}
      title="Session ended — reconnect?"
      footer={
        <>
          <Button variant="secondary" onClick={closeReconnect}>
            Cancel
          </Button>
          <Button type="submit" form="reconnect-form" loading={mutation.isPending}>
            Reconnect
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-on-surface-variant">
        The SSH session for{' '}
        <span className="font-mono text-on-surface">{server?.host || 'this server'}</span> is no
        longer active. Enter username and password to reconnect.
      </p>
      <form id="reconnect-form" className="space-y-4" onSubmit={onSubmit}>
        <Input
          id="reconnect-username"
          label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <Input
          id="reconnect-password"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <HostKeyConfirm
          fingerprint={pendingFingerprint}
          changed={hostKeyChanged}
          loading={mutation.isPending}
          onTrust={() => attemptReconnect(true)}
        />
      </form>
    </Modal>
  );
}
