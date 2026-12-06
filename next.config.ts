import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: import.meta.dirname },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "static.nike.com" },
      { protocol: "https", hostname: "www.hoka.com" },
      { protocol: "https", hostname: "images.asics.com" },
      { protocol: "https", hostname: "brooks-res.cloudinary.com" },
      { protocol: "https", hostname: "nb.scene7.com" },
      { protocol: "https", hostname: "www.saucony.com" },
      { protocol: "https", hostname: "assets.mizuno.com" },
      // 2026-09-06: assets.mizuno.com 3장이 전부 죽어 한국몰로 옮겼다
      { protocol: "https", hostname: "kor.mizuno.com" },
      { protocol: "https", hostname: "assets.adidas.com" },
      { protocol: "https", hostname: "www.on-running.com" },
      { protocol: "https", hostname: "placehold.co" },
      { protocol: "https", hostname: "image.msscdn.net" },
      { protocol: "https", hostname: "www.on.com" },
      { protocol: "https", hostname: "cdn.runrepeat.com" },
      { protocol: "https", hostname: "images.puma.com" },
      { protocol: "https", hostname: "images.hoka.com" },
      { protocol: "https", hostname: "img.soldout.co.kr" },
      { protocol: "https", hostname: "gazellesports.com" },
    ],
  },
  // 2026-11-24: 신발 id 를 바꾼 옛 주소를 새 주소로 잇는다(검색에 걸린 옛 링크가 404 가 되지 않게)
  async redirects() {
    return [
      { source: "/shoes/adidas-ultraboost-25", destination: "/shoes/adidas-ultraboost-5x", permanent: true },
      { source: "/compare/adidas-ultraboost-25-vs-nike-pegasus-42", destination: "/compare/adidas-ultraboost-5x-vs-nike-pegasus-42", permanent: true },
      // 2026-12-07: 한글 모델명에서 한글이 빠진 자동 신발 id → 공식몰 상품 코드 id (pipeline scripts/migrate_ids.py)
      { source: "/shoes/asics-10", destination: "/shoes/asics-22602", permanent: true },
      { source: "/shoes/asics-10-2", destination: "/shoes/asics-20743", permanent: true },
      { source: "/shoes/asics-13", destination: "/shoes/asics-20687", permanent: true },
      { source: "/shoes/asics-14-w", destination: "/shoes/asics-21535-w", permanent: true },
      { source: "/shoes/asics-2", destination: "/shoes/asics-22447", permanent: true },
      { source: "/shoes/asics-2-2", destination: "/shoes/asics-21213", permanent: true },
      { source: "/shoes/asics-2-2-2", destination: "/shoes/asics-22784", permanent: true },
      { source: "/shoes/asics-2-2-2-2", destination: "/shoes/asics-22406", permanent: true },
      { source: "/shoes/asics-4", destination: "/shoes/asics-20548", permanent: true },
      { source: "/shoes/asics-5", destination: "/shoes/asics-21527", permanent: true },
      { source: "/shoes/new-balance-sc-v2", destination: "/shoes/new-balance-nbpfgf724e", permanent: true },
      { source: "/shoes/new-balance-v1", destination: "/shoes/new-balance-nbpfgf730k", permanent: true },
      { source: "/shoes/new-balance-v9", destination: "/shoes/new-balance-nbpfgf726i", permanent: true },
      { source: "/shoes/new-balance-v9-b-w", destination: "/shoes/new-balance-nbpfgf727i-w", permanent: true },
      { source: "/shoes/nike-4", destination: "/shoes/nike-fv6040", permanent: true },
      { source: "/shoes/nike-4-2", destination: "/shoes/nike-fv6040", permanent: true },
      { source: "/shoes/nike-7", destination: "/shoes/nike-im9291", permanent: true },
      { source: "/shoes/nike-acg", destination: "/shoes/nike-hv8115", permanent: true },
      { source: "/shoes/nike-acg-2", destination: "/shoes/nike-hf5668", permanent: true },
      { source: "/shoes/nike-acg-2-2", destination: "/shoes/nike-hv8121", permanent: true },
      { source: "/shoes/salomon-4", destination: "/shoes/salomon-l45401900", permanent: true },
      { source: "/shoes/salomon-4-2", destination: "/shoes/salomon-l45397900", permanent: true },
      { source: "/shoes/salomon-4-2-2", destination: "/shoes/salomon-l49228800", permanent: true },
      { source: "/shoes/salomon-4-2-2-2", destination: "/shoes/salomon-l49175500", permanent: true },
      { source: "/shoes/salomon-s-lab-3", destination: "/shoes/salomon-l49161600", permanent: true },
      { source: "/shoes/salomon-s-lab-3-sc", destination: "/shoes/salomon-l45467200", permanent: true },
    ];
  },
};

export default nextConfig;
