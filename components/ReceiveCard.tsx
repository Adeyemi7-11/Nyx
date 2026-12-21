"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";

import { Card, CardTitle } from "./ui/Card";
import { Button } from "./ui/Button";
import { ExternalLink } from "./ui/ExternalLink";
import { useLocale } from "./LocaleProvider";
import { useWallet } from "./WalletProvider";
import { AddressFingerprint } from "./AddressFingerprint";
import { useConnectivity } from "./ConnectivityProvider";
import { stellarConfig, explorerAccountUrl } from "../lib/stellar/config";
import { BRAND_ROSE, SURFACE_WHITE } from "../lib/theme";
import { friendlyErrorMessage } from "../lib/errors";
import { deriveAccountLifecycle } from "../lib/stellar/lifecycle";
import { ESTIMATED_BASE_RESERVE_STROOPS } from "../lib/stellar/reserves";

/**
 * Receive screen: public key, copy button, and a QR code in the brand rose
 * on white. Only Stellar-network assets should ever be sent to this address.
 */
export function ReceiveCard() {
  const { t, dir, formatAmount } = useLocale();
  const { publicKey, accountLabel, notFunded, balances, reserve, refresh, status } =
    useWallet();
  const { snapshot } = useConnectivity();
  const [copied, setCopied] = useState(false);
  // Merged-while-viewing detection for this view (see lifecycle.ts).
  const [wasFunded, setWasFunded] = useState(false);

  useEffect(() => {
    if (!notFunded && (reserve !== null || balances.length > 0)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- recording observed funded state for merged detection
      setWasFunded(true);
    }
  }, [notFunded, reserve, balances.length]);

  if (!publicKey) return null; // pre-unlock render; the gate routes locked sessions away

  const lifecycle = deriveAccountLifecycle({
    notFunded,
    accountKnown: reserve !== null || balances.length > 0,
    previouslyFunded: wasFunded,
    balances,
    reserve,
    baseReserveStroops:
      reserve?.breakdown?.baseReserveStroops ?? ESTIMATED_BASE_RESERVE_STROOPS,
    baseReserveEstimated: reserve ? reserve.estimated : true,
    networkName: stellarConfig.name,
    friendbotAvailable: Boolean(stellarConfig.friendbotUrl),
  });
  const showLifecycle =
    lifecycle.state === "unfunded" || lifecycle.state === "merged-closed";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(publicKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error(friendlyErrorMessage(e));
    }
  };

  const arrow = dir === "rtl" ? "←" : "→";

  return (
    <Card className="mx-auto max-w-md text-center">
      <CardTitle>{t("receive.title", { network: stellarConfig.name })}</CardTitle>
      {showLifecycle && (
        <div
          className="mb-4 rounded-xl border border-blush-200 bg-blush-50 dark:border-blush-800 dark:bg-blush-900 px-4 py-3 text-start"
          role={lifecycle.state === "merged-closed" ? "alert" : "status"}
        >
          <p className="text-sm font-medium text-ink dark:text-ink-dark">{lifecycle.headline}</p>
          <p className="mt-1 text-sm text-dim dark:text-dim-dark">{lifecycle.description}</p>
          <p className="mt-1 text-sm text-dim dark:text-dim-dark">{lifecycle.action}</p>
          {lifecycle.minimumStartingBalance && (
            <p className="mt-2 text-xs text-dim dark:text-dim-dark">
              {t("receive.minStartingBalance", {
                minimum: formatAmount(lifecycle.minimumStartingBalance),
                baseReserve: formatAmount(lifecycle.baseReserve ?? "0.5"),
                estimatedSuffix: lifecycle.estimatedReserve
                  ? t("receive.estimatedSuffix")
                  : "",
              })}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-4">
            <button
              type="button"
              disabled={status === "loading"}
              onClick={() => void refresh()}
              className="text-sm font-medium text-blush-500 hover:text-blush-600 disabled:opacity-50"
            >
              {t("receive.refresh")}
            </button>
            {stellarConfig.friendbotUrl && lifecycle.state === "unfunded" && (
              <Link
                href="/"
                className="text-sm font-medium text-blush-500 hover:text-blush-600"
              >
                {t("receive.fundWithFriendbot")}
              </Link>
            )}
          </div>
        </div>
      )}
      <div className="mx-auto w-fit rounded-xl border border-blush-200 bg-white p-4">
        <QRCodeSVG
          value={publicKey}
          size={180}
          bgColor={SURFACE_WHITE}
          fgColor={BRAND_ROSE}
          level="M"
        />
      </div>
      {accountLabel && (
        <p className="mb-1 text-sm font-semibold text-ink dark:text-ink-dark">{accountLabel}</p>
      )}
            <AddressFingerprint address={publicKey} className="mt-4 text-left" />
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <Button variant="secondary" onClick={() => void copy()}>
          {copied ? t("receive.copied") : t("receive.copyAddress")}
        </Button>
        <ExternalLink
          href={explorerAccountUrl(publicKey)}
          className="flex items-center text-sm font-medium text-blush-500 hover:text-blush-600"
        >
          {t("receive.viewAccount")} {arrow}
        </ExternalLink>
      </div>
      {snapshot.state === "offline" && (
        <p
          role="status"
          aria-live="polite"
          className="mt-4 rounded-xl border border-blush-200 px-4 py-3 text-xs text-dim"
        >
          You are offline. Your address and QR code still work, and you can share them now
          — the funds will show once you are back online.
        </p>
      )}
      <p className="mt-5 rounded-xl bg-blush-100 px-4 py-3 text-xs text-ink">
        {t("receive.stellarOnlyWarning")}
      </p>
    </Card>
  );
}
