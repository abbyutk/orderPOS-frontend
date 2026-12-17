import { useEffect } from "react";
import { useRouter } from "next/router";

export default function LegacyRestaurantRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return <p className="p-6 text-sm text-ink-soft">Redirecting… scan a table QR to continue.</p>;
}

export async function getServerSideProps() {
  return { props: {} };
}
