// ==UserScript==
// @name               auto-task.min
// @namespace          auto-task.min
// @version            6.0.2
// @description        自动完成 Freeanywhere，Giveawaysu，GiveeClub，Givekey，Gleam，Indiedb，keyhub，OpiumPulses，Opquests，SweepWidget 等网站的任务。
// @description:en     Automatically complete the tasks of FreeAnyWhere, GiveawaySu, GiveeClub, Givekey, Gleam, Indiedb, keyhub, OpiumPulses, Opquests, SweepWidget websites.
// @author             HCLonely
// @license            MIT
// @run-at             document-start
// @homepage           https://auto-task-doc.js.org/
// @supportURL         https://github.com/HCLonely/auto-task/issues
// @updateURL          https://github.com/HCLonely/auto-task/raw/main/dist/auto-task.min.user.js
// @installURL         https://github.com/HCLonely/auto-task/raw/main/dist/auto-task.min.user.js
// @downloadURL        https://github.com/HCLonely/auto-task/raw/main/dist/auto-task.min.user.js
// @icon               https://auto-task.hclonely.com/auto-task.png
// @tag                games

// @include            *://freeanywhere.net/*
// @include            *://giveaway.su/giveaway/view/*
// @include            *://givee.club/*/event/*
// @include            *://givekey.ru/giveaway/*
// @include            *://www.indiedb.com/giveaways*
// @include            *://key-hub.eu/giveaway/*
// @include            *://keylol.com/*
// @include            *://www.opiumpulses.com/giveaways
// @include            *://prys.revadike.com/giveaway/?id=*
// @include            *://opquests.com/quests/*
// @include            *://gleam.io/*
// @include            *://sweepwidget.com/view/*
// @include            *://giveawayhopper.com/c/*
// @include            *://freeru.cc/en/games/giveaways/games/*

// @include            *://www.twitch.tv/*
// @include            *://twitch.tv/*
// @include            *://www.youtube.com/*
// @include            *://m.youtube.com/*
// @include            *://*.reddit.com/*
// @include            *://twitter.com/settings/account?k*
// @include            *://x.com/settings/account*
// @include            *://x.com/i/oauth2/authorize*
// @include            *://steamcommunity.com/*
// @include            *://store.steampowered.com/*

// @include            *://give.gamesforfarm.local/*
// @include            *://gamesforfarm-testing.ru/*
// @include            *://mee6.xyz/*
// @include            *://gamesforfarm.com/*
// @include            *://give.gamesforfarm.com/*

// @include            https://auto-task.hclonely.com/setting.html
// @include            https://auto-task.hclonely.com/history.html
// @include            https://auto-task-doc.js.org/setting.html
// @include            https://auto-task-doc.js.org/history.html

// @grant              GM_setValue
// @grant              GM_getValue
// @grant              GM_listValues
// @grant              GM_deleteValue
// @grant              GM_addStyle
// @grant              GM_xmlhttpRequest
// @grant              GM_registerMenuCommand
// @grant              GM_info
// @grant              GM_openInTab
// @grant              GM_setClipboard
// @grant              GM_getResourceText
// @grant              GM_cookie
// @grant              GM_addValueChangeListener
// @grant              GM_removeValueChangeListener
// @grant              unsafeWindow
// @grant              window.close
// @grant              window.localStorage
// @grant              window.sessionStorage
// @grant              window.focus

// @connect            login.vk.com
// @connect            web.api.vk.com
// @connect            web.api.vk.ru
// @connect            vk.ru
// @connect            auto-task.hclonely.com
// @connect            auto-task-doc.js.org
// @connect            testingcf.jsdelivr.net
// @connect            store.steampowered.com
// @connect            steamcommunity.com
// @connect            login.steampowered.com
// @connect            twitter.com
// @connect            x.com
// @connect            abs.twimg.com
// @connect            api.twitter.com
// @connect            youtube.com
// @connect            www.youtube.com
// @connect            facebook.com
// @connect            instagram.com
// @connect            vk.com
// @connect            twitch.tv
// @connect            www.twitch.tv
// @connect            gql.twitch.tv
// @connect            github.com
// @connect            www.reddit.com
// @connect            oauth.reddit.com
// @connect            raw.githubusercontent.com
// @connect            t.me
// @connect            bit.ly
// @connect            giveaway.su
// @connect            google.com
// @connect            www.vloot.io
// @connect            givee.club
// @connect            gleam.io
// @connect            www.indiedb.com
// @connect            key-hub.eu
// @connect            opquests.com
// @connect            itch.io
// @connect            auto-task.hclonely.com
// @connect            giveawayhopper.com
// @connect            freeanywhere.net
// @connect            *

