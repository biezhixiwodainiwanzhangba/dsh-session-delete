# dsh-session-delete

一个 [DeepSeek Harness](https://github.com/deepseek-ai) 插件：在会话「…」菜单里加一个红色 **删除会话**，删除前弹窗预览、逐类勾选删什么、可先把内容备份到别处。

DSH 内置的「归档会话」只是把会话藏起来（日志、投影缓存、附件、临时文件、工作区产物全都还留在磁盘上）。这个插件是真的把一次会话留下的所有痕迹清干净，并且清之前先让你看清楚会清掉哪些东西。

![菜单里的删除会话](docs/menu.png)

## 它删什么

一次删除最多覆盖 5 类内容，每类都能单独勾选：

| 类别 | 具体内容 | 位置 |
| --- | --- | --- |
| 会话记录 | 该会话 + 全部子代理会话的日志 | `<sessions>/<projectKey>/<sessionId>/session.v4.jsonl.zstd` |
| 会话投影缓存 | 每会话的投影小文件 | `<DSH_HOME>/storages/session_projcache/sessions/<id>.json` |
| 会话引用的附件 | 日志里 `image` / `file` 块引用的内容寻址 blob | `<DSH_HOME>/attachments/v1/objects/<xx>/<sha256>` |
| 临时溢出文件 | 该会话的 spill 临时目录 | `%TEMP%/dsh-spill-*/session-<id 前 12 位>/` |
| 工作区产物 | 会话写过的工作区文件（`write` / `edit` / `run_code` 内的写入调用） | 会话 cwd 与已注册工作区内 |

细节：

- **子代理会话会跟着走**：按 `parentSession` 链递归收集，一起删。
- **共享附件保护**：被其他存活会话引用的附件不会被删，会列在返回值的 `keptSharedAttachments` 里（备份中仍包含它们，落在 `attachments-shared/`）。
- **活跃会话也能删**：先 `cancel` + `archive` 让 agent 停稳（等状态离开 `running`），再删；删除失败会自动回滚归档状态。
- **产物识别的边界**：清单来自日志里的工具调用参数（`file_path` 等）。用 `pwsh` / shell 命令写入的文件无法从参数里判定，不在清单中——弹窗里写明了这一点。

## 两条独立的轴：删除列 / 备份列

早期的设计只有一个勾选加一个"删除前备份"开关，勾选同时被"删什么"和"是否备份"消费，语义打架。现在弹窗是一张两列表：

```
                          删除    备份
会话记录（日志文件）       ☑        ☐     1 项 · 47 KB  展开
会话投影缓存               ☑        ☐     1 项 · 7.2 KB 展开
会话引用的附件             ☐        ☐     无
临时溢出文件               ☐        ☐     无
会话在工作区生成的文件     ☑        ☐     2 项 · 641 KB 展开
```

- 左列 = 这次**删掉**什么（默认按设置页预勾）。
- 右列 = 这次删除**之前先把什么复制出去**（默认全空）。
- 两列互不影响，于是能得到 4 种组合：
  - 右列全空 → 只删不备份（默认行为）。
  - 左列全空、右列有勾 → 只导出备份，什么都不删。
  - 两列勾不同类别 → 例如「删日志 + 产物，但把日志、缓存、附件都备份一份」。
  - 两列都全勾 → 先全量备份再全量删除。

## 装

从 [Releases](https://github.com/biezhixiwodainiwanzhangba/dsh-session-delete/releases) 下 `dsh-session-delete-<version>.tgz`，然后在 DSH 里：

```text
plugin_manager install_bundle target=file:<路径>/dsh-session-delete-2.1.2.tgz
```

也可以在自己的 DSH 源码树里：

```powershell
pnpm --dir <profile 目录> add file:<路径>/dsh-session-delete-2.1.2.tgz
```

升级：先 `plugin_manager remove_bundle @local/dsh-session-delete-v5`，再装新的 tgz。**同一时间只能有一个版本注册 `sessionDelete` 服务**，否则启动会报 `service "sessionDelete" has been registered`。

插件包名带版本后缀（`@local/dsh-session-delete-v5`）是故意的：DSH 宿主侧的 `index.js` 不支持热加载，改宿主代码必须换新包名重装，否则跑的还是旧模块。

## 备份长什么样

每次删除建一个 `<sessionId>-<ISO 时间戳>/` 目录：

```
manifest.json          本次删了什么、备份了什么、字节数、保留的共享附件、错误
RESTORE.md             人工恢复说明（含每一类的原路径）
sessions/              日志（保留原 projectKey / sessionId 层级）
projcache/             投影缓存
attachments/           附件 blob（按 sha256 前两位分桶）
attachments-shared/    被保留的共享附件副本
spill/                 溢出临时文件
workspace/             工作区产物（按原绝对路径镜像）
```

- 默认位置：`<sessions 根目录同级>/session-backups`（一般是 `C:\Users\<你>\.dsh\session-backups`），可在设置页或弹窗里改。
- **备份目标必须在 sessions 根目录之外**。放进根目录会被 JSONL 后端当成重复会话扫到，直接让整个会话列表报错（`duplicate JSONL session id`）。非绝对路径或位于根目录内一律拒绝：`session-delete/invalid-destination`。
- **备份任何一项失败 → 整体中止，一个文件都不删**。

## 设置页

设置 → 会话删除：

- 默认删除范围（5 个开关，只决定弹窗左列的初始勾选）
- 备份位置（手输 / 选择文件夹 / 恢复默认）
- 会话存储根目录（留空 = 用 `sessionPersistence` 的 root，再回退 `$DSH_HOME/sessions`）
- 实时显示解析到的 sessions 根目录与 `DSH_HOME`

备份不在设置里预设——**备份是每次删除的显式动作**，只在弹窗右列勾了才会发生。

保存写入 profile 的 `cordis.patch.yml` 并即时生效（Loader 会重启该行）。配置形状：

```yaml
backup:
  enabled: false        # 默认不预设备份
  keys: []              # null = 全部类别
  destination: ''       # 空 = 默认位置
delete:
  session: true
  cache: true
  attachments: true
  spill: true
  artifacts: true
sessionsRoot: ''
```

旧版的 `backup.scope`（`all` / `session` / `logs`）仍会被读取并迁移成 `keys`。

## 实现要点

- **宿主**（`index.js`）：注册 `sessionDelete` 服务（Typert SRC 直连模式），暴露 `inspect` / `deleteSession` / `readConfig` / `saveConfig`。会话日志是**多 zstd frame 串联**的文件，每记录一帧——`zstdDecompressSync` 只解第一帧，所以插件里带了 frame walker 自己按帧切分再逐帧解压（托管 node 没有 zstd 能力时回退到 `sessionQuery.readSession`）。
- **客户端**（`client.js`）：三个插槽——`sidebar.workspaces.session.menu.item`（菜单行）、`shell.overlay`（确认与结果对话框）、`settings.section`（设置页）。
- **目录定位**：`<root>/<projectKey>/<encodeSegment(sessionId)>/session.v4.jsonl.zstd`，`encodeSegment` 只保留 `[A-Za-z0-9._-]`，其余转 `~XXXX`；反解即可从目录名还原 sessionId。

## 离线验证

`test/harness.mjs` 在伪 `DSH_HOME` 里造日志、投影缓存、附件 blob、产物文件，然后跑完整删除，断言：

- 预览统计正确（session 1 / cache 1 / attachments 1 / artifacts 2）；
- sessions 根目录内的备份目标被拒（`session-delete/invalid-destination`）；
- 删除列 = `{session, artifacts}`、备份列 = `{session, cache, attachments}` 时：日志与产物消失、缓存与附件仍在、备份里三样俱全且不含 `workspace/`；
- 不备份 + 全删：`backupPath` 为 `null`，五类全部消失。

```powershell
node test/harness.mjs
```

`test/real-inspect.mjs` 只读地跑在真实 `sessions` 根目录上，用来核对预览数字（不删任何东西）。

## 已知边界

- 只处理 JSONL（`session.v4.jsonl.zstd`）后端；其他持久化后端的目录布局不同。
- 通过 shell 命令生成的产物无法识别（见上文"产物识别的边界"）。
- 插件不能热更新宿主代码，升级必须换包名重装。
- `%TEMP%` 下 `dsh-subprocess-*` / `dsh-workspace-changes-*` 等目录不是会话独占的，插件不会碰它们。

## License

MIT
