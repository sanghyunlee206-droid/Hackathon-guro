"use server";

import { refresh } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function createUser(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim() || null;
  if (!email) return;

  await prisma.user.upsert({
    where: { email },
    update: { name },
    create: { email, name },
  });

  refresh();
}
