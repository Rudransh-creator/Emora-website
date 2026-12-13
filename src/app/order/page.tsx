import type { Metadata } from "next";
import { OrderHeader } from "@/components/order/OrderHeader";
import { OrderFlowLoader } from "@/components/order/OrderFlowLoader";

export const metadata: Metadata = {
  title: "Order Emora — Pay with PayNow",
  description: "Order the Emora Feelings Board and pay securely with PayNow.",
};

export default function OrderPage() {
  return (
    <>
      <main className="mx-auto w-full max-w-[1400px] px-5 pb-24 pt-32 md:px-10 md:pt-40">
        <OrderHeader />
        <OrderFlowLoader />
      </main>
      <footer className="px-5 py-10 text-center text-sm text-ash">© Emora, where feelings find their voice.</footer>
    </>
  );
}
