window.__ModuleLoader__.load({
  id: '@local/dsh-session-delete-v5',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const z = require('zod');

    const NS = 'session-delete';

    const zh = {
      'menu.deleteSession': '删除会话',
      'confirm.title': '删除此会话？',
      'confirm.desc': '“{title}”以及下面列出的全部文件都会被永久删除。',
      'confirm.loading': '正在统计该会话产生的文件…',
      'confirm.loadFailed': '统计失败：{message}',
      'confirm.treeCount': '将同时删除 {count} 个子代理会话。',
      'confirm.header': '删除列 = 永久删除；备份列 = 删除前先复制出去。两列互不影响：可以只备份不删，也可以删而不备份。',
      'confirm.columnDelete': '删除',
      'confirm.columnBackup': '备份',
      'confirm.group.session': '会话记录（日志文件）',
      'confirm.group.cache': '会话投影缓存',
      'confirm.group.attachments': '会话引用的附件',
      'confirm.group.spill': '临时溢出文件',
      'confirm.group.artifacts': '会话在工作区生成的文件',
      'confirm.group.meta': '{count} 项 · {bytes}',
      'confirm.group.empty': '无',
      'confirm.expand': '展开',
      'confirm.collapse': '收起',
      'confirm.truncated': '（仅显示前 {count} 项）',
      'confirm.sharedKept': '{count} 个附件仍被其他会话引用，删除时会保留（备份中仍会包含它们）。',
      'confirm.notes': '说明',
      'confirm.backupHint': '备份位置：{path}',
      'confirm.noBackupHint': '备份列没有勾选任何内容，这次不会备份。',
      'confirm.warning': '删除后无法恢复。会话仍在运行时会先停止它再删除；删除列未勾选的内容不会动。',
      'confirm.action': '删除',
      'confirm.pending': '正在删除…',
      'confirm.done.title': '已删除',
      'confirm.done.summary': '会话 {sessions} 个 · 记录 {cache} 项缓存 · {attachments} 个附件 · {spill} 个临时目录 · {artifacts} 个产物 · 共 {bytes}',
      'confirm.done.backup': '备份已保存到：{path}',
      'confirm.done.noBackup': '未做备份。',
      'confirm.done.kept': '保留了 {count} 个被其他会话共用的附件。',
      'confirm.done.errors': '部分文件未能删除：',
      'confirm.close': '关闭',
      'cancel': '取消',
      'error.invalidDestination': '备份位置不能位于会话存储目录内，请选择其他位置。',
      'error.invalidRequest': '请至少选择一项要删除的内容。',
      'error.sessionLive': '会话仍在运行，请稍后重试。',
      'error.sessionLiveBusy': '会话文件仍被占用，请先停止该会话再重试。',
      'error.notFound': '找不到该会话的存储记录。',
      'error.rootUnavailable': '无法定位会话存储目录。',
      'error.persistenceUnavailable': '当前配置中没有可用的会话存储。',
      'error.configUnavailable': '无法写入插件配置，请检查插件是否已正确安装。',
      'error.backupFailed': '备份失败，未删除任何文件：{message}',
      'error.default': '删除失败：{message}',
      'settings.title': '删除会话',
      'settings.headline': '删除会话的行为',
      'settings.deleteHeader': '默认删除范围',
      'settings.backupOptIn': '备份不在这里预设：每次删除时，只有在弹窗的「备份」列里勾选才会备份，默认不备份。',
      'settings.delete.session': '会话记录（日志文件）',
      'settings.delete.cache': '会话投影缓存',
      'settings.delete.attachments': '会话引用的附件（被其他会话引用的会保留）',
      'settings.delete.spill': '临时溢出文件',
      'settings.delete.artifacts': '会话在工作区生成的文件',
      'settings.backupHeader': '备份范围',
      'settings.matrixHint': '下面这些是删除时默认会删掉的内容，每次删除前还能在弹窗里单独取消。',
      'settings.destinationLabel': '备份位置',
      'settings.destinationPlaceholder': '默认：{path}',
      'settings.destinationWarning': '不能选择会话存储目录（{root}）或其内部目录，否则会话列表会报错。',
      'settings.destinationClear': '恢复默认',
      'settings.pick': '选择文件夹…',
      'settings.sessionsRootLabel': '会话存储根目录（留空则自动检测）',
      'settings.resolvedRoot': '当前会话存储：{path}',
      'settings.resolvedHome': 'DSH 数据目录：{path}',
      'settings.atLeastOne': '至少要保留一项删除范围。',
      'settings.save': '保存',
      'settings.saving': '正在保存…',
      'settings.saved': '设置已保存',
      'settings.loadFailed': '读取设置失败：{message}',
      'settings.pickUnavailable': '目录选择器不可用',
    };

    const en = {
      'menu.deleteSession': 'Delete session',
      'confirm.title': 'Delete this session?',
      'confirm.desc': '“{title}” and every file listed below will be permanently deleted.',
      'confirm.loading': 'Collecting the files this session produced…',
      'confirm.loadFailed': 'Could not inspect the session: {message}',
      'confirm.treeCount': '{count} subagent sessions will be deleted too.',
      'confirm.header': 'Delete = remove permanently; back up = copy out first. The two columns are independent: you can back up without deleting, or delete without backing up.',
      'confirm.columnDelete': 'Delete',
      'confirm.columnBackup': 'Back up',
      'confirm.group.session': 'Session records (log files)',
      'confirm.group.cache': 'Session projection cache',
      'confirm.group.attachments': 'Attachments referenced by the session',
      'confirm.group.spill': 'Temporary spill files',
      'confirm.group.artifacts': 'Files the session created in the workspace',
      'confirm.group.meta': '{count} items · {bytes}',
      'confirm.group.empty': 'none',
      'confirm.expand': 'Show',
      'confirm.collapse': 'Hide',
      'confirm.truncated': ' (showing the first {count})',
      'confirm.sharedKept': '{count} attachments are still referenced by other sessions and will be kept (the backup still contains them).',
      'confirm.notes': 'Notes',
      'confirm.backupHint': 'Backup location: {path}',
      'confirm.noBackupHint': 'Nothing is checked in the backup column, so this deletion is not backed up.',
      'confirm.warning': 'Deletion cannot be undone. A running session is stopped first; anything unchecked in the delete column is left alone.',
      'confirm.action': 'Delete',
      'confirm.pending': 'Deleting…',
      'confirm.done.title': 'Deleted',
      'confirm.done.summary': '{sessions} session(s) · {cache} cache entries · {attachments} attachments · {spill} temp dirs · {artifacts} artifacts · {bytes}',
      'confirm.done.backup': 'Backup saved to: {path}',
      'confirm.done.noBackup': 'No backup was made.',
      'confirm.done.kept': 'Kept {count} attachments shared with other sessions.',
      'confirm.done.errors': 'Some files could not be removed:',
      'confirm.close': 'Close',
      'cancel': 'Cancel',
      'error.invalidDestination': 'The backup location cannot be inside the session storage root.',
      'error.invalidRequest': 'Select at least one thing to delete.',
      'error.sessionLive': 'The session is still running; try again shortly.',
      'error.sessionLiveBusy': 'The session files are still in use; stop the session first.',
      'error.notFound': 'No storage record was found for that session.',
      'error.rootUnavailable': 'The session storage root could not be resolved.',
      'error.persistenceUnavailable': 'This profile has no usable session storage.',
      'error.configUnavailable': 'The plugin configuration could not be written.',
      'error.backupFailed': 'The backup failed, so nothing was deleted: {message}',
      'error.default': 'Delete failed: {message}',
      'settings.title': 'Delete session',
      'settings.headline': 'How deleting a session behaves',
      'settings.deleteHeader': 'Default deletion scope',
      'settings.backupOptIn': 'Backup is not preset here: nothing is copied unless you check items in the "Back up" column of that deletion dialog. The default is no backup.',
      'settings.delete.session': 'Session records (log files)',
      'settings.delete.cache': 'Session projection cache',
      'settings.delete.attachments': 'Attachments (kept when another session references them)',
      'settings.delete.spill': 'Temporary spill files',
      'settings.delete.artifacts': 'Files the session created in the workspace',
      'settings.backupHeader': 'Backup scope',
      'settings.matrixHint': 'These are the categories a deletion removes by default; each deletion can still uncheck them in the dialog.',
      'settings.destinationLabel': 'Backup location',
      'settings.destinationPlaceholder': 'Default: {path}',
      'settings.destinationWarning': 'Do not pick the session storage root ({root}) or a directory inside it: session listing breaks.',
      'settings.destinationClear': 'Reset to default',
      'settings.pick': 'Choose folder…',
      'settings.sessionsRootLabel': 'Session storage root (empty = auto detect)',
      'settings.resolvedRoot': 'Current session storage: {path}',
      'settings.resolvedHome': 'DSH data directory: {path}',
      'settings.atLeastOne': 'Keep at least one deletion scope enabled.',
      'settings.save': 'Save',
      'settings.saving': 'Saving…',
      'settings.saved': 'Settings saved',
      'settings.loadFailed': 'Could not read settings: {message}',
      'settings.pickUnavailable': 'The directory picker is unavailable',
    };

    const GROUP_KEYS = ['session', 'cache', 'attachments', 'spill', 'artifacts'];

    function formatBytes(bytes) {
      const value = typeof bytes === 'number' && Number.isFinite(bytes) ? bytes : 0;
      if (value < 1024) return `${value} B`;
      const units = ['KB', 'MB', 'GB', 'TB'];
      let size = value / 1024;
      let index = 0;
      while (size >= 1024 && index < units.length - 1) {
        size /= 1024;
        index += 1;
      }
      return `${size >= 10 ? Math.round(size) : Math.round(size * 10) / 10} ${units[index]}`;
    }

    // --- Tiny external store -----------------------------------------------------
    function createStore(initial) {
      let snapshot = initial;
      const listeners = new Set();
      return {
        getSnapshot: () => snapshot,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        set: (next) => {
          if (next === snapshot) return;
          snapshot = next;
          for (const listener of [...listeners]) listener();
        },
      };
    }
    function useStore(store) {
      return React.useSyncExternalStore(store.subscribe, store.getSnapshot);
    }

    // --- Typert Remote contribution -------------------------------------------
    function strictStringCodec(typeSymbol, jsonSchema) {
      const create = () => z.string();
      return { mode: 'strict', typeSymbol, create, jsonSchema };
    }
    function strictJsonCodec(typeSymbol, jsonSchema, factory, decode) {
      const create = factory;
      return { mode: 'strict', typeSymbol, create, jsonSchema, ...(decode === undefined ? {} : { decode }) };
    }

    const stringCodec = strictStringCodec('string', { type: 'string' });

    const deleteFlagsSchema = {
      type: 'object',
      properties: {
        session: { type: 'boolean' },
        cache: { type: 'boolean' },
        attachments: { type: 'boolean' },
        spill: { type: 'boolean' },
        artifacts: { type: 'boolean' },
      },
      additionalProperties: false,
    };
    const deleteFlagsZod = () => z.object({
      session: z.boolean().optional(),
      cache: z.boolean().optional(),
      attachments: z.boolean().optional(),
      spill: z.boolean().optional(),
      artifacts: z.boolean().optional(),
    });

    const optionsCodec = strictJsonCodec(
      '@local/dsh-session-delete-v5#deleteOptions',
      {
        type: 'object',
        properties: {
          backup: { type: 'boolean' },
          destination: { type: 'string' },
          delete: deleteFlagsSchema,
          deleteKeys: { type: 'array', items: { type: 'string', enum: GROUP_KEYS } },
          backupKeys: { type: 'array', items: { type: 'string', enum: GROUP_KEYS } },
        },
        additionalProperties: false,
      },
      () => z.object({
        backup: z.boolean().optional(),
        destination: z.string().optional(),
        delete: deleteFlagsZod().optional(),
        deleteKeys: z.array(z.string()).optional(),
        backupKeys: z.array(z.string()).optional(),
      }),
    );

    const deleteResultCodec = strictJsonCodec(
      '@local/dsh-session-delete-v5#deleteResult',
      {
        type: 'object',
        properties: {
          deleted: { type: 'boolean', const: true },
          backupPath: { type: ['string', 'null'] },
          backupBytes: { type: 'number' },
          report: {
            type: 'object',
            properties: {
              sessions: { type: 'number' },
              cache: { type: 'number' },
              attachments: { type: 'number' },
              spill: { type: 'number' },
              artifacts: { type: 'number' },
              bytes: { type: 'number' },
            },
            additionalProperties: false,
          },
          keptSharedAttachments: { type: 'array', items: { type: 'object' } },
          errors: { type: 'array', items: { type: 'string' } },
          notes: { type: 'array', items: { type: 'string' } },
        },
        required: ['deleted'],
        additionalProperties: false,
      },
      () => z.object({
        deleted: z.literal(true),
        backupPath: z.string().nullable().optional(),
        backupBytes: z.number().optional(),
        report: z.object({
          sessions: z.number(),
          cache: z.number(),
          attachments: z.number(),
          spill: z.number(),
          artifacts: z.number(),
          bytes: z.number(),
        }).optional(),
        keptSharedAttachments: z.array(z.unknown()).optional(),
        errors: z.array(z.string()).optional(),
        notes: z.array(z.string()).optional(),
      }),
      (value) => ({
        deleted: value?.deleted === true,
        backupPath: typeof value?.backupPath === 'string' ? value.backupPath : null,
        backupBytes: typeof value?.backupBytes === 'number' ? value.backupBytes : 0,
        report: value?.report ?? { sessions: 0, cache: 0, attachments: 0, spill: 0, artifacts: 0, bytes: 0 },
        keptSharedAttachments: Array.isArray(value?.keptSharedAttachments) ? value.keptSharedAttachments : [],
        errors: Array.isArray(value?.errors) ? value.errors : [],
        notes: Array.isArray(value?.notes) ? value.notes : [],
      }),
    );

    const inspectResultCodec = strictJsonCodec(
      '@local/dsh-session-delete-v5#inspectResult',
      {
        type: 'object',
        properties: {
          session: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              title: { type: 'string' },
              cwd: { type: 'string' },
              live: { type: 'boolean' },
            },
            required: ['id', 'title', 'cwd', 'live'],
            additionalProperties: false,
          },
          tree: { type: 'array', items: { type: 'object' } },
          groups: { type: 'array', items: { type: 'object' } },
          sharedKept: { type: 'array', items: { type: 'object' } },
          notes: { type: 'array', items: { type: 'string' } },
          resolvedRoot: { type: 'string' },
          defaultDestination: { type: 'string' },
        },
        required: ['session', 'groups'],
        additionalProperties: false,
      },
      () => z.object({
        session: z.object({
          id: z.string(),
          title: z.string(),
          cwd: z.string(),
          live: z.boolean(),
        }),
        tree: z.array(z.object({
          id: z.string(),
          title: z.string().optional(),
          cwd: z.string().optional(),
          isSubagent: z.boolean().optional(),
          live: z.boolean().optional(),
        })).optional(),
        groups: z.array(z.object({
          key: z.string(),
          count: z.number(),
          bytes: z.number(),
          items: z.array(z.object({
            path: z.string(),
            bytes: z.number(),
            kind: z.string(),
          })).optional(),
          truncated: z.boolean().optional(),
        })),
        sharedKept: z.array(z.object({
          path: z.string(),
          bytes: z.number(),
          hex: z.string().optional(),
        })).optional(),
        notes: z.array(z.string()).optional(),
        resolvedRoot: z.string().optional(),
        defaultDestination: z.string().optional(),
      }),
      (value) => ({
        session: value.session,
        tree: Array.isArray(value?.tree) ? value.tree : [],
        groups: value.groups ?? [],
        sharedKept: Array.isArray(value?.sharedKept) ? value.sharedKept : [],
        notes: Array.isArray(value?.notes) ? value.notes : [],
        resolvedRoot: typeof value?.resolvedRoot === 'string' ? value.resolvedRoot : '',
        defaultDestination: typeof value?.defaultDestination === 'string' ? value.defaultDestination : '',
      }),
    );

    const backupSchema = {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        keys: { type: ['array', 'null'], items: { type: 'string', enum: GROUP_KEYS } },
        destination: { type: 'string' },
      },
      required: ['enabled', 'keys', 'destination'],
      additionalProperties: false,
    };
    const backupZod = () => z.object({
      enabled: z.boolean(),
      keys: z.array(z.string()).nullable(),
      destination: z.string(),
    });

    const settingsCodec = strictJsonCodec(
      '@local/dsh-session-delete-v5#settings',
      {
        type: 'object',
        properties: {
          backup: backupSchema,
          delete: deleteFlagsSchema,
          sessionsRoot: { type: 'string' },
          resolvedRoot: { type: 'string' },
          resolvedHome: { type: 'string' },
          defaultDestination: { type: 'string' },
        },
        required: ['backup', 'delete', 'sessionsRoot', 'resolvedRoot', 'defaultDestination'],
        additionalProperties: false,
      },
      () => z.object({
        backup: backupZod(),
        delete: z.object({
          session: z.boolean(),
          cache: z.boolean(),
          attachments: z.boolean(),
          spill: z.boolean(),
          artifacts: z.boolean(),
        }),
        sessionsRoot: z.string(),
        resolvedRoot: z.string(),
        resolvedHome: z.string().optional(),
        defaultDestination: z.string(),
      }),
      (value) => value,
    );

    const settingsInputCodec = strictJsonCodec(
      '@local/dsh-session-delete-v5#settingsInput',
      {
        type: 'object',
        properties: {
          backup: {
            type: 'object',
            properties: {
              enabled: { type: 'boolean' },
              keys: { type: ['array', 'null'], items: { type: 'string', enum: GROUP_KEYS } },
              destination: { type: 'string' },
            },
            additionalProperties: false,
          },
          delete: deleteFlagsSchema,
          sessionsRoot: { type: 'string' },
        },
        additionalProperties: false,
      },
      () => z.object({
        backup: z.object({
          enabled: z.boolean(),
          keys: z.array(z.string()).nullable(),
          destination: z.string(),
        }),
        delete: deleteFlagsZod(),
        sessionsRoot: z.string(),
      }),
    );

    const CONTRIBUTION = {
      package: '@local/dsh-session-delete-v5',
      descriptors: [
        {
          id: '@local/dsh-session-delete-v5#sessionDelete/inspect',
          service: 'sessionDelete',
          namespace: 'sessionDelete',
          method: 'inspect',
          description: 'Preview every file a session produced: logs, projection cache, attachments, spill files and workspace artifacts.',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'sessionId', wire: 'sessionId', description: 'Session to inspect.', source: 'json', codec: stringCodec, strictCodec: stringCodec },
          ],
          cancellation: { parameter: 'signal' },
          result: inspectResultCodec,
        },
        {
          id: '@local/dsh-session-delete-v5#sessionDelete/deleteSession',
          service: 'sessionDelete',
          namespace: 'sessionDelete',
          method: 'deleteSession',
          description: 'Delete a stored session with everything it produced, backing the files up first when enabled.',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'sessionId', wire: 'sessionId', description: 'Session to delete.', source: 'json', codec: stringCodec, strictCodec: stringCodec },
            { name: 'options', wire: 'options', description: 'Per-deletion overrides.', source: 'json', codec: optionsCodec, strictCodec: optionsCodec },
          ],
          cancellation: { parameter: 'signal' },
          result: deleteResultCodec,
        },
        {
          id: '@local/dsh-session-delete-v5#sessionDelete/readConfig',
          service: 'sessionDelete',
          namespace: 'sessionDelete',
          method: 'readConfig',
          description: 'Read the effective deletion and backup settings.',
          invocation: { kind: 'direct' },
          parameters: [],
          cancellation: { parameter: 'signal' },
          result: settingsCodec,
        },
        {
          id: '@local/dsh-session-delete-v5#sessionDelete/saveConfig',
          service: 'sessionDelete',
          namespace: 'sessionDelete',
          method: 'saveConfig',
          description: 'Persist deletion and backup settings through the profile configuration editor.',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'config', wire: 'config', description: 'Complete settings object.', source: 'json', codec: settingsInputCodec, strictCodec: settingsInputCodec },
          ],
          cancellation: { parameter: 'signal' },
          result: settingsCodec,
        },
      ],
    };

    // --- Icons ------------------------------------------------------------------
    function TrashIcon() {
      return h('svg', {
        viewBox: '0 0 20 20', width: 16, height: 16, 'aria-hidden': true,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.3,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }, [
        h('path', { key: 'lid', d: 'M4.5 6.5h11' }),
        h('path', { key: 'handle', d: 'M8.25 6.5V4a.5.5 0 0 1 .5-.5h2.5a.5.5 0 0 1 .5.5v2.5' }),
        h('path', { key: 'body', d: 'M6 6.5l.55 9.1a1.25 1.25 0 0 0 1.25 1.15h4.4a1.25 1.25 0 0 0 1.25-1.15L14 6.5' }),
        h('path', { key: 'v1', d: 'M8.25 9.25v5' }),
        h('path', { key: 'v2', d: 'M11.75 9.25v5' }),
      ]);
    }

    // --- Shared styles ----------------------------------------------------------
    const CSS = `
.sd-style-host { display: none; }
.sd-menu-item {
  display: flex; align-items: center; gap: 8px; width: 100%;
  border: none; border-top: 1px solid var(--dsw-alias-border-l1);
  background: transparent; cursor: pointer;
  padding: 6px 10px; font: inherit; text-align: left;
  color: var(--dsw-alias-state-error-primary, #e5484d) !important;
  border-radius: 6px;
}
.sd-menu-item:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #e5484d) 12%, transparent); }
.sd-menu-item:focus-visible { outline: 2px solid var(--dsw-alias-state-error-primary, #e5484d); outline-offset: -2px; }
.sd-menu-item[disabled] { opacity: .55; cursor: default; }

.sd-modal-backdrop {
  position: fixed; inset: 0; z-index: 2147482000;
  display: flex; align-items: center; justify-content: center;
  background: color-mix(in srgb, #000 42%, transparent);
  padding: 24px; pointer-events: auto;
}
.sd-modal {
  width: min(680px, 100%); max-height: min(84vh, 760px); overflow: auto;
  background: var(--dsw-alias-bg-elevated, #1b1b1f);
  color: var(--dsw-alias-text-primary, #e8e8ea);
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px; padding: 20px 22px 16px;
  box-shadow: 0 24px 64px rgba(0,0,0,.45);
}
.sd-modal-title { margin: 0 0 6px; font-size: 16px; font-weight: 600; }
.sd-modal-desc { margin: 0 0 14px; font-size: 13px; line-height: 1.55; color: var(--dsw-alias-text-secondary, #b6b6bd); }
.sd-section-label { margin: 14px 0 8px; font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--dsw-alias-text-tertiary, #8f8f98); }
.sd-group { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; padding: 8px 10px; margin-bottom: 8px; }
.sd-group-row { display: flex; align-items: center; gap: 10px; }
.sd-group-row label { display: flex; align-items: center; gap: 8px; flex: 1; font-size: 13px; cursor: pointer; }
.sd-group-meta { font-size: 12px; color: var(--dsw-alias-text-tertiary, #8f8f98); white-space: nowrap; }
.sd-group-empty { font-size: 12px; color: var(--dsw-alias-text-tertiary, #8f8f98); }
.sd-item-list { margin: 8px 0 0; padding: 0; list-style: none; max-height: 190px; overflow: auto; border-top: 1px dashed var(--dsw-alias-border-l1); padding-top: 8px; }

/* Two independent axes: what gets deleted, and what gets backed up first. */
.sd-matrix { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; overflow: hidden; margin-bottom: 10px; }
.sd-matrix-head, .sd-matrix-row {
  display: grid; grid-template-columns: minmax(0, 1fr) 96px 96px;
  align-items: center; gap: 8px; padding: 8px 12px;
}
.sd-matrix-head {
  font-size: 11.5px; letter-spacing: .03em; color: var(--dsw-alias-text-tertiary, #8f8f98);
  background: color-mix(in srgb, currentColor 6%, transparent);
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.sd-matrix-row { border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-border-l1) 60%, transparent); font-size: 13px; }
.sd-matrix-row:last-child { border-bottom: none; }
.sd-matrix-cell { display: flex; align-items: center; justify-content: center; gap: 6px; }
.sd-matrix-label { display: flex; align-items: center; gap: 8px; min-width: 0; flex-wrap: wrap; }
.sd-matrix-meta { font-size: 11.5px; color: var(--dsw-alias-text-tertiary, #8f8f98); white-space: nowrap; }
.sd-matrix-list { grid-column: 1 / -1; }
.sd-axis-hint { margin: 0 0 8px; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-text-secondary, #b6b6bd); }
.sd-item { font-family: var(--dsw-alias-font-mono, ui-monospace, monospace); font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-text-secondary, #b6b6bd); word-break: break-all; }
.sd-notes { margin: 8px 0 0; padding-left: 18px; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-text-secondary, #b6b6bd); }
.sd-modal-warning {
  margin: 12px 0 0; padding: 8px 10px; border-radius: 8px; font-size: 12.5px; line-height: 1.6;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.sd-modal-hint { margin: 6px 0 0; font-size: 12px; color: var(--dsw-alias-text-tertiary, #8f8f98); word-break: break-all; }
.sd-modal-error { margin: 10px 0 0; font-size: 12.5px; color: var(--dsw-alias-state-error-primary); white-space: pre-wrap; }
.sd-switch-row { display: flex; align-items: center; gap: 10px; margin: 14px 0 0; font-size: 13px; cursor: pointer; }
.sd-switch {
  position: relative; width: 34px; height: 20px; border-radius: 999px; border: none; cursor: pointer;
  background: var(--dsw-alias-border-l2, #3a3a42); transition: background .15s ease; flex: none;
}
.sd-switch[data-on="true"] { background: var(--dsw-alias-state-error-primary); }
.sd-switch-thumb {
  position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;
  background: #fff; transition: transform .15s ease;
}
.sd-switch[data-on="true"] .sd-switch-thumb { transform: translateX(14px); }
.sd-modal-footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; }
.sd-btn {
  border: 1px solid var(--dsw-alias-border-l2, #3a3a42); background: transparent; color: inherit;
  border-radius: 8px; padding: 6px 14px; font: inherit; font-size: 13px; cursor: pointer;
}
.sd-btn:hover { background: color-mix(in srgb, currentColor 10%, transparent); }
.sd-btn[disabled] { opacity: .5; cursor: default; }
.sd-btn-danger { border-color: var(--dsw-alias-state-error-primary); background: var(--dsw-alias-state-error-primary); color: #fff; }
.sd-btn-danger:hover { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 85%, #000); }
.sd-btn-link { border: none; background: none; color: var(--dsw-alias-link-primary, #7aa2f7); padding: 0; font-size: 12px; cursor: pointer; }

.sd-settings { display: flex; flex-direction: column; gap: 14px; max-width: 720px; }
.sd-settings h3 { margin: 0; font-size: 14px; font-weight: 600; }
.sd-settings p.sd-hint { margin: 0; font-size: 12px; color: var(--dsw-alias-text-tertiary, #8f8f98); }
.sd-settings-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sd-field { display: flex; flex-direction: column; gap: 6px; }
.sd-field-label { font-size: 12.5px; font-weight: 600; }
.sd-input, .sd-select {
  border: 1px solid var(--dsw-alias-border-l2, #3a3a42); background: var(--dsw-alias-bg-input, #232329);
  color: inherit; border-radius: 8px; padding: 6px 10px; font: inherit; font-size: 13px; width: 100%;
}
.sd-input-row { display: flex; gap: 8px; }
.sd-settings-actions { display: flex; align-items: center; gap: 12px; }
.sd-status { font-size: 12.5px; }
.sd-status-ok { color: var(--dsw-alias-state-success-primary, #4ec9a0); }
.sd-status-err { color: var(--dsw-alias-state-error-primary); }
`;

    function Styles() {
      return h('style', { className: 'sd-style-host', dangerouslySetInnerHTML: { __html: CSS } });
    }

    function friendlyError(reason, t) {
      const code = typeof reason?.rpcCode === 'string' ? reason.rpcCode : '';
      const message = reason instanceof Error ? reason.message : String(reason);
      if (code === 'session-delete/invalid-destination') return t('error.invalidDestination');
      if (code === 'session-delete/invalid-request') return t('error.invalidRequest');
      if (code === 'session-delete/backup-failed') return t('error.backupFailed', { message });
      if (code === 'session-delete/session-live') return t('error.sessionLive');
      if (code === 'session-delete/session-live-busy') return t('error.sessionLiveBusy');
      if (code === 'session-delete/not-found') return t('error.notFound');
      if (code === 'session-delete/root-unavailable') return t('error.rootUnavailable');
      if (code === 'session-delete/persistence-unavailable') return t('error.persistenceUnavailable');
      if (code === 'session-delete/config-unavailable') return t('error.configUnavailable');
      return t('error.default', { message });
    }

    // --- The "…" menu row --------------------------------------------------------
    // The owner hands out `[state, setOpen]` through useMenuOpenState (see the shipped
    // example); older builds may expose a bare function or an object instead, so every
    // shape is accepted here and normalized to a single `close(false)` call.
    function menuDismiss(handle) {
      if (handle === null || handle === undefined) return null;
      if (Array.isArray(handle)) {
        return typeof handle[1] === 'function' ? (value) => handle[1](value) : null;
      }
      if (typeof handle === 'function') return (value) => handle(value);
      for (const name of ['setOpen', 'setMenuOpen', 'close', 'dismiss', 'hide']) {
        if (typeof handle[name] === 'function') return (value) => handle[name](value);
      }
      return null;
    }

    function DeleteSessionMenuItem(props) {
      const { sessionId, displayTitle, useMenuOpenState, requestDelete, t } = props;
      const open = useMenuOpenState ? useMenuOpenState() : null;
      return h('button', {
        type: 'button',
        className: 'sd-menu-item',
        role: 'menuitem',
        onClick: () => {
          const close = menuDismiss(open);
          if (close !== null) {
            try {
              close(false);
            } catch {
              // Closing is cosmetic: the dialog is what the user asked for.
            }
          }
          requestDelete(sessionId, displayTitle);
        },
      }, h(TrashIcon), h('span', null, t('menu.deleteSession')));
    }

    // --- The confirmation dialog -------------------------------------------------
    // One row, two independent checkboxes: delete this category / back it up.
    function MatrixRow({ group, del, bak, disabled, onToggleDel, onToggleBak, t }) {
      const [expanded, setExpanded] = React.useState(false);
      const items = group.items ?? [];
      const label = t(`confirm.group.${group.key}`);
      const empty = group.count === 0;
      return h('div', { className: 'sd-matrix-row' },
        h('div', { className: 'sd-matrix-label' },
          h('span', null, label),
          h('span', { className: 'sd-matrix-meta' },
            empty
              ? t('confirm.group.empty')
              : t('confirm.group.meta', { count: group.count, bytes: formatBytes(group.bytes) })),
          empty || items.length === 0
            ? null
            : h('button', {
                type: 'button',
                className: 'sd-btn-link',
                onClick: () => setExpanded((value) => !value),
              }, expanded ? t('confirm.collapse') : t('confirm.expand')),
        ),
        h('div', { className: 'sd-matrix-cell' },
          h('input', {
            type: 'checkbox',
            checked: del && !empty,
            disabled: empty || disabled,
            'aria-label': `${label} · ${t('confirm.columnDelete')}`,
            onChange: () => onToggleDel(group.key, !del),
          })),
        h('div', { className: 'sd-matrix-cell' },
          h('input', {
            type: 'checkbox',
            checked: bak && !empty,
            disabled: empty || disabled,
            'aria-label': `${label} · ${t('confirm.columnBackup')}`,
            onChange: () => onToggleBak(group.key, !bak),
          })),
        expanded && items.length > 0
          ? h('ul', { className: 'sd-item-list sd-matrix-list' },
              items.map((item) => h('li', { key: item.path, className: 'sd-item' }, `${item.path} (${formatBytes(item.bytes)})`)),
              group.truncated ? h('li', { className: 'sd-item' }, t('confirm.truncated', { count: items.length })) : null)
          : null,
      );
    }

    function MatrixHead({ t }) {
      return h('div', { className: 'sd-matrix-head' },
        h('span', null, t('confirm.header')),
        h('span', { className: 'sd-matrix-cell' }, t('confirm.columnDelete')),
        h('span', { className: 'sd-matrix-cell' }, t('confirm.columnBackup')),
      );
    }

    function DeleteConfirmDialog(props) {
      const { useDeleteRequest, settleDeleteRequest, inspectSession, performDelete, readSettings, t } = props;
      const request = useStore(useDeleteRequest);
      const [state, setState] = React.useState('idle');
      const [preview, setPreview] = React.useState(null);
      const [settings, setSettings] = React.useState(null);
      const [del, setDel] = React.useState({});
      const [bak, setBak] = React.useState({});
      const [busy, setBusy] = React.useState(false);
      const [error, setError] = React.useState(null);
      const [result, setResult] = React.useState(null);

      const close = React.useCallback(() => {
        settleDeleteRequest();
      }, [settleDeleteRequest]);

      const sessionId = request?.sessionId ?? null;

      React.useEffect(() => {
        if (sessionId === null) {
          setState('idle');
          setPreview(null);
          setSettings(null);
          setDel({});
          setBak({});
          setError(null);
          setResult(null);
          setBusy(false);
          return undefined;
        }
        let cancelled = false;
        setState('loading');
        setError(null);
        setResult(null);
        Promise.all([inspectSession(sessionId), readSettings()])
          .then(([nextPreview, nextSettings]) => {
            if (cancelled) return;
            setPreview(nextPreview);
            setSettings(nextSettings);
            const delFlags = {};
            for (const key of GROUP_KEYS) delFlags[key] = nextSettings.delete[key] !== false;
            setDel(delFlags);
            // Backup is an explicit per-deletion choice: the column always starts
            // empty so "I did not check backup" can never mean "it got backed up".
            const bakFlags = {};
            for (const key of GROUP_KEYS) bakFlags[key] = false;
            setBak(bakFlags);
            setState('ready');
          })
          .catch((reason) => {
            if (cancelled) return;
            setError(friendlyError(reason, t));
            setState('failed');
          });
        return () => {
          cancelled = true;
        };
      }, [sessionId, inspectSession, readSettings, t]);

      React.useEffect(() => {
        if (sessionId === null) return undefined;
        const onKeyDown = (event) => {
          if (event.key === 'Escape' && !busy) {
            event.stopPropagation();
            close();
          }
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
      }, [sessionId, busy, close]);

      if (sessionId === null) return null;

      const title = request?.displayTitle || preview?.session?.title || sessionId;

      const toggleKey = (setter) => (key, value) => {
        setter((current) => ({ ...current, [key]: value }));
      };

      const submit = async () => {
        const deleteKeys = GROUP_KEYS.filter((key) => del[key] === true);
        const backupKeys = GROUP_KEYS.filter((key) => bak[key] === true);
        if (deleteKeys.length === 0) {
          setError(t('error.invalidRequest'));
          return;
        }
        setBusy(true);
        setError(null);
        try {
          const outcome = await performDelete(sessionId, {
            backup: backupKeys.length > 0,
            deleteKeys,
            backupKeys,
            destination: settings?.backup?.destination ?? '',
          });
          setResult(outcome);
          setState('done');
        } catch (reason) {
          setError(friendlyError(reason, t));
        } finally {
          setBusy(false);
        }
      };

      const body = [];
      body.push(h('h2', { key: 'title', className: 'sd-modal-title' }, state === 'done' ? t('confirm.done.title') : t('confirm.title')));
      body.push(h('p', { key: 'desc', className: 'sd-modal-desc' },
        state === 'done' ? title : t('confirm.desc', { title })));

      if (state === 'loading') {
        body.push(h('p', { key: 'loading', className: 'sd-modal-hint' }, t('confirm.loading')));
      }

      if ((state === 'ready' || state === 'failed') && preview !== null) {
        if (preview.tree.length > 1) {
          body.push(h('p', { key: 'tree', className: 'sd-modal-hint' }, t('confirm.treeCount', { count: preview.tree.length - 1 })));
        }
        body.push(h('div', { key: 'matrix', className: 'sd-matrix' },
          h(MatrixHead, { key: 'head', t }),
          preview.groups.map((group) => h(MatrixRow, {
            key: group.key,
            group,
            del: del[group.key] === true,
            bak: bak[group.key] === true,
            disabled: busy,
            onToggleDel: toggleKey(setDel),
            onToggleBak: toggleKey(setBak),
            t,
          }))));
        if (preview.sharedKept.length > 0) {
          body.push(h('p', { key: 'shared', className: 'sd-modal-hint' }, t('confirm.sharedKept', { count: preview.sharedKept.length })));
        }
        const destination = (settings?.backup?.destination ?? '') !== ''
          ? settings.backup.destination
          : (preview.defaultDestination || settings?.defaultDestination || '');
        const backupCount = GROUP_KEYS.filter((key) => bak[key] === true).length;
        body.push(h('p', { key: 'dest', className: 'sd-modal-hint' },
          backupCount === 0 ? t('confirm.noBackupHint') : t('confirm.backupHint', { path: destination })));
        if (preview.notes.length > 0) {
          body.push(h('div', { key: 'notes-label', className: 'sd-section-label' }, t('confirm.notes')));
          body.push(h('ul', { key: 'notes', className: 'sd-notes' }, preview.notes.map((note, index) => h('li', { key: String(index) }, note))));
        }
        body.push(h('p', { key: 'warning', className: 'sd-modal-warning' }, t('confirm.warning')));
      }

      if (state === 'done' && result !== null) {
        const report = result.report;
        body.push(h('p', { key: 'summary', className: 'sd-modal-desc' }, t('confirm.done.summary', {
          sessions: report.sessions,
          cache: report.cache,
          attachments: report.attachments,
          spill: report.spill,
          artifacts: report.artifacts,
          bytes: formatBytes(report.bytes),
        })));
        body.push(h('p', { key: 'backup-path', className: 'sd-modal-hint' },
          result.backupPath === null ? t('confirm.done.noBackup') : t('confirm.done.backup', { path: result.backupPath })));
        if (result.keptSharedAttachments.length > 0) {
          body.push(h('p', { key: 'kept', className: 'sd-modal-hint' }, t('confirm.done.kept', { count: result.keptSharedAttachments.length })));
        }
        if (result.errors.length > 0) {
          body.push(h('p', { key: 'errs-label', className: 'sd-section-label' }, t('confirm.done.errors')));
          body.push(h('ul', { key: 'errs', className: 'sd-notes' }, result.errors.slice(0, 12).map((line, index) => h('li', { key: String(index) }, line))));
        }
      }

      if (error !== null) body.push(h('p', { key: 'error', className: 'sd-modal-error' }, error));

      const footer = state === 'done'
        ? [h('button', { key: 'close', type: 'button', className: 'sd-btn', onClick: close }, t('confirm.close'))]
        : [
            h('button', { key: 'cancel', type: 'button', className: 'sd-btn', disabled: busy, onClick: close }, t('cancel')),
            h('button', {
              key: 'go',
              type: 'button',
              className: 'sd-btn sd-btn-danger',
              disabled: busy || state !== 'ready',
              onClick: submit,
            }, busy ? t('confirm.pending') : t('confirm.action')),
          ];
      body.push(h('div', { key: 'footer', className: 'sd-modal-footer' }, footer));

      return h('div', {
        className: 'sd-modal-backdrop',
        role: 'presentation',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget && !busy) close();
        },
      }, h('div', { className: 'sd-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('confirm.title') },
        h(Styles), body));
    }

    // --- Settings page ------------------------------------------------------------
    function Switch({ on, onToggle, disabled }) {
      return h('button', {
        type: 'button',
        className: 'sd-switch',
        'data-on': String(on === true),
        'aria-pressed': String(on === true),
        disabled: disabled === true,
        onClick: () => onToggle(!(on === true)),
      }, h('span', { className: 'sd-switch-thumb' }));
    }

    function DeleteSettingsPage(props) {
      const { readSettings, saveSettings, pickDirectory, t } = props;
      const [settings, setSettings] = React.useState(null);
      const [error, setError] = React.useState(null);
      const [saved, setSaved] = React.useState(false);
      const [busy, setBusy] = React.useState(false);

      React.useEffect(() => {
        let cancelled = false;
        readSettings()
          .then((value) => {
            if (!cancelled) setSettings(value);
          })
          .catch((reason) => {
            if (!cancelled) setError(t('settings.loadFailed', { message: reason instanceof Error ? reason.message : String(reason) }));
          });
        return () => {
          cancelled = true;
        };
      }, [readSettings, t]);

      if (settings === null) {
        return h('div', { className: 'sd-settings' }, h(Styles),
          h('p', { className: 'sd-hint' }, error ?? t('confirm.loading')));
      }

      const setBackup = (patch) => {
        setSettings((current) => ({ ...current, backup: { ...current.backup, ...patch } }));
        setSaved(false);
      };
      const setDelete = (key, value) => {
        setSettings((current) => ({ ...current, delete: { ...current.delete, [key]: value } }));
        setSaved(false);
      };
      const chooseDestination = async () => {
        try {
          const picked = await pickDirectory();
          if (typeof picked === 'string' && picked !== '') setBackup({ destination: picked });
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : t('settings.pickUnavailable'));
        }
      };
      const save = async () => {
        const root = settings.resolvedRoot ?? '';
        const destination = (settings.backup.destination ?? '').trim();
        if (destination !== '' && root !== '' && destination.toLowerCase().startsWith(root.toLowerCase())) {
          setError(t('error.invalidDestination'));
          return;
        }
        if (!GROUP_KEYS.some((key) => settings.delete[key] === true)) {
          setError(t('settings.atLeastOne'));
          return;
        }
        setBusy(true);
        setError(null);
        setSaved(false);
        try {
          const next = await saveSettings({
            backup: settings.backup,
            delete: settings.delete,
            sessionsRoot: settings.sessionsRoot,
          });
          setSettings(next);
          setSaved(true);
        } catch (reason) {
          setError(friendlyError(reason, t));
        } finally {
          setBusy(false);
        }
      };

      const rows = [];
      rows.push(h('h3', { key: 'headline' }, t('settings.headline')));

      rows.push(h('div', { key: 'matrix-label', className: 'sd-section-label' }, t('settings.deleteHeader')));
      rows.push(h('p', { key: 'matrix-hint', className: 'sd-axis-hint' }, t('settings.matrixHint')));
      rows.push(h('div', { key: 'matrix', className: 'sd-matrix' },
        GROUP_KEYS.map((key) => h('div', { key: `row-${key}`, className: 'sd-settings-row' },
          h('span', { className: 'sd-field-label' }, t(`settings.delete.${key}`)),
          h(Switch, { on: settings.delete[key] === true, onToggle: (value) => setDelete(key, value) })),
        ),
      ));
      rows.push(h('p', { key: 'backup-note', className: 'sd-hint' }, t('settings.backupOptIn')));
      rows.push(h('div', { key: 'destination', className: 'sd-field' },
        h('span', { className: 'sd-field-label' }, t('settings.destinationLabel')),
        h('div', { className: 'sd-input-row' },
          h('input', {
            className: 'sd-input',
            type: 'text',
            value: settings.backup.destination,
            placeholder: t('settings.destinationPlaceholder', { path: settings.defaultDestination }),
            onChange: (event) => setBackup({ destination: event.target.value }),
          }),
          h('button', { type: 'button', className: 'sd-btn', onClick: chooseDestination }, t('settings.pick')),
        ),
        settings.backup.destination !== ''
          ? h('button', {
              type: 'button',
              className: 'sd-btn',
              style: { alignSelf: 'flex-start', padding: '3px 10px' },
              onClick: () => setBackup({ destination: '' }),
            }, t('settings.destinationClear'))
          : null,
        h('p', { className: 'sd-hint' }, t('settings.destinationWarning', { root: settings.resolvedRoot })),
      ));

      rows.push(h('div', { key: 'root', className: 'sd-field' },
        h('span', { className: 'sd-field-label' }, t('settings.sessionsRootLabel')),
        h('input', {
          className: 'sd-input',
          type: 'text',
          value: settings.sessionsRoot,
          placeholder: settings.resolvedRoot,
          onChange: (event) => {
            setSettings((current) => ({ ...current, sessionsRoot: event.target.value }));
            setSaved(false);
          },
        }),
        h('p', { className: 'sd-hint' }, t('settings.resolvedRoot', { path: settings.resolvedRoot })),
        settings.resolvedHome
          ? h('p', { className: 'sd-hint' }, t('settings.resolvedHome', { path: settings.resolvedHome }))
          : null,
      ));

      rows.push(h('div', { key: 'actions', className: 'sd-settings-actions' },
        h('button', { type: 'button', className: 'sd-btn', disabled: busy, onClick: save },
          busy ? t('settings.saving') : t('settings.save')),
        saved ? h('span', { className: 'sd-status sd-status-ok', role: 'status' }, t('settings.saved')) : null,
      ));
      if (error !== null) rows.push(h('p', { key: 'error', className: 'sd-status sd-status-err', role: 'alert' }, error));

      return h('div', { className: 'sd-settings' }, h(Styles), rows);
    }

    // --- Plugin apply -------------------------------------------------------------
    async function apply(ctx) {
      const t = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'session-delete: dictionaries');

      const remote = ctx.get('remote');
      if (remote === undefined || typeof remote.$mount !== 'function') {
        throw new Error('session-delete: the client Remote service is unavailable');
      }
      const unmount = await remote.$mount(CONTRIBUTION);
      ctx.effect(() => () => unmount(), 'session-delete: remote contribution');

      const api = ctx.get('remote.sessionDelete');
      if (api === undefined) {
        throw new Error('session-delete: the remote.sessionDelete namespace did not mount');
      }

      const call = async (invocation) => {
        const result = await invocation();
        if (!result || !result.ok) {
          const failure = result && result.error ? result.error : { code: 'gateway/internal', message: String(result) };
          const error = new Error(failure.message);
          error.rpcCode = failure.code;
          throw error;
        }
        return result.value;
      };

      const inspectSession = (sessionId) => call(() => api.inspect(sessionId));
      const performDelete = (sessionId, options) => call(() => api.deleteSession(sessionId, options ?? {}));
      const readSettings = () => call(() => api.readConfig());
      const saveSettings = (patch) => call(() => api.saveConfig(patch));

      const deleteRequest = createStore(null);
      const requestDelete = (sessionId, displayTitle) => deleteRequest.set({ sessionId, displayTitle });
      const settleDeleteRequest = () => deleteRequest.set(null);

      const pickDirectory = () => {
        const uiWorkspace = ctx.get('uiWorkspace');
        if (uiWorkspace !== undefined && typeof uiWorkspace.pickDirectory === 'function') {
          return uiWorkspace.pickDirectory();
        }
        return Promise.resolve(null);
      };

      // The rows live outside this plugin's overlay, so the stylesheet has to exist
      // before any dialog is mounted — otherwise the "…" menu row stays unstyled
      // until the first dialog has been opened once.
      ctx.effect(() => {
        if (typeof document === 'undefined' || document.head === null) return () => {};
        const STYLE_ID = 'session-delete-styles';
        if (document.getElementById(STYLE_ID) === null) {
          const node = document.createElement('style');
          node.id = STYLE_ID;
          node.textContent = CSS;
          document.head.appendChild(node);
        }
        return () => {
          const node = document.getElementById(STYLE_ID);
          if (node !== null) node.remove();
        };
      }, 'session-delete: stylesheet');

      // 1. The "Delete session" row in the session "…" menu.
      ctx.slots.inject('sidebar.workspaces.session.menu.item', () => ctx.slots.register({
        name: 'sidebar.workspaces.session.menu.item',
        id: 'session-delete',
        order: 500,
        locale: NS,
        inject: () => ({ requestDelete }),
      }, DeleteSessionMenuItem));

      // 2. The confirmation dialog, owned by the frame-wide overlay.
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'session-delete.confirm',
        locale: NS,
        inject: () => ({
          useDeleteRequest: deleteRequest,
          settleDeleteRequest,
          inspectSession,
          performDelete,
          readSettings,
        }),
      }, DeleteConfirmDialog));

      // 3. The settings page.
      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'session-delete',
        order: 30,
        label: () => t('settings.title'),
        locale: NS,
        inject: () => ({ readSettings, saveSettings, pickDirectory }),
      }, DeleteSettingsPage));
    }

    return {
      name: '@local/dsh-session-delete-v5',
      inject: ['slots', 'locale', 'remote'],
      apply,
    };
  },
});
