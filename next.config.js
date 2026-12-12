// next.config.js
const path = require('path');

// Bundle analyzer for performance optimization
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

const isProd = process.env.NODE_ENV === 'production';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Image optimization for static export
  images: {
    unoptimized: true, // Required for static export - MUST KEEP THIS
    formats: ['image/webp'], // Cloudflare will auto-convert
  },
  
  // Sass configuration
  sassOptions: {
    includePaths: [path.join(__dirname, 'src/app/styles')],
  },
  
  // Static export for GitHub Pages
  output: 'export',
  
  // TypeScript and ESLint configuration
  typescript: {
    // Only disable if absolutely necessary
    // ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  
  // GitHub Pages configuration
  // No basePath needed since using custom domain (manic.agency)
  basePath: '',
  assetPrefix: '',
  
  // Performance optimizations
  compress: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false, // Disable to reduce bandwidth
  
  // Webpack: Next's own chunk splitting is kept. A custom splitChunks here put
  // CSS into a shared chunk that the App Router then loaded with a <script>
  // tag, which threw a SyntaxError on every page.
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      // Replace heavy imports with lighter alternatives
      config.resolve.alias = {
        ...config.resolve.alias,
        // Use preact in production for smaller bundle
        // 'react': 'preact/compat',
        // 'react-dom': 'preact/compat',
      };
      
      // Minimize bundle size
      config.plugins.push(
        new webpack.ContextReplacementPlugin(
          /moment[/\\]locale$/,
          /en/ // Only include English locale
        )
      );
    }
    return config;
  },
  
  // Trailing slash configuration
  trailingSlash: false, // Ensures consistent behavior - no trailing slashes
  
  // Security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          }
        ],
      },
    ];
  },
  
  // Note: redirects don't work with static export, handled client-side instead
  
  // Generate unique build ID for cache busting
  async generateBuildId() {
    return 'manic-agency-' + Date.now();
  },
};

module.exports = withBundleAnalyzer(nextConfig);