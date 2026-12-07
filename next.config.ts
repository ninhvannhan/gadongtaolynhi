import type { NextConfig } from "next";
import path from "node:path";

/** Build cho Cloudflare Workers (npm run cf:build, D-051). */
const forCloudflare = process.env.NEXT_BUILD_TARGET === "cloudflare";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  // Bản native của argon2 nạp động (xem auth/server/password.ts) → khai báo để có trong bản standalone.
  ...(!forCloudflare && { outputFileTracingIncludes: { "/**": ["./node_modules/@node-rs/**"] } }),
  ...(forCloudflare && {
    webpack(config, { isServer, webpack }) {
      if (!isServer) return config;
      // Workers cấm biên dịch WASM lúc chạy → dùng Prisma client bản "cloudflare" (nạp WASM dạng module).
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/generated[\\/]prisma[\\/]/, (res: { request: string }) => {
          res.request = res.request.replace(/generated([\\/])prisma([\\/])/, "generated$1prisma-workers$2");
        }),
      );
      // Giữ nguyên import file .wasm (đường dẫn tuyệt đối) để wrangler đóng gói thành module WASM.
      config.externals = [
        ({ request, context }: { request?: string; context?: string }, cb: (e?: null, r?: string) => void) =>
          request && context && /\.wasm\?module$/.test(request)
            ? cb(null, `import ${path.resolve(context, request).replaceAll("\\", "/")}`)
            : cb(),
        ...(Array.isArray(config.externals) ? config.externals : [config.externals]),
      ];
      return config;
    },
  }),
  async redirects() {
    // Redirect cố định (seo-strategy.md §4). Redirect do Admin cấu hình (bảng redirects) làm ở Phase 5.
    return [{ source: "/san-pham", destination: "/#san-pham", statusCode: 301 }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // CSP tối thiểu: không giới hạn script (Next cần script nội tuyến) nhưng chặn nhúng trang,
          // plugin, đổi <base> và gửi form ra domain khác.
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
          // Chỉ có hiệu lực khi truy cập qua HTTPS (trình duyệt bỏ qua header này trên HTTP).
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
