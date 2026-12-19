import {escapeHTML as h} from './dom.js';
import {settingsFrame,settingsGroup,settingsSelect,syncSettingsControlBusy,syncSettingsSelect} from './settings-frame.js';
import {t} from './localization.js';

export const aiUsageMaterials=()=>[
  ['liquid-glass',t('液态玻璃','Liquid glass')],
  ['frosted-glass',t('磨砂玻璃','Frosted glass')],
  ['acrylic',t('亚克力材质','Acrylic')],
  ['none',t('无材质','No material')],
  ['solid',t('纯色','Solid')],
];

const validMaterials=['liquid-glass','frosted-glass','acrylic','none','solid'];
const validSizes=['standard','expanded','compact','slim','micro_quota','micro_session','clock_bar'];

const aiUsageTitle=()=>t('AI 用量','AI Usage');
const aiUsageDescription=()=>t(
  '在桌面显示 5h/7d 额度、当前模型上下文与缓存命中，支持底部窄条与多开实例。',
  'Display 5h/7d quota, active model context, and cache hit on your desktop with multi-instance cards and bottom slim bars.');

const aiUsageStatus=controls=>{
  if(controls.error==='not-installed')
    return t('未检测到 ai-usage-widget.exe，请先部署到 %LOCALAPPDATA%\\Programs\\AIUsageWidget\\','ai-usage-widget.exe was not found in %LOCALAPPDATA%\\Programs\\AIUsageWidget\\.');
  if(controls.error)
    return t('AI 用量组件操作失败，请重试','Could not update the AI Usage widget. Please try again.');
  if(!controls.pending&&controls.installed===false)
    return t('未检测到本地组件程序（%LOCALAPPDATA%\\Programs\\AIUsageWidget\\ai-usage-widget.exe）','Local widget executable not found (%LOCALAPPDATA%\\Programs\\AIUsageWidget\\ai-usage-widget.exe).');
  if(!controls.pending&&controls.running)
    return t(`运行中 · 当前已配置 ${controls.instances||1} 个小组件实例（支持右键单独调整与多开）`,
      `Running · ${controls.instances||1} widget instance(s) configured (right-click any widget to customize).`);
  return '';
};

const actionButton=(label,attrs,disabled)=>`<button type="button" class="reset settings-reset-button" ${attrs}${disabled?' disabled':''}><span class="settings-reset-button__text">${h(label)}</span></button>`;

export function aiUsagePage(controls={pending:false},tab='settings') {
  const disabled=!!controls.pending||controls.installed===false;
  const enabled=!!controls.running;
  const primaryGroup=settingsGroup(`
    <div class="setting-row">
      <label for="ai-usage-enabled">${t('启用组件','Enable widget')}</label>
      <button id="ai-usage-enabled" type="button" role="switch" aria-label="${aiUsageTitle()}" aria-checked="${enabled}"
        class="switch${enabled?' checked':''}" data-ai-usage-action="toggle"${disabled?' disabled':''}><span></span></button>
    </div>
    <div class="setting-row">
      <label for="ai-usage-material">${t('全局材质（与 Lume 对齐）','Material (synced with Lume)')}</label>
      ${settingsSelect('ai-usage-material',t('材质','Material'),controls.material||'liquid-glass',aiUsageMaterials(),disabled)}
    </div>
    <div class="setting-row">
      <label>${t('同步 Lume 玻璃工作室参数','Sync Lume Glass Studio parameters')}</label>
      ${actionButton(t('立即同步','Sync now'),'data-ai-usage-action="sync-glass"',disabled)}
    </div>
  `,t('基础控制','General'));

  const spawnRows=[
    ['standard',t('标准卡片 (400×190)','Standard card (400×190)'),t('新建标准卡','New card')],
    ['expanded',t('大卡片 + 趋势折线 (400×260)','Large card + trend (400×260)'),t('新建大卡','New large')],
    ['compact',t('小方卡 · 三环居中 (190×190)','Compact square (190×190)'),t('新建小方卡','New square')],
    ['slim',t('底部窄条 · 贴合隐藏 Dock 两侧 (256×46)','Bottom slim bar (256×46)'),t('新建窄条','New slim bar')],
    ['micro_quota',t('迷你胶囊 · 额度 (142×46)','Micro pill · Quota (142×46)'),t('新建额度胶囊','New quota pill')],
    ['micro_session',t('迷你胶囊 · 会话/缓存 (142×46)','Micro pill · Session (142×46)'),t('新建会话胶囊','New session pill')],
    ['clock_bar',t('右下角时钟窄条 (172×46)','Bottom-right clock bar (172×46)'),t('新建时钟窄条','New clock bar')],
  ].map(([size,label,btn])=>`<div class="setting-row"><label>${h(label)}</label>${actionButton(btn,`data-ai-usage-spawn="${size}"`,disabled)}</div>`).join('');

  const spawnGroup=settingsGroup(spawnRows,t('多开小组件（可同时运行多个）','Multi-instance widgets'));

  const details=`<div class="settings-details">
    <p>${aiUsageDescription()}</p>
    <p>${t('组件直接调用本机 LumeGlass.dll 呈现液态玻璃与磨砂玻璃材质，读取本机只读用量档案，不发起网络请求。',
      'Uses native LumeGlass.dll for liquid and frosted glass surfaces and reads local usage logs read-only with zero network calls.')}</p>
    <p>${t('独立安装于 %LOCALAPPDATA%\\Programs\\AIUsageWidget\\，Lume 升级或重装时配置与数据不会丢失。',
      'Installed independently under %LOCALAPPDATA%\\Programs\\AIUsageWidget\\ so Lume updates never reset its config or data.')}</p>
  </div>`;

  return `<section class="AiUsageSettings" data-ai-usage-root>${settingsFrame({
    title:aiUsageTitle(),
    description:aiUsageDescription(),
    tab,
    body:tab==='settings'?`${primaryGroup}${spawnGroup}`:details,
    status:aiUsageStatus(controls),
    error:!!controls.error,
    scope:'ai-usage',
  })}</section>`;
}

