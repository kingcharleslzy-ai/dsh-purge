// One transport for release lists, metadata and verified archives. Proxy choices
// are local to these requests; never change global agents or OS proxy settings.
import http from 'node:http';
import {mirrorTarget} from './update-mirror.js';
import {AsyncLocalStorage} from 'node:async_hooks';
import {socksTunnel} from './update-socks.js';
import {createHash} from 'node:crypto';
import https from 'node:https';
import tls from 'node:tls';
import net from 'node:net';
import {readWindowsProxy} from './update-system-proxy.js';
import {setTimeout as delay} from 'node:timers/promises';

const updateContext = new AsyncLocalStorage();
export const currentUpdateEnvironment = () => updateContext.getStore()?.env || process.env;
export const withUpdateEnvironment = (env, fn, owner) => updateContext.run({env:{...env}, owner}, fn);

// A host may run several plugin contexts in the same process. Never retain
// credentials or proxy URLs as cache keys, or share a failed lookup across them.
const networks = new WeakMap();
export function updateNetwork(env = currentUpdateEnvironment()) {
  const owner = updateContext.getStore()?.owner || process;
  let states = networks.get(owner);
  if (!states) networks.set(owner, states = new Map());
  const key = createHash('sha256').update(JSON.stringify([
    env.DSH_HOME, env.DSH_PROFILE, env.PURGE_PROFILE_DIR, env.DSH_BASE, env.DSH_SURFACE,
    env.PURGE_GH_MIRROR, env.PURGE_HTTPS_PROXY ?? env.https_proxy ?? env.HTTPS_PROXY ?? env.http_proxy ?? env.HTTP_PROXY,
    env.no_proxy ?? env.NO_PROXY, env.GITHUB_TOKEN || env.GH_TOKEN,
  ])).digest('hex');
  if (!states.has(key)) {
    if (states.size >= 32) states.delete(states.keys().next().value);
    states.set(key, {cache:new Map(), pending:new Map()});
  }
  return states.get(key);
}
export const updateOwner = () => updateContext.getStore()?.owner || updateNetwork();

export const UPDATE_HOSTS = new Set(['github.com','codeload.github.com','api.github.com','raw.githubusercontent.com','objects.githubusercontent.com','release-assets.githubusercontent.com','cdn.jsdelivr.net']);
let systemCache;

