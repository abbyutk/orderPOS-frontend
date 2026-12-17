import { useEffect } from "react";
import { useRouter } from "next/router";

export default function LegacyMenuRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return <p className="p-6 text-sm text-ink-soft">Redirecting… use table QR scan.</p>;
}

export async function getServerSideProps() {
  return { props: {} };
}
