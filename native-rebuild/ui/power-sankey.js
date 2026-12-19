import {escapeHTML as h} from './dom.js';
import {settingsFrame,settingsGroup,settingsSelect,syncSettingsControlBusy,syncSettingsSelect} from './settings-frame.js';
import {t} from './localization.js';

export const powerSankeyMaterials=()=>[
  ['liquid-glass',t('液态玻璃','Liquid glass')],
  ['frosted-glass',t('磨砂玻璃','Frosted glass')],
  ['acrylic',t('亚克力材质','Acrylic')],
  ['none',t('无材质','No material')],
  ['solid',t('纯色','Solid')],
];

export const powerSankeyScales=()=>[
  ['0.90',t('90%（紧凑）','90% (Compact)')],
  ['1.05',t('105%（标准）','105% (Standard)')],
  ['1.15',t('115%（放大）','115% (Large)')],
  ['1.30',t('130%（大屏）','130% (XL)')],
];

export const powerSankeyDemos=()=>[
  ['live',t('本机实时传感器','Live hardware sensors')],
  ['charging',t('演示 · 正在充电','Demo · Charging')],
  ['battery',t('演示 · 电池供电','Demo · On battery')],
  ['idle',t('演示 · 接电空闲','Demo · Plugged idle')],
  ['hybrid',t('演示 · 电源 + 电池','Demo · Hybrid')],
  ['reference1',t('原图回放 · 129 W','Replay · 129 W')],
  ['reference2',t('原图回放 · 89 W','Replay · 89 W')],
];

const validMaterials=['liquid-glass','frosted-glass','acrylic','none','solid'];
const validScales=['0.90','1.05','1.15','1.30'];
const validDemos=['live','charging','battery','idle','full','hybrid','acOnly','reference1','reference2'];

const title=()=>t('功率流','PowerSankey');
const description=()=>t(
  '在桌面实时查看电源输入、电池充放电、芯片与屏幕功耗桑基图，支持点击节点展开明细。',
  'Live desktop Sankey diagram tracing adapter, battery, chip, and display power with expandable ledgers.');

const statusText=controls=>{
  if(controls.error==='not-installed')
    return t('未检测到 power-sankey-widget.exe，请先部署到 %LOCALAPPDATA%\\Programs\\PowerSankeyWidget\\','power-sankey-widget.exe was not found in %LOCALAPPDATA%\\Programs\\PowerSankeyWidget\\.');
  if(controls.error)
    return t('功率流组件操作失败，请重试','Could not update the PowerSankey widget. Please try again.');
  if(!controls.pending&&controls.installed===false)
    return t('未检测到本地组件程序（%LOCALAPPDATA%\\Programs\\PowerSankeyWidget\\power-sankey-widget.exe）','Local widget executable not found (%LOCALAPPDATA%\\Programs\\PowerSankeyWidget\\power-sankey-widget.exe).');
  if(!controls.pending&&controls.running)
    return t('运行中 · 点击中心节点切换展开/紧凑，点击任意支路查看明细，右键自定义','Running · Click center hub to expand/collapse, click any rail for details, right-click for menu.');
  return '';
};

const actionButton=(label,attrs,disabled)=>`<button type="button" class="reset settings-reset-button" ${attrs}${disabled?' disabled':''}><span class="settings-reset-button__text">${h(label)}</span></button>`;

export function powerSankeyPage(controls={pending:false},tab='settings') {
  const disabled=!!controls.pending||controls.installed===false;
  const enabled=!!controls.running;
  const generalGroup=settingsGroup(`
    <div class="setting-row">
      <label for="power-sankey-enabled">${t('启用组件','Enable widget')}</label>
      <button id="power-sankey-enabled" type="button" role="switch" aria-label="${title()}" aria-checked="${enabled}"
        class="switch${enabled?' checked':''}" data-power-sankey-action="toggle"${disabled?' disabled':''}><span></span></button>
    </div>
    <div class="setting-row">
      <label for="power-sankey-material">${t('玻璃材质（与 Lume 对齐）','Material (synced with Lume)')}</label>
      ${settingsSelect('power-sankey-material',t('材质','Material'),controls.material||'liquid-glass',powerSankeyMaterials(),disabled)}
    </div>
    <div class="setting-row">
      <label for="power-sankey-scale">${t('组件缩放','Widget scale')}</label>
      ${settingsSelect('power-sankey-scale',t('缩放','Scale'),controls.scale||'1.05',powerSankeyScales(),disabled)}
    </div>
    <div class="setting-row">
      <label for="power-sankey-demo">${t('数据源 / 演示回放','Source / Demo replay')}</label>
      ${settingsSelect('power-sankey-demo',t('数据源','Source'),controls.demo||'live',powerSankeyDemos(),disabled)}
    </div>
    <div class="setting-row">
      <label>${t('同步 Lume 玻璃工作室参数','Sync Lume Glass Studio parameters')}</label>
      ${actionButton(t('立即同步','Sync now'),'data-power-sankey-action="sync-glass"',disabled)}
    </div>
  `,t('基础控制','General'));

  const details=`<div class="settings-details">
    <p>${description()}</p>
    <p>${t('基于原版 PowerSankey 视觉规范打造，直接调用本机 LumeGlass.dll 呈现液态/磨砂玻璃材质，并通过 Windows 电池 IOCTL 与 NVML 读取实时功耗（只读，不修改充电策略）。',
      'Built to match PowerSankey visuals with native LumeGlass.dll surfaces, reading real Windows battery IOCTL and NVML GPU telemetry read-only.')}</p>
    <p>${t('独立安装于 %LOCALAPPDATA%\\Programs\\PowerSankeyWidget\\，Lume 升级或重装时配置不会丢失。',
      'Installed independently under %LOCALAPPDATA%\\Programs\\PowerSankeyWidget\\ so Lume updates never reset its config.')}</p>
  </div>`;

  return `<section class="PowerSankeySettings" data-power-sankey-root>${settingsFrame({
    title:title(),
    description:description(),
    tab,
    body:tab==='settings'?generalGroup:details,
    status:statusText(controls),
    error:!!controls.error,
    scope:'power-sankey',
  })}</section>`;
}

