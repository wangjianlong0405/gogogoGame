# gogogo-kids-go

儿童向 **9 路吃子围棋**（先提满 3 子胜或双停比提子）：Vite + React 前端，Node `ws` 房间服务（在线对弈 / 观战）。规则引擎见 `src/go/GameSession.ts`，与房间服务共用同一份实现。

## 本地开发

```bash
npm install
npm run dev
```

另开终端启动 WebSocket 房间服务（默认 `8765`）：

```bash
npm run server:dev
```

前端默认连接 `ws://<当前页面主机>:8765`。若房间服务在不同主机或端口，复制 [.env.example](./.env.example) 为 `.env.local`，设置 `VITE_WS_URL`（见文件内注释）。

## 脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | Vite 开发服务器 |
| `npm run build` | `tsc` + 生产构建（输出 `dist/`） |
| `npm run preview` | 预览构建结果 |
| `npm run server` / `npm run server:dev` | 房间服务：生产 / watch |
| `npm test` | Vitest 单元测试（规则引擎） |
| `npm run lint` | ESLint |
| `npm run format` | Prettier 写入格式化 |

向 `main` / `master` **推送**或 **Pull Request** 时，GitHub Actions 会依次执行 `npm run lint`、`npm test`、`npm run build`（见 [.github/workflows/ci.yml](./.github/workflows/ci.yml)）。

## 单仓库依赖：`server` 与 `src/go`

`server/index.ts` 通过 **相对路径** 引用 `../src/go/GameSession` 与 `../src/net/protocol`。部署或打包时请 **始终保持仓库目录结构**，不要只拷贝 `server/` 目录单独发布，否则会丢失规则模块。若改为 npm workspace，可将共享代码抽到 packages 再双向依赖；当前设计是有意简化、保证前后端规则一致。

房间服务支持的环境变量见 `server/index.ts` 文件头注释（`PORT`、`RECONNECT_TTL_MS`、限流等）。前端的 `VITE_RECONNECT_TTL_SEC` 应与 `RECONNECT_TTL_MS` 一致，用于大厅「恢复上一局」提示。

## 生产部署（WSS / PWA）

1. **构建前端**：`npm run build`，将 `dist/` 以任意静态站点托管（Nginx、对象存储 + CDN 等）。
2. **房间服务**：在可达主机上运行 `npm run server --prefix server`（或等价 `tsx index.ts`），监听例如 `8765`。
3. **浏览器要求**：在线页需连 **WSS** 时，请在前端环境变量中设置 `VITE_WS_URL=wss://你的域名/...`，并在网关（如 Nginx）上对 WebSocket 做反代到房间进程；证书由网关终止 TLS。
4. **PWA**：`main.tsx` 会注册 `public/sw.js`；部署时保证 `sw.js` 与站点 **同源** 且缓存策略符合你的更新策略。

## 埋点说明

`src/analytics/events.ts` 将事件队列写入 **localStorage**，默认不上传服务端；可用于本机调试或家长周报统计逻辑。开发构建下可通过 URL 参数 `?debugAnalytics=1` 查看调试面板。
