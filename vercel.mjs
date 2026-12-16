const configuredOrigin = process.env.API_ORIGIN?.trim();
const api = configuredOrigin ? new URL(configuredOrigin) : undefined;

if (api && (api.protocol !== 'https:' || api.href !== api.origin + '/')) {
  throw new Error('API_ORIGIN must be an HTTPS origin without paths, credentials or parameters');
}
if (!api && process.env.VERCEL_ENV === 'production') {
  throw new Error('Set API_ORIGIN before publishing to production');
}

export const config = {
  framework: 'vite',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: api ? [{ source: '/api/:path*', destination: api.origin + '/api/:path*' }] : [],
};
