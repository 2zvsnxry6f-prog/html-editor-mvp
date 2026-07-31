import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, readdir, realpath, rename, rm, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { extname, join, relative, resolve, sep } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((value, index, all) => value.startsWith('--') ? [value.slice(2), all[index + 1]] : null).filter(Boolean));
const root = await realpath(resolve(args.root || process.cwd()));
const entry = await realpath(resolve(root, args.entry || 'index.html'));
const port = Number(args.port || 4173);
const allowedOrigins = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`]);
const backupDirectory = join(root, '.editor-backups');
const maxBodySize = 10 * 1024 * 1024;
const mimeTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' };

const isInsideRoot = (path) => {
  const pathRelative = relative(root, path);
  return pathRelative === '' || (!pathRelative.startsWith(`..${sep}`) && pathRelative !== '..');
};

if (!isInsideRoot(entry) || !['.html', '.htm'].includes(extname(entry).toLowerCase())) {
  throw new Error('入口文件必须是项目目录内的 HTML 文件');
}

const hash = (value) => createHash('sha256').update(value).digest('hex');
const sendJson = (response, status, payload) => {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  response.end(JSON.stringify(payload));
};

const readBody = async (request) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBodySize) throw new Error('请求内容超过 10MB');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
};

const createBackup = async (source) => {
  await mkdir(backupDirectory, { recursive: true });
  const timestamp = new Date().toISOString().replaceAll(':', '-');
  const backup = join(backupDirectory, `${entry.split(sep).at(-1)}.${timestamp}.html`);
  await writeFile(backup, source, 'utf8');
  const files = (await readdir(backupDirectory)).filter((name) => name.endsWith('.html')).sort().reverse();
  await Promise.all(files.slice(10).map((name) => rm(join(backupDirectory, name), { force: true })));
  return relative(root, backup);
};

const writeSource = async (html, baseHash) => {
  if (typeof html !== 'string' || !/^<!doctype html>/i.test(html.trim()) || !html.includes('data-editor-canvas')) throw new Error('写入内容不是有效的编辑器 HTML');
  const current = await readFile(entry, 'utf8');
  if (hash(current) !== baseHash) return { conflict: true };
  const backup = await createBackup(current);
  const temporary = `${entry}.editor-tmp-${process.pid}`;
  try {
    await writeFile(temporary, html, 'utf8');
    await rename(temporary, entry);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
  return { conflict: false, backup, hash: hash(html) };
};

const serveStatic = async (request, response, pathname) => {
  const requested = pathname === '/' ? '/index.html' : pathname;
  const resolvedPath = resolve(root, `.${decodeURIComponent(requested)}`);
  if (!isInsideRoot(resolvedPath)) return sendJson(response, 403, { error: '禁止访问项目目录外的文件' });
  try {
    const filePath = await realpath(resolvedPath);
    if (!isInsideRoot(filePath)) return sendJson(response, 403, { error: '禁止通过链接访问项目目录外的文件' });
    const fileStat = await stat(filePath);
    if (!fileStat.isFile()) throw new Error('Not file');
    response.writeHead(200, { 'content-type': mimeTypes[extname(filePath).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
    createReadStream(filePath).pipe(response);
  } catch (error) {
    sendJson(response, 404, { error: '文件不存在' });
  }
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  try {
    if (request.method === 'GET' && url.pathname === '/editor-api/status') {
      const source = await readFile(entry, 'utf8');
      return sendJson(response, 200, { connected: true, target: relative(root, entry), hash: hash(source) });
    }
    if (request.method === 'GET' && url.pathname === '/editor-api/source') {
      const source = await readFile(entry, 'utf8');
      return sendJson(response, 200, { html: source, target: relative(root, entry), hash: hash(source) });
    }
    if (request.method === 'POST' && url.pathname === '/editor-api/write') {
      const origin = request.headers.origin;
      if (origin && !allowedOrigins.has(origin)) return sendJson(response, 403, { error: '拒绝非本地编辑器的写入请求' });
      if (!request.headers['content-type']?.startsWith('application/json')) return sendJson(response, 415, { error: '写入请求必须使用 JSON' });
      const body = await readBody(request);
      const result = await writeSource(body.html, body.baseHash);
      if (result.conflict) return sendJson(response, 409, { error: '源码已被其他程序修改，请刷新后重试' });
      return sendJson(response, 200, { written: true, target: relative(root, entry), ...result });
    }
    return serveStatic(request, response, url.pathname);
  } catch (error) {
    sendJson(response, 400, { error: error.message || '请求失败' });
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`HTML 编辑器已启动：http://127.0.0.1:${port}`);
  console.log(`源码写回目标：${relative(root, entry)}`);
});
