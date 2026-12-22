import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Halaman yang sudah dibuka dari menu (TautanMenu) tampil lagi tanpa loading selama 60 detik.
  // Server action dengan revalidatePath dan router.refresh() mengosongkannya.
  experimental: { staleTimes: { dynamic: 60 } },
};

export default nextConfig;
