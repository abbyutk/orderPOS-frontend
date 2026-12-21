import "@/styles/globals.css";
import { useEffect } from "react";
import type { AppProps } from "next/app";
import Head from "next/head";
import { RealtimeProvider } from "@/components/RealtimeProvider";
import { Toaster } from "@/components/Toaster";

export default function App({ Component, pageProps }: AppProps) {
  useEffect(() => {
    const onViolation = (e: SecurityPolicyViolationEvent) => {
      console.error("[CSP violation]", {
        directive: e.violatedDirective,
        blockedURI: e.blockedURI,
        documentURI: e.documentURI,
      });
    };
    document.addEventListener("securitypolicyviolation", onViolation);
    return () => {
      document.removeEventListener("securitypolicyviolation", onViolation);
    };
  }, []);

  return (
    <>
      <Head>
        <title>imagineFoodPOS Admin</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="imagineFoodPOS kitchen and QR order portal" />
      </Head>
      <RealtimeProvider>
        <Component {...pageProps} />
        <Toaster />
      </RealtimeProvider>
    </>
  );
}
