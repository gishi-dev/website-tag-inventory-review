export const versions = {
  A: 'A 初版（掲載表）',
  B: 'B 改訂版',
  T1: '教材 1｜入力欄のないページ',
  T2: '教材 2｜契約終了と掲載',
  T3: '教材 3｜撤去の報告と確認',
  T4: '教材 4｜社内の担当',
  T5: '教材 5｜用途と受け取れる情報',
};

export const labels = {
  name: '名前', input: '入力欄の有無', next: '次に開くページ', urlItems: 'URLに入る項目',
  purpose: '用途', provider: '提供元', pages: '掲載ページ', receives: '受け取れる情報',
  contract: '契約の状態', owner: '社内の担当', verifiedOn: '外したことを確かめた日',
};
export const columns = {
  pages: ['name', 'input', 'next', 'urlItems'],
  tags: ['name', 'purpose', 'provider', 'pages', 'receives', 'contract', 'owner', 'verifiedOn'],
};
export const staff = [
  'E01 Web担当', 'E02 サイト運用', 'E03 総務', 'E04 営業責任者', 'E05 広報',
  'E06 契約担当', 'E07 制作進行', 'E08 情報管理', 'E09 顧客対応', 'E10 業務責任者',
];
export const contacts = ['制作会社の窓口', '提供元の窓口'];
export const evidence = ['契約書', '管理画面', '制作会社の回答', '提供元の案内', '掲載ページの目視'];
export const actions = ['外す', '残す', '確かめる'];
export const enums = { input: ['あり', 'なし'], contract: ['契約中', '終了'], owner: staff };
export const disclaimer = '記録上の掲載状況で、実際のサイトのタグの動作・通信・提供元での保管を確かめた結果ではありません。';

