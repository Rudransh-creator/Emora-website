"use client";

import dynamic from "next/dynamic";

/*
 * The order flow restores a saved order from localStorage and reads ?demo=1,
 * both of which only exist in the browser, so it renders on the client.
 */
const OrderFlow = dynamic(() => import("./OrderFlow"), {
  ssr: false,
  loading: () => (
    <div aria-busy="true" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="h-[70vh] animate-pulse rounded-3xl border border-white/10 bg-white/[0.02]" />
      <div className="order-first h-[420px] animate-pulse rounded-[2rem] border border-white/10 bg-white/[0.02] lg:order-none" />
    </div>
  ),
});

export function OrderFlowLoader() {
  return <OrderFlow />;
}
