# 会话删除插件 v2.1.3（@local/dsh-session-delete-v5）

在会话右侧"…"菜单里加一个红色"删除会话"，删除前弹窗预览、可勾选删什么、可先备份。删除范围从"只有会话日志"扩展到会话产生的全部文件。

## 安装

```powershell
plugin_manager install_bundle target=file:<解压或就地路径>/dsh-session-delete-2.1.3.tgz
```

安装后无需重启——宿主行与客户端插槽（菜单项 / 对话框 / 设置页）会立即生效。若之前装过 v4 或更早版本，先 `plugin_manager remove_bundle @local/dsh-session-delete-v4`（或对应包名），再装 v5，避免两个版本同时注册 `sessionDelete` 服务。

## 删除范围（5 类，可各自独立勾选）

| 类别 | 具体内容 | 位置 |
| --- | --- | --- |
| 会话记录 | 该会话及其全部子代理会话的日志 | `<sessions>/<projectKey>/<sessionId>/session.v4.jsonl.zstd` |
| 会话投影缓存 | 每会话的投影小文件 | `<DSH_HOME>/storages/session_projcache/sessions/<id>.json` |
| 会话引用的附件 | 日志里 image/file 块引用的内容寻址 blob | `<DSH_HOME>/attachments/v1/objects/<xx>/<sha256>` |
| 临时溢出文件 | 该会话的 spill 临时目录 | `%TEMP%/dsh-spill-*/session-<id前12位>/` |
| 工作区产物 | 会话写入过的文件（write / edit / run_code 内的写入调用） | 会话 cwd 与已注册工作区内 |

其他细节：

- 子代理会话（`parentSession` 链）会随主会话一起删除。
- 被**其他存活会话**共享的附件会被保留，并写入返回值的 `keptSharedAttachments`；备份里仍包含它们（`attachments-shared/`）。
- 产物清单来自日志中的写入调用。通过 `pwsh` 命令写入的文件无法从参数判断，不在清单中（弹窗说明里已写明）。
- 活跃会话会先 cancel + archive，等它停稳再删；删除失败时回滚归档状态。

## 两条独立轴：删除列 / 备份列

弹窗是一张两列表：左列 = 删除什么（默认按设置页预勾），右列 = 这次删除前先备份什么。**备份列永远从空开始**——不勾就绝对不备份，勾了才复制。两列互不影响——

- 右列全空：只删，不备份（默认就是这种）。
- 左列全空、右列有勾：只复制一份出去，什么都不删。
- 两边勾不同类别：例如"删日志+产物，但把日志+缓存+附件都备份一份"。

## 备份

- 备份是**每次删除的显式动作**，设置页只存备份位置，不预设"删什么就备份什么"。
- 默认位置：`<sessions 根目录同级>/session-backups`（默认 `C:\Users\<你>\.dsh\session-backups`），可在设置页或弹窗里改。
- 每次删除建一个 `<sessionId>-<ISO时间戳>/` 目录：

```
manifest.json          本次删了什么、备份了什么、字节数、保留的共享附件、错误
RESTORE.md             人工恢复说明
sessions/              日志（按原 projectKey/sessionId 层级）
projcache/             投影缓存
attachments/           附件 blob（按前两位分桶）
attachments-shared/    被保留的共享附件副本
spill/                 溢出临时文件
workspace/             工作区产物（按原绝对路径镜像）
```

- 备份目标必须在 sessions 根目录**之外**（放进去会被会话后端当成重复会话扫到，导致整个会话列表报错），非绝对路径或位于根目录内一律拒绝（`session-delete/invalid-destination`）。
- 备份任何一项失败 → 整体中止，什么都不删。

## 设置页（设置 → 会话删除）

默认删除范围（5 个开关）+ 备份位置（含"选择文件夹"与"恢复默认"）+ 会话存储根目录 + 当前解析到的根目录与 DSH_HOME。备份不在设置里预设，需要备份时在删除弹窗里勾。保存写入 profile 的 `cordis.patch.yml` 并即时生效。

配置形状：

```yaml
backup:
  enabled: false        # 默认不预设备份；每次删除时在弹窗右列显式勾选
  keys: []              # null 表示"全部类别"
  destination: ''
delete:
  session: true
  cache: true
  attachments: true
  spill: true
  artifacts: true
sessionsRoot: ''
```

旧版 `backup.scope`（`all`/`session`/`logs`）仍会被读取并迁移成 `keys`。

## 2.1.2 修复

- **菜单项常驻红色**：样式表以前只在对话框/设置页挂载时才注入 DOM，所以"…"菜单里的按钮要等第一次打开过弹窗才变红。现在 `apply` 里直接把样式写进 `document.head`（`<style id="session-delete-styles">`），卸载时移除。
- **点击后菜单正确关闭**：菜单行拿到的 `useMenuOpenState()` 返回的是 `[state, setOpen]` 元组，不是带方法的对象；旧代码找 `setOpen` 方法自然找不到，菜单就一直浮着。现在统一取出 `setOpen` 并调用 `setOpen(false)`（同时兼容裸函数/对象形态）。
- **对话框永远在最上层**：`.sd-modal-backdrop` 的 `z-index` 从 `60` 提到 `2147482000`，不再被菜单层压住。


## 2.1.3 变更

- 只改发布形态，插件行为与 2.1.2 相同：`package.json` 去掉了 `private`，补上 `description` / `license` / `repository` / `keywords`，仓库增加 `screenshots.json`（市场卡片图）与 `docs/icon-180.png`（位图图标）。
- 从这一版起可以从 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 市场清单里找到本插件，`tarball:` 指向本仓库 Release 的 `dsh-session-delete-2.1.3.tgz`。

## 离线验证

`test/harness.mjs`（用托管 node 跑）在伪 DSH_HOME 里构造日志 + 投影缓存 + 附件 + 产物，验证：

- 预览统计正确（session 1 / cache 1 / attachments 1 / artifacts 2）；
- 根目录内的备份目标被拒；
- 备份列 ∪ = {session,cache,attachments}、删除列 = {session,artifacts} 时：日志与产物被删，缓存与附件文件仍在，备份里三样俱全且不含 workspace；
- 不备份 + 全删：`backupPath` 为 null，五类全部消失。
