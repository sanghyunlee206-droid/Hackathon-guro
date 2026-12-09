import { Suspense } from "react";
import { io } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createUser } from "./actions";

async function UserList() {
  // better-sqlite3는 동기 드라이버라 io() 없이 쓰면 빌드 시점 결과가 정적 셸에 박제된다.
  await io();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { posts: true } } },
  });

  if (users.length === 0) {
    return <p className="text-sm text-zinc-500">아직 사용자가 없습니다. `npm run db:seed`로 샘플을 넣어보세요.</p>;
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {users.map((u) => (
        <li key={u.id} className="flex items-center justify-between py-3">
          <div>
            <p className="font-medium">{u.name ?? "(이름 없음)"}</p>
            <p className="text-sm text-zinc-500">{u.email}</p>
          </div>
          <span className="text-xs text-zinc-500">posts {u._count.posts}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Hackathon Starter</h1>
      <p className="mt-1 text-sm text-zinc-500">Next.js · TypeScript · Tailwind CSS · Prisma (SQLite)</p>

      <form action={createUser} className="mt-10 flex gap-2">
        <input
          name="email"
          type="email"
          required
          placeholder="email"
          className="flex-1 rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
        />
        <input
          name="name"
          placeholder="name"
          className="w-32 rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"
        />
        <button className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90">
          추가
        </button>
      </form>

      <section className="mt-8">
        <Suspense fallback={<p className="text-sm text-zinc-500">불러오는 중…</p>}>
          <UserList />
        </Suspense>
      </section>
    </main>
  );
}
