// Keep in sync with REPOS in pages/readme/[slug].js
const repos = [
    'AwardWinningSlider',
    'clipper-file-server',
    'portfolio_website',
    'Image-Background-Remover',
];

// Crawlers for AI search and assistants. Allowed explicitly so the portfolio
// can be cited in ChatGPT, Claude, Perplexity, Gemini and Copilot answers.
const aiCrawlers = [
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'Claude-User',
    'PerplexityBot',
    'Perplexity-User',
    'Google-Extended',
    'Applebot-Extended',
    'Bingbot',
    'CCBot',
];

// Readme pages render README.md from GitHub, so its last commit date is the
// page's real lastmod. Returns undefined (field omitted) if the API call fails,
// e.g. when unauthenticated builds hit GitHub's rate limit.
async function readmeLastModified(repo) {
    try {
        const headers = process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
        const res = await fetch(
            `https://api.github.com/repos/kuldeep-jadeja/${repo}/commits?path=README.md&per_page=1`,
            { headers }
        );
        if (!res.ok) return undefined;
        const [latest] = await res.json();
        return latest?.commit?.committer?.date;
    } catch {
        return undefined;
    }
}

// Same resolution as SITE_URL in lib/seo.js
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://kuldeep-jadeja.vercel.app').replace(/\/$/, '');

module.exports = {
    siteUrl,
    generateRobotsTxt: true,
    // Medium article pages are canonicalised to medium.com, so they stay out of the sitemap.
    exclude: ['/api/*', '/medium/*'],
    transform: async (config, path) => ({
        loc: path,
        changefreq: path === '/' ? 'weekly' : 'monthly',
        priority: path === '/' ? 1.0 : path.split('/').length > 2 ? 0.6 : 0.8,
        // No lastmod by default: a build timestamp marks every page as changed on
        // every deploy, which teaches Google to ignore the field.
    }),
    robotsTxtOptions: {
        policies: [
            { userAgent: '*', allow: '/', disallow: ['/api/'] },
            ...aiCrawlers.map((userAgent) => ({ userAgent, allow: '/', disallow: ['/api/'] })),
        ],
    },

    additionalPaths: async (config) => {
        const result = [
            config.transform(config, '/readme'),
            config.transform(config, '/medium'),
            ...repos.map(async (repo) => ({
                ...(await config.transform(config, `/readme/${repo}`)),
                lastmod: await readmeLastModified(repo),
            })),
        ];
        return Promise.all(result);
    },
};
