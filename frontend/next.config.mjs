/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    remotePatterns: [(() => {
      const origin=new URL(process.env.NEXT_PUBLIC_API_URL??'http://localhost:8000/api/v1');
      return {protocol:origin.protocol.replace(':',''),hostname:origin.hostname,port:origin.port,pathname:'/media/**',search:''};
    })()],
    formats: ['image/avif','image/webp'],
    minimumCacheTTL: 300,
  },
  async headers() {
    return [{source:'/:path*',headers:[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'X-Frame-Options',value:'DENY'},
      {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
      {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
    ]}];
  },
};

export default nextConfig;