// @require            https://testingcf.jsdelivr.net/npm/jquery@3.8.0/dist/jquery.min.js
// @resource           autoTaskStyle https://testingcf.jsdelivr.net/gh/HCLonely/auto-task@v6.0.2/dist/auto-task.css
// @require            https://testingcf.jsdelivr.net/npm/node-inspect-extracted@3.3.6/dist/inspect.min.js
// @require            https://testingcf.jsdelivr.net/npm/browser-tool@1.4.0/dist/browser.min.js
// @require            https://testingcf.jsdelivr.net/gh/HCLonely/auto-task@v6.0.2/dist/auto-task.i18n.js
// @require            https://testingcf.jsdelivr.net/gh/HCLonely/auto-task@v6.0.2/dist/auto-task.modules.js
// @require            https://testingcf.jsdelivr.net/gh/HCLonely/auto-task@v6.0.2/dist/auto-task.website.js

// @noframes
// ==/UserScript==

console.log('%c%s', 'color:blue', 'Auto-Task[Load]: 脚本开始加载');

const neededDependencies = ['jQuery', 'util', 'browser'];

const missingDependencies = neededDependencies.filter(dependency => typeof window[dependency] === 'undefined');
if (typeof AutoTaskModules === 'undefined') missingDependencies.push('AutoTaskModules');
if (typeof AutoTaskI18n === 'undefined') missingDependencies.push('AutoTaskI18n');
if (typeof AutoTaskWebsite === 'undefined') missingDependencies.push('AutoTaskWebsite');

if (missingDependencies.length > 0) {
  console.log('%c%s', 'color:red', `[Auto-Task] 脚本加载失败，缺少的依赖：${missingDependencies.join(', ')}`);
  if (confirm(`[Auto-Task] 脚本依赖加载失败，请刷新重试或安装全依赖版本，是否前往安装全依赖版本？\n缺少的依赖：${missingDependencies.join(', ')}`)) {
    GM_openInTab('https://github.com/HCLonely/auto-task/raw/main/dist/auto-task.min.all.user.js', { active: true });
  }
}


