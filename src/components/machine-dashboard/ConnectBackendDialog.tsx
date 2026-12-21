import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, PlugZap, X } from "lucide-react";

import {
  checkBackend,
  clearApiOrigin,
  normalizeBackendOrigin,
  saveApiOrigin,
  storedApiOrigin,
} from "@/lib/machine-api";

interface ConnectBackendDialogProps {
  open: boolean;
  currentOrigin: string;
  onClose: () => void;
  onConnected: (origin: string) => void;
  onDisconnected: () => void;
}

export function ConnectBackendDialog({
  open,
  currentOrigin,
  onClose,
  onConnected,
  onDisconnected,
}: ConnectBackendDialogProps) {
  const [address, setAddress] = useState(currentOrigin);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setAddress(currentOrigin || storedApiOrigin());
      setError("");
    }
  }, [open, currentOrigin]);

  if (!open) return null;

  async function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const origin = normalizeBackendOrigin(address);
      await checkBackend(origin);
      saveApiOrigin(origin);
      onConnected(origin);
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not connect to that service.");
    } finally {
      setBusy(false);
    }
  }

  function disconnect() {
    clearApiOrigin();
    setAddress("");
    onDisconnected();
    onClose();
  }

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="connect-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="connect-title"
      >
        <div className="dialog-heading">
          <div className="dialog-icon">
            <PlugZap size={19} />
          </div>
          <button
            type="button"
            className="dialog-close"
            aria-label="Close connection settings"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <p className="eyebrow">DATA CONNECTION</p>
        <h2 id="connect-title">Connect FastAPI service</h2>
        <p className="dialog-copy">
          Link the existing sensor and prediction API. Readings stay blank until the service returns
          real data.
        </p>
        <form onSubmit={(event) => void connect(event)}>
          <label htmlFor="backend-address">Backend address</label>
          <input
            id="backend-address"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="https://api.example.com"
            autoComplete="url"
            required
          />
          <p className="field-help">
            Use the HTTPS service origin; localhost is also allowed for development. The dashboard
            checks its <code>/api/health</code> endpoint.
          </p>
          {error && (
            <p className="dialog-error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            {currentOrigin && (
              <button className="text-button" type="button" onClick={disconnect}>
                Disconnect
              </button>
            )}
            <button className="connect-submit" type="submit" disabled={busy}>
              {busy ? <span className="button-spinner" /> : <CheckCircle2 size={16} />}
              {busy ? "Checking service…" : "Test and connect"}
            </button>
          </div>
        </form>
        <div className="dialog-note">
          <strong>Cross-origin access</strong>
          <span>
            If the service is hosted separately, add this dashboard's exact web address to its{" "}
            <code>FRONTEND_ORIGINS</code> allowlist.
          </span>
        </div>
        <p className="field-help">
          The deployed HTTPS API is prefilled. You can replace it with another service address at any time.
        </p>
      </section>
    </div>
  );
}