export function syncPowerSankeySettings(root,controls) {
  const settings=root.querySelector('[data-settings-scope="power-sankey"]');
  if(!settings)return;
  const disabled=!!controls.pending||controls.installed===false;
  const enabled=settings.querySelector('#power-sankey-enabled');
  if(enabled) {
    enabled.classList.toggle('checked',!!controls.running);
    enabled.setAttribute('aria-checked',String(!!controls.running));
    syncSettingsControlBusy(enabled,disabled);
  }
  syncSettingsSelect(settings,'power-sankey-material',controls.material||'liquid-glass',powerSankeyMaterials(),disabled);
  syncSettingsSelect(settings,'power-sankey-scale',controls.scale||'1.05',powerSankeyScales(),disabled);
  syncSettingsSelect(settings,'power-sankey-demo',controls.demo||'live',powerSankeyDemos(),disabled);
  settings.querySelectorAll('[data-power-sankey-action="sync-glass"]').forEach(button=>{
    syncSettingsControlBusy(button,disabled);
  });
  const status=settings.querySelector('.settings-card > .status');
  if(status) {
    status.textContent=statusText(controls);
    status.hidden=!status.textContent;
    status.classList.toggle('error',!!controls.error);
    status.setAttribute('role',controls.error?'alert':'status');
  }
}

const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));

export function validPowerSankeyCommand(action,fields) {
  return (action==='snapshot'&&exact(fields,[])) ||
    (action==='setEnabled'&&exact(fields,['value'])&&typeof fields.value==='boolean') ||
    (action==='setMaterial'&&exact(fields,['value'])&&validMaterials.includes(fields.value)) ||
    (action==='setScale'&&exact(fields,['value'])&&validScales.includes(fields.value)) ||
    (action==='setDemo'&&exact(fields,['value'])&&validDemos.includes(fields.value)) ||
    (action==='syncGlass'&&exact(fields,[]));
}

export function validPowerSankeyMessage(message) {
  return exact(message,['version','type','installed','running','material','scale','demo','error']) &&
    message.version===1 && message.type==='power-sankey-state' &&
    typeof message.installed==='boolean' && typeof message.running==='boolean' &&
    validMaterials.includes(message.material) &&
    typeof message.scale==='string' && message.scale.length<=16 &&
    typeof message.demo==='string' && message.demo.length<=32 &&
    typeof message.error==='string' && message.error.length<=128;
}

export function createPowerSankey({send,onChange,onError}={}) {
  let state={installed:true,enabled:false,running:false,material:'liquid-glass',scale:'1.05',demo:'live',error:'',pending:false};
  let disposed=false;
  const emit=()=>onChange?.({...state});
  function post(action,fields={}) {
    if(disposed||!validPowerSankeyCommand(action,fields))return false;
    if(action!=='snapshot'&&state.pending)return false;
    state={...state,pending:action!=='snapshot',error:''};emit();
    try {if(send?.(action,fields)===true)return true;}catch{}
    state={...state,pending:false,error:'unavailable'};emit();onError?.(state.error);return false;
  }
  return {
    get state(){return {...state};},
    load:()=>post('snapshot'),
    setEnabled:value=>post('setEnabled',{value}),
    setMaterial:value=>post('setMaterial',{value}),
    setScale:value=>post('setScale',{value}),
    setDemo:value=>post('setDemo',{value}),
    syncGlass:()=>post('syncGlass'),
    receive(message) {
      if(disposed||!validPowerSankeyMessage(message))return false;
      state={...message,enabled:message.running,pending:false};emit();
      if(message.error)onError?.(message.error);
      return true;
    },
    dispose(){disposed=true;},
  };
}
