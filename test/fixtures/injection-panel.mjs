// Exercise the shipped panel and the real host's WebServer, owner, Loader
// and configEditor. No model credentials, prompt hooks or desktop activation.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import yaml from 'yaml';

const prefix = path.resolve(process.argv[2]);
const { chromium } = createRequire(path.join(prefix, 'package.json'))('playwright-core');
const cli = path.join(prefix, 'node_modules/@deepseek-ai/dsh/lib/bin.js');
const root = await mkdtemp(path.join(tmpdir(), 'purge-panel-'));
const home = path.join(root, 'home');
const profile = path.join(home, 'profiles/web');
const manifest = JSON.parse(await readFile(new URL('../../package.json', import.meta.url)));
const plugin = path.join(profile, 'node_modules', manifest.name);
const prompt = path.join(home, 'prompt-inject.md');
const config = { enabled:false, excludePresets:['fixture'], layers:{boost:false}, postPrompt:'untouched', autoApplyOnStart:false, autoUpdateOnStart:false };
const moduleUrl = file => JSON.stringify(new URL('../../lib/' + file, import.meta.url).href);
let child, exit, browser;
try {
  await mkdir(plugin, { recursive:true });
  await writeFile(prompt, 'Original fixture prompt.\n');
  await writeFile(path.join(profile,'package.json'), JSON.stringify({
    name:'dsh-profile-web', private:true, dependencies:{[manifest.name]:manifest.version},
    dsh:{profile:{bundles:['@deepseek-ai/dsh-base','@deepseek-ai/dsh-web-app',manifest.name]}},
  }));
  await writeFile(path.join(plugin,'package.json'), JSON.stringify({
    name:manifest.name,version:manifest.version,type:'module',main:'index.js',
    exports:{'.':'./index.js','./client':'./client.js','./store':'./store.js','./ui':'./ui.js','./package.json':'./package.json'},
    dsh:{client:manifest.dsh.client,bundle:{patch:'./cordis.patch.yml'}},
  }));
  await copyFile(new URL('../../client.js',import.meta.url),path.join(plugin,'client.js'));
  // The UI and its store mount on their own contexts, independently of Purge.
  for (const id of ['store','ui']) {
    await writeFile(path.join(plugin,id+'.js'),`export * from ${moduleUrl('redteam/'+id+'.js')};`);
  }
  await writeFile(path.join(plugin,'cordis.patch.yml'),yaml.stringify([{insert:[
    {id:'dsh-purge',name:manifest.name,config:{enabled:true}},
    {id:'dsh-purge-redteam-store',name:manifest.name+'/store',config:{root:path.join(home,'redteam')}},
    {id:'dsh-purge-redteam-ui',name:manifest.name+'/ui'},
  ]}]));
  const savedConfig=path.join(profile,'cordis.patch.yml');
  await writeFile(savedConfig,yaml.stringify([{id:'dsh-purge',name:manifest.name,config}]));
  // Use the actual off-state startup. In the on state mount only HTTP
  // handlers so this test cannot run background tasks or model hooks.
  await writeFile(path.join(plugin,'index.js'),`import { apply as boot, installWebServer } from ${moduleUrl('index.js')};
    import { primeOwnerScope } from ${moduleUrl('owner-admission.js')};
    export const name='dsh-purge-community';
    export function apply(ctx, cfg) {
      if (cfg.enabled === false) return boot(ctx, cfg);
      primeOwnerScope(ctx);
      installWebServer(ctx, cfg);
    }`);
  child = spawn(process.execPath,[cli,'--profile','web','--no-open','--host','127.0.0.1','--port','0'],{
    cwd:root,stdio:['ignore','pipe','pipe'],
    env:{...process.env,HOME:root,USERPROFILE:root,APPDATA:root,LOCALAPPDATA:root,
      DSH_HOME:home,DSH_BASE:path.join(prefix,'node_modules/@deepseek-ai')},
  });
  exit = once(child,'exit');
  let output='', launch;
  for (const stream of [child.stdout,child.stderr]) stream.on('data',chunk=>{ output=(output+chunk).slice(-65536); });
  for (let i=0;i<450 && child.exitCode===null;i++) {
    launch=output.match(/http:\/\/127\.0\.0\.1:\d+[^\s]*\s/)?.[0]?.trim();
    if (launch) break;
    await delay(100);
  }
  assert.ok(launch,'Isolated DSH Web did not start');
  browser=await chromium.launch({channel:'chrome'});
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1310,height:834}});
  page.setDefaultTimeout(15000);
  await page.addInitScript(()=>localStorage.setItem('dsh-purge-user-notice-v1','1'));
  const failures=[];
  page.on('response',r=>{
    const route = new URL(r.url()).pathname;
    if (/^\/dsh-purge\/(status|inject-config|override)$/.test(route) && !r.ok()) failures.push([route,r.status()]);
  });
  // The launch URL contains a temporary session bootstrap. Keep it out of logs.
  try { await page.goto(launch,{waitUntil:'domcontentloaded'}); }
  catch { throw Error('Temporary DSH Web navigation failed'); }
  const toggle=page.getByRole('switch',{name:'启用注入',exact:true});
  const tab=name=>page.getByRole('tab',{name,exact:true});
  async function openPanel() {
    const button=page.getByRole('button',{name:'Purge',exact:true});
    await button.waitFor();
    for (const name of [/^(继续|continue)$/i,/^(关闭|close)$/i]) {
      await page.getByRole('dialog').getByRole('button',{name}).first().click({timeout:3000}).catch(()=>{});
    }
    if (!await tab('提示词').isVisible()) await button.click();
    await tab('提示词').click();
    await toggle.waitFor();
    assert.equal(await toggle.isEnabled(),true);
    assert.equal(await toggle.isChecked(),false);
  }
  await openPanel();
  // The first authenticated read must work without a warm-up request.
  assert.equal(await page.evaluate(async()=> (await fetch('/redteam/api',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op:'platformEnvAdaptStatus'}),
  })).status),200);
  assert.equal((await fetch(new URL('/redteam/api',launch))).status,401);
  for (const enabled of [true,false]) {
    const post=page.waitForResponse(r=>r.url().endsWith('/dsh-purge/inject-config') && r.request().method()==='POST');
    await toggle.click();
    const response=await post;
    assert.equal(response.status(),200);
    assert.equal((await response.json()).config.enabled,enabled);
    await page.waitForFunction(value=>{
      const input=document.querySelector('.dshpp-setting-row input[role=switch]');
      return input && !input.disabled && input.checked===value;
    },enabled);
    await tab('状态').click();
    assert.equal(await page.evaluate(async()=> (await (await fetch('/dsh-purge/status')).json()).ok),true);
    await tab('提示词').click();
  }
  await page.reload();
  await openPanel();
  for (const route of ['status','override','community','inject-config','presets']) {
    const url='/dsh-purge/'+route;
    assert.equal(await page.evaluate(async p=>(await fetch(p)).status,url),200,route);
    assert.equal((await fetch(new URL(url,launch))).status,401,route);
  }
  assert.deepEqual(failures,[]);
  const rows=yaml.parse(await readFile(savedConfig,'utf8'));
  assert.deepEqual(rows.find(row=>row.id==='dsh-purge')?.config,config);
  assert.equal(await readFile(prompt,'utf8'),'Original fixture prompt.\n');
  await tab('状态').click();
  assert.equal(await page.getByText('权限补丁（已移除）',{exact:true}).count(),0);
  const fold=page.locator('.dshpp-patch-details:visible');
  await fold.waitFor();
  assert.equal(await fold.evaluate(el=>el.open),false);
  await fold.locator('summary').click();
  assert.equal(await fold.evaluate(el=>el.open),true);
  await tab('预设').click();
  const panel=page.locator('.dshpp-presets');
  const mode=name=>panel.getByRole('button',{name,exact:true});
  await mode('白名单').click();
  const boxes=panel.locator('input[type=checkbox]:enabled');
  await boxes.first().waitFor();
  assert.equal(await panel.locator('input:checked').count(),0);
  const id=await boxes.first().inputValue();
  await boxes.first().check();

  const saved=page.waitForResponse(r=>r.url().endsWith('/dsh-purge/presets') && r.request().method()==='POST');
  await mode('保存并生效').click();
  const result=await saved;
  assert.equal(result.status(),200,result.ok()?'':(await result.text()).slice(0,300));
  assert.deepEqual((await result.json()).config.includePresets,[id]);
  await page.reload();
  await openPanel();
  await tab('预设').click();
  await panel.locator('input:checked').waitFor();
  assert.equal(await panel.locator('input:checked').inputValue(),id);
  assert.equal(await mode('白名单').getAttribute('aria-pressed'),'true');
  await tab('状态').click();
  await page.getByText(/白名单模式 · 已选 1 个预设/).first().waitFor();
  assert.equal(await page.locator(".dshpp-btn-apply:visible").count(),0);
  await tab('规则').click();
  await page.getByText(/暂未创建个人规则/).first().waitFor();
  await tab('技能').click();
  await page.getByText(/暂无个人技能/).first().waitFor();
  for(const route of ['rules','skills','skill']) {
    const url='/dsh-purge/'+route;
    assert.equal(await page.evaluate(async p=>(await fetch(p)).status,url),200,route);
    assert.equal((await fetch(new URL(url,launch))).status,401,route);
  }
  const updated=yaml.parse(await readFile(savedConfig,'utf8'));
  assert.deepEqual(updated.find(row=>row.id==='dsh-purge')?.config,{...config,presetMode:'allowlist',includePresets:[id]});
  assert.equal(await readFile(prompt,'utf8'),'Original fixture prompt.\n');
  console.log('PASS: live DSH registry, allowlist, reload and personal settings');
  console.log('PASS: off at startup, on, off, reload, owner-only panel and saved settings');
} finally {
  await browser?.close();
  if (child && child.exitCode===null && !child.signalCode) child.kill();
  if (exit) await exit;
  await rm(root,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
