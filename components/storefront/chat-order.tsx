"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  ChevronRight,
  Loader2,
  Send,
  ShoppingCart,
  Sparkles,
  X,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import type { ChatAction, ChatProduct } from "@/lib/chat/order-assistant";
import { cn, formatIDR, safeImageUrl } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  products?: ChatProduct[];
}

const STARTERS = [
  "Ada camilan apa?",
  "Saya mau cetak",
  "Alamat dan jam buka",
];

export function ChatOrder() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Halo! Mau cari camilan atau layanan percetakan?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const { addItem, ready } = useCart();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading, open]);

  function applyActions(actions: ChatAction[], products: ChatProduct[]) {
    for (const action of actions) {
      const product = products.find((item) => item.id === action.productId);
      if (!product) continue;
      const variant = action.variantId
        ? product.variants.find((item) => item.id === action.variantId)
        : product.variants.find((item) => item.stock > 0) ?? null;
      const stock = variant?.stock ?? product.stock;
      if (stock <= 0) continue;
      addItem({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        kind: product.kind,
        imageUrl: product.imageUrl,
        unit: product.unit,
        basePrice: product.price,
        unitPrice: product.price + (variant?.priceDelta ?? 0),
        quantity: Math.min(
          Math.max(action.quantity, Math.max(1, product.minOrder)),
          stock,
          99
        ),
        variantId: variant?.id ?? null,
        variantName: variant?.name ?? null,
        uploadId: null,
        uploadName: null,
        stock,
      });
    }
  }

  async function send(message?: string) {
    const text = (message ?? input).trim();
    if (!text || loading) return;
    setInput("");
    setMessages((current) => [...current, { role: "user", text }]);
    setLoading(true);

    try {
      const response = await fetch("/api/chat/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = (await response.json()) as {
        text?: string;
        products?: ChatProduct[];
        actions?: ChatAction[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Chat belum bisa dijalankan.");
      const products = Array.isArray(data.products) ? data.products : [];
      setMessages((current) => [
        ...current,
        { role: "assistant", text: data.text ?? "Maaf, saya tidak dapat menjawab saat ini.", products },
      ]);
      if (ready && Array.isArray(data.actions)) {
        applyActions(data.actions, products);
      }
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: error instanceof Error ? error.message : "Terjadi kendala pada chat.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {open && (
        <section
          className="fixed bottom-20 right-3 z-[70] flex h-[min(620px,calc(100dvh-7.5rem))] w-[calc(100vw-1.5rem)] max-w-[390px] flex-col overflow-hidden rounded-[1.35rem] border border-ink-100 bg-white shadow-soft sm:bottom-24 sm:right-6"
          aria-label="Chat pesanan"
        >
          <header className="flex items-center justify-between bg-ink-950 px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold">Asisten Pesanan</p>
                <p className="flex items-center gap-1 text-[0.68rem] text-ink-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Siap membantu
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-300 hover:bg-white/10 hover:text-white"
              aria-label="Tutup chat"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-cream px-3 py-4"
          >
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    message.role === "user"
                      ? "rounded-br-md bg-brand-500 text-white"
                      : "rounded-bl-md border border-ink-100 bg-white text-ink-800"
                  )}
                >
                  <p>{message.text}</p>
                  {message.products && message.products.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {message.products.map((product) => {
                        const image = safeImageUrl(product.imageUrl);
                        const stock = product.stock;
                        return (
                          <Link
                            key={product.id}
                            href={`/katalog/${product.slug}`}
                            className="flex items-center gap-2 rounded-xl border border-ink-100 bg-white p-2 text-ink-900 transition hover:border-brand-200"
                          >
                            {image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={image}
                                alt=""
                                className="h-12 w-12 rounded-lg object-cover"
                              />
                            ) : (
                              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-50 text-brand-500">
                                <ShoppingCart className="h-5 w-5" />
                              </span>
                            )}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-extrabold">{product.name}</span>
                              <span className="mt-0.5 block text-[0.68rem] text-ink-500">
                                {formatIDR(product.price)} / {product.unit}
                              </span>
                              {stock <= 0 && (
                                <span className="mt-0.5 block text-[0.68rem] font-bold text-red-600">Stok habis</span>
                              )}
                            </span>
                            <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-ink-100 bg-white px-3.5 py-2.5 text-xs text-ink-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyusun jawaban
                </div>
              </div>
            )}
          </div>

          {messages.length === 1 && (
            <div className="flex gap-2 overflow-x-auto border-t border-ink-100 bg-white px-3 py-2">
              {STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => send(starter)}
                  className="shrink-0 rounded-full border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700"
                >
                  {starter}
                </button>
              ))}
            </div>
          )}

          <form
            className="flex gap-2 border-t border-ink-100 bg-white p-3"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              className="input min-h-11 flex-1"
              placeholder="Tulis pesanan Anda..."
              maxLength={500}
              aria-label="Pesan chat"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="btn btn-primary h-11 w-11 shrink-0 px-0"
              aria-label="Kirim pesan"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-20 right-4 z-[69] flex h-14 items-center justify-center rounded-full bg-brand-500 px-4 text-white shadow-soft transition active:scale-95 sm:bottom-6 sm:right-6"
          aria-label="Buka asisten pesanan"
        >
          <Sparkles className="h-5 w-5" />
          <span className="ml-2 hidden text-sm font-extrabold sm:inline">
            Asisten pesanan
          </span>
        </button>
      )}
    </>
  );
}
