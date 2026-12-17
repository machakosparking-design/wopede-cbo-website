import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, User, Share2, Check, Facebook, Twitter, Linkedin, MessageCircle } from 'lucide-react';
import { getAllBlogPosts, getBlogPostBySlug } from '../utils/blogLoader';
import SeoHead from '../components/SeoHead';

export default function BlogPost() {
  const { slug } = useParams();
  const [copied, setCopied] = useState(false);

  const post = useMemo(() => getBlogPostBySlug(slug), [slug]);
  const relatedPosts = useMemo(
    () => getAllBlogPosts().filter((p) => p.slug !== slug).slice(0, 2),
    [slug]
  );

  if (!post) {
    return (
      <div className="pt-32 pb-20 min-h-screen flex items-center justify-center bg-slate-50 dark:bg-gray-900 px-4">
        <div className="text-center space-y-4 max-w-md">
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Story Not Found</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            The blog article you requested could not be found or may have been moved.
          </p>
          <Link
            to="/blog"
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl font-semibold text-white bg-blue-600 hover:bg-blue-700"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Stories</span>
          </Link>
        </div>
      </div>
    );
  }

  const shareUrl = `https://www.wopedecbo.org/blog/${post.slug}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(post.title);
  const absoluteCover = post.coverImage.startsWith('http')
    ? post.coverImage
    : `https://www.wopedecbo.org${post.coverImage.startsWith('/') ? post.coverImage : `/${post.coverImage}`}`;

  const blogPostingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    image: absoluteCover,
    author: {
      '@type': 'Organization',
      name: post.author,
    },
    publisher: {
      '@type': 'Organization',
      name: 'WOPEDE CBO',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.wopedecbo.org/assets/logo.png',
      },
    },
    datePublished: post.date,
    dateModified: post.dateModified || post.date,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': shareUrl,
    },
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="pt-28 pb-20 min-h-screen bg-white dark:bg-gray-900">
      <SeoHead
        title={post.seoTitle || post.title}
        description={post.metaDescription || post.excerpt}
        keywords={post.keywords}
        path={`/blog/${post.slug}`}
        image={post.coverImage}
        type="article"
        exactTitle
        jsonLd={blogPostingJsonLd}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Back Breadcrumb */}
        <div>
          <Link
            to="/blog"
            className="inline-flex items-center space-x-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline py-2"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to WOPEDE Newsroom</span>
          </Link>
        </div>

        {/* Article Header */}
        <header className="space-y-5">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
            {post.category}
          </span>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 dark:text-white leading-tight">
            {post.title}
          </h1>

          <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
            {post.excerpt}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-800">
            <span className="inline-flex items-center space-x-1.5">
              <User className="w-4 h-4 text-blue-500" aria-hidden="true" />
              <span>{post.author}</span>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <Calendar className="w-4 h-4 text-blue-500" aria-hidden="true" />
              <time dateTime={post.date}>{post.date}</time>
            </span>
            <span className="inline-flex items-center space-x-1.5">
              <Clock className="w-4 h-4 text-blue-500" aria-hidden="true" />
              <span>{post.readTime} min read</span>
            </span>
          </div>
        </header>

        {/* Cover Image */}
        <div className="rounded-2xl overflow-hidden shadow-lg border border-gray-100 dark:border-gray-800">
          <img
            src={post.coverImage}
            alt={post.coverImageAlt || post.title}
            width="1200"
            height="675"
            className="w-full max-h-[480px] object-cover"
          />
        </div>

        {/* Markdown Body */}
        <div
          className="article-prose text-gray-800 dark:text-gray-200 text-lg leading-relaxed"
          dangerouslySetInnerHTML={{ __html: post.html }}
        />

        {/* Social Media Linkage & Sharing Bar */}
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
              Share This Story on Social Media
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Help amplify WOPEDE&apos;s impact across your community networks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Facebook"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold bg-[#1877F2] text-white hover:opacity-90"
            >
              <Facebook className="w-4 h-4" aria-hidden="true" />
              <span>Facebook</span>
            </a>

            <a
              href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on X (Twitter)"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold bg-slate-900 text-white hover:opacity-90"
            >
              <Twitter className="w-4 h-4" aria-hidden="true" />
              <span>X</span>
            </a>

            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on LinkedIn"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold bg-[#0A66C2] text-white hover:opacity-90"
            >
              <Linkedin className="w-4 h-4" aria-hidden="true" />
              <span>LinkedIn</span>
            </a>

            <a
              href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold bg-[#25D366] text-white hover:opacity-90"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              aria-label="Copy article link"
              className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600 hover:bg-gray-100"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" /> : <Share2 className="w-4 h-4" aria-hidden="true" />}
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>

        {/* Related Stories */}
        {relatedPosts.length > 0 && (
          <section className="pt-8 border-t border-gray-200 dark:border-gray-800 space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">More Stories from WOPEDE</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relatedPosts.map((rel) => (
                <Link
                  key={rel.slug}
                  to={`/blog/${rel.slug}`}
                  className="group p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-slate-50 dark:bg-gray-800/60 hover:shadow-md transition-all space-y-2"
                >
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">{rel.category}</span>
                  <h3 className="font-bold text-lg text-gray-900 dark:text-white group-hover:text-blue-600 transition-colors">
                    {rel.title}
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">{rel.excerpt}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