export function bypassProxy(url, rule = '') {
  const host = url.hostname.toLowerCase(), port = url.port || (url.protocol === 'https:' ? '443' : '80');
  return rule.split(/[;,]/).some(raw => {
    const item = raw.trim().toLowerCase();
    if (!item) return false;
    if (item === '*') return true;
    if (item === '<local>') return !host.includes('.');
    const match = /^(.*?)(?::(\d+))?$/.exec(item);
    const target = match[1].replace(/^\*?\./,'');
    return (!match[2] || match[2] === port) && (host === target || host.endsWith('.' + target));
  });
}
export function windowsProxy(config, url) {
  if (!config?.ProxyEnable || !config.ProxyServer || bypassProxy(url, config.ProxyOverride)) return '';
  const parts = String(config.ProxyServer).split(';');
  const value = parts.find(p => p.startsWith(url.protocol.slice(0,-1) + '='))?.split('=').slice(1).join('=')
    || (parts.length === 1 && !parts[0].includes('=') ? parts[0] : '');
  return value ? (/^https?:\/\//i.test(value) ? value : 'http://' + value) : '';
}
async function systemProxy(url, {signal}={}) {
  if (process.platform !== 'win32') return '';
  if (!systemCache || Date.now() - systemCache.at > 30000) {
    systemCache = {at:Date.now(),value:await readWindowsProxy({signal})};
  }
  if (systemCache.value.AutoConfigURL && !systemCache.value.ProxyEnable) throw Error('更新代理使用 PAC；请为更新请求设置 PURGE_HTTPS_PROXY 或 HTTPS_PROXY');
  return windowsProxy(systemCache.value,url);
}
export async function proxyFor(url, env = process.env, discover = systemProxy, signal) {
  if (bypassProxy(url, env.no_proxy ?? env.NO_PROXY)) return '';
  const explicit = env.PURGE_HTTPS_PROXY ?? env.https_proxy ?? env.HTTPS_PROXY ?? env.http_proxy ?? env.HTTP_PROXY;
  const value = explicit !== undefined ? explicit : await discover(url,{signal});
  if (!value) return '';
  let proxy;
  try { proxy = new URL(value); } catch { throw Error('更新代理地址无效'); }
  if (!['http:','https:','socks:','socks5:','socks5h:'].includes(proxy.protocol)) throw Error('更新代理仅支持 HTTP/HTTPS CONNECT 或 SOCKS5');
  return proxy;
}
export function githubHeaders(url, extra = {}, env = process.env) {
  const headers = {'user-agent':'dsh-purge-community-update',accept:'*/*',...extra};
  for (const key of Object.keys(headers)) if (/^(authorization|proxy-authorization)$/i.test(key)) delete headers[key];
  const token = env.GITHUB_TOKEN || env.GH_TOKEN;
  if (url.protocol === 'https:' && url.hostname === 'api.github.com' && token) headers.authorization = 'Bearer ' + token;
  return headers;
}
// Restrict cooldown to REST. Public release assets use a different endpoint.
// GitHub reports an absolute epoch (primary quota) or a wait (secondary limit).
function retryAt(status, headers) {
  const exhausted = String(headers['x-ratelimit-remaining']) === '0';
  const retry = headers['retry-after'];
  if (status !== 429 && !(status === 403 && retry != null) && !exhausted) return 0;
  const now = Date.now();
  const reset = exhausted ? Number(headers['x-ratelimit-reset']) * 1000 : 0;
  const after = /^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry);
  const until = Math.max(...[reset, after].filter(t => t > now && t < 8.64e15));
  return until > now ? until : now + 60000;
}

