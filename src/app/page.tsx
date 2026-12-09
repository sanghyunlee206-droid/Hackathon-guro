import { Suspense } from "react";
import { connection } from "next/server";
import { WorshipApp } from "@/components/worship/WorshipApp";
import { loadWorshipData } from "@/lib/worship/data";

async function WorshipData() {
  // 빌드 때 DB에 접속하지 않고, 요청이 올 때 읽는다
  await connection();
  const data = await loadWorshipData();
  return <WorshipApp {...data} />;
}

function Loading() {
  return (
    <>
      <div className="h-[68px] bg-[linear-gradient(100deg,var(--color-band)_0%,var(--color-band-2)_100%)]" />
      <p className="px-4 py-10 text-center text-muted">세트리스트를 불러오는 중…</p>
    </>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <WorshipData />
    </Suspense>
  );
}
