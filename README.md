# 它趣 · 宠物创作室

[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](public/app.mjs)
[![Node.js 24](https://img.shields.io/badge/Node.js-24-397b35?style=flat-square&logo=nodedotjs&logoColor=white)](server/)
[![CSS](https://img.shields.io/badge/CSS-663399?style=flat-square&logo=css&logoColor=white)](public/style.css)
[![HTML](https://img.shields.io/badge/HTML-E34F26?style=flat-square&logo=html5&logoColor=white)](public/index.html)
[![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)](tools/build-catalog.py)

上传照片选择四种头像风格，逐张生成十种聊天表情，或在积木工坊编辑、拆解和导出图纸。所有模块共用一个本地服务。

## 开始使用

使用 Node.js 24。在 Windows 上双击 **启动它趣.cmd**，或在仓库根目录运行 `npm start`。网页运行不需要先安装依赖。默认地址为 http://127.0.0.1:3198/ ，端口冲突时以终端显示为准。关闭运行服务的窗口或按 Ctrl+C 停止服务。

- 不配置密钥也能使用积木工坊、预览示例、复制提示词和保存示例图。
- 生成图片时，复制 `.env.example` 为根目录的 `.env`，填入 OPENAI_API_KEY 并重启服务。每张头像或表情各请求一次，按 API 账户计费。请勿提交密钥。
- 点击生成会把照片和对应风格图提交给 OpenAI。服务不在磁盘保存上传和成品，请在刷新前下载。积木草稿存放在当前浏览器和端口下，换设备或端口前请先导出 JSON。
- 仅监听本机。GitHub Pages 不能运行此 Node.js 服务。

## 去哪里改

| 路径 | 用途 |
| --- | --- |
| [public/](public/) | 首页、上传、预览与下载。styles.mjs 和 actions.mjs 定义画风、动作 |
| [public/bricks/](public/bricks/) | 唯一的积木编辑器、零件库、示例图纸与多多手册 |
| [server/](server/) | index.mjs 负责 HTTP 和静态资源，images.mjs 负责图片生成和请求校验 |
| [prompts/](prompts/) | 头像与表情提示词。watercolor.md 保留早期水彩方案供参考 |
| [tools/](tools/) | 离线 HTML 打包、鹦鹉模型生成、零件目录构建 |
| [tests/](tests/) | 图纸、离线导出、模拟图片接口和浏览器回归测试 |

## 开发与验证

在仓库根目录执行。常规测试使用模拟接口，不发送照片或消耗 API 额度。

| 命令 | 说明 |
| --- | --- |
| `npm test` | 图纸逻辑、单文件导出、四种头像和十种表情的请求校验 |
| `npm ci` | 按锁文件安装开发工具，仅浏览器测试与格式化需要 |
| `npm run test:browser` | 使用本机 Chrome 检查桌面和手机布局、重试、下载、手册和离线工坊 |
| `npm run build:bird` | 从 tools/make-bird.cjs 重新生成 duoduo.json 和 manual-data.js，二者须一同提交 |
| `npm run portable -- public/bricks/bird.json artifacts/bird.html` | 打包可离线双击打开的独立 HTML，也可传入自己的 JSON |
| `python tools/build-catalog.py 数据目录` | 可选。使用 colors.csv.gz、elements.csv.gz、parts.csv.gz 与 ldraw.zip 重建目录 |

旧版 dist 和积木工坊.html 已移除。入口为 /bricks/，默认打开多多，帮助中可打开山间小屋。/bricks/manual.html 对应红尾小鹦鹉，使用独立草稿。旧版仍可从 Git 历史 edd20c6 取回。

生成的单文件和测试截图放在 artifacts/，不提交。零件索引和几何数据随仓库提供，保留 [Rebrickable](https://rebrickable.com/) 和 [LDraw](https://library.ldraw.org/) 的来源及授权说明。更新零件库请运行构建工具，不手改 catalog-*.js。
