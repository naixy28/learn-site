/**
 * 中英对照块。正文里这样写：
 *
 * > [en] skills/arena/SKILL.md
 * > English original, quoted word for word.
 * >
 * > [zh] 中文解读。
 *
 * 第一行 [en] 后面是 pstack 仓库里的相对路径，构建时变成指向公开仓库的链接。
 * [zh] 之前的段落是英文原句，之后的是中文。输出的结构和 bilingual.ts 认的 .bi 块一样。
 */
type MdastNode = {
  type: string;
  value?: string;
  url?: string;
  children?: MdastNode[];
  data?: Record<string, unknown>;
};

type VFileLike = { path?: string };

const REPO = 'https://github.com/cursor/plugins/blob/main/pstack/';

function firstText(node: MdastNode | undefined): MdastNode | null {
  if (!node || node.type !== 'paragraph') return null;
  const child = node.children?.[0];
  return child && child.type === 'text' ? child : null;
}

function transform(node: MdastNode, file: VFileLike): MdastNode | null {
  const children = node.children ?? [];
  const head = firstText(children[0]);
  if (!head?.value?.startsWith('[en]')) return null;

  const newline = head.value.indexOf('\n');
  const firstLine = newline === -1 ? head.value : head.value.slice(0, newline);
  const path = firstLine.slice(4).trim();
  if (!path) throw new Error(`[en] 后面缺少原文路径（${file.path ?? '未知文件'}）`);
  head.value = newline === -1 ? '' : head.value.slice(newline + 1);
  const rest = [...children];
  if (head.value === '' && (rest[0].children?.length ?? 0) === 1) rest.shift();
  else if (head.value === '') rest[0].children = rest[0].children!.slice(1);

  const zhIndex = rest.findIndex((child) => firstText(child)?.value?.startsWith('[zh]'));
  if (zhIndex === -1) throw new Error(`对照块缺少 [zh] 段（${path}，${file.path ?? '未知文件'}）`);
  const zhHead = firstText(rest[zhIndex])!;
  zhHead.value = zhHead.value!.slice(4).replace(/^\s+/, '');
  const en = rest.slice(0, zhIndex);
  const zh = rest.slice(zhIndex);
  if (en.length === 0) throw new Error(`对照块没有英文原句（${path}）`);

  const href = /^https?:\/\//.test(path) ? path : REPO + path;
  return {
    type: 'biBlock',
    data: { hName: 'div', hProperties: { className: ['bi'] } },
    children: [
      {
        type: 'blockquote',
        data: { hProperties: { className: ['bi-en'], lang: 'en' } },
        children: [
          ...en,
          {
            type: 'paragraph',
            data: { hProperties: { className: ['bi-src'] } },
            children: [
              {
                type: 'link',
                url: href,
                data: { hProperties: { target: '_blank', rel: 'noopener noreferrer' } },
                children: [{ type: 'text', value: path.replace(REPO, '') }],
              },
            ],
          },
        ],
      },
      {
        type: 'biZh',
        data: { hName: 'div', hProperties: { className: ['bi-zh'] } },
        children: zh,
      },
    ],
  };
}

export function remarkBi() {
  return (tree: MdastNode, file: VFileLike) => {
    const walk = (node: MdastNode) => {
      if (!node.children) return;
      node.children = node.children.map((child) => {
        if (child.type === 'blockquote') {
          const next = transform(child, file);
          if (next) return next;
        }
        walk(child);
        return child;
      });
    };
    walk(tree);
  };
}
