import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Search, User, ArrowRight, Newspaper } from 'lucide-react';
import { getAllBlogPosts } from '../utils/blogLoader';
import SeoHead from '../components/SeoHead';

export default function Blog() {
  const posts = useMemo(() => getAllBlogPosts(), []);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(posts.map((p) => p.category)));
    return ['All', ...unique];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesCat = selectedCategory === 'All' || post.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [posts, selectedCategory, searchQuery]);

  return (
    <div className="pt-28 pb-20 min-h-screen bg-slate-50 dark:bg-gray-900">
      <SeoHead
        title="News, Impact Stories & Community Blog"
        description="Read field reports, refugee women empowerment stories, vocational program updates, and peacebuilding insights from WOPEDE CBO in Kenya."
        path="/blog"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-semibold text-blue-700 bg-blue-100/80 dark:bg-blue-900/40 dark:text-blue-300">
            <Newspaper className="w-3.5 h-3.5" />
            <span>WOPEDE Newsroom & Stories</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900 dark:text-white">
            Impact Stories & Field Updates
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-base sm:text-lg">
            Discover how vocational training, psychosocial healing, and community partnerships are
            transforming lives across Nairobi and Kitengela.
          </p>
        </div>

        {/* Category Filter & Search */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700">
          <div className="flex items-center space-x-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition-colors shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search blog stories"
              placeholder="Search stories, topics, keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 min-h-[44px] text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Articles Grid */}
        {filteredPosts.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-300 font-medium">
              No stories match your filter. Try clearing your search query.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPosts.map((post) => (
              <article
                key={post.slug}
                className="group bg-white dark:bg-gray-800 rounded-2xl overflow-hidden border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col"
              >
                <Link to={`/blog/${post.slug}`} className="block h-56 overflow-hidden bg-gray-100 dark:bg-gray-700">
                  <img
                    src={post.coverImage}
                    alt={post.coverImageAlt || post.title}
                    width="640"
                    height="360"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </Link>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                      <span className="px-2.5 py-1 rounded-full font-semibold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                        {post.category}
                      </span>
                      <span className="inline-flex items-center space-x-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{post.readTime} min read</span>
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                      <Link to={`/blog/${post.slug}`}>{post.title}</Link>
                    </h2>

                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-3 text-gray-500 dark:text-gray-400">
                      <span className="inline-flex items-center space-x-1">
                        <User className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{post.author}</span>
                      </span>
                      <span className="inline-flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <time dateTime={post.date}>{post.date}</time>
                      </span>
                    </div>

                    <Link
                      to={`/blog/${post.slug}`}
                      aria-label={`Read full article: ${post.title}`}
                      className="inline-flex items-center font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 min-h-[44px] px-1"
                    >
                      <span>Read story</span>
                      <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