export function today() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function dateValue(value) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function clean(value, label, { multiline = false, required = false } = {}) {
  if (value == null) value = '';
  if (typeof value !== 'string') throw Error(label + 'は文字列で入力してください。');
  if (!multiline && /[\r\n\u2028\u2029]/.test(value)) throw Error(label + 'は1行で入力してください。');
  const normalized = value.normalize('NFKC');
  const hostnames = normalized.match(/[\p{L}\p{N}\p{M}-]+(?:\.[\p{L}\p{N}\p{M}-]+)+/gu) || [];
  const dottedHost = /[\p{L}\p{N}\p{M}-]+\u3002[a-z]{2,}(?=$|[^a-z])/iu.test(normalized);
  const foreignHost = dottedHost || hostnames.some(host =>
    host.toLowerCase() !== 'example.invalid' && /\.[\p{L}\p{M}]/u.test(host.split('.').slice(-2).join('.')));
  const urlTargets = normalized.match(/(?:[a-z][a-z0-9+.-]*:\/\/|\/\/)[^\s「」<>"'、。]+/gi) || [];
  const foreignUrl = urlTargets.some(target => {
    try {
      const url = new URL(target, 'https://example.invalid');
      return url.hostname !== 'example.invalid' || url.username || url.password;
    } catch {
      return true;
    }
  });
  const risky = /<\s*script|(?:password|passwd|pwd|api[-_ ]?key|authorization|access[-_ ]?token|パスワード|api[ キー]+)['"”’]?(?:\s*[:=：]\s*|\s+)\S/i;
  const identifier = /[a-z0-9_-]{24,}|\b(?:G|AW|UA|GTM|GT|DC|MC)-[a-z0-9-]{4,}\b/i;
  const address = /\b(?:\d{1,3}\.){3}\d{1,3}\b|(?<![\p{L}\p{N}])(?:[a-f0-9]{0,4}:){2,}[a-f0-9:]{0,}/iu;
  if (foreignUrl || foreignHost || risky.test(normalized) || identifier.test(normalized) || address.test(normalized)) {
    throw Error(label + 'に認証情報・コード・実在の接続先に似た形式があります。架空の記録だけを入力してください。');
  }
  const trimmed = value.trim();
  if (required && !trimmed) throw Error(label + 'を入力してください。');
  if (trimmed.length > (multiline ? 1600 : 160)) throw Error(label + 'が長すぎます。');
  return trimmed || null;
}

export function onlyFields(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => !allowed.includes(key))) {
    throw Error('想定外の項目または形式があります。入力欄の項目を確認してください。');
  }
}

export function normalizeRows(kind, rows) {
  if (!Array.isArray(rows) || rows.length > 100) throw Error('一覧は100行以内で入力してください。');
  const fields = columns[kind];
  const normalized = rows.map(raw => {
    onlyFields(raw, fields);
    return Object.fromEntries(fields.map(key => {
      const label = key === 'name' ? (kind === 'pages' ? 'ページ名' : 'タグ名') : labels[key];
      if (key === 'pages') {
        const values = Array.isArray(raw.pages) ? raw.pages : typeof raw.pages === 'string' ? raw.pages.split('|') : [];
        const pages = values.map(item => clean(item, label, { required: true }));
        if (!pages.length || new Set(pages).size !== pages.length) {
          throw Error('掲載ページを重複なく1件以上指定してください。');
        }
        return [key, pages];
      }
      const value = clean(raw[key], label, { required: key === 'name' });
      if (value && enums[key] && !enums[key].includes(value)) throw Error(label + 'の選択肢を確認してください。');
      if (value && key === 'verifiedOn' && (!dateValue(value) || value > today())) throw Error(label + 'に今日までの正しい日付を入力してください。');
      return [key, value];
    }));
  });
  if (new Set(normalized.map(row => row.name)).size !== normalized.length) throw Error('名前が重複しています。');
  return normalized;
}

export function checkReferences(pages, tags) {
  const names = new Set(pages.map(page => page.name));
  for (const page of pages) {
    if (page.next && !names.has(page.next)) throw Error('次に開くページをページ一覧に追加してください。');
  }
  for (const tag of tags) {
    if (tag.pages.some(name => !names.has(name))) throw Error('掲載ページをページ一覧に追加してください。');
  }
}

export function parseRows(source, kind) {
  const value = source.trimStart();
  if (value[0] === '[' || value[0] === '{') return JSON.parse(value);
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let closed = false;
  for (let i = 0; i <= source.length; i += 1) {
    const character = source[i];
    if (quoted) {
      if (character === undefined) throw Error('CSVの引用符を閉じてください。');
      if (character === '"' && source[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (character === '"') {
        quoted = false;
        closed = true;
      } else {
        field += character;
      }
    } else if (character === ',' || character === '\r' || character === '\n' || character === undefined) {
      row.push(field);
      field = '';
      closed = false;
      if (character !== ',') {
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
        if (character === '\r' && source[i + 1] === '\n') i += 1;
      }
    } else if (!closed && character === '"' && !field) {
      quoted = true;
    } else {
      if (closed || character === '"') throw Error('CSVの引用符の位置を確認してください。');
      field += character;
    }
  }
  const header = rows.shift() || [];
  if (!header.includes('name') || new Set(header).size !== header.length ||
      header.some(key => !columns[kind].includes(key))) throw Error('CSVの見出しを確認してください。');
  return rows.map(values => {
    if (values.length !== header.length) throw Error('CSVの列数をそろえてください。');
    return Object.fromEntries(header.map((key, index) => [key, values[index]]));
  });
}

export function inspect(data, version) {
  const byName = new Map(data.pages.map(page => [page.name, page]));
  return data.tags.flatMap(tag => tag.pages.map(name => {
    const page = byName.get(name);
    const upstream = data.pages.filter(item => item.next === name);
    const downstream = byName.get(page.next) || null;
    const key = JSON.stringify([tag.name, name]);
    const findings = [];
    const unknown = [];
    if (page.input === 'あり') findings.push(['入力欄の有無', 'あり']);
    if (page.input === null) unknown.push('入力欄の有無');
    if (version !== 'A') {
      if (tag.contract === '終了') findings.push(['契約の状態', '終了・掲載先に記録あり']);
      if (page.urlItems && page.urlItems !== 'なし') findings.push(['URLに入る項目', page.urlItems]);
      if (!tag.owner) findings.push(['社内の担当', '空欄']);
      if (!page.urlItems) unknown.push('URLに入る項目');
      for (const field of ['receives', 'contract', 'purpose', 'provider']) {
        if (!tag[field]) unknown.push(labels[field]);
      }
    }
    return { key, tag, page, upstream, downstream, findings, unknown, excluded: version === 'A' && page.input === 'なし' };
  }));
}

export function contextOf({ tag, page, upstream, downstream }) {
  return JSON.stringify({ tag, page, upstream, downstream });
}
