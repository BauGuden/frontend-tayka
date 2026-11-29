"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  useConnect,
  useConnectedWallet,
  useIsWalletReady,
  useSignMessage,
  useWallets,
} from "@solana/kit-plugin-wallet/react";
import { decimal } from "@/lib/commerce";
import { encodeSignature, solana } from "@/lib/solana";
import {
  demoRate,
  paymentIntent,
  quoteSol,
  signDemoPayment,
} from "@/lib/demo-payment";
import {
  type DemoOrder,
  type DemoPayment,
  type DemoProduct,
  type ProfileId,
} from "@/lib/demo-market";
import { DemoDialog } from "./dialog";
import { productPrice } from "./market";
import { recordDemoOrder } from "./store";
import { SignatureProof } from "./signature";

type Phase = "review" | "gateway" | "authorizing" | "receipt";

export function Checkout({
  product,
  profile,
  amount,
  close,
}: {
  product: DemoProduct;
  profile: ProfileId;
  amount: number;
  close: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("review");
  const [showWallets, setShowWallets] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<DemoOrder>();
  const [busyText, setBusyText] = useState("");
  const pending = useRef(false);
  const requestId = useRef<string>(null);
  const wallets = useWallets(solana);
  const connected = useConnectedWallet(solana);
  const ready = useIsWalletReady(solana);
  const connect = useConnect(solana);
  const sign = useSignMessage(solana);
  const total = decimal(product.price).times(amount).toFixed(2);
  const saving = decimal(product.retail)
    .minus(product.price)
    .times(amount)
    .toFixed(2);
  const sol = quoteSol(total);

  async function pay(method: DemoPayment["method"]) {
    if (pending.current || connect.isRunning) return;
    const address = connected?.account.address;
    if (
      method === "wallet" &&
      (!address || !connected.account.features.includes("solana:signMessage"))
    )
      return;
    pending.current = true;
    setError("");
    setPhase("authorizing");
    setBusyText(
      method === "wallet" ? "Esperando tu firma…" : "Firmando con Solana Kit…",
    );
    try {
      if (!window.isSecureContext)
        throw new Error(
          "Abre la demo en HTTPS o localhost para habilitar la firma de Solana.",
        );
      requestId.current ??= crypto.randomUUID();
      const intent = {
        id: requestId.current,
        product: product.id,
        amount,
        total,
        sol,
      };
      let proof: DemoPayment;
      try {
        if (method === "wallet" && address) {
          const signature = await sign.dispatchAsync(
            paymentIntent(intent, address),
          );
          proof = {
            method,
            wallet: address,
            signature: encodeSignature(signature),
            sol,
          };
        } else {
          proof = await signDemoPayment(intent);
        }
      } catch {
        throw new Error(
          method === "wallet"
            ? "La firma no se completó. Puedes reintentar o usar la wallet de prueba."
            : "Falló la firma de prueba. Vuelve a intentar.",
        );
      }

      setBusyText("Comprobando cupo del lote…");
      const receipt: DemoOrder = {
        ...proof,
        id: intent.id,
        product: product.id,
        amount,
        profile,
        total,
        date: new Date().toISOString(),
      };
      await recordDemoOrder(receipt);
      setOrder(receipt);
      setPhase("receipt");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "No se pudo completar el pago de prueba.",
      );
      setPhase("gateway");
    } finally {
      pending.current = false;
    }
  }

  const isWorking = phase === "authorizing";
  return (
    <DemoDialog
      title="Reserva y pago de prueba"
      close={close}
      blockClose={isWorking || connect.isRunning}
    >
      <span className="showcase-kicker">Demo — no registra una compra</span>
      {phase === "receipt" && order ? (
        <>
          <div className="showcase-success" aria-hidden="true">
            ✓
          </div>
          <h2>Reserva demo confirmada</h2>
          <p role="status">
            {amount} {amount === 1 ? product.unit : product.plural} de{" "}
            {product.title} quedaron reservados en esta simulación.
          </p>
          <div className="showcase-summary">
            <div>
              <span>Pago simulado</span>
              <strong>{productPrice(order.total)}</strong>
            </div>
            <div>
              <span>Equivalente de prueba</span>
              <strong>{order.sol} SOL</strong>
            </div>
            <div>
              <span>Referencia</span>
              <strong>{order.id.slice(0, 8).toUpperCase()}</strong>
            </div>
          </div>
          <details className="showcase-proof">
            <summary>Ver firma del mensaje</summary>
            <SignatureProof payment={order} />
          </details>
          <div className="showcase-dialog-actions">
            <button
              className="showcase-button primary"
              type="button"
              onClick={close}
            >
              Volver a la compra colectiva
            </button>
            <Link
              className="showcase-inline"
              href="/demo/actividad"
              onClick={close}
            >
              Mis pedidos →
            </Link>
          </div>
        </>
      ) : phase === "review" ? (
        <>
          <h2>Revisa tu reserva</h2>
          <p>
            {product.title} · {amount}{" "}
            {amount === 1 ? product.unit : product.plural}
          </p>
          <div className="showcase-summary">
            <div>
              <span>Precio por {product.unit}</span>
              <strong>{productPrice(product.price)}</strong>
            </div>
            <div>
              <span>Ahorro total</span>
              <strong>{productPrice(saving)}</strong>
            </div>
            <div>
              <span>Total de prueba</span>
              <strong>{productPrice(total)}</strong>
            </div>
          </div>
          <button
            className="showcase-button primary full"
            type="button"
            onClick={() => setPhase("gateway")}
          >
            Continuar a Solana <span aria-hidden="true">→</span>
          </button>
        </>
      ) : (
        <>
          <div className="showcase-solana">
            <i aria-hidden="true">
              <b />
              <b />
              <b />
            </i>{" "}
            Solana Devnet
          </div>
          <h2>Pasarela de prueba</h2>
          <div className="showcase-summary">
            <div>
              <span>Total simulado</span>
              <strong>{productPrice(total)}</strong>
            </div>
            <div>
              <span>Equivalente</span>
              <strong>{sol} SOL</strong>
            </div>
            <div>
              <span>Comisión real</span>
              <strong>0 SOL</strong>
            </div>
          </div>
          <p className="showcase-muted">
            Cotización ficticia de 1 SOL = {productPrice(demoRate)}. Solo se
            firma un mensaje y el resultado se guarda en esta demo.
          </p>
          {isWorking ? (
            <div className="showcase-note" role="status">
              {busyText}
            </div>
          ) : (
            <>
              {error && (
                <p className="showcase-note" role="alert">
                  {error}
                </p>
              )}
              <button
                className="showcase-button primary full"
                type="button"
                disabled={connect.isRunning}
                onClick={() => void pay("demo")}
              >
                Simular pago con wallet de prueba
              </button>
              <button
                className="showcase-button subtle full"
                type="button"
                aria-expanded={showWallets}
                onClick={() => setShowWallets(!showWallets)}
              >
                Usar mi wallet Devnet
              </button>
              {showWallets && (
                <div className="showcase-wallets">
                  {!ready ? (
                    <p role="status">Buscando wallets…</p>
                  ) : connected ? (
                    <>
                      <p>
                        Conectada · {connected.account.address.slice(0, 6)}…
                        {connected.account.address.slice(-4)}
                      </p>
                      <button
                        type="button"
                        className="showcase-button subtle full"
                        disabled={
                          !connected.account.features.includes(
                            "solana:signMessage",
                          )
                        }
                        onClick={() => void pay("wallet")}
                      >
                        Firmar mensaje con mi wallet
                      </button>
                      {!connected.account.features.includes(
                        "solana:signMessage",
                      ) && <p>Esta cuenta no admite firma de mensajes.</p>}
                    </>
                  ) : wallets.length ? (
                    wallets.map((wallet) => (
                      <button
                        type="button"
                        className="showcase-button subtle full"
                        key={wallet.name}
                        disabled={connect.isRunning}
                        onClick={() => connect.dispatch(wallet)}
                      >
                        Conectar {wallet.name}
                      </button>
                    ))
                  ) : (
                    <p role="status">
                      No se encontró una wallet compatible. La wallet de prueba
                      funciona sin extensión.
                    </p>
                  )}
                  {Boolean(connect.error) && (
                    <p role="alert">
                      No se pudo conectar la wallet. Revisa si admite Devnet.
                    </p>
                  )}
                </div>
              )}
              <button
                className="quiet"
                type="button"
                disabled={connect.isRunning}
                onClick={() => setPhase("review")}
              >
                Volver al resumen
              </button>
            </>
          )}
        </>
      )}
    </DemoDialog>
  );
}