export function syncAiUsageSettings(root,controls) {
  const settings=root.querySelector('[data-settings-scope="ai-usage"]');
  if(!settings)return;
  const disabled=!!controls.pending||controls.installed===false;
  const enabled=settings.querySelector('#ai-usage-enabled');
  if(enabled) {
    enabled.classList.toggle('checked',!!controls.running);
    enabled.setAttribute('aria-checked',String(!!controls.running));
    syncSettingsControlBusy(enabled,disabled);
  }
  syncSettingsSelect(settings,'ai-usage-material',controls.material||'liquid-glass',aiUsageMaterials(),disabled);
  settings.querySelectorAll('[data-ai-usage-spawn], [data-ai-usage-action="sync-glass"]').forEach(button=>{
    syncSettingsControlBusy(button,disabled);
  });
  const status=settings.querySelector('.settings-card > .status');
  if(status) {
    status.textContent=aiUsageStatus(controls);
    status.hidden=!status.textContent;
    status.classList.toggle('error',!!controls.error);
    status.setAttribute('role',controls.error?'alert':'status');
  }
}

const exact=(value,keys)=>value&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));

export function validAiUsageCommand(action,fields) {
  return (action==='snapshot'&&exact(fields,[])) ||
    (action==='setEnabled'&&exact(fields,['value'])&&typeof fields.value==='boolean') ||
    (action==='spawn'&&exact(fields,['size'])&&validSizes.includes(fields.size)) ||
    (action==='setMaterial'&&exact(fields,['value'])&&validMaterials.includes(fields.value)) ||
    (action==='syncGlass'&&exact(fields,[]));
}

export function validAiUsageMessage(message) {
  return exact(message,['version','type','installed','running','material','instances','error']) &&
    message.version===1 && message.type==='ai-usage-state' &&
    typeof message.installed==='boolean' && typeof message.running==='boolean' &&
    validMaterials.includes(message.material) &&
    Number.isInteger(message.instances) && message.instances>=0 && message.instances<=64 &&
    typeof message.error==='string' && message.error.length<=128;
}

export function createAiUsage({send,onChange,onError}={}) {
  let state={installed:true,enabled:false,running:false,material:'liquid-glass',instances:0,error:'',pending:false};
  let disposed=false;
  const emit=()=>onChange?.({...state});
  function post(action,fields={}) {
    if(disposed||!validAiUsageCommand(action,fields))return false;
    if(action!=='snapshot'&&state.pending)return false;
    state={...state,pending:action!=='snapshot',error:''};emit();
    try {if(send?.(action,fields)===true)return true;}catch{}
    state={...state,pending:false,error:'unavailable'};emit();onError?.(state.error);return false;
  }
  return {
    get state(){return {...state};},
    load:()=>post('snapshot'),
    setEnabled:value=>post('setEnabled',{value}),
    spawn:size=>post('spawn',{size}),
    setMaterial:value=>post('setMaterial',{value}),
    syncGlass:()=>post('syncGlass'),
    receive(message) {
      if(disposed||!validAiUsageMessage(message))return false;
      state={...message,enabled:message.running,pending:false};emit();
      if(message.error)onError?.(message.error);
      return true;
    },
    dispose(){disposed=true;},
  };
}
