const stack = [
  { name: "Next.js", detail: "App Router · Turbopack" },
  { name: "TypeScript", detail: "strict" },
  { name: "Tailwind CSS", detail: "v4" },
  { name: "Prisma", detail: "설정만 완료 · DB 미연결" },
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Hackathon Starter</h1>
      <p className="mt-1 text-sm text-zinc-500">
        <code className="font-mono">src/app/page.tsx</code>를 수정해서 시작하세요.
      </p>

      <ul className="mt-10 divide-y divide-zinc-200 dark:divide-zinc-800">
        {stack.map((s) => (
          <li key={s.name} className="flex items-center justify-between py-3">
            <span className="font-medium">{s.name}</span>
            <span className="text-sm text-zinc-500">{s.detail}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
