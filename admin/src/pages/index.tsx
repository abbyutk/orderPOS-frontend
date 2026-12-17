import { useEffect } from "react";
import { useRouter } from "next/router";
import { getToken } from "@/lib/auth-storage";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace(getToken() ? "/menu" : "/login");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream text-ink-soft">
      Redirecting…
    </div>
  );
}


export async function getServerSideProps() {
  return { props: {} };
}