export function httpFailure(status, headers = {}) {
  if ((status === 403 || status === 429) && String(headers['x-ratelimit-remaining']) === '0') {
    const epoch = Number(headers['x-ratelimit-reset']);
    return `GitHub API 额度耗尽（HTTP ${status}）${epoch > 0 && epoch < 1e12 ? '，重置时间 ' + new Date(epoch*1000).toISOString() : ''}；可等待或配置 GITHUB_TOKEN / GH_TOKEN`;
  }
  if (status === 401) return 'GitHub 认证失败（HTTP 401），请检查 token';
  if (status === 403 || status === 429) return `GitHub 拒绝请求（HTTP ${status}），请检查访问权限或重试限制`;
  if (status === 404) return 'GitHub 资源不存在或无访问权限（HTTP 404）';
  if (status === 407) return '更新代理认证失败（HTTP 407）';
  return `更新请求失败：HTTP ${status}`;
}
function proxyAgent(proxy, signal) {
  const agent = new https.Agent({keepAlive:false});
  agent.createConnection = (options, callback) => {
    const host = options.hostname || options.host;
    if(['socks:','socks5:','socks5h:'].includes(proxy.protocol)) {
      socksTunnel(proxy,host,options.port||443,signal).then(socket=>{
        if(signal.aborted){socket.destroy();callback(Error('更新请求超时'));return;}
        const secure=tls.connect({socket,servername:net.isIP(host)?undefined:host,rejectUnauthorized:true});
        const abort=()=>secure.destroy(Error('更新请求超时'));
        signal.addEventListener('abort',abort,{once:true});
        secure.once('close',()=>signal.removeEventListener('abort',abort));
        callback(null,secure);
      },callback);
      return;
    }
    const authority = `${net.isIP(host) === 6 ? '['+host+']' : host}:${options.port || 443}`;
    const headers = {host:authority};
    if (proxy.username || proxy.password) headers['proxy-authorization'] = 'Basic ' + Buffer.from(decodeURIComponent(proxy.username) + ':' + decodeURIComponent(proxy.password)).toString('base64');
    const transport = proxy.protocol === 'https:' ? https : http;
    const endpoint = new URL(proxy); endpoint.username=''; endpoint.password='';
    const req = transport.request(endpoint, {method:'CONNECT',path:authority,headers,signal,agent:false});
    req.once('connect',(res,socket,head) => {
      if (res.statusCode !== 200) { socket.destroy(); callback(Error(httpFailure(res.statusCode))); return; }
      if (head.length) socket.unshift(head);
      const secure = tls.connect({socket,servername:net.isIP(host) ? undefined : host, rejectUnauthorized:true});
      const abort = () => secure.destroy(Error('更新请求超时'));
      signal.addEventListener('abort',abort,{once:true});
      secure.once('close',() => signal.removeEventListener('abort',abort));
      callback(null,secure);
    });
    req.once('error',callback);
    req.end();
  };
  return agent;
}
function oversized(limit, observed) {
  return Error(`更新文件过大（上限 ${limit} B，响应至少 ${observed} B）`);
}
async function once(url, headers, signal, maxBytes, options) {
  if (options.fetch) {
    const res = await options.fetch(url,{headers,signal,redirect:'manual'});
    if (res.status >= 300 && res.status < 400 || !res.ok) {
      await res.body?.cancel?.().catch(()=>{});
      return {status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.alloc(0)};
    }
    if (Number(res.headers.get('content-length')) > maxBytes) { await res.body?.cancel?.().catch(()=>{}); throw oversized(maxBytes, Number(res.headers.get('content-length'))); }
    let size=0; const chunks=[];
    for await (const chunk of res.body) { size+=chunk.length; if(size>maxBytes) throw oversized(maxBytes, size); chunks.push(Buffer.from(chunk)); }
    return {status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.concat(chunks)};
  }
  options.phase='proxy';
  let proxy;
  try {proxy = await proxyFor(url,options.env || process.env, options.discoverProxy, signal);}
  catch(e) {throw Object.assign(Error('更新代理配置或探测失败：'+ (e.code ? String(e.code).replace(/[^A-Z0-9_]/g,'') : e.message)),{stage:'proxy'});}
  if (signal.aborted) throw Error('更新请求超时');
  options.phase='network';
  if (proxy && url.protocol !== 'https:') throw Error('更新代理只用于 HTTPS 下载');
  const agent = proxy ? proxyAgent(proxy,signal) : false;
  try {
    return await new Promise((resolve,reject)=>{
      const req = (url.protocol === 'https:' ? https : http).request(url,{method:'GET',headers,signal,agent},res=>{
        const status=res.statusCode||0;
        if (status<200 || status>=300) { res.destroy(); resolve({status,headers:res.headers,body:Buffer.alloc(0)}); return; }
        if(Number(res.headers['content-length'])>maxBytes) {req.destroy(oversized(maxBytes, Number(res.headers['content-length'])));return;}
        let size=0; const chunks=[];
        res.on('data',chunk=>{size+=chunk.length;if(size>maxBytes)req.destroy(oversized(maxBytes, size));else chunks.push(chunk);});
        res.on('end',()=>resolve({status,headers:res.headers,body:Buffer.concat(chunks)}));
        res.on('error',reject);
      });
      req.on('error',reject);req.end();
    });
  } finally { if(agent) agent.destroy(); }
}
function withinSignal(promise, signal) {
  return new Promise((resolve,reject) => {
    const abort = () => reject(Error('更新请求超时'));
    if(signal.aborted) { promise.catch(()=>{}); abort(); return; }
    signal.addEventListener('abort',abort,{once:true});
    promise.then(resolve,reject).finally(()=>signal.removeEventListener('abort',abort));
  });
}
const transientCodes=new Set(['ECONNRESET','ECONNREFUSED','EPIPE','ETIMEDOUT','EAI_AGAIN','ENETUNREACH','EHOSTUNREACH']);
function networkCode(error) {
  for(let i=0;error && i<4;i++,error=error.cause) if(error.code) return String(error.code);
  return '';
}
export async function requestUpdate(url, {timeout=12000,maxBytes=50*1024*1024,headers={},redirects=5,allowedHosts=UPDATE_HOSTS,...options}={}) {
  options.env=options.env || currentUpdateEnvironment();
  // Validate the original destination before rewriting it. A mirror never expands
  // the allowed source set, and authoritative metadata explicitly bypasses it.
  const original = new URL(url);
  if (original.protocol !== 'https:' || original.username || original.password || !allowedHosts.has(original.hostname)) throw Error('更新下载来源无效');
  const mirrored = options.authoritative ? null : mirrorTarget(url, options.env);
  if (mirrored) { url = mirrored.href; allowedHosts = new Set([...allowedHosts, mirrored.hostname]); }
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout); timer.unref?.();
  let retries=0;
  try {
    for(let n=0;n<=redirects;n++) {
      const target=new URL(url);
      if(target.protocol!=='https:' || target.username || target.password || !allowedHosts.has(target.hostname)) throw Error('更新下载来源无效');
      const api = original.hostname === 'api.github.com' && (mirrored || target.hostname === 'api.github.com')
        ? updateNetwork(options.env) : null;
      const key = mirrored ? 'mirrorLimit' : 'apiLimit';
      let res;
      while(true) {
        if (api?.[key]?.until > Date.now()) throw Error(api[key].message);
        try {
          res=await withinSignal(once(target,githubHeaders(target,headers,mirrored ? {...options.env,GITHUB_TOKEN:"",GH_TOKEN:""} : options.env),controller.signal,maxBytes,options),controller.signal);
          if (!options.retryMetadata || ![500,502,503,504].includes(res.status) || res.headers['retry-after'] != null || retries>=2) break;
        } catch(e) {
          if(e.stage==='proxy' || controller.signal.aborted || !transientCodes.has(networkCode(e)) || retries>=2) throw e;
        }
        // Share one retry budget and deadline across transport errors, metadata 5xx and redirects.
        await delay(150 * 2**retries++,undefined,{signal:controller.signal});
      }
      if([301,302,303,307,308].includes(res.status)) {
        if(!res.headers.location) throw Error('更新跳转无效');
        const next=new URL(res.headers.location,target);
        options.onRedirect?.(next);
        url=next.href;continue;
      }
      const until = api && retryAt(res.status, res.headers);
      if (until && !(api[key]?.until >= until)) {
        const detail = res.status === 403 || res.status === 429 ? `（HTTP ${res.status}）` : "";
        const reason = String(res.headers['x-ratelimit-remaining']) === '0' ? '额度耗尽，' : '';
        api[key] = {until, message:`GitHub API 限流${detail}，${reason}请于 ${new Date(until).toISOString()} 后重试`};
      }
      if (res.status < 200 || res.status >= 300) {
        const message = until ? api[key].message : httpFailure(res.status,res.headers);
        throw Object.assign(Error(message), {status:res.status});
      }
      return res;
    }
    throw Error('更新跳转过多');
  } catch(e) {
    if(controller.signal.aborted || e.name==='AbortError' || e.name==='TimeoutError') throw Object.assign(Error(options.phase==='proxy'?'更新代理探测超时（HTTP 请求尚未发送）':'更新请求超时，请检查更新代理或网络'),{transportFailure:options.phase!=='proxy'});
    // Do not include URL credentials, tokens, proxy addresses or response bodies.
    if(networkCode(e)) throw Object.assign(Error(`更新网络连接失败（${networkCode(e).replace(/[^A-Z0-9_]/g,'')}，尝试 ${retries+1} 次），请检查更新代理或网络`),{transportFailure: transientCodes.has(networkCode(e)) || networkCode(e)==='ENOTFOUND'});
    throw e;
  } finally {clearTimeout(timer);}
}
