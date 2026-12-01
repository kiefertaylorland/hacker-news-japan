import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const authOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? ` ${new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin}`
  : "";
// Nonces require dynamic rendering and are incompatible with our prerendered
// shell. Allow Next.js inline scripts/styles, but block inline event handlers.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com${isDev ? " 'unsafe-eval'" : ""}`,
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://avatars.githubusercontent.com",
  "font-src 'self'",
  // Vercel analytics and Sentry's /monitoring tunnel use same-origin requests.
  `connect-src 'self' https://hn.algolia.com https://va.vercel-scripts.com https://*.ingest.us.sentry.io${isDev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:", // Sentry Replay compression worker.
  "object-src 'none'",
  "base-uri 'self'",
  // Browsers also check form-action on redirects from the sign-in server action.
  `form-action 'self'${authOrigin} https://github.com`,
  "frame-ancestors 'none'",
  ...(!isDev ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  async redirects() {
    return [{
      // The site moved to japannews.kieferland.dev. `has` values are anchored regexes, so only
      // the exact old production host matches; previews and localhost are left alone.
      source: "/:path*",
      has: [{ type: "host", value: "hacker-news-japan\\.vercel\\.app" }],
      destination: "https://japannews.kieferland.dev/:path*",
      permanent: true,
    }];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "kiefer-land-consulting",

  project: "hacker-news-japan",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});
