import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Werkbank } from "@/components/werkbank/Werkbank";
import { allLessonSlugs, course, getLessonBySlug } from "@/lib/spec/load";

export function generateStaticParams() {
  return allLessonSlugs().map((slug) => ({ slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const found = getLessonBySlug(slug);
  return { title: found ? `${found.spec.id} ${found.spec.title} · Mathe 1` : "Mathe 1" };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = getLessonBySlug(slug);
  if (!found) notFound();
  return <Werkbank spec={found.spec} chapter={found.chapter} course={course} />;
}
