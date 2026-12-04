import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { getPublicArticleBySlug, getPublicBusinessSettings } from "@/lib/db/public-queries";
import { BRAND_DEFAULTS } from "@/lib/config/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublicArticleBySlug(slug);
  if (!article) return { title: "Article Not Found" };
  return {
    title: article.seoTitle || article.title,
    description: article.seoDescription || article.excerpt,
    alternates: { canonical: `/journal/${slug}` },
  };
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, settings] = await Promise.all([
    getPublicArticleBySlug(slug),
    getPublicBusinessSettings(),
  ]);

  if (!article) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    author: { "@type": "Person", name: article.authorName },
    publisher: { "@type": "Organization", name: settings.salonName, url: BRAND_DEFAULTS.siteUrl },
    datePublished: article.publishedAt ?? undefined,
  };

  const paragraphs = article.content.split(/\n\n+/).filter(Boolean);

  return (
    <article className="pt-28 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="editorial-narrow space-y-10">
        <Link
          href="/journal"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#A5A1A0] hover:text-[#F1EDE5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Journal</span>
        </Link>

        <header className="space-y-5">
          <div className="flex flex-wrap items-center gap-4 text-xs uppercase tracking-[0.16em] text-[#C6A574]">
            <span>{article.categoryName}</span>
            <span className="text-[#726E6D]">/</span>
            <span className="inline-flex items-center gap-1.5 text-[#A5A1A0]">
              <Clock className="h-3.5 w-3.5" />
              {article.readingTimeMinutes} min read
            </span>
          </div>
          <h1 className="display-section text-[#F1EDE5]">{article.title}</h1>
          <p className="text-lg text-[#A5A1A0] leading-relaxed">{article.excerpt}</p>
          <p className="text-xs uppercase tracking-[0.16em] text-[#726E6D]">
            Written by {article.authorName}
            {article.publishedAt
              ? ` · ${new Date(article.publishedAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}`
              : ""}
          </p>
        </header>

        {article.coverImageUrl && (
          <div className="relative aspect-[16/9] border border-white/12 bg-[#141418] overflow-hidden">
            <Image
              src={article.coverImageUrl}
              alt={article.title}
              fill
              sizes="(max-width: 920px) 100vw, 920px"
              className="object-cover"
              priority
            />
          </div>
        )}

        <div className="space-y-6 text-base text-[#D5CFC6] leading-[1.85]">
          {paragraphs.map((block, idx) => {
            if (block.startsWith("### ")) {
              return (
                <h2 key={idx} className="font-display text-3xl text-[#F1EDE5] pt-4">
                  {block.replace(/^###\s+/, "")}
                </h2>
              );
            }
            return (
              <p key={idx} className="whitespace-pre-line">
                {block.replace(/\*\*/g, "")}
              </p>
            );
          })}
        </div>

        <div className="pt-10 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#A5A1A0]">
            Ready for a tailored consultation at {settings.salonName}?
          </p>
          <Link
            href="/booking"
            className="bg-[#C87940] hover:bg-[#D88A50] text-[#0A0A0C] px-6 py-3 text-xs uppercase tracking-[0.16em] font-semibold rounded-[2px]"
          >
            Book Your Visit
          </Link>
        </div>
      </div>
    </article>
  );
}