!function(t,e,o,s,a,n,i,r,u,l,c,d,p,g){'use strict';const b=/token|auth|session|jwt|key|secret|api[-_]?key|bearer|authorization|access[-_]?token|refresh[-_]?token|sid/i,f=[/([A-Za-z0-9-_]{10,})\.([A-Za-z0-9-_]{10,})\.([A-Za-z0-9-_]{10,})/g,/(Bearer|Basic)\s+([A-Za-z0-9\-._~+/]+=*)/gi,/\b([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\b/gi,/\b(eyJ[A-Za-z0-9\-_]+)\b/g],h=t=>'string'!=typeof t||t.length<8?t:t.replace(/^([A-Za-z0-9\-_+/=]{4})[A-Za-z0-9\-_+/=]+([A-Za-z0-9\-_+/=]{4})$/,'$1***$2'),m=t=>{if(Array.isArray(t)){return t.map(m)}if(t&&'object'==typeof t){const e={};for(const o in t){b.test(o)&&'string'==typeof t[o]?e[o]=h(t[o]):e[o]=m(t[o])}return e}return'string'==typeof t&&t.length>8?w(t):t},w=t=>{let e=t;for(const t of f){e=e.replace(t,(t,...e)=>e.length>=3&&t.includes('.')?e.map(t=>t.length>8?`${t.slice(0,4)}***${t.slice(-4)}`:t).join('.'):t.length>8?`${t.slice(0,4)}***${t.slice(-4)}`:t)}return e},k=()=>{const t=console.log;window.__allLogs=window.__allLogs||[],console.log=function(...e){const o=(t=>t.map(t=>'string'==typeof t?w(t):'object'==typeof t&&null!==t?m(t):t))(e);window.__allLogs.push(o),t.apply(console,o)}},y=(t,e,o=document)=>{const s=t.toLowerCase().trim().replace(/\+\s*\+$/,'+ plus'),a=('+'===s?['plus']:s.split(/\s*\+\s*/)).map(t=>t.trim()),n={control:'ctrl',command:'meta',cmd:'meta',option:'alt',esc:'escape',space:' ',plus:'+'},i=a.map(t=>n[t]||t),r=['alt','ctrl','shift','meta'],u=i.filter(t=>!r.some(e=>e===t));if(1!==u.length||!u[0]){return()=>{}}const[l]=u,c=t=>{if(t.repeat||t.isComposing){return}if(r.some(e=>t[`${e}Key`]!==i.includes(e))){return}(/^[a-z]$/.test(l)&&/^Key[A-Z]$/.test(t.code)?t.code.slice(3).toLowerCase():t.key.toLowerCase())===l&&e()};return o.addEventListener('keydown',c),()=>o.removeEventListener('keydown',c)},T=()=>{d.debug('开始获取运行日志');const t=$('#auto-task-info>li'),e=t.length>0?$.makeArray(t).map(t=>t.innerText).join('\n'):'';return d.debug('运行日志获取完成',{logsLength:e.length}),e},A=async(t,e,o)=>{d.debug('开始生成GitHub Issue链接');const s=new URLSearchParams(await(async(t,e,o)=>{d.debug('开始构建GitHub Issue参数',{name:t,errorStackLength:e.length});const s={title:`[BUG] 脚本报错: ${t}`,labels:'bug',template:'bug_report.yml',website:o.website,browser:o.browser,manager:o.manager,'user-script':o.userScript,logs:e||'','run-logs':''},a=window.__allLogs.join('\n');return await GM_setClipboard(a),d.debug('GitHub Issue参数构建完成',s),s})(t,e,o)),a=`https://github.com/HCLonely/auto-task/issues/new?${s.toString()}`;return d.debug('GitHub Issue链接生成完成',{link:a}),a};async function _(t,o){d.debug('开始处理错误',{name:o,error:t}),window.TRACE&&(d.debug('启用跟踪模式'),console.trace('%cAuto-Task[Trace]:','color:blue'));const s=t.stack||'';((t,e)=>{d.debug('记录错误日志',{name:t}),console.log('%c%s','color:white;background:red',`Auto-Task[Error]: ${t}\n${e}`)})(o,s),d.debug('获取环境信息');const a=await(async()=>{d.debug('开始获取环境信息');const t={website:window.location.href,browser:JSON.stringify(await c.getInfo(),null,2),manager:`${GM_info.scriptHandler} ${GM_info.version}`,userScript:GM_info.script.version,logs:'',runLogs:T()};return d.debug('环境信息获取完成',t),t})();a.logs=s,d.debug('显示错误报告对话框');const{isConfirmed:n}=await e.showDialog({title:u.default('errorReport'),icon:'error',showCancelButton:!0,confirmButtonText:u.default('toGithub'),cancelButtonText:u.default('close')});n?(d.debug('用户确认提交错误报告'),await(async(t,e,o,s)=>{d.debug('开始处理错误报告',{platform:t,name:e});{const t=await A(e,o,s);d.debug('打开GitHub Issue链接',{githubLink:t}),GM_openInTab(t,{active:!0})}})('github',o,s,a),e.toast({title:u.default('logCopied'),icon:'success'})):d.debug('用户取消提交错误报告')}const v=(t,e)=>{d.debug('开始处理响应数据',{responseType:e.responseType});const o=(t=>{d.debug('开始解析HTTP头');const e={};return t?(t.split('\n').forEach(t=>{const[o,...s]=t.trim().split(':'),a=s.join(':').trim();o&&a&&(e[o]?e[o]=Array.isArray(e[o])?[...e[o],a]:[e[o],a]:e[o]=a)}),e['set-cookie']&&!Array.isArray(e['set-cookie'])&&(e['set-cookie']=[e['set-cookie']]),d.debug('HTTP头解析完成'),e):(d.debug('HTTP头为空，返回空对象'),e)})(t.responseHeaders);if(t.responseHeadersText=t.responseHeaders,t.responseHeaders=o,t.finalUrl=o.location||t.finalUrl,d.debug('响应头处理完成'),'json'===e.responseType&&t?.response&&'object'!=typeof t.response){d.debug('尝试解析JSON响应');try{t.response=JSON.parse(t.responseText),d.debug('JSON解析成功')}catch{d.debug('JSON解析失败，保持原始响应')}}},S=async(t,e=0)=>{d.debug('开始HTTP请求',{method:t.method,retryTimes:e}),window.TRACE&&console.trace('%cAuto-Task[Trace]:','color:blue');try{let o,s=!1;const a=await new Promise(e=>{const a={fetch:!0,timeout:3e4,ontimeout:o=>{e({result:'Error',statusText:'Timeout',status:601,data:o,options:t})},onabort:()=>{e({result:'Error',statusText:'Aborted',status:602,data:void 0,options:t})},onerror:o=>{e({result:'Error',statusText:'Error',status:603,data:o,options:t})},onload:o=>{e({result:'Success',statusText:'Load',status:600,data:o,options:t})},...t,responseType:t.dataType||t.responseType},n=GM_xmlhttpRequest(a);a.timeout&&a.timeout>0&&(o=setTimeout(()=>{s=!0,e({result:'Error',statusText:'Timeout',status:601,options:t});try{n?.abort?.()}catch{d.debug('超时请求无法中止')}},a.timeout+1e3))}).finally(()=>{clearTimeout(o)});return 600===a.status&&v(a.data,t),d.debug('收到HTTP请求结果',{status:a.status,statusText:a.statusText,httpStatus:a.data?.status}),600!==a.status&&!s&&e<2?(d.debug('请求失败，准备重试',{status:a.status,retryTimes:e+1}),await S(t,e+1)):(d.debug('请求完成',{status:a.status,result:a.result}),a)}catch(e){return d.debug('请求发生JavaScript错误'),_(e,'httpRequest'),{result:'JsError',statusText:'Error',status:604,error:e,options:t}}},G={github:'https://github.com/HCLonely/auto-task/raw/main/',jsdelivr:'https://cdn.jsdelivr.net/gh/HCLonely/auto-task@main/',standby:'https://auto-task.hclonely.com/'},L=async(t,e)=>{try{d.debug('开始检查更新',{updateLink:t,auto:e});const o=`${t}package.json?time=${Date.now()}`;d.debug('构建检查URL',{checkUrl:o});const{result:s,statusText:a,status:n,data:i}=await S({url:o,responseType:'json',method:'GET',timeout:3e4});if('Success'===s&&i?.response?.version){return d.debug('成功获取更新信息',{version:i.response.version}),i.response}if(e){d.debug('自动检查更新失败',{result:s,statusText:a,status:n})}else{const t=i?.response?.version?`${u.default('checkUpdateFailed')}[${i?.statusText}(${i?.status})]`:`${u.default('checkUpdateFailed')}[${s}:${a}(${n})]`;d.debug('检查更新失败',{errorMessage:t}),p.default({}).error(t)}return!1}catch(t){return d.debug('检查更新发生错误',{error:t}),_(t,'checkUpdate'),!1}},M=t=>{const{font:e}=p.default({html:t,showStatus:!1});e?.siblings('.log-status-icon[data-status="loading"]').remove()},O=(e,o,s)=>{if(d.debug('准备显示更新信息',{currentVersion:o,newVersion:e.version}),((e,o)=>{try{d.debug('开始比较版本号',{currentVersion:e,remoteVersion:o});const[s]=e.split('-'),[a,n]=o.split('-');if(n&&!t.globalOptions.other.receivePreview){return d.debug('不接收预览版本',{isPreview:n}),!1}const i=s.split('.').map(Number),r=a.split('.').map(Number);d.debug('版本号解析',{currentVersionParts:i,remoteVersionParts:r});for(let t=0;t<3;t++){if(r[t]>i[t]){return d.debug('发现新版本',{position:t,current:e,remote:o}),!0}if(r[t]<i[t]){return d.debug('远程版本较旧',{position:t,current:e,remote:o}),!1}}return d.debug('版本号相同'),!1}catch(t){return d.debug('比较版本号时发生错误',{error:t}),_(t,'compareVersion'),!1}})(o,e.version)){const t=`${s}dist/${'string'==typeof AUTO_TASK_ALL_FILENAME?AUTO_TASK_ALL_FILENAME:`${GM_info.script.name}.user.js`}`;d.debug('发现新版本，显示更新通知',{scriptUrl:t}),M(`<li><font>${u.default('newVersionNotice',e.version,t)}</font></li>`);const o=e.change?.map(t=>`<li>${t}</li>`).join('')||'';d.debug('显示更新日志',{changeListLength:e.change?.length}),M(`<li>${u.default('updateText',e.version)}</li><ol class="update-text">${o}<li>${u.default('updateHistory')}</li></ol>`)}else{d.debug('当前已是最新版本')}},x=(async()=>{if(!/(?:^#|&)autoTaskGFF=/.test(window.location.hash)){return!1}const t=window.location.hostname;return'store.steampowered.com'===t||'steamcommunity.com'===t?o.handleSteamGFFPage({namespace:`${n.moduleNamespace('steam')}:gff`,gm:n.projectGM('steam')}):('www.youtube.com'===t||'m.youtube.com'===t)&&s.handleYoutubeGFFPage({namespace:`${n.moduleNamespace('youtube')}:gff`,gm:n.projectGM('youtube')})})();try{k()}catch(t){console.error('Auto-Task[Warning]: consoleLogHook 初始化失败',t)}try{const t=GM_getResourceText('autoTaskStyle');if(!t?.trim()){throw new Error('Auto-Task CSS resource is empty')}window.STYLE=GM_addStyle(t)}catch(t){throw console.error('Auto-Task[Error]: 样式初始化失败，请重新安装脚本或使用全资源版本 (.all.user.js)',t),t}window.DEBUG=!!t.globalOptions.other?.debug,window.TRACE=!!t.globalOptions.other?.debug&&'function'==typeof console.trace;const E=async()=>{let o;d.debug('主程序入口 loadScript 开始'),'x.com'===window.location.hostname&&'/i/oauth2/authorize'===window.location.pathname&&'https://gleam.io/contestant_backdoor/resume_oauth/twitter'===new URLSearchParams(window.location.search).get('redirect_uri')&&($('button.group.x-button[data-slot="xds-button"]')?.[1]?.click(),setTimeout(()=>{$('button.group.x-button[data-slot="xds-button"]')?.[1]?.click()},5e3));for(const t of i.Websites){if(t.test()){d.debug('识别到支持的网站',{website:t.name}),o=new t;break}}if(!o){return d.debug('未识别到支持的网站，脚本停止加载'),void console.log('%c%s','color:#ff0000','Auto-Task[Warning]: 脚本停止加载，当前网站不支持！')}o.before&&(d.debug('执行网站 before 钩子'),await o.before()),(e=>{d.debug('初始化UI元素',{website:e.name}),$('body').append(`\n    <div id="auto-task-info"\n        style="display:${t.globalOptions.other.defaultShowLog?'block':'none'};\n                ${t.globalOptions.position.logSideX}:${t.globalOptions.position.logDistance.split(',')[0]}px;\n                ${t.globalOptions.position.logSideY}:${t.globalOptions.position.logDistance.split(',')[1]}px;\n                opacity: 0;\n                animation: fadeInUp 0.6s ease forwards;">\n    </div>\n    <div id="auto-task-buttons"\n        style="display:${t.globalOptions.other.defaultShowButton?'block':'none'};\n                ${t.globalOptions.position.buttonSideX}:${t.globalOptions.position.buttonDistance.split(',')[0]}px;\n                ${t.globalOptions.position.buttonSideY}:${t.globalOptions.position.buttonDistance.split(',')[1]}px;\n                opacity: 0;\n                animation: fadeInUp 0.6s ease 0.2s forwards;">\n    </div>\n    <div class="show-button-div"\n        style="display:${t.globalOptions.other.defaultShowButton?'none':'block'};\n                ${t.globalOptions.position.showButtonSideX}:${t.globalOptions.position.showButtonDistance.split(',')[0]}px;\n                ${t.globalOptions.position.showButtonSideY}:${t.globalOptions.position.showButtonDistance.split(',')[1]}px;\n                opacity: 0;\n                animation: fadeInScale 0.5s ease 0.4s forwards;">\n      <a class="auto-task-website-btn show-button-link"\n        href="javascript:void(0);"\n        target="_self"\n        title="${u.default('showButton')}">\n      </a>\n    </div>\n  `);const o=$('#auto-task-info'),s=$('#auto-task-buttons'),a=$('div.show-button-div');if(a.on('click',()=>{s.show(),a.hide()}),e.buttons&&0===s.children().length){s.addClass(`${e.name}-buttons`);const{taskBatch:t}=e,o=new Set(['doTask','undoTask','doFreeTask','doPointTask','verifyTask','getKey']);t&&(t.onChange=t=>{s.find('[data-task-action]').attr('aria-disabled',String(t))});for(const a of e.buttons){if(e[a]){const n=$(`<p><a class="auto-task-website-btn ${e.name}-button" href="javascript:void(0);" target="_self">${u.default(a)}</a></p>`),i=n.find('a.auto-task-website-btn');o.has(a)&&i.attr('data-task-action',a),i.on('click',o=>{o.preventDefault(),'true'!==i.attr('aria-disabled')&&(!t||'verifyTask'!==a&&'getKey'!==a?e[a]():t.run(()=>e[a]()))}),s.append(n)}}}const n=$(`<p><a class="auto-task-website-btn ${e.name}-button" href="javascript:void(0);" target="_self">${u.default('hideButton')}</a></p>`);n.find('a.auto-task-website-btn').on('click',()=>{s.hide(),a.show()});const i=$(`<p><a id="toggle-log" class="auto-task-website-btn ${e.name}-button" href="javascript:void(0);" target="_self" data-status="${t.globalOptions.other.defaultShowLog?'show':'hide'}">${t.globalOptions.other.defaultShowLog?u.default('hideLog'):u.default('showLog')}</a></p>`);i.find('a.auto-task-website-btn').on('click',()=>{const t=$('#toggle-log');'show'===t.attr('data-status')?(o.hide(),t.attr('data-status','hide').text(u.default('showLog'))):(o.show(),t.attr('data-status','show').text(u.default('hideLog')))}),s.append(n).append(i),e.options&&GM_registerMenuCommand(u.default('changeWebsiteOptions'),()=>{r.default(e.name,e.options)})})(o),(e=>{d.debug('初始化热键',{website:e.name}),y(t.globalOptions.hotKey.doTaskKey,()=>{e.doTask&&e.doTask()}),y(t.globalOptions.hotKey.undoTaskKey,()=>{e.undoTask&&e.undoTask()}),y(t.globalOptions.hotKey.toggleLogKey,()=>{const t=$('#toggle-log'),e=t.attr('data-status'),o=$('#auto-task-info');'show'===e?(o.hide(),t.attr('data-status','hide').text(u.default('showLog'))):(o.show(),t.attr('data-status','show').text(u.default('hideLog')))})})(o),o.after&&('complete'!==document.readyState&&(d.debug('等待页面加载完成'),await new Promise(t=>{window.addEventListener('load',()=>{t()},{once:!0})})),d.debug('执行网站 after 钩子'),await o.after()),'Setting'!==o.name&&(d.debug('注册全局菜单命令'),GM_registerMenuCommand(u.default('changeGlobalOptions'),()=>{l.changeGlobalOptions('dialog')}),GM_registerMenuCommand(u.default('settingPage'),()=>{GM_openInTab('https://auto-task.hclonely.com/setting.html',{active:!0})})),d.debug('脚本加载完成'),console.log('%c%s','color:#1bbe1a','Auto-Task[Load]: 脚本加载完成'),window.DEBUG&&p.default({}).warning(u.default('debugModeNotice')),await(async()=>{if(d.debug('检查Steam ASF状态'),!t.globalOptions.ASF.AsfEnabled||!t.globalOptions.ASF.AsfIpcUrl||!t.globalOptions.ASF.AsfIpcPassword){return}const o=GM_getValue('stopPlayTime',0)||0;if(0===o||o>=Date.now()){return}const s=Math.floor((Date.now()-o)/6e4),{value:a}=await e.showDialog({title:u.default('stopPlayTimeTitle'),text:u.default('stopPlayTimeText',s.toString()),icon:'warning',confirmButtonText:u.default('confirm'),cancelButtonText:u.default('cancel'),showCancelButton:!0});if(!a){return}const n=g.createSteamASF(t.globalOptions.ASF);try{if(!await n.init()){return}if(!await n.stopPlayGames()){return}const t=GM_getValue('taskLink',[])||[];for(const e of t){GM_openInTab(e,{active:!0})}GM_setValue('stopPlayTime',0),GM_setValue('playedGames',[]),GM_setValue('taskLink',[])}catch(t){console.error('SteamASF operation failed:',t)}finally{n.dispose()}})(),(()=>{d.debug('检查版本和通知');const{scriptHandler:t}=GM_info;if('Tampermonkey'===t){const[t,e]=GM_info.version?.split('.')||[];parseInt(t,10)>=5&&parseInt(e,10)>=2||p.default({}).error(u.default('versionNotMatched'))}else if('ScriptCat'===t){const[t]=GM_info.version?.split('.')||[];parseInt(t,10)<1&&p.default({}).error(u.default('versionNotMatched'))}else{if('Violentmonkey'===t){return d.debug('未知脚本管理器',{scriptHandler:t}),void p.default({}).warning(u.default('unknownScriptHandler'))}{const[t,e]=GM_info.version?.split('.')||[];parseInt(t,10)>=2&&parseInt(e,10)>=36||p.default({}).error(u.default('versionNotMatched'))}}GM_getValue('notice')||(e.showDialog({title:u.default('installNotice'),icon:'warning'}).then(({isConfirmed:t})=>{t&&(GM_openInTab(u.default('noticeLink'),{active:!0}),GM_setValue('notice',(new Date).getTime()))}),p.default({html:`<li><font class="warning">${u.default('echoNotice',u.default('noticeLink'))}</font></li>`}).font?.find('a').on('click',()=>{GM_setValue('notice',(new Date).getTime())}))})(),(async()=>{try{d.debug('开始检查更新流程');const e=GM_info.script.version,o=t.globalOptions.other.autoUpdateSource.toLowerCase();d.debug('当前配置',{currentVersion:e,updateSource:o});const s=!Object.hasOwn(G,o),a=s?Object.values(G):[G[o]];for(const t of a){const o=await L(t,s);if(o){return void O(o,e,t)}}s&&(d.debug('所有更新源检查失败'),p.default({}).error(u.default('checkUpdateFailed')))}catch(t){d.debug('更新检查过程发生错误',{error:t}),_(t,'updateChecker')}})()},j=async()=>{try{if(await x){return}if(await o.handleSteamAuthPage({namespace:n.moduleNamespace('steam'),gm:n.projectGM('steam')})){return}if(await a.handleTwitchAuthPage({namespace:n.moduleNamespace('twitch'),gm:n.projectGM('twitch')})){return}'key-hub.eu'===window.location.hostname&&(unsafeWindow.keyhubtracker=1,unsafeWindow.gaData={}),await E()}catch(t){d.debug('主程序入口发生异常',{error:t})}};'opquests.com'===window.location.hostname?j():$(j)}(AutoTaskWebsite.globalOptions,AutoTaskWebsite.dialog,AutoTaskModules.steam,AutoTaskModules.youtube,AutoTaskModules.twitch,AutoTaskWebsite.moduleBridge,AutoTaskWebsite,AutoTaskWebsite.options,AutoTaskWebsite.i18n,AutoTaskWebsite.globalOptionsEdit,browser,AutoTaskWebsite.debug,AutoTaskWebsite.echoLog,AutoTaskWebsite.socialClients);
