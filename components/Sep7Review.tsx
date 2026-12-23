"use client";

import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Card, CardTitle } from "./ui/Card";
import type { Sep7Request } from "../lib/dapp/sep7";

export interface Sep7ReviewProps {
  request: Sep7Request;
  /** Parser warnings (unverified origin, missing network_passphrase, unknown params). */
  warnings?: string[];
  /** Current wallet network passphrase to compare against `tx` requests. */
  expectedNetworkPassphrase?: string;
  /** Currently connected account (optional) for display context. */
  connectedAccount?: string | null;
  /**
   * Maintainer-controlled gate. Defaults to false so signing and callback
   * submission are unreachable until maintainers explicitly enable them.
   */
  signingEnabled?: boolean;
  onCancel?: () => void;
  onApproveSign?: () => void;
}

/**
 * Read-only review surface for parsed SEP-7 (`web+stellar:tx` / `:pay`) links.
 * Never signs, submits, or calls `callback` when `signingEnabled` is false.
 */
export function Sep7Review({
  request,
  warnings = [],
  expectedNetworkPassphrase,
  connectedAccount,
  signingEnabled = false,
  onCancel,
  onApproveSign,
}: Sep7ReviewProps) {
  const networkMismatch =
    request.kind === "tx" &&
    expectedNetworkPassphrase !== undefined &&
    request.networkPassphrase !== expectedNetworkPassphrase;

  const missingPassphrase =
    request.kind === "tx" && request.networkPassphrase === undefined;

  const blocked =
    request.kind === "pay" || networkMismatch || missingPassphrase || !signingEnabled;

  const originStatus = request.originDomain
    ? request.hasUnverifiedSignature
      ? "Unverified (signature not checked)"
      : "Unverified (no signature)"
    : "Absent";

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <CardTitle>
          {request.kind === "tx"
            ? "SEP-7 Transaction Request Review"
            : "SEP-7 Payment Request Review"}
        </CardTitle>
        <Badge tone={signingEnabled && !blocked ? "blush" : "neutral"}>
          {signingEnabled ? "Review required" : "Read-only preview"}
        </Badge>
      </div>

      <div className="mt-3 rounded-xl border border-danger/30 bg-danger/5 p-3 text-xs text-ink">
        <p className="font-medium">Origin verification: {originStatus}</p>
        {request.originDomain ? (
          <p className="mt-1 text-dim">
            Claimed domain: <span className="font-mono">{request.originDomain}</span>. Do
            not treat this as a verified identity.
          </p>
        ) : (
          <p className="mt-1 text-dim">No origin domain was included in this link.</p>
        )}
      </div>

      {missingPassphrase && (
        <div className="mt-3 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
          Missing <code>network_passphrase</code>. SEP-7 defaults to the public network,
          so Nyx blocks signing this link on testnet.
        </div>
      )}

      {networkMismatch && !missingPassphrase && (
        <div className="mt-3 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
          Network passphrase mismatch: this request does not match the active wallet
          network and cannot proceed.
        </div>
      )}

      {warnings.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-danger">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      )}

      <dl className="mt-4 space-y-2 text-sm">
        {request.msg && (
          <div className="flex justify-between gap-3">
            <dt className="text-dim">Message</dt>
            <dd className="text-right text-ink">{request.msg}</dd>
          </div>
        )}
        {connectedAccount && (
          <div className="flex justify-between gap-3">
            <dt className="text-dim">Connected account</dt>
            <dd className="truncate font-mono text-xs text-ink">{connectedAccount}</dd>
          </div>
        )}
        {request.callbackUrl && (
          <div className="flex justify-between gap-3">
            <dt className="text-dim">Callback URL (not called)</dt>
            <dd className="truncate font-mono text-xs text-ink">{request.callbackUrl}</dd>
          </div>
        )}

        {request.kind === "tx" ? (
          <>
            <div className="flex justify-between gap-3">
              <dt className="text-dim">Network passphrase</dt>
              <dd className="text-right text-ink">
                {request.networkPassphrase ?? "Absent (SEP-7 default public)"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-dim">XDR payload</dt>
              <dd className="font-mono text-xs text-ink">
                {request.xdr.slice(0, 24)}… ({request.xdr.length} chars)
              </dd>
            </div>
          </>
        ) : (
          <>
            <div className="flex justify-between gap-3">
              <dt className="text-dim">Destination</dt>
              <dd className="truncate font-mono text-xs text-ink">
                {request.destination}
              </dd>
            </div>
            {request.amount && (
              <div className="flex justify-between gap-3">
                <dt className="text-dim">Amount</dt>
                <dd className="text-ink">
                  {request.amount} {request.assetCode ?? "XLM"}
                </dd>
              </div>
            )}
            {request.assetIssuer && (
              <div className="flex justify-between gap-3">
                <dt className="text-dim">Issuer</dt>
                <dd className="truncate font-mono text-xs text-ink">
                  {request.assetIssuer}
                </dd>
              </div>
            )}
            {request.memo && (
              <div className="flex justify-between gap-3">
                <dt className="text-dim">Memo</dt>
                <dd className="text-ink">
                  {request.memo} {request.memoType ? `(${request.memoType})` : ""}
                </dd>
              </div>
            )}
          </>
        )}
      </dl>

      {!signingEnabled && (
        <p className="mt-4 text-xs text-dim">
          Signing and callback delivery are disabled by default behind a maintainer flag.
        </p>
      )}

      {request.kind === "pay" && (
        <p className="mt-2 text-xs text-dim">
          SEP-7 payment requests require transaction building and are review-only here.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button onClick={onApproveSign} disabled={blocked || !onApproveSign}>
          {signingEnabled ? "Review & sign" : "Signing disabled"}
        </Button>
      </div>
    </Card>
  );
}
