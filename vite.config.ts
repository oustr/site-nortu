import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  // 发布目标是 GitHub Pages 项目页 https://oustr.github.io/nortu/，
  // 构建产物里的静态资源路径必须带 /nortu/ 前缀；dev 仍走根路径。
  // preview 的 command 也是 "serve"，这里拿不到 /nortu/，所以由
  // package.json 的 preview 脚本显式传 --base=/nortu/，让 dist 挂在同一子路径下。
  base: command === "build" ? "/nortu/" : "/",
  server: {
    // 监听所有网卡，方便同一局域网下的手机直接访问 http://<本机IP>:220 预览
    host: true,
    port: 220,
    // 端口被占时直接报错，而不是悄悄 +1 攒出一堆僵尸 dev
    strictPort: true,
    open: true,
  },
  preview: {
    port: 222,
    strictPort: true,
    open: true,
  },
}));
