/* ============================================================
   app.js — 应用编排：登录、视图、对话、知识卡、设置、管理员
   ============================================================ */
'use strict';
(function (root) {

const CFG = root.GAOSHU_CONFIG;
const $ = (id) => document.getElementById(id);

const state = {
  user: null,
  profile: null,
  role: 'student',
  adminUid: null,
  modelId: null,
  models: [],
  conversationId: null,
  conversations: [],
  messages: [],
  stepExplains: {},
  view: 'home',
  abort: null,
  sending: false,
  paintStream: null,   // 正在流式的那条回答的增量渲染器（切页时靠它补渲染）
  stats: null
};

/* 切页触发的刷新在 AI 忙时先压住，等它结束再补（见 aiBusy / flushPendingRefresh） */
let pendingRefresh = { home: false, checkin: false };

/* ============================================================
   工具
   ============================================================ */
let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3200);
}

/* 切换模式（主题 / 计算器）时让按钮转一圈，给一个明确的视觉回应。
   先移除类再强制回流，保证连点也能重新播放动画。 */
function spinOnce(btn) {
  if (!btn) return;
  btn.classList.remove('is-spin');
  void btn.offsetWidth;
  btn.classList.add('is-spin');
  setTimeout(() => btn.classList.remove('is-spin'), 500);
}

/* 明暗按钮的状态回写。落地页与顶栏共用同一套按钮语义（[data-theme-toggle]），
   每次 applyTheme 都同步一次，登录前后、设置页改动都不会出现按钮与实际主题不符。 */
function syncThemeButtons() {
  const dark = document.documentElement.dataset.theme === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    const label = dark ? '当前暗色，点击切到明亮' : '当前明亮，点击切到暗色';
    b.setAttribute('aria-pressed', dark ? 'true' : 'false');
    b.setAttribute('aria-label', '切换明暗主题（' + label + '）');
    b.title = label;
  });
}

/* 主题默认明亮：明确传 'dark' 才切暗色，传 'light' 切明亮；两个都没传（新账号/未登录）
   则用上次用过的那套（localStorage 记的），再没有就是明亮。
   与 index.html 的 <html data-theme="light"> 和 head 里那段抢先应用脚本保持一致。 */
function cachedLook() {
  try { return JSON.parse(localStorage.getItem('gaoshu.look') || 'null') || {}; } catch (e) { return {}; }
}
function applyTheme(theme, style) {
  const cache = cachedLook();
  const want = theme === 'dark' || theme === 'light' ? theme : (cache.theme === 'dark' ? 'dark' : 'light');
  const wantStyle = ['aurora', 'paper', 'slate'].includes(style) ? style : (['aurora', 'paper', 'slate'].includes(cache.style) ? cache.style : 'aurora');
  document.documentElement.dataset.theme = want;
  document.documentElement.dataset.style = wantStyle;
  try { localStorage.setItem('gaoshu.look', JSON.stringify({ theme: want, style: wantStyle })); } catch (e) {}
  syncThemeButtons();
  if (root.Graph && root.Graph.state && root.Graph.state.canvas) setTimeout(() => root.Graph.draw(), 30);
}

/* 明暗切换的唯一入口：应用顶栏、落地页导航都调这里，不各写一套。
   未登录时没有 profile，saveTheme 的偏好在服务端存不下来（catch 静默），
   主题仍会立刻生效；登录后以账号里固定的主题为准。 */
function toggleTheme(btn) {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  const pref = $('pref-theme');
  if (pref) pref.value = next;
  if (btn) spinOnce(btn);
  saveTheme(next, document.documentElement.dataset.style);
  return next;
}

/* 顶栏实际高度（含刘海安全区）写进 CSS 变量：
   手机端对话要按「屏幕高度 - 顶栏」铺满，写死 128px 会白白少掉一截消息区。 */
function syncTopbarVar() {
  const tb = $('app') && $('app').querySelector('.topbar');
  if (!tb) return;
  const h = Math.round(tb.getBoundingClientRect().height);
  if (h > 0) document.documentElement.style.setProperty('--topbar-h', h + 'px');
}

/* 软键盘占掉的高度。对话页现在是整屏（页面本身不能滚），
   键盘弹起时如果还按 100dvh 算高度，输入框会被键盘盖住。
   visualViewport 会随键盘收缩，把它让出来即可。 */
function syncKeyboardInset() {
  const vv = window.visualViewport;
  if (!vv) return;
  const inset = Math.round(window.innerHeight - vv.height - vv.offsetTop);
  document.documentElement.style.setProperty('--kb-inset', inset > 80 ? inset + 'px' : '0px');
}

/* 手机端会话列表抽屉。桌面上 .chat-side 是常驻侧栏，这些调用不会造成视觉变化。 */
function setChatSide(open) {
  const side = $('chat-side');
  const backdrop = $('chat-side-backdrop');
  const btn = $('chat-side-toggle');
  if (!side) return;
  side.classList.toggle('is-open', !!open);
  if (backdrop) backdrop.hidden = !open;
  if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

function showView(name) {
  state.view = name;
  // CSS 需要知道当前在哪个视图（手机端对话整屏、题目条吸顶都按它来）
  document.body.dataset.view = name;
  if (name !== 'chat') setChatSide(false);
  ['home', 'checkin', 'chat', 'practice', 'quiz', 'graph', 'cards', 'admin', 'settings'].forEach((v) => {
    const n = $('view-' + v);
    if (n) n.hidden = v !== name;
  });
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('is-active', b.dataset.view === name));
  $('sidebar').classList.remove('is-open');
  if (name === 'graph') { root.Graph.init(); root.Graph.draw(); }
  if (name === 'cards') renderCards();
  if (name === 'home') { if (aiBusy()) pendingRefresh.home = true; else refreshHome(); }
  // 进签到页保留正在作答的那道题：切走再切回来不该把题和解析一起丢掉
  if (name === 'checkin' && root.Checkin) {
    if (aiBusy()) pendingRefresh.checkin = true;
    else root.Checkin.refresh({ keepOpen: true });
  }
  if (name === 'admin') refreshAdmin();
  if (name === 'practice') { /* 保留当前题 */ }
  if (name === 'quiz' && root.Quiz) root.Quiz.open();
  window.scrollTo({ top: 0, behavior: 'auto' });
  // 刚才切走期间到达的内容一个字都没画（见 createStreamPainter：非对话页不动 DOM），
  // 切回来在这里一次性补上，不会丢字，也不会在切页瞬间参与重排。
  if (name === 'chat') {
    placeScrollBtn();
    if (state.paintStream) {
      state.paintStream.flush();
      if (distanceToBottom() <= BOTTOM_GAP) scrollBottom();
      else updateScrollBottomBtn(true);
    }
  }
}

/* ============================================================
   登录
   ============================================================ */
const pending = { phone: null, email: null };

function showLoginError(msg) {
  const box = $('login-error');
  box.textContent = msg;
  box.hidden = !msg;
}
function showLoginNotice(msg) {
  const box = $('login-notice');
  box.textContent = msg;
  box.hidden = !msg;
}

function switchLoginTab(name) {
  // 验证码登录已取消，这里只剩注册用的「手机号 / 邮箱」两个页签
  const n = name === 'email' ? 'email' : 'phone';
  document.querySelectorAll('[data-login-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.loginTab === n));
  $('form-phone').hidden = n !== 'phone';
  $('form-email').hidden = n !== 'email';
  showLoginError('');
  showLoginNotice('');
}

/* ============================================================
   注册后的「设置登录密码」
   平台没有「已登录用户直接改密码」的接口，改密码必须校验旧密码。
   所以注册时先用一串客户端生成的临时密码建号（用户看不到），进入后用
   resetPasswordForOld 把临时密码换成用户自己的密码。临时密码存在
   sessionStorage，注册中途刷新也能接着设，不会把账号锁死。
   ============================================================ */
const PENDING_PWD_KEY = 'gaoshu.pendingPassword';

function tempPassword() {
  const rand = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  return 'Gs' + rand + Date.now().toString(36);
}
function markPendingPassword(temp, account) {
  try { sessionStorage.setItem(PENDING_PWD_KEY, JSON.stringify({ temp, account })); } catch (e) { /* 隐私模式忽略 */ }
}
function readPendingPassword() {
  try {
    const raw = sessionStorage.getItem(PENDING_PWD_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v && v.temp ? v : null;
  } catch (e) { return null; }
}
function clearPendingPassword() {
  try { sessionStorage.removeItem(PENDING_PWD_KEY); } catch (e) { /* ignore */ }
}

async function askSetPassword() {
  const dlg = $('dlg-set-password');
  if (!dlg || dlg.open) return;
  const pend = readPendingPassword();
  if (!pend) return;
  const err = $('setpwd-error');
  const tip = $('setpwd-tip');
  tip.textContent = '账号已经创建。设置一个密码，下次就能在登录页用「' + (pend.account || '账号') + ' + 密码」直接进入。';
  err.hidden = true;
  $('setpwd-new').value = '';
  $('setpwd-again').value = '';
  // Esc 不能关：关掉就再也没机会设密码了
  const keepOpen = (e) => { e.preventDefault(); };
  dlg.addEventListener('cancel', keepOpen);
  dlg.showModal();
  setTimeout(() => { try { $('setpwd-new').focus(); } catch (e) { /* ignore */ } }, 60);
  await new Promise((resolve) => {
    const save = async () => {
      const p1 = $('setpwd-new').value;
      const p2 = $('setpwd-again').value;
      if (p1.length < 6) { err.textContent = '密码至少 6 位。'; err.hidden = false; $('setpwd-new').focus(); return; }
      if (p1 !== p2) { err.textContent = '两次输入的密码不一致。'; err.hidden = false; $('setpwd-again').focus(); return; }
      err.hidden = true;
      const btn = $('setpwd-save');
      btn.disabled = true;
      try {
        const cloud = await root.CloudKit.init();
        const r = await cloud.auth.resetPasswordForOld({ oldPassword: pend.temp, newPassword: p1 });
        if (r.error) throw new Error(root.CloudKit.describe(r.error));
        clearPendingPassword();
        dlg.removeEventListener('cancel', keepOpen);
        dlg.close();
        toast('密码已设置，下次可直接用「账号 + 密码」登录。');
      } catch (e) {
        err.textContent = '设置失败：' + root.CloudKit.describe(e) + '。可退出后重新注册，或联系管理员。';
        err.hidden = false;
      } finally {
        btn.disabled = false;
      }
    };
    $('setpwd-save').onclick = save;
    $('setpwd-new').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };
    $('setpwd-again').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };
    dlg.addEventListener('close', () => resolve(), { once: true });
  });
}

let phoneCooldown = 0, emailCooldown = 0;
function cooldown(btn, seconds, label) {
  let left = seconds;
  btn.disabled = true;
  const original = btn.textContent;
  btn.textContent = label + '（' + left + 's）';
  const timer = setInterval(() => {
    left--;
    if (left <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = original; return; }
    btn.textContent = label + '（' + left + 's）';
  }, 1000);
}

async function sendPhoneCode() {
  const phone = $('phone-input').value.trim();
  const err = $('phone-error');
  if (!/^1\d{10}$/.test(phone)) {
    err.textContent = '请输入正确的 11 位手机号';
    err.hidden = false;
    return;
  }
  err.hidden = true;
  const btn = $('phone-send');
  btn.disabled = true;
  try {
    const cloud = await root.CloudKit.init();
    const sent = await cloud.auth.sendOtp({ phone });
    if (sent.error) throw sent.error;   // 保留结构化错误，交给 otpErrorText 翻译
    pending.phone = { phone, verificationId: sent.data.verificationId, isExistingUser: sent.data.isExistingUser };
    showLoginNotice('验证码已发送到该手机号。');
    cooldown(btn, 60, '重新获取');
  } catch (e) {
    btn.disabled = false;
    showLoginError('发送验证码失败：' + root.CloudKit.otpErrorText(e));
  }
}

async function submitPhone() {
  const phone = $('phone-input').value.trim();
  const code = $('phone-code').value.trim();
  if (!pending.phone || pending.phone.phone !== phone) { showLoginError('请先获取当前手机号的验证码。'); return; }
  if (!code) { showLoginError('请输入收到的验证码。'); return; }
  if (pending.phone.isExistingUser) {
    showLoginError('该手机号已经注册过，请回到「登录」用手机号 + 密码进入。');
    return;
  }
  try {
    const cloud = await root.CloudKit.init();
    // 先用临时密码建号（用户看不到），进入后弹窗换成自己的密码
    const temp = tempPassword();
    const done = await cloud.auth.verifyOtp({
      phone: pending.phone.phone,
      verificationId: pending.phone.verificationId,
      isExistingUser: false,
      token: code,
      password: temp
    });
    if (done.error) throw new Error(root.CloudKit.describe(done.error));
    pending.phone = null;
    markPendingPassword(temp, phone);
    await boot(done.data.user);
  } catch (e) {
    showLoginError('注册失败：' + root.CloudKit.describe(e));
  }
}

async function sendEmailCode() {
  const email = $('email-input').value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { showLoginError('请输入正确的邮箱地址。'); return; }
  const btn = $('email-send');
  btn.disabled = true;
  try {
    const cloud = await root.CloudKit.init();
    const sent = await cloud.auth.sendOtp({ email });
    if (sent.error) throw sent.error;   // 保留结构化错误，交给 otpErrorText 翻译
    pending.email = { email, verificationId: sent.data.verificationId, isExistingUser: sent.data.isExistingUser };
    showLoginNotice('验证码已发送到该邮箱。');
    cooldown(btn, 60, '重新获取');
  } catch (e) {
    btn.disabled = false;
    showLoginError('发送验证码失败：' + root.CloudKit.otpErrorText(e));
  }
}

async function submitEmailOtp() {
  const email = $('email-input').value.trim();
  const code = $('email-code').value.trim();
  if (!pending.email || pending.email.email !== email) { showLoginError('请先获取当前邮箱的验证码。'); return; }
  if (!code) { showLoginError('请输入收到的验证码。'); return; }
  if (pending.email.isExistingUser) {
    showLoginError('该邮箱已经注册过，请回到「登录」用邮箱 + 密码进入。');
    return;
  }
  try {
    const cloud = await root.CloudKit.init();
    const temp = tempPassword();
    const done = await cloud.auth.verifyOtp({
      email: pending.email.email,
      verificationId: pending.email.verificationId,
      isExistingUser: false,
      token: code,
      password: temp
    });
    if (done.error) throw new Error(root.CloudKit.describe(done.error));
    pending.email = null;
    markPendingPassword(temp, email);
    await boot(done.data.user);
  } catch (e) {
    showLoginError('注册失败：' + root.CloudKit.describe(e));
  }
}

/* ============================================================
   账号密码直登 + 评审/演示入口
   平台不提供用户名登录与匿名登录，可分享的账号密码只能是「邮箱 + 密码」。
   ============================================================ */
async function quickLogin() {
  const account = $('quick-email').value.trim();
  const password = $('quick-password').value;
  const err = $('quick-error');
  err.hidden = true;
  if (!account || !password) {
    err.textContent = '请填写账号（邮箱或手机号）与密码。';
    err.hidden = false;
    return;
  }
  // 平台支持两种账号标识：邮箱+密码、手机号+密码（手机号注册时可以附带密码）。
  const isPhone = /^1\d{10}$/.test(account);
  const btn = $('quick-login');
  btn.disabled = true;
  try {
    const cloud = await root.CloudKit.init();
    const done = await cloud.auth.signInWithPassword(isPhone ? { phone: account, password } : { email: account, password });
    if (done.error) throw done.error;
    err.hidden = true;
    await boot(done.data.user);
  } catch (e) {
    err.textContent = root.CloudKit.sdkReady()
      ? '账号或密码不正确（' + root.CloudKit.describe(e) + '）。邮箱账号忘记密码可点下方「忘记密码」重置；手机号注册的账号请确认注册时弹窗里的密码已经保存成功。'
      : '云服务脚本没有加载成功，请按 Ctrl+F5 强制刷新页面后重试。';
    err.hidden = false;
  } finally {
    btn.disabled = false;
  }
}

/* ============================================================
   演示账号登记（仅管理员）
   设计取舍：登录页**不显示**任何演示凭据，也不再有「一键进入」——
   否则任何访客点一下就能进，等于把作品后台开放给所有人。
   这里只把「交给评审的那组账号密码」记下来，方便管理员随时核对或更换；
   评审凭据通过作品说明单独投递。
   数据库侧已收紧：app_meta 里 demo_entry 行只有管理员读得到、写得进。
   ============================================================ */
async function loadDemoEntry() {
  const status = $('demo-status');
  const admin = state.role === 'admin';
  const panel = $('panel-demo');
  if (panel) panel.hidden = !admin;
  if (!admin) return;
  try {
    await root.CloudKit.init();
    const entry = await root.DataStore.getDemoEntry();
    if (entry) {
      $('demo-email').value = entry.email;
      $('demo-password').value = entry.password;
      status.textContent = '当前登记：' + entry.email
        + (entry.updatedAt ? '（更新于 ' + new Date(entry.updatedAt).toLocaleString('zh-CN', { hour12: false }) + '）' : '（来自 config.js）');
    } else {
      $('demo-email').value = '';
      $('demo-password').value = '';
      status.textContent = '当前没有登记演示账号。登录页不会显示任何演示凭据。';
    }
  } catch (e) {
    status.textContent = '读取失败：' + root.CloudKit.describe(e);
  }
}

async function saveDemoEntry() {
  if (state.role !== 'admin') { toast('只有管理员可以登记演示账号。'); return; }
  const email = $('demo-email').value.trim();
  const password = $('demo-password').value;
  const phoneLike = /^1\d{10}$/.test(email);
  if (!email || !password) { toast('请填写演示账号的邮箱或手机号，以及密码。'); return; }
  if (!phoneLike && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { toast('演示账号要填邮箱，或 11 位手机号。'); return; }
  if (password.length < 6) { toast('密码至少 6 位。'); return; }
  try {
    await root.DataStore.setDemoEntry(email, password);
    await loadDemoEntry();
    toast('已登记。请把这组账号密码写进投递材料单独交给评审。');
  } catch (e) { toast('保存失败：' + root.CloudKit.describe(e)); }
}

async function resetDemoEntry() {
  if (state.role !== 'admin') { toast('只有管理员可以重置演示账号。'); return; }
  const ok = await root.UI.confirm({
    title: '重置演示账号',
    text: '会让当前登记的演示账号（邮箱与密码）立即从应用配置中清除，旧凭据不再留在配置里。\n之后用新账号重新登记即可。',
    okText: '确认重置',
    danger: true
  });
  if (!ok) return;
  try {
    await root.DataStore.clearDemoEntry();
    await loadDemoEntry();
    toast('演示账号已重置，记录已清除。');
  } catch (e) { toast('重置失败：' + root.CloudKit.describe(e)); }
}

/* 忘记密码：登录页只保留账号密码，所以这里用邮箱重置（平台支持的唯一自助路径）。
   手机号注册的账号忘记密码没有自助入口，只能请管理员手动处理。 */
async function forgotPassword() {
  const typed = (await root.UI.prompt({
    title: '忘记密码',
    label: '注册时用的邮箱',
    placeholder: 'you@example.com',
    okText: '发送验证码'
  })) || '';
  const addr = typed.trim();
  if (!addr) return;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr)) {
    root.UI.alert({ title: '邮箱格式不对', text: '请输入完整邮箱，例如 you@example.com。' });
    return;
  }
  let handle = null;
  try {
    const cloud = await root.CloudKit.init();
    const started = await cloud.auth.resetPasswordForEmail(addr);
    if (started.error) throw started.error;
    handle = started.data;
  } catch (e) {
    root.UI.alert({ title: '发送失败', text: root.CloudKit.otpErrorText(e) });
    return;
  }
  const code = ((await root.UI.prompt({
    title: '输入验证码',
    label: '邮件里的 6 位验证码',
    okText: '下一步'
  })) || '').trim();
  if (!code) return;
  const pwd = (await root.UI.prompt({
    title: '设置新密码',
    label: '新密码（至少 6 位）',
    okText: '确认重置'
  })) || '';
  if (pwd.length < 6) {
    root.UI.alert({ title: '密码太短', text: '新密码至少 6 位，请重新操作一次。' });
    return;
  }
  try {
    const done = await handle.updateUser({ nonce: code, password: pwd });
    if (done.error) throw new Error(root.CloudKit.describe(done.error));
    showLoginNotice('密码已重置，正在进入…');
    await boot(done.data && done.data.user ? done.data.user : null);
  } catch (e) {
    root.UI.alert({ title: '重置失败', text: root.CloudKit.describe(e) });
  }
}

// 微信内置浏览器（含企业微信）。
function isWechatBrowser() {
  const ua = (navigator.userAgent || '');
  return /MicroMessenger/i.test(ua) || /wxwork/i.test(ua);
}

// 手机 / 平板。iOS 13 之后的 iPad 默认伪装成 Macintosh，用触点数补判一次。
function isMobile() {
  const ua = navigator.userAgent || '';
  if (/Android|iPhone|iPod|iPad|Windows Phone|HarmonyOS|Mobile|MicroMessenger/i.test(ua)) return true;
  return (navigator.maxTouchPoints || 0) > 1 && /Macintosh/.test(ua);
}

// 平台给的是「网站应用扫码登录」（open.weixin.qq.com/connect/qrconnect）。
// 这个页面在**微信内**打开时会自动切成「在微信中轻触允许即可登录」，
// 在**非微信的移动浏览器**里则要求扫码——手机上没法扫自己那块屏幕。
// 所以手机端的正确路径是：先在微信里打开本页，再点微信登录。
async function copyCurrentLink() {
  const url = location.href;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(url);
      toast('链接已复制。打开微信，粘贴给「文件传输助手」即可点开。');
      return;
    }
    throw new Error('no clipboard');
  } catch (e) {
    // 非 https 或权限被拒时退回到老办法
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    ta.remove();
    toast(ok ? '链接已复制。打开微信，粘贴给「文件传输助手」即可点开。' : '复制失败，请手动长按地址栏复制：' + url);
  }
}

// 尽力唤起微信 App：用隐藏 iframe 试 scheme，不会把当前页面导航走。
function openWeChatApp() {
  const frame = document.createElement('iframe');
  frame.style.display = 'none';
  document.body.appendChild(frame);
  try { frame.src = 'weixin://'; } catch (e) { /* 忽略 */ }
  setTimeout(() => frame.remove(), 1500);
  toast('正在尝试打开微信；iOS 可能会先提示一下。打开后把复制的链接粘贴给自己即可。');
}

// 中继服务的硬性要求（平台原文）：
//   callback_url must be an absolute https:// URL of a published application
//   (local addresses such as http://127.0.0.1 or http://localhost are not supported)
// 在本地预览里点微信登录，中继会直接拒绝，并返回一张**套用 Google 文案**的错误页
// （"当前地址暂不支持 Google 登录…请先发布应用"）—— 很容易让人以为是跳去了 Google。
// 这里提前判断，把真正的原因说清楚。
function publishedOrigin() {
  const cfg = (root.GAOSHU_CONFIG && root.GAOSHU_CONFIG.WB_PUBLIC_CONFIG) || {};
  return String(cfg.endpoint || '').replace(/\/+$/, '');
}

function oauthOriginProblem() {
  const origin = String(location.origin || '').replace(/\/+$/, '');
  const host = String(location.hostname || '');
  const published = publishedOrigin();
  if (published && origin === published) return null;              // 正是已发布的正式网址
  // 先认本地/内网，再谈协议 —— 这样提示能直接对上平台那句「如果你正在本地预览（127.0.0.1 或 localhost）」。
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|::1)$/i.test(host)) return '当前是本地预览地址（' + (origin || host) + '）';
  if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return '当前是内网地址（' + origin + '）';
  if (!/^https:\/\//i.test(origin)) return '当前地址不是 https 正式网址（' + (origin || '未知') + '）';
  return '当前地址（' + origin + '）不是这个应用已发布的正式网址';
}

async function wechatLogin() {
  try {
    // 地址问题最有解释力（能顺带解开「跳谷歌」的误会），先判断。
    const originProblem = oauthOriginProblem();
    if (originProblem) {
      showLoginError('微信登录只能在这个应用「已发布的正式网址」上使用，而' + originProblem + '。平台会拒绝这种回调地址，并返回一张提到 Google 的错误页 —— 如果你之前看到过「当前地址暂不支持 Google 登录」，就是这个原因，不是真的跳去了 Google。请改用 ' + publishedOrigin() + '/ 打开后再点微信登录；或者在本页用「注册」标签注册后设置密码登录。');
      return;
    }
    // 手机端且不在微信里：平台给的是扫码登录，扫不了自己这块屏幕，给出能真正走通的三步。
    if (isMobile() && !isWechatBrowser()) {
      const box = $('wechat-mobile');
      if (box) box.hidden = false;
      showLoginError('手机端请先在微信里打开本页再登录：点下方「复制本页链接」→ 打开微信 → 把链接粘贴给「文件传输助手」或任意聊天窗口 → 在微信里点开该链接，然后点「微信登录」，页面会显示「在微信中轻触允许即可登录」，点一下允许就完成了。也可以在电脑上用「账号 + 密码」登录。');
      return;
    }
    const cloud = await root.CloudKit.init();
    const res = await cloud.auth.signInWithOAuth({ provider: 'wechat', redirectTo: location.origin });
    if (res && res.error) throw res.error;
    // SDK 正常返回 { data: { url } }；两种结构都兜住，取不到就明确报错，
    // 否则原写法会静默什么都不做 —— 用户点了按钮毫无反应，最难受。
    const url = (res && res.data && res.data.url) || (res && res.url);
    if (!url) throw new Error('平台没有返回微信授权地址，请稍后重试，或改用账号密码登录');
    location.assign(url);
  } catch (e) {
    showLoginError('微信登录失败：' + root.CloudKit.describe(e) + '（微信登录需在已发布的域名下完成）');
  }
}

async function handleWechatCallback() {
  try {
    const cloud = await root.CloudKit.init();
    const res = await cloud.auth.handleWechatWebCallback();
    if (res && res.error) { showLoginError('微信登录未完成：' + root.CloudKit.describe(res.error)); return null; }
    const user = res && res.data && (res.data.user || res.data);
    if (user) {
      history.replaceState(null, '', location.pathname);
      return user;
    }
  } catch (e) { /* URL 上没有 OAuth 回调参数是正常情况，不是错误 */ }
  return null;
}

async function signOut() {
  try { await root.CloudKit.signOut(); } catch (e) { /* 忽略 */ }
  state.user = null; state.profile = null; state.conversationId = null; state.messages = [];
  state.role = 'student'; state.adminUid = null;
  // 退出登录不重载页面，所以各模块的内存状态要显式清掉，
  // 否则换账号登录后还会先显示上一个账号的数据（签到记录最容易看出来）
  if (root.Checkin && root.Checkin.reset) root.Checkin.reset();
  $('app').hidden = true;
  $('panel-demo').hidden = true;
  $('nav-admin').hidden = true;
  $('view-login').hidden = false;
  showLoginNotice('已退出登录。');
}

/* ============================================================
   启动
   ============================================================ */
async function boot(user) {
  let session = null;
  if (!user) {
    const r = await root.CloudKit.getSession();
    session = r.session;
    user = session && session.user;
  }
  if (!user) { showLoginView(); return; }

  state.user = user;
  $('view-login').hidden = true;
  $('app').hidden = false;

  try {
    state.profile = await root.DataStore.ensureProfile(user);
  } catch (e) {
    toast('档案读取失败：' + root.CloudKit.describe(e));
  }

  // 角色由服务端标记判定：只有占据 admin_claimed 的账号才读得到那一行，
  // 客户端既不能自行写入 admin_claimed（唯一主键已占用），也没有 profiles.role 的写权限。
  state.adminUid = await root.DataStore.checkAdmin();
  state.role = state.adminUid ? 'admin' : 'student';

  applyTheme(state.profile && state.profile.theme, state.profile && state.profile.style);
  paintProfile();
  $('nav-admin').hidden = state.role !== 'admin';
  // 演示账号面板只对管理员出现；学生也主动隐藏一次，避免上一位管理员登出后残留。
  $('panel-demo').hidden = state.role !== 'admin';
  if (state.role === 'admin') await loadDemoEntry();

  try {
    const models = await root.CloudKit.listModels();
    state.models = models.usable;
    const savedId = state.profile && state.profile.preferences && state.profile.preferences.modelId;
    const chosen = (savedId && models.usable.find((m) => m.id === savedId)) || root.CloudKit.pickDefaultModel(models.usable);
    state.modelId = chosen ? chosen.id : null;
    renderModelSelect();
  } catch (e) { /* 模型列表失败不影响其他功能 */ }

  await loadConversations();
  buildSymbolBars();
  await refreshHome();

  if (readPendingPassword()) {
    // 注册后第一件事：先把登录密码设好，避免账号只有临时密码
    await askSetPassword();
  }

  if (state.profile && !state.profile.onboarding_done) {
    root.Onboarding.start(state.profile.onboarding_step || 0);
  }
}

function showLoginView() {
  $('app').hidden = true;
  $('view-login').hidden = false;
}

function paintProfile() {
  const name = (state.profile && state.profile.display_name) || (state.user && state.user.email) || '同学';
  $('user-name').textContent = name;
  $('home-name').textContent = name;
  const dot = $('user-role');
  dot.className = 'role-dot' + (state.role === 'admin' ? ' admin' : '');
  dot.title = state.role === 'admin' ? '管理员' : '学生';
  $('settings-role').textContent = state.role === 'admin' ? '管理员' : '学生';
  $('settings-id').textContent = state.user ? '账号标识 ' + String(state.user.id).slice(0, 8) + '…' : '';
  $('settings-name').value = name;
  const prefs = (state.profile && state.profile.preferences) || {};
  $('pref-pace').value = prefs.pace || '标准';
  $('pref-style').value = prefs.style || '均衡';
  $('pref-minutes').value = String(prefs.sessionMinutes || 10);
  $('pref-theme').value = (state.profile && state.profile.theme) || 'light';
  $('pref-style-name').value = (state.profile && state.profile.style) || 'aurora';
}

function renderModelSelect() {
  const sel = $('pref-model');
  sel.innerHTML = state.models.map((m) => '<option value="' + m.id + '">' + root.RichText.escapeHtml(m.name || m.id) + (m.supportsImages === true ? ' · 支持图片' : '') + '</option>').join('');
  if (state.modelId) sel.value = state.modelId;
  const m = state.models.find((x) => x.id === state.modelId);
  $('model-hint').textContent = m
    ? ('上下文 ' + (m.maxInputTokens || '—') + ' tokens；' + (m.supportsImages === true ? '支持图片输入（拍照识题可用）' : '不支持图片输入（拍照识题会自动换用支持图片的模型）'))
    : '未能读取模型目录，请检查网络后刷新。';
}

/* ============================================================
   首页
   ============================================================ */
async function refreshHome() {
  try {
    const s = await root.DataStore.homeStats();
    state.stats = s;
    $('stat-conv').textContent = s.conversations;
    $('stat-attempt').textContent = s.attempts;
    $('stat-acc').textContent = s.accuracy;
    $('stat-mistake').textContent = s.mistakes;
    $('home-recent').innerHTML = s.recentConversations.length
      ? s.recentConversations.map((c) => '<div class="mini-item"><span>' + root.RichText.escapeHtml(c.title) + '</span><button type="button" class="btn btn-ghost" data-open-conv="' + c.id + '">继续</button></div>').join('')
      : '<p class="muted">还没有对话记录。</p>';
    // 每条错题都可点：题面与「重做」按钮都触发重做（行 HTML 由 practice.js 提供，
    // 与错题本共用同一条重做链路和同一套题面摘要素净处理）
    $('home-mistakes').innerHTML = s.recentMistakes.length
      ? s.recentMistakes.map((m) => root.Practice.mistakeRowHtml(m)).join('')
      : '<p class="muted">暂无错题记录。</p>';
    // 「最近测练」卡：只用已经取到的作答记录说一句话，不额外发请求
    const drill = $('home-drill');
    if (drill) {
      const recent = (s.recentAttempts || []).slice(0, 8);
      if (recent.length) {
        const right = recent.filter((a) => a.correct).length;
        drill.textContent = '最近 ' + recent.length + ' 次作答，答对 ' + right + ' 次；限时卷交卷后看报告与逐题复盘。';
      } else {
        drill.textContent = '按章节组一套限时卷，交卷后看报告与逐题复盘。';
      }
    }
  } catch (e) {
    $('home-recent').innerHTML = '<p class="muted">读取数据失败：' + root.RichText.escapeHtml(root.CloudKit.describe(e)) + '</p>';
  }
  // 「今日充电」卡片与签到页共用同一份数据与同一套汇总口径（checkin.js），
  // 所以两处显示的连续天数永远一致。签到读取失败不影响首页其它部分。
  if (root.Checkin) { try { await root.Checkin.refresh(); } catch (e) { /* 已在卡片上兜底 */ } }
}

/* 首页「待复习的错题」→ 重做：
   先载入题目，成功再切到练习视图（载入失败就留在首页，由 practice.js 给出可操作的提示，
   避免把人甩到一个空白的练习页上）。 */
async function redoMistakeFromHome(id) {
  let ok = false;
  try { ok = await root.Practice.redoMistake(id); }
  catch (e) { toast('重做这道错题失败：' + root.CloudKit.describe(e)); }
  if (ok) showView('practice');
}

/* 首页「待复习错题」统计卡 / 「查看错题本」按钮 → 错题本 */
function openMistakeBook() {
  showView('practice');
  root.Practice.switchPane('mistakes');
}

/* ============================================================
   对话
   ============================================================ */
async function loadConversations() {
  try {
    state.conversations = await root.DataStore.listConversations();
  } catch (e) { state.conversations = []; }
  renderConversationList();
}

function renderConversationList() {
  const host = $('conversation-list');
  if (!state.conversations.length) {
    host.innerHTML = '<p class="muted small" style="padding:.4em">还没有会话，点上方按钮新建。</p>';
    return;
  }
  host.innerHTML = '';
  /* 分组只发生在渲染层：state.conversations 的顺序与内容都不动，
     点开、重命名、更新后重渲染都走同一条路径。
     周起点按周一算，与「今日充电」的周历一致。 */
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const groups = [['今天', []], ['本周', []], ['更早', []]];
  state.conversations.forEach((c) => {
    const d = c.updated_at ? new Date(c.updated_at) : null;
    const t = d && !isNaN(d.getTime()) ? d : null;
    if (t && t >= today) groups[0][1].push(c);
    else if (t && t >= weekStart) groups[1][1].push(c);
    else groups[2][1].push(c);
  });
  groups.forEach(([label, items]) => {
    if (!items.length) return;
    const head = document.createElement('div');
    head.className = 'conv-group';
    head.textContent = label;
    host.appendChild(head);
    items.forEach((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'conv-item' + (c.id === state.conversationId ? ' is-active' : '');
      b.innerHTML = root.RichText.escapeHtml(c.title) + '<small>' + fmtTime(c.updated_at) + '</small>';
      b.addEventListener('click', () => openConversation(c.id));
      host.appendChild(b);
    });
  });
}

function fmtTime(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    return sameDay ? d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
      : d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
  } catch (e) { return ''; }
}

async function newConversation(title) {
  setChatSide(false);
  const c = await root.DataStore.createConversation(title || '新会话');
  state.conversations.unshift(c);
  state.conversationId = c.id;
  state.messages = [];
  state.stepExplains = {};
  renderConversationList();
  $('chat-title').textContent = c.title;
  renderMessages();
  if (!title) {
    // 用应用内对话框，不用浏览器原生 prompt（原生的样式与站点割裂，手机上还常被拦）
    const name = await root.UI.prompt({
      title: '给这次会话起个名字',
      text: '名字会成为思维导图的根节点。可以点下面的建议，也可以自己写。',
      label: '会话名称',
      value: '高数问题 ' + new Date().toLocaleDateString('zh-CN'),
      okText: '开始对话',
      required: false,
      suggestions: root.Summary ? root.Summary.suggestNames(state.messages) : []
    });
    if (name && name.trim()) {
      await root.DataStore.renameConversation(c.id, name.trim().slice(0, 60));
      c.title = name.trim().slice(0, 60);
      renderConversationList();
      $('chat-title').textContent = c.title;
    }
  }
  return c;
}

async function openConversation(id) {
  state.conversationId = id;
  setChatSide(false);
  const c = state.conversations.find((x) => x.id === id);
  $('chat-title').textContent = c ? c.title : 'AI 教师';
  $('chat-topic').textContent = c && c.topic ? CFG.TOPIC_CN[c.topic] || '极限 · 导数 · 积分' : '极限 · 导数 · 积分';
  renderConversationList();
  showView('chat');
  $('messages').innerHTML = '<p class="muted small">正在读取历史…</p>';
  try {
    state.messages = await root.DataStore.listMessages(id);
    const steps = await root.DataStore.listStepExplanations(id);
    state.stepExplains = {};
    steps.forEach((s) => { (state.stepExplains[s.message_id] = state.stepExplains[s.message_id] || {})[s.step_id] = s; });
    renderMessages();
    if (!state.messages.length) $('chat-empty').hidden = false;
    else $('chat-empty').hidden = true;
  } catch (e) {
    $('messages').innerHTML = '<p class="muted">读取历史失败：' + root.RichText.escapeHtml(root.CloudKit.describe(e)) + '</p>';
  }
}

function renderMessages() {
  const host = $('messages');
  host.innerHTML = '';
  if (!state.messages.length) { host.appendChild(emptyHint()); return; }
  state.messages.forEach((m) => host.appendChild(messageNode(m)));
  scrollBottom();
}

function emptyHint() {
  const div = document.createElement('div');
  div.className = 'chat-empty-static';
  div.innerHTML = '<h3>开始与 AI 教师对话</h3><p class="muted">回答会按步骤讲解，每一步都可以单独追问；回答末尾会给练习建议。</p>' +
    '<div class="chips">' +
    ['用 ε–δ 定义说明 lim(x→1)(2x)=2，分步骤讲。', '为什么 |x| 在 x=0 连续但不可导？分步骤说明。', '用换元法求 ∫₀¹ 2x(x²+1)dx，每一步给出依据。', '说明洛必达法则的适用条件，并给一个反例。']
      .map((t) => '<button type="button" class="chip" data-fill="' + root.RichText.escapeHtml(t) + '">' + root.RichText.escapeHtml(t.slice(0, 14)) + '…</button>').join('') +
    '</div>';
  return div;
}

function messageNode(m) {
  const wrap = document.createElement('article');
  wrap.className = 'msg ' + (m.role === 'assistant' ? 'assistant' : 'user');
  const av = document.createElement('div');
  av.className = 'msg-avatar';
  av.textContent = m.role === 'assistant' ? 'AI' : '我';
  const body = document.createElement('div');
  body.className = 'msg-body';
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble rich';
  body.appendChild(bubble);
  wrap.appendChild(av);
  wrap.appendChild(body);

  if (m.role === 'assistant') {
    const { body: main, advice } = root.RichText.splitPractice(m.content);
    const steps = root.RichText.splitSteps(main);
    if (steps.length > 1) {
      steps.forEach((s) => {
        const block = document.createElement('div');
        block.className = s.index ? 'step-block' : '';
        if (s.index) {
          const h = document.createElement('h4');
          // 标题可能含 LaTeX（如「判断各区间 \(f'(x)\) 的符号」），必须走行内渲染
          root.RichText.renderInline(h, s.title);
          block.appendChild(h);
        }
        const inner = document.createElement('div');
        root.RichText.renderInto(inner, s.body);
        block.appendChild(inner);
        if (s.index) block.appendChild(stepActions(m, s));
        bubble.appendChild(block);
      });
    } else {
      root.RichText.renderInto(bubble, main);
    }
    if (advice) {
      const box = document.createElement('div');
      box.className = 'sources';
      box.innerHTML = '<b>练习建议：</b>';
      const inner = document.createElement('div');
      root.RichText.renderInto(inner, advice, { terms: false });
      box.appendChild(inner);
      bubble.appendChild(box);
    }
    const src = (m.sources || []);
    if (src.length) {
      const s = document.createElement('div');
      s.className = 'sources';
      s.innerHTML = '<b>参考出处：</b>' + src.map((x) => /^https?:/.test(x)
        ? '<a href="' + root.RichText.escapeHtml(x) + '" target="_blank" rel="noopener noreferrer">' + root.RichText.escapeHtml(x) + '</a>'
        : root.RichText.escapeHtml(x)).join('　');
      bubble.appendChild(s);
    }
    // 回答末尾：列出本次对话里出现的、真正能画出来的函数
    const funcs = detectFuncsFor(m, main);
    if (funcs.length) bubble.appendChild(funcDetectBlock(funcs));
    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const fb = document.createElement('button');
    fb.type = 'button';
    fb.className = 'btn btn-ghost';
    fb.textContent = '这条回答有问题';
    fb.addEventListener('click', () => feedbackFor(m));
    meta.appendChild(fb);
    if (m.topic) {
      const t = document.createElement('span');
      t.textContent = '主题：' + (CFG.TOPIC_CN[m.topic] || m.topic);
      meta.appendChild(t);
    }
    body.appendChild(meta);
  } else {
    root.RichText.renderInto(bubble, m.content);
  }
  return wrap;
}

/* ---------- 回答末尾的函数清单 ---------- */
// 检索范围：这条回答本身 + 紧跟其前的那条提问。
// 只看这两处，避免把整个会话里出现过的函数在每条回答下反复列一遍。
function detectFuncsFor(m, text) {
  try {
    const idx = state.messages.indexOf(m);
    const prev = idx > 0 ? state.messages[idx - 1] : null;
    const ask = prev && prev.role === 'user' ? prev.content : '';
    return root.FuncScan.extract(String(ask || '') + '\n' + String(text || ''));
  } catch (e) { return []; }
}

function funcDetectBlock(list) {
  const box = document.createElement('div');
  box.className = 'func-detect';
  const head = document.createElement('b');
  head.textContent = '检测到本次对话出现如下函数：';
  box.appendChild(head);
  const wrap = document.createElement('div');
  wrap.className = 'func-list';
  list.forEach((f) => {
    const row = document.createElement('div');
    row.className = 'func-row';
    const code = document.createElement('span');
    code.className = 'func-expr';
    code.textContent = f.label;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost';
    btn.textContent = '画出这个函数';
    btn.addEventListener('click', () => plotFunction(f.expr, f.label));
    row.appendChild(code);
    row.appendChild(btn);
    wrap.appendChild(row);
  });
  box.appendChild(wrap);
  return box;
}

// 输入框下方「猜你想输入」的清理。别的入口（对话里点「画出这个函数」）改写了
// fx-input 之后也必须清掉，否则会留下一句与当前输入无关的建议。
function clearPlotSuggestBox() {
  const box = document.getElementById('plot-suggest');
  if (!box) return;
  box.hidden = true;
  box.innerHTML = '';
}

// 切到「函数图像」页并绘制。表达式已经过 MathKit.parse 校验，理论上不会抛错，
// 但这里仍然接住异常——页面上宁可给一句人话，也不要静默失败。
function plotFunction(expr, label) {
  showView('graph');
  $('fx-input').value = expr;
  clearPlotSuggestBox();
  try {
    root.Graph.setFunction(expr);
    root.Graph.setStatus('已绘制 ' + (label ? label + '（' + expr + '）' : expr) + '。可拖动平移、滚轮缩放，右侧还能求切线 / 定积分 / 零点。');
    toast('已切到「函数图像」并绘制 ' + expr);
  } catch (e) {
    root.Graph.setStatus('这个函数暂时画不出来：' + (e && e.message ? e.message : '表达式不被支持'));
  }
}

function stepActions(m, step) {  const box = document.createElement('div');
  box.className = 'step-actions';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn-ghost';
  btn.textContent = '就问这一步';
  btn.addEventListener('click', () => askThisStep(m, step, box));
  box.appendChild(btn);
  const existing = (state.stepExplains[m.id] || {})[step.id];
  if (existing) box.appendChild(stepExplanationNode(existing, false));
  return box;
}

function stepExplanationNode(row, live) {
  const div = document.createElement('div');
  div.className = 'step-explain rich';
  const head = document.createElement('p');
  // 静态文案用 innerHTML；标题里可能含 LaTeX，单独走行内渲染；问题文本按纯文本追加
  head.innerHTML = '<b>关于「</b><b class="step-explain-title"></b><b>」的追问</b>';
  root.RichText.renderInline(head.querySelector('.step-explain-title'), row.step_title || '这一步');
  if (row.question) head.appendChild(document.createTextNode('：' + row.question));
  div.appendChild(head);
  const content = document.createElement('div');
  div.appendChild(content);
  if (row.status === 'error') content.innerHTML = '<p class="muted">' + root.RichText.escapeHtml(row.error || '这次没有成功，请重试。') + '</p>';
  else root.RichText.renderInto(content, row.content || '', { terms: !live });
  return div;
}

async function askThisStep(m, step, host) {
  const q = await root.UI.prompt({
    title: '就问这一步',
    text: step.title || '这一步',
    label: '想问这一步的什么？（例如：为什么这里可以约分？）',
    placeholder: '写下你的疑问',
    okText: '提问'
  });
  if (!q || !q.trim()) return;
  const holder = document.createElement('div');
  holder.className = 'step-explain rich';
  holder.innerHTML = '<p class="muted">正在解释这一步…</p>';
  host.appendChild(holder);
  try {
    const rootQuestion = (state.messages.filter((x) => x.role === 'user').slice(-1)[0] || {}).content || '';
    const outcome = await root.CloudKit.withRetry(() => root.LLM.explainStep({
      model: state.modelId,
      stepTitle: step.title,
      stepBody: step.body.slice(0, 2500),
      question: q.trim(),
      root_question: rootQuestion,
      profile: (state.profile && state.profile.preferences) || {},
      conversationId: conversationIdOf()
    }), {
      maxRetry: 1,
      onRetry: () => { holder.innerHTML = '<p class="muted">连接中断，正在自动重试…</p>'; }
    });
    const text = outcome.result;
    const row = await root.DataStore.addStepExplanation({
      conversation_id: state.conversationId,
      message_id: typeof m.id === 'number' ? m.id : null,
      step_id: step.id,
      step_title: step.title,
      question: q.trim(),
      status: 'done',
      content: text
    });
    state.stepExplains[m.id] = state.stepExplains[m.id] || {};
    state.stepExplains[m.id][step.id] = row;
    host.removeChild(holder);
    host.appendChild(stepExplanationNode(row, false));
    root.DataStore.logEvent('ask_this_step', '对某一步单独追问', { step: step.id });
  } catch (e) {
    host.removeChild(holder);
    host.appendChild(stepExplanationNode({ status: 'error', step_title: step.title, question: q.trim(), error: root.CloudKit.chatErrorText(e, { retried: ((e && e.__attempts) || 1) - 1 }) }, false));
    root.DataStore.logEvent('ask_this_step_failed', e.message, { group: root.CloudKit.classifyChatError(e), code: (root.CloudKit.unwrapError(e) || {}).code || null });
  }
}

function conversationIdOf() {
  const c = state.conversations.find((x) => x.id === state.conversationId);
  if (c && c.model_conversation_id) return c.model_conversation_id;
  return state.conversationId ? 'c-wb-' + state.conversationId : 'c-wb-new';
}

async function feedbackFor(m) {
  const text = await root.UI.prompt({
    title: '这条回答有问题',
    text: '会记录给管理员查看，不会自动修改回答。',
    label: '具体哪里有问题？',
    placeholder: '例如：第 2 步的符号写反了',
    multiline: true,
    okText: '提交'
  });
  if (!text || !text.trim()) return;
  try {
    await root.DataStore.addFeedback({ conversation_id: state.conversationId, message_id: m.id, text: text.trim().slice(0, 2000) });
    toast('已记录你的反馈，谢谢。');
  } catch (e) { toast('反馈提交失败：' + root.CloudKit.describe(e)); }
}

/* ---------- 滚动：找到真正的滚动容器 ----------
   手机端曾经把 .chat-main 写成 min-height，高度由内容决定，
   #messages 的 overflow-y 实际不生效（整页在滚）。此时写 host.scrollTop 毫无作用，
   流式回答就永远「跟不下去」。现在布局已改成固定高度，但保留这层判断：
   高度一旦回退成 auto，自动跟随和「回到最下方」也能立刻改走整页滚动。 */
function chatScroller() {
  const host = $('messages');
  if (!host) return null;
  return host.scrollHeight > host.clientHeight + 4 ? host : null;
}

const BOTTOM_GAP = 90;   // 距底部 90px 内视为「贴着底部」

/* ---------- AI 忙的时候，把切页触发的刷新往后压一压 ----------
   切页的瞬间会同时发起首页统计、签到、错题等好几个数据库请求，
   在手机上它们和正在进行的 AI 请求挤同一条链路：流式一卡，就被平台网关判成断流，
   用户看到的就是「切到别的页面，AI 就停止回答并报错」。
   这里先把刷新记下来，等 AI 真的闲下来再补 —— 数据不会少，只是晚几秒。
   （渲染侧另有更彻底的一层：切走后流式渲染一个 DOM 都不碰，见 createStreamPainter。） */
function aiBusy() {
  if (state.sending) return true;
  const ps = root.Practice && root.Practice.state;
  return !!(ps && ps.busy);
}

function flushPendingRefresh() {
  if (aiBusy()) return;
  if (pendingRefresh.home) { pendingRefresh.home = false; refreshHome(); }
  if (pendingRefresh.checkin && root.Checkin) { pendingRefresh.checkin = false; root.Checkin.refresh({ keepOpen: true }); }
}

function distanceToBottom() {
  const host = chatScroller();
  if (host) return host.scrollHeight - host.scrollTop - host.clientHeight;
  return document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
}

function scrollToBottom(smooth) {
  const host = chatScroller();
  if (host) {
    if (smooth && host.scrollTo) host.scrollTo({ top: host.scrollHeight, behavior: 'smooth' });
    else host.scrollTop = host.scrollHeight;
    return;
  }
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
}

/* 「回到最下方」按钮：只在真的看不到底部时露出来。
   流式期间如果用户已经上滑去回看，按钮上带一个未读点，提示有新内容进来。 */
let scrollBtnState = { shown: false, unread: false };

/* 按钮要「贴住消息区底边」，而不是贴 chat-main 底边 ——
   输入区高度会变（符号栏展开、输入框长高、刘海安全区），写死 bottom 会压到输入框上。
   所以按 composer 的实际高度算，并在它变化时重算。 */
function placeScrollBtn() {
  const host = $('messages');
  const btn = $('scroll-bottom');
  if (!host || !btn || !host.parentNode) return;
  const composer = host.parentNode.querySelector('.composer');
  const h = composer ? composer.offsetHeight : 0;
  btn.style.bottom = (h + 12) + 'px';
}

function updateScrollBottomBtn(unread) {
  const btn = $('scroll-bottom');
  const dot = $('scroll-bottom-dot');
  if (!btn) return;
  const away = distanceToBottom() > BOTTOM_GAP;
  const hasMessages = !!($('messages') && $('messages').querySelector('.msg'));
  const show = away && hasMessages;
  if (show !== scrollBtnState.shown) {
    btn.hidden = !show;
    scrollBtnState.shown = show;
    if (!show) scrollBtnState.unread = false;
  }
  if (unread === true && away) scrollBtnState.unread = true;
  if (dot) dot.hidden = !scrollBtnState.unread;
}

/* 流式追加内容时的跟随策略：只有本来就贴着底部才自动跟，
   否则会把用户正在回看的位置一次次拽走（手机上手感像整页在抖）。 */
function followBottom() {
  if (distanceToBottom() <= BOTTOM_GAP) {
    scrollToBottom(false);
    updateScrollBottomBtn(false);
  } else {
    updateScrollBottomBtn(true);
  }
}

function scrollBottom() {
  requestAnimationFrame(() => {
    scrollToBottom(false);
    updateScrollBottomBtn(false);
  });
}

/* ---------- 流式回答的增量渲染 ----------
   旧实现每帧 bubble.innerHTML = markdown(全文) + renderMath(全文)：
   等于每 16ms 把整段回答连同几十个公式全部销毁重建。重排重绘量随回答长度线性增长，
   手机上表现就是持续闪烁、越答越卡；再叠加切页瞬间的首页统计 / 图像绘制，
   主线程被占满，流式读取被拖到网关超时 —— 这就是「切到别的页面 AI 就报错」。
   现在改成只追加不重建：已稳定的段落渲染一次后不再动，每帧只重画尾部这一小段。 */
const STREAM_MIN_SEG = 400;      // 尾部短于这个长度先不切，避免切得太碎
const STREAM_FORCE_SEG = 1600;   // 模型不爱换行时，尾部过长就按句读强制切一刀

function streamCut(text, from) {
  if (text.length - from < STREAM_MIN_SEG) return from;
  // 换行是最安全的边界：行内公式不会跨行，不会切进 \( ... \) 中间
  const nl = text.lastIndexOf('\n');
  if (nl >= from) return nl + 1;
  if (text.length - from >= STREAM_FORCE_SEG) {
    const tail = text.slice(from);
    const m = Math.max(tail.lastIndexOf('。'), tail.lastIndexOf('；'));
    if (m > 0) return from + m + 1;
  }
  return from;
}

function createStreamPainter(bubble) {
  bubble.classList.add('rich');
  bubble.innerHTML = '<div class="stream-done"></div><div class="stream-live"></div>';
  const doneEl = bubble.firstElementChild;
  const liveEl = bubble.lastElementChild;
  let done = 0;
  let last = '';

  const draw = (text) => {
    const cut = streamCut(text, done);
    if (cut > done) {
      const box = document.createElement('div');
      box.className = 'stream-seg';
      box.innerHTML = root.RichText.markdown(text.slice(done, cut));
      root.RichText.renderMath(box);
      doneEl.appendChild(box);
      done = cut;
    }
    const tail = text.slice(done);
    liveEl.innerHTML = tail ? root.RichText.markdown(tail) : '';
    if (tail) root.RichText.renderMath(liveEl);
  };

  return {
    // 视图不在对话页时只记住文本，一个 DOM 都不碰 —— 切页瞬间不再参与重排
    paint(text) {
      last = text;
      if (state.view !== 'chat' || !bubble.isConnected) return;
      draw(text);
    },
    // 切回对话页时把期间积攒的内容一次补上
    flush() {
      if (!last || !bubble.isConnected) return;
      draw(last);
    }
  };
}

/* ---------- 发送消息 ---------- */
async function sendToChat(text, opts) {
  opts = opts || {};
  if ($('app').hidden) return;
  if (!state.conversationId) await newConversation(opts.title);
  showView('chat');
  $('message-input').value = text;
  await sendMessage({ presetTopic: opts.topic });
}

async function startPhotoConversation(text) {
  await sendToChat(text, { title: '拍照识题' });
}

async function sendMessage(opts) {
  opts = opts || {};
  if (state.sending) { toast('正在回答中，请等当前回答结束或点停止。'); return; }
  const input = $('message-input');
  const question = (opts.text || input.value || '').trim();
  if (!question) return;
  if (!state.modelId) { toast('暂时没有可用的模型，请稍后重试或到设置里选择模型。'); return; }
  // 限流冷却期内直接挡住：发过去也必然被拒，还白白多占一次配额
  if (root.CloudKit.isRateLimited()) {
    toast('提问太密集，平台限流中：还要等约 ' + Math.ceil(root.CloudKit.rateLimitRemainingMs() / 1000) + ' 秒。');
    return;
  }
  if (!state.conversationId) await newConversation(opts.title);

  input.value = '';
  resizeComposer();

  const userMsg = { role: 'user', content: question, sources: [], topic: opts.topic || root.LLM.detectTopic(question) };
  state.messages.push(userMsg);
  $('chat-empty').hidden = true;
  // 只追加这一条，不再把整段历史销毁重建 —— 历史上百条时，那一次重建在手机上
  // 就是明显的一下白屏闪烁，还会把用户刚滚到的位置弹回顶部。
  const msgs = $('messages');
  let rendered = 0;
  for (const node of msgs.children) if (node.classList && node.classList.contains('msg')) rendered += 1;
  if (rendered === state.messages.length - 1 && !msgs.querySelector('.chat-empty-static')) msgs.appendChild(messageNode(userMsg));
  else renderMessages();

  // 即时渲染占位回答
  const pendingNode = document.createElement('article');
  pendingNode.className = 'msg assistant';
  pendingNode.innerHTML = '<div class="msg-avatar">AI</div><div class="msg-body"><div class="msg-bubble rich"><p class="muted">正在思考…</p></div></div>';
  $('messages').appendChild(pendingNode);
  scrollBottom();

  state.sending = true;
  const sendStartedAt = Date.now();
  // 流式期间关掉 aria-live：每来一个分片就重排一次 DOM，读屏器会把整块内容反复重播，
  // 手机上还会额外拖慢重绘。回答落定后再恢复播报。
  $('messages').setAttribute('aria-live', 'off');
  $('send-btn').disabled = true;
  $('stop-btn').hidden = false;
  const controller = new AbortController();
  state.abort = controller;

  const topic = userMsg.topic || root.LLM.detectTopic(question);
  const cards = root.LLM.pickCards(question);
  const sources = root.LLM.cardSources(cards);
  const history = state.messages.slice(0, -1);

  // acc / raf / painter 要在 catch 里也能清理，所以声明在 try 之外
  let acc = '';
  let raf = 0;
  let painter = null;
  let lastPaint = 0;

  try {
    await root.DataStore.addMessage({
      conversation_id: state.conversationId, role: 'user',
      content: question, topic: topic, sources: []
    });

    const bubble = pendingNode.querySelector('.msg-bubble');

    // 主线程一帧里能做的事有限：把刷新压到约 14 次/秒。
    // 视觉上仍然是逐字出现，但重排次数从 60 次/秒降下来，手机不再糊成一片。
    const paint = () => {
      raf = 0;
      if (!painter) return;
      const now = Date.now();
      if (now - lastPaint < 70) return;
      lastPaint = now;
      painter.paint(acc);
      followBottom();
    };

    // 流式回答偶尔会被瞬时故障打断（本地网络抖动 / 平台网关半路断开），
    // 这类失败重试一次基本就能成功，所以在这里自动消化掉，不直接甩给用户。
    const outcome = await root.CloudKit.withRetry(() => root.LLM.chatStream({
      model: state.modelId,
      question,
      history,
      profile: (state.profile && state.profile.preferences) || {},
      cards,
      conversationId: conversationIdOf(),
      signal: controller.signal,
      onDelta: (_, full) => {
        acc = full;
        // 第一次拿到内容才建渲染器：占位文案「正在思考…」由它整体接管
        if (!painter) {
          painter = createStreamPainter(bubble);
          state.paintStream = painter;
        }
        if (!raf) raf = requestAnimationFrame(paint);
      }
    }), {
      signal: controller.signal,
      maxRetry: 1,
      onRetry: (n, info) => {
        // 重试是重新生成，必须先丢掉上一轮已渲染的半截回答，否则两段会叠在一起。
        acc = '';
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        painter = null;
        state.paintStream = null;
        // 限流要等平台给的时间（几秒到十几秒），说清还要等多久，别让人以为卡死
        const wait = Math.ceil((info && info.waitMs ? info.waitMs : 0) / 1000);
        bubble.innerHTML = '<p class="muted">' + (wait > 1 ? '刚才被平台限流，等 ' + wait + ' 秒后自动重试…' : '连接中断，正在自动重试…') + '</p>';
        scrollBottom();
      },
      onCountdown: (sec) => {
        if (!painter) bubble.innerHTML = '<p class="muted">等 ' + sec + ' 秒后自动重试…</p>';
      }
    });
    const res = outcome.result;

    const finalText = res.text || acc;
    if (!finalText.trim()) throw new Error('模型没有返回内容，请重试。');

    const saved = await root.DataStore.addMessage({
      conversation_id: state.conversationId, role: 'assistant',
      content: finalText, topic: topic, sources
    });
    const msg = saved || { id: 'local-' + Date.now(), role: 'assistant', content: finalText, topic, sources };
    state.messages.push(msg);
    state.paintStream = null;
    pendingNode.replaceWith(messageNode(msg));
    root.RichText.annotateTerms($('messages'));
    await root.DataStore.touchConversation(state.conversationId, topic ? { topic } : null);
    await loadConversations();
    root.DataStore.logEvent('chat_answered', '对话回答完成', { topic: topic || null, model: state.modelId, tokens: res.usage ? res.usage.total_tokens : null });
  } catch (e) {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    state.paintStream = null;
    const aborted = controller.signal.aborted || (e && (e.name === 'AbortError' || /abort/i.test(String(e.message || ''))));
    const bubble = pendingNode.querySelector('.msg-bubble');
    const attempts = (e && typeof e === 'object' && e.__attempts) || 1;
    // 已经收到的内容不要丢。以前无论答到哪儿，一失败就把整块换成一行错误，
    // 用户（尤其切页/切后台回来的人）连「刚才答了什么」都看不到。
    // 现在先把这部分按完整管线渲染出来，再在下面挂中断说明与「重新回答」。
    const partial = acc.trim();
    if (partial) {
      root.RichText.renderInto(bubble, partial);
      const note = document.createElement('p');
      note.className = 'muted';
      note.textContent = aborted
        ? '（已停止生成，上面是已经生成的部分。）'
        : '（回答中断了：' + root.CloudKit.chatErrorText(e, { retried: attempts - 1, waitedMs: e && e.__waitedMs }) + ' 上面是已经生成的部分，可以点「重新回答」再试一次。）';
      bubble.appendChild(note);
    } else if (aborted) {
      bubble.innerHTML = '<p class="muted">已停止生成。</p>';
    } else {
      bubble.innerHTML = '<p class="muted">这次回答失败了：' + root.RichText.escapeHtml(root.CloudKit.chatErrorText(e, { retried: attempts - 1, waitedMs: e && e.__waitedMs })) + '</p>';
    }
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn-ghost';
    retry.textContent = '重新回答';
    retry.addEventListener('click', () => {
      pendingNode.remove();
      if (state.messages.length && state.messages[state.messages.length - 1].role === 'assistant') state.messages.pop();
      $('message-input').value = question;
      sendMessage();
    });
    bubble.parentNode.appendChild(retry);
    // 命中限流后登记冷却：接下来这段时间内的发送由 sendMessage 直接挡住，不再打向平台
    if (!aborted) root.CloudKit.noteRateLimited(e);
    root.DataStore.logEvent(aborted ? 'chat_aborted' : 'chat_failed', (e && e.message) || 'aborted', {
      model: state.modelId,
      group: aborted ? null : root.CloudKit.classifyChatError(e),
      // SDK 把原始错误码放在 e.error.code，只读 e.code 会永远是 null（这次故障排查踩过的坑）。
      code: (root.CloudKit.unwrapError(e) || {}).code || (e && e.code) || null,
      status: (e && e.status) || null,
      requestId: root.CloudKit.extractRequestId(e) || null,
      attempts: attempts,
      // 出现「同一时刻有人成功、有人失败」时，靠这几项区分是平台抖动还是特定客户端：
      // 微信内置浏览器 / 代理会拿不到流式 body，ua 与 streamBody 一眼就能看出来。
      ms: Date.now() - sendStartedAt,
      chars: acc.length,
      ua: String((root.navigator && root.navigator.userAgent) || '').slice(0, 180),
      streamBody: root.CloudKit.supportsStreamBody(),
      wechat: (typeof isWeChat === 'function') ? isWeChat() : null
    });
  } finally {
    state.sending = false;
    state.abort = null;
    $('send-btn').disabled = false;
    $('stop-btn').hidden = true;
    $('messages').setAttribute('aria-live', 'polite');
    scrollBottom();
    updateScrollBottomBtn(false);
    flushPendingRefresh();
  }
}

/* ---------- 输入框与符号按钮 ---------- */
function resizeComposer() {
  const t = $('message-input');
  t.style.height = 'auto';
  t.style.height = Math.min(180, t.scrollHeight) + 'px';
  placeScrollBtn();
}

/* 输入框的 maxlength 在「没有写这个属性」时，DOM 返回的是 -1（表示不限长度），
   不是 0 也不是 Infinity。早先直接写 `next.length > el.maxLength`，
   于是没设 maxlength 的输入框（函数图像那个 f(x) 输入框）恒成立 ——
   每点一个符号都被判定为「已达长度上限」，符号按钮等于全废。
   这里统一成：只有显式设置了正整数上限时才做限制。 */
function overLimit(el, next) {
  const max = Number(el && el.maxLength);
  return Number.isFinite(max) && max > 0 && next.length > max;
}

function insertAtCursor(el, text) {
  const start = el.selectionStart == null ? el.value.length : el.selectionStart;
  const end = el.selectionEnd == null ? start : el.selectionEnd;
  const next = el.value.slice(0, start) + text + el.value.slice(end);
  if (overLimit(el, next)) { toast('已达这个输入框的长度上限（' + el.maxLength + ' 字符）。'); return; }
  el.value = next;
  el.focus();
  el.setSelectionRange(start + text.length, start + text.length);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

function buildSymbolBars() {
  [['chat-symbols', 'message-input', 'chat-symbols-toggle'], ['graph-symbols', 'fx-input', 'graph-symbols-toggle']]
    .forEach(([barId, inputId, toggleId]) => {
      const bar = $(barId);
      if (!bar) return;
      if (!bar.dataset.ready) {
        bar.dataset.ready = '1';
        CFG.SYMBOLS.forEach((s) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = s;
          b.title = '插入 ' + s;
          b.addEventListener('pointerdown', (e) => e.preventDefault());
          b.addEventListener('click', () => insertAtCursor($(inputId), s));
          bar.appendChild(b);
        });
      }
      // 展开 / 收起：默认单行横向滚动，占一行高度；需要一次看全时点右侧箭头换成多行铺开。
      const toggle = $(toggleId);
      if (toggle && !toggle.dataset.ready) {
        toggle.dataset.ready = '1';
        const row = bar.parentElement;
        toggle.addEventListener('click', () => {
          const open = row.classList.toggle('is-open');
          toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
          toggle.textContent = open ? '⌃' : '⌄';
          toggle.title = open ? '收起符号栏（回到单行）' : '展开全部符号（多行铺开）';
          // 符号栏高度变了，浮动的「回到最下方」要跟着让位
          placeScrollBtn();
        });
      }
    });
}

/* ============================================================
   知识卡
   ------------------------------------------------------------------
   卡片默认只显示「口诀 + 一句话 + 关键词」，完整正文收进「深入了解」。
   原先一次性铺出定义 / 解释 / 例子 / 要素表 / 出处，一屏塞不下四张卡，
   学生记不住也找不到重点。
   ============================================================ */
let cardFilter = 'all';
function renderCards() {
  const host = $('card-list');
  const list = root.GAOSHU_BANK.knowledge.filter((k) => {
    if (cardFilter === 'all') return true;
    if (cardFilter === 'reference') return k.kind === 'reference' || k.topic === 'reference';
    return k.topic === cardFilter;
  });
  host.innerHTML = list.map((k) => {
    const mnemonic = root.Mnemonic ? root.Mnemonic.get(k.id) : null;
    const parts = (k.parts && k.parts.length)
      ? '<table class="part-table"><thead><tr><th>表达</th><th>含义</th><th>说明 / 例子</th></tr></thead><tbody>' +
        k.parts.map((p) => '<tr><td>' + root.RichText.escapeHtml(p.formal || '') + '</td><td>' + root.RichText.escapeHtml(p.meaning || '') + '</td><td>' + root.RichText.escapeHtml(p.example || '') + '</td></tr>').join('') +
        '</tbody></table>'
      : '';
    const refs = (k.references || []).map((r) => '<li><a href="' + root.RichText.escapeHtml(r.url) + '" target="_blank" rel="noopener noreferrer">' + root.RichText.escapeHtml(r.title) + '</a>' + (r.license ? '（' + root.RichText.escapeHtml(r.license) + '）' : '') + '</li>').join('');
    const keywords = (mnemonic && mnemonic.keywords || [])
      .map((w) => '<span class="chip static">' + root.RichText.escapeHtml(w) + '</span>').join('');

    return '<article class="kcard">' +
      '<div class="q-head">' + (k.topic && CFG.TOPIC_CN[k.topic] ? '<span class="badge topic-' + k.topic + '">' + CFG.TOPIC_CN[k.topic] + '</span>' : '<span class="badge">' + root.RichText.escapeHtml(CFG.TOPIC_CN[k.topic] || '参考') + '</span>') + '</div>' +
      '<h3>' + root.RichText.escapeHtml(k.title) + '</h3>' +
      (mnemonic
        ? '<div class="mnemonic">' +
            '<p class="mnemonic-tip">' + root.RichText.escapeHtml(mnemonic.tip) + '</p>' +
            '<p class="mnemonic-one">' + root.RichText.escapeHtml(mnemonic.one) + '</p>' +
            (keywords ? '<div class="mnemonic-keys">' + keywords + '</div>' : '') +
          '</div>'
        : '') +
      '<div class="k-detail" id="k-detail-' + k.id + '" hidden>' +
        '<div class="kbody rich" data-card-body="' + k.id + '"></div>' +
        parts +
        (refs ? '<details class="no-term"><summary>外部出处</summary><ul>' + refs + '</ul></details>' : '') +
        '<p class="hint small">' + root.RichText.escapeHtml(k.reviewStatus || '站内中文讲解为按公开大纲自编，非教材原文。') + '</p>' +
      '</div>' +
      // 两个按钮放在同一行、贴卡底：展开看细节（次）与带着这张卡去提问（主）
      '<div class="k-actions">' +
        '<button type="button" class="btn btn-secondary k-toggle" data-card-toggle="' + k.id + '" aria-expanded="false">深入了解</button>' +
        '<button type="button" class="btn btn-primary" data-ask-card="' + k.id + '">就这张卡提问</button>' +
      '</div>' +
      '</article>';
  }).join('');

  list.forEach((k) => {
    const node = host.querySelector('[data-card-body="' + k.id + '"]');
    if (node) root.RichText.renderInto(node, '**定义：**' + k.definition + '\n\n**解释：**' + k.explanation + '\n\n**例子：**' + k.example);
    const btn = host.querySelector('[data-ask-card="' + k.id + '"]');
    if (btn) btn.addEventListener('click', () => sendToChat('请围绕「' + k.title + '」给我一次分步讲解，并给一个与卡片中不同的例子。'));
    const toggle = host.querySelector('[data-card-toggle="' + k.id + '"]');
    const detail = host.querySelector('#k-detail-' + k.id);
    if (toggle && detail) {
      toggle.addEventListener('click', () => {
        const open = detail.hidden;
        detail.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.textContent = open ? '收起详情' : '深入了解';
      });
    }
  });
}

/* ============================================================
   思维导图 · 对话总结 · 命名建议
   ------------------------------------------------------------------
   把「为对话命名」延伸成以会话名为根节点的脑图。
   命名不再让用户从零想：先按「学期-章节-知识点」推断几个候选摆出来，点一下即用。
   全部本地推导，不调模型，打开即出图。
   ============================================================ */
let mindmapSvg = '';
let mindmapSize = { w: 0, h: 0 };

function currentConversationTitle() {
  const c = state.conversations.find((x) => x.id === state.conversationId);
  return (c && c.title) || $('chat-title').textContent || '本次会话';
}

function renderMindMap() {
  const stage = $('mindmap-stage');
  if (!stage) return;
  const tree = root.Summary.buildMindMap(currentConversationTitle(), state.messages);
  if (!state.messages.length) {
    stage.innerHTML = '<p class="muted">这个会话还没有内容。先在对话里问一两个问题，导图会自动长出来。</p>';
    mindmapSvg = '';
    return;
  }
  mindmapSvg = root.Summary.mindMapSVG(tree);
  const w = Number((mindmapSvg.match(/width="(\d+)"/) || [])[1]) || 0;
  const h = Number((mindmapSvg.match(/height="(\d+)"/) || [])[1]) || 0;
  mindmapSize = { w, h };
  stage.innerHTML = mindmapSvg;
  $('mindmap-title').textContent = '思维导图 · ' + tree.title;
}

function renderSummary() {
  const host = $('summary-body');
  if (!host) return;
  const s = root.Summary.conversationSummary(currentConversationTitle(), state.messages);
  if (!s.rounds.length) {
    host.innerHTML = '<p class="muted">这个会话还没有内容，暂时总结不出东西。</p>';
    return;
  }
  host.innerHTML =
    '<p class="muted small summary-meta">会话：<b>' + root.RichText.escapeHtml(s.title) + '</b>　共 ' + s.rounds.length + ' 轮问答</p>' +
    (s.terms.length ? '<div class="kw-row">' + s.terms.map((t) => '<span class="chip static">' + root.RichText.escapeHtml(t) + '</span>').join('') + '</div>' : '') +
    s.rounds.map((r, i) =>
      '<div class="summary-round">' +
        '<h4>' + (i + 1) + '. ' + root.RichText.escapeHtml(r.question) + '</h4>' +
        (r.points.length ? '<ol>' + r.points.map((p) => '<li>' + root.RichText.escapeHtml(p) + '</li>').join('') + '</ol>' : '<p class="muted small">这一轮没有可拆出的步骤。</p>') +
        (r.advice ? '<p class="advice">练习建议：' + root.RichText.escapeHtml(r.advice) + '</p>' : '') +
      '</div>').join('');
}

function renderNameSuggest() {
  const host = $('name-suggest-list');
  if (!host) return;
  const list = root.Summary.suggestNames(state.messages);
  if (!list.length) {
    host.innerHTML = '<p class="muted small">这个会话还没有足够内容来推断名字，先问一两个问题，或直接自己写一个。</p>';
    return;
  }
  host.innerHTML = '';
  list.forEach((n) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = n;
    b.addEventListener('click', () => applyConversationName(n));
    host.appendChild(b);
  });
}

async function applyConversationName(name) {
  if (!state.conversationId) { toast('先新建或选择一个会话。'); return; }
  const clean = String(name || '').trim().slice(0, 60);
  if (!clean) return;
  await root.DataStore.renameConversation(state.conversationId, clean);
  await loadConversations();
  $('chat-title').textContent = clean;
  toast('会话已命名为「' + clean + '」');
  renderMindMap();
  renderSummary();
  renderNameSuggest();
}

function switchMindMapTab(name) {
  ['map', 'summary', 'name'].forEach((k) => { const n = $('mindmap-pane-' + k); if (n) n.hidden = k !== name; });
  document.querySelectorAll('[data-mindmap-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.mindmapTab === name));
  if (name === 'map') renderMindMap();
  if (name === 'summary') renderSummary();
  if (name === 'name') renderNameSuggest();
}

function openMindMap(returnFocus) {
  const dlg = $('dlg-mindmap');
  if (!dlg) return;
  if (!dlg.open) dlg.showModal();
  switchMindMapTab('map');
}

function safeFileName(base) {
  return String(base || 'mindmap').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40) || 'mindmap';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function exportMindMap(kind) {
  if (!mindmapSvg) { toast('先让会话里有内容，导图才有东西可导出。'); return; }
  const base = safeFileName(currentConversationTitle());
  if (kind === 'svg') {
    downloadBlob(new Blob([mindmapSvg], { type: 'image/svg+xml;charset=utf-8' }), base + '-思维导图.svg');
    return;
  }
  // PNG：把 SVG 画到 canvas 上。SVG 是自包含的（没有外链字体/图片），可以直接当图片源。
  const img = new Image();
  img.onload = () => {
    const scale = 2;   // 导图用来贴到笔记或打印，2 倍图更清楚
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, mindmapSize.w * scale);
    canvas.height = Math.max(1, mindmapSize.h * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor || '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.drawImage(img, 0, 0);
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, base + '-思维导图.png');
      else toast('导出 PNG 失败，可以改用「下载 SVG」。');
    }, 'image/png');
  };
  img.onerror = () => toast('导出 PNG 失败，可以改用「下载 SVG」。');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(mindmapSvg);
}

/* ============================================================
   设置
   ============================================================ */
async function savePrefs(patch) {
  try {
    const prefs = Object.assign({}, (state.profile && state.profile.preferences) || {}, patch);
    state.profile = await root.DataStore.saveProfile({ preferences: prefs });
    paintProfile();
    toast('已保存。');
  } catch (e) { toast('保存失败：' + root.CloudKit.describe(e)); }
}

async function saveTheme(theme, style) {
  applyTheme(theme, style);
  try {
    state.profile = await root.DataStore.saveProfile({ theme, style });
  } catch (e) { /* 主题已本地生效 */ }
}

function exportData() {
  const payload = {
    exportedAt: new Date().toISOString(),
    account: state.user ? { id: state.user.id } : null,
    profile: state.profile,
    conversations: state.conversations,
    messages: state.messages,
    stepExplanations: state.stepExplains
  };
  root.DataStore.listAttempts(500).then((attempts) => {
    payload.attempts = attempts;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zhixu-data-' + Date.now() + '.json';
    a.click();
    URL.revokeObjectURL(url);
  }).catch((e) => toast('导出失败：' + root.CloudKit.describe(e)));
}

/* ============================================================
   管理员
   ============================================================ */
let adminTab = 'events';
function refreshAdmin() {
  if (state.role !== 'admin') { toast('当前账号不是管理员。'); showView('home'); return; }
  ['events', 'users', 'feedback', 'bank'].forEach((t) => { const n = $('admin-' + t); if (n) n.hidden = t !== adminTab; });
  document.querySelectorAll('[data-admin-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.adminTab === adminTab));
  if (adminTab === 'events') renderEvents();
  if (adminTab === 'users') renderUsers();
  if (adminTab === 'feedback') renderFeedback();
  if (adminTab === 'bank' && root.Quiz) root.Quiz.renderAdmin();
}

async function renderEvents() {
  const host = $('events-list');
  host.innerHTML = '<p class="muted">正在读取…</p>';
  try {
    const rows = await root.DataStore.listEvents(80);
    host.innerHTML = '<table class="data"><thead><tr><th>时间</th><th>账号</th><th>类型</th><th>说明</th></tr></thead><tbody>' +
      rows.map((r) => '<tr><td>' + root.RichText.escapeHtml(new Date(r.created_at).toLocaleString('zh-CN', { hour12: false })) + '</td>' +
        '<td>' + root.RichText.escapeHtml(String(r.owner_id || '').slice(0, 8)) + '…</td>' +
        '<td>' + root.RichText.escapeHtml(r.type) + '</td>' +
        '<td>' + root.RichText.escapeHtml(String(r.message || '').slice(0, 80)) + '</td></tr>').join('') +
      '</tbody></table>';
    if (!rows.length) host.innerHTML = '<p class="muted">暂无事件记录。</p>';
  } catch (e) { host.innerHTML = '<p class="muted">读取失败：' + root.RichText.escapeHtml(root.CloudKit.describe(e)) + '</p>'; }
}

async function renderUsers() {
  const host = $('users-list');
  host.innerHTML = '<p class="muted">正在读取…</p>';
  try {
    const rows = await root.DataStore.listAllProfiles();
    host.innerHTML = '<table class="data"><thead><tr><th>显示名称</th><th>角色</th><th>账号标识</th><th>注册时间</th><th>最近更新</th></tr></thead><tbody>' +
      rows.map((r) => '<tr><td>' + root.RichText.escapeHtml(r.display_name || '—') + '</td>' +
        '<td>' + (String(r.owner_id) === String(state.adminUid) ? '<span class="badge warn">管理员</span>' : '<span class="badge">学生</span>') + '</td>' +
        '<td>' + root.RichText.escapeHtml(String(r.owner_id || '').slice(0, 10)) + '…</td>' +
        '<td>' + root.RichText.escapeHtml(new Date(r.created_at).toLocaleDateString('zh-CN')) + '</td>' +
        '<td>' + root.RichText.escapeHtml(new Date(r.updated_at).toLocaleString('zh-CN', { hour12: false })) + '</td></tr>').join('') +
      '</tbody></table><p class="hint small">账号总数：' + rows.length + '。管理员由服务端标记决定（首个注册账号占位），客户端无法自行提升。</p>';
  } catch (e) { host.innerHTML = '<p class="muted">读取失败：' + root.RichText.escapeHtml(root.CloudKit.describe(e)) + '</p>'; }
}

async function renderFeedback() {
  const host = $('feedback-list');
  host.innerHTML = '<p class="muted">正在读取…</p>';
  try {
    const rows = await root.DataStore.listFeedback(80);
    host.innerHTML = rows.length
      ? '<table class="data"><thead><tr><th>时间</th><th>账号</th><th>会话</th><th>反馈</th></tr></thead><tbody>' +
        rows.map((r) => '<tr><td>' + root.RichText.escapeHtml(new Date(r.created_at).toLocaleString('zh-CN', { hour12: false })) + '</td>' +
          '<td>' + root.RichText.escapeHtml(String(r.owner_id || '').slice(0, 8)) + '…</td>' +
          '<td>' + root.RichText.escapeHtml(String(r.conversation_id || '—')) + '</td>' +
          '<td>' + root.RichText.escapeHtml(String(r.text || '')) + '</td></tr>').join('') + '</tbody></table>'
      : '<p class="muted">暂无反馈。</p>';
  } catch (e) { host.innerHTML = '<p class="muted">读取失败：' + root.RichText.escapeHtml(root.CloudKit.describe(e)) + '</p>'; }
}

/* ============================================================
   事件绑定
   ============================================================ */
function bind() {
  // 登录
  document.querySelectorAll('[data-login-tab]').forEach((b) => b.addEventListener('click', () => switchLoginTab(b.dataset.loginTab)));
  $('phone-send').addEventListener('click', sendPhoneCode);
  $('phone-input').addEventListener('input', () => { $('phone-error').hidden = true; });
  $('form-phone').addEventListener('submit', (e) => { e.preventDefault(); submitPhone(); });
  $('email-send').addEventListener('click', sendEmailCode);
  $('form-email').addEventListener('submit', (e) => { e.preventDefault(); submitEmailOtp(); });
  $('wechat-login').addEventListener('click', wechatLogin);
  $('wechat-copy').addEventListener('click', copyCurrentLink);
  $('wechat-open').addEventListener('click', openWeChatApp);
  $('login-forgot').addEventListener('click', forgotPassword);
  $('quick-login').addEventListener('click', quickLogin);
  ['quick-email', 'quick-password'].forEach((id) => $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); quickLogin(); } }));
  $('save-demo').addEventListener('click', saveDemoEntry);
  $('clear-demo').addEventListener('click', resetDemoEntry);
  $('login-settings').addEventListener('click', openSettingsFromLogin);
  $('login-privacy').addEventListener('click', () => root.UI.alert({
    title: '隐私与数据',
    text: '你的对话、练习记录与上传的题目图片保存在云服务中，并按账号隔离：其他账号无法读取你的数据。\n上传的题目图片存放于你的私有目录，仅通过短时签名链接访问。\n可在「设置 → 数据」中导出或清理你的练习记录。',
    okText: '知道了'
  }));

  // 导航
  $('nav-toggle').addEventListener('click', () => $('sidebar').classList.toggle('is-open'));
  document.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => showView(b.dataset.view)));
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (g) showView(g.dataset.goto);
    const oc = e.target.closest('[data-open-conv]');
    if (oc) openConversation(Number(oc.dataset.openConv));
    const f = e.target.closest('[data-fill]');
    if (f) { $('message-input').value = f.dataset.fill; resizeComposer(); $('message-input').focus(); }
    // 首页「待复习的错题」：点题面或「重做」都重做这道题（走 practice.js 的同一条链路）
    const hm = e.target.closest('[data-home-mistake-redo]');
    if (hm) redoMistakeFromHome(hm.dataset.homeMistakeRedo);
  });

  $('theme-toggle').addEventListener('click', (e) => { toggleTheme(e.currentTarget); });
  $('user-chip').addEventListener('click', () => showView('settings'));
  $('sign-out').addEventListener('click', signOut);
  $('replay-onboarding').addEventListener('click', () => root.Onboarding.start(0));
  $('calc-open').addEventListener('click', (e) => { spinOnce(e.currentTarget); root.Calculator.open(e.currentTarget); });
  $('home-calc').addEventListener('click', (e) => root.Calculator.open(e.currentTarget));

  // 对话
  $('new-conversation').addEventListener('click', () => newConversation());
  $('chat-side-toggle').addEventListener('click', () => setChatSide(!$('chat-side').classList.contains('is-open')));
  $('chat-side-backdrop').addEventListener('click', () => setChatSide(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setChatSide(false); });
  $('rename-conversation').addEventListener('click', async () => {
    if (!state.conversationId) { toast('先新建或选择一个会话。'); return; }
    const c = state.conversations.find((x) => x.id === state.conversationId);
    const name = await root.UI.prompt({
      title: '重命名会话',
      label: '新的会话名称',
      value: c ? c.title : '',
      okText: '保存',
      suggestions: root.Summary ? root.Summary.suggestNames(state.messages) : []
    });
    if (!name || !name.trim()) return;
    await applyConversationName(name.trim());
  });
  $('open-mindmap').addEventListener('click', (e) => openMindMap(e.currentTarget));
  $('mindmap-close').addEventListener('click', () => $('dlg-mindmap').close());
  $('mindmap-done').addEventListener('click', () => $('dlg-mindmap').close());
  $('mindmap-export-svg').addEventListener('click', () => exportMindMap('svg'));
  $('mindmap-export-png').addEventListener('click', () => exportMindMap('png'));
  document.querySelectorAll('[data-mindmap-tab]').forEach((b) => {
    b.addEventListener('click', () => switchMindMapTab(b.dataset.mindmapTab));
  });
  // 在「命名建议」里自己写：走同一个自定义对话框，保持风格一致
  $('name-apply-custom').addEventListener('click', async () => {
    const name = await root.UI.prompt({
      title: '给这次会话起个名字',
      text: '建议用「学期-章节-知识点」的格式，例如 大一上-函数与极限-等价无穷小。',
      label: '会话名称',
      value: currentConversationTitle(),
      okText: '保存',
      suggestions: root.Summary ? root.Summary.suggestNames(state.messages) : []
    });
    if (name && name.trim()) await applyConversationName(name.trim());
  });
  $('delete-conversation').addEventListener('click', async () => {
    if (!state.conversationId) { toast('先选择一个会话。'); return; }
    const ok = await root.UI.confirm({
      title: '删除会话',
      text: '会话内的消息与步骤追问会一并清除，操作不可恢复。',
      okText: '删除',
      danger: true
    });
    if (!ok) return;
    await root.DataStore.deleteConversation(state.conversationId);
    state.conversationId = null; state.messages = [];
    await loadConversations();
    renderMessages();
    $('chat-title').textContent = 'AI 教师';
  });
  $('composer').addEventListener('submit', (e) => { e.preventDefault(); sendMessage(); });
  $('message-input').addEventListener('input', resizeComposer);
  $('message-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  $('stop-btn').addEventListener('click', () => { if (state.abort) state.abort.abort(); });

  // 「回到最下方」：只在用户离开底部时出现；点一下平滑滚到底并清掉未读点。
  // 同时监听容器滚动与整页滚动 —— 布局一旦回退成「整页在滚」，按钮照样有效。
  $('scroll-bottom').addEventListener('click', () => {
    scrollToBottom(true);
    scrollBtnState.unread = false;
    updateScrollBottomBtn(false);
    // iOS 上平滑滚动的事件可能不连续，滚完再确认一次状态
    setTimeout(() => updateScrollBottomBtn(false), 420);
  });
  $('messages').addEventListener('scroll', () => updateScrollBottomBtn(false), { passive: true });
  window.addEventListener('scroll', () => { if (!chatScroller()) updateScrollBottomBtn(false); }, { passive: true });
  window.addEventListener('resize', () => { syncTopbarVar(); syncKeyboardInset(); placeScrollBtn(); updateScrollBottomBtn(false); });
  window.addEventListener('orientationchange', () => setTimeout(() => { syncTopbarVar(); syncKeyboardInset(); }, 120));
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncKeyboardInset);
    window.visualViewport.addEventListener('scroll', syncKeyboardInset);
  }
  if (window.ResizeObserver) {
    const tb = document.querySelector('.topbar');
    if (tb) new ResizeObserver(syncTopbarVar).observe(tb);
  }
  requestAnimationFrame(syncTopbarVar);
  requestAnimationFrame(syncKeyboardInset);
  requestAnimationFrame(placeScrollBtn);
  $('chat-photo').addEventListener('click', (e) => root.Photo.open(e.currentTarget));
  $('composer-photo').addEventListener('click', (e) => root.Photo.open(e.currentTarget));
  $('home-photo').addEventListener('click', (e) => root.Photo.open(e.currentTarget));

  // 首页「待复习错题」入口：统计卡与「查看错题本」都进入错题本
  $('stat-mistake-card').addEventListener('click', openMistakeBook);
  $('home-mistakes-more').addEventListener('click', openMistakeBook);

  // 练习
  document.querySelectorAll('[data-practice-tab]').forEach((b) => b.addEventListener('click', () => root.Practice.switchPane(b.dataset.practiceTab)));

  // 图像
  //
  // 「猜你想输入」：输入框里的写法不合解析器口味时，尽量修一版正确的出来。
  // 修得出来 → 给一行「猜你想输入：<写法> [用这个]」；修不出来但能看出意图
  // （极限表达式、方程）→ 说明这页要什么。两种情况都不打断输入。
  const plotSuggestBox = () => $('plot-suggest');
  const clearPlotSuggest = clearPlotSuggestBox;
  function refreshPlotSuggest(live) {
    const box = plotSuggestBox();
    if (!box) return;
    const raw = $('fx-input').value;
    let sug = null, hint = '';
    try {
      sug = root.FuncScan.suggestExpr(raw);
      if (!sug) hint = root.FuncScan.exprHint(raw);
    } catch (e) { sug = null; hint = ''; }
    // 边打字边提示时，末尾挂着运算符 / 左括号多半是还没写完，别急着下结论
    if (live && /[+\-*/^(,]\s*$/.test(raw)) { clearPlotSuggest(); return; }
    if (!sug && !hint) { clearPlotSuggest(); return; }

    box.innerHTML = '';
    if (sug) {
      const head = document.createElement('span');
      head.className = 'suggest-head';
      head.textContent = '猜你想输入：';
      const code = document.createElement('code');
      code.className = 'suggest-code';
      code.textContent = sug.fixed;
      const use = document.createElement('button');
      use.type = 'button';
      use.className = 'btn btn-ghost suggest-use';
      use.textContent = '用这个';
      use.addEventListener('click', () => {
        $('fx-input').value = sug.fixed;
        clearPlotSuggest();
        plotFromInput();
      });
      box.appendChild(head);
      box.appendChild(code);
      box.appendChild(use);
      if (sug.notes && sug.notes.length) {
        const note = document.createElement('span');
        note.className = 'suggest-note';
        note.textContent = sug.notes.join('；');
        box.appendChild(note);
      }
    } else {
      const note = document.createElement('span');
      note.className = 'suggest-note';
      note.textContent = hint;
      box.appendChild(note);
    }
    box.hidden = false;
  }
  function plotFromInput() {
    try {
      root.Graph.setFunction($('fx-input').value);
      root.Graph.setXRange(Number($('x-min').value), Number($('x-max').value));
      root.Graph.setStatus('已绘制。拖动可平移，滚轮可缩放。');
      clearPlotSuggest();
      return true;
    } catch (e) {
      root.Graph.setStatus(e.message);
      return false;
    }
  }
  $('plot-btn').addEventListener('click', () => {
    if (!plotFromInput()) refreshPlotSuggest(false);
  });
  {
    // 打字停顿 420ms 后再判断，避免输到一半就报「不合格式」
    let fxTimer = 0;
    $('fx-input').addEventListener('input', () => {
      if (fxTimer) clearTimeout(fxTimer);
      fxTimer = setTimeout(() => { fxTimer = 0; refreshPlotSuggest(true); }, 420);
    });
    // 粘贴整段（从 AI 回答里复制过来）时立刻判断，不等打字停顿
    $('fx-input').addEventListener('paste', () => setTimeout(() => refreshPlotSuggest(true), 0));
  }
  $('plot-reset').addEventListener('click', () => { $('x-min').value = '-5'; $('x-max').value = '5'; root.Graph.resetView(); root.Graph.setStatus(''); });
  document.querySelectorAll('[data-explore]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-explore]').forEach((x) => x.classList.toggle('is-active', x === b));
    ['derivative', 'integral', 'limit', 'zeros'].forEach((k) => { const n = $('explore-' + k); if (n) n.hidden = k !== b.dataset.explore; });
    $('explore-output').innerHTML = '';
  }));
  $('run-derivative').addEventListener('click', () => {
    try {
      const x0 = Number($('exp-x0').value);
      if (!Number.isFinite(x0)) throw new Error('x₀ 需要一个有限数值。');
      const r = root.Graph.runDerivative(x0);
      $('explore-output').innerHTML = r.ok
        ? '<div class="kv"><span>f(x₀)</span><b>' + num(r.y) + '</b></div><div class="kv"><span>f′(x₀) 数值估计</span><b>' + num(r.value) + '</b></div>' +
          '<p class="hint small">' + root.RichText.escapeHtml(r.text) + '。切线已画在图上。</p>'
        : '<p class="muted">' + root.RichText.escapeHtml(r.text) + '</p>';
    } catch (e) { $('explore-output').innerHTML = '<p class="muted">' + root.RichText.escapeHtml(e.message) + '</p>'; }
  });
  $('run-integral').addEventListener('click', () => {
    try {
      const a = Number($('exp-a').value), b = Number($('exp-b').value);
      const r = root.Graph.runIntegral(a, b);
      $('explore-output').innerHTML = r.ok
        ? '<div class="kv"><span>∫ 从 ' + num(a) + ' 到 ' + num(b) + '</span><b>' + num(r.value) + '</b></div>' +
          '<p class="hint small">' + root.RichText.escapeHtml(r.text) + '。图中阴影为有符号面积。</p>'
        : '<p class="muted">' + root.RichText.escapeHtml(r.text) + '</p>';
    } catch (e) { $('explore-output').innerHTML = '<p class="muted">' + root.RichText.escapeHtml(e.message) + '</p>'; }
  });
  $('run-limit').addEventListener('click', () => {
    try {
      const x0 = Number($('exp-limit-x0').value);
      const rows = root.Graph.runLimit(x0);
      $('explore-output').innerHTML = '<p class="hint small">只给出邻近取值，不判定极限是否存在。</p>' +
        '<table><thead><tr><th>距离 d</th><th>f(x₀−d)</th><th>f(x₀+d)</th></tr></thead><tbody>' +
        rows.map((r) => '<tr><td>' + r.d + '</td><td>' + num(r.left.y) + '</td><td>' + num(r.right.y) + '</td></tr>').join('') +
        '</tbody></table>' + (rows[0].at !== null ? '<div class="kv"><span>f(x₀)（点上的值）</span><b>' + num(rows[0].at) + '</b></div>' : '<p class="hint small">x₀ 处函数值不存在或无定义。</p>');
    } catch (e) { $('explore-output').innerHTML = '<p class="muted">' + root.RichText.escapeHtml(e.message) + '</p>'; }
  });
  $('run-zeros').addEventListener('click', () => {
    try {
      const r = root.Graph.runZeros();
      $('explore-output').innerHTML = (r.roots.length
        ? '<p>在当前 x 区间内找到 ' + r.roots.length + ' 个零点候选：</p><ul>' + r.roots.map((z) => '<li>x ≈ ' + num(z) + '</li>').join('') + '</ul>'
        : '<p class="muted">当前区间内没有找到零点候选。</p>') +
        '<p class="hint small">有限采样与数值搜索只能给出候选，不构成零点完全性的证明。</p>';
    } catch (e) { $('explore-output').innerHTML = '<p class="muted">' + root.RichText.escapeHtml(e.message) + '</p>'; }
  });
  $('run-symbolic').addEventListener('click', () => {
    const r = root.Graph.runSymbolic();
    const out = $('symbolic-output');
    const line = (label, val) => val ? '<div class="kv"><span>' + label + '</span><b class="mono">' + root.RichText.escapeHtml(val) + '</b></div>' : '';
    out.innerHTML = '<div class="kv"><span>f(x)</span><b class="mono">' + root.RichText.escapeHtml(r.original || '（不支持）') + '</b></div>' +
      line('f′(x)', r.derivative) + line('∫f(x)dx', r.antiderivative ? r.antiderivative + ' + C' : '') +
      '<div class="hint small" style="margin-top:.6em">' + r.notes.map((n) => '· ' + root.RichText.escapeHtml(n)).join('<br>') + '</div>';
  });

  // 知识卡筛选
  document.querySelectorAll('[data-card-filter]').forEach((b) => b.addEventListener('click', () => {
    cardFilter = b.dataset.cardFilter;
    document.querySelectorAll('[data-card-filter]').forEach((x) => x.classList.toggle('is-active', x === b));
    renderCards();
  }));

  // 设置
  $('save-name').addEventListener('click', async () => {
    const name = $('settings-name').value.trim();
    if (!name) { toast('名称不能为空。'); return; }
    try { state.profile = await root.DataStore.saveProfile({ display_name: name.slice(0, 40) }); paintProfile(); toast('已保存。'); }
    catch (e) { toast('保存失败：' + root.CloudKit.describe(e)); }
  });
  $('save-prefs').addEventListener('click', () => savePrefs({
    pace: $('pref-pace').value, style: $('pref-style').value, sessionMinutes: Number($('pref-minutes').value)
  }));
  $('pref-theme').addEventListener('change', () => saveTheme($('pref-theme').value, $('pref-style-name').value));
  $('pref-style-name').addEventListener('change', () => saveTheme($('pref-theme').value, $('pref-style-name').value));
  $('pref-model').addEventListener('change', () => {
    state.modelId = $('pref-model').value;
    renderModelSelect();
    savePrefs({ modelId: state.modelId });
  });
  $('open-password').addEventListener('click', () => { const b = $('password-box'); b.hidden = !b.hidden; });
  $('save-password').addEventListener('click', async () => {
    const oldPassword = $('old-password').value, newPassword = $('new-password').value;
    if (!oldPassword || !newPassword || newPassword.length < 6) { toast('请填写原密码与至少 6 位的新密码。'); return; }
    try {
      const cloud = await root.CloudKit.init();
      const r = await cloud.auth.resetPasswordForOld({ oldPassword, newPassword });
      if (r.error) throw new Error(root.CloudKit.describe(r.error));
      toast('密码已更新。');
      $('password-box').hidden = true;
      $('old-password').value = ''; $('new-password').value = '';
    } catch (e) { toast('修改失败：' + root.CloudKit.describe(e)); }
  });
  $('export-data').addEventListener('click', exportData);
  $('clear-attempts').addEventListener('click', async () => {
    const ok = await root.UI.confirm({
      title: '清空练习记录',
      text: '会清空你的全部作答记录（错题本也会一起清空），操作不可恢复。想留档请先「导出我的学习数据」。',
      okText: '确认清空',
      danger: true
    });
    if (!ok) return;
    try { await root.DataStore.clearAttempts(); toast('练习记录已清空。'); refreshHome(); root.Practice.renderMistakes(); }
    catch (e) { toast('清空失败：' + root.CloudKit.describe(e)); }
  });

  // 管理员
  document.querySelectorAll('[data-admin-tab]').forEach((b) => b.addEventListener('click', () => { adminTab = b.dataset.adminTab; refreshAdmin(); }));
  $('reload-events').addEventListener('click', renderEvents);

  // 外观设置（登录页）
  $('onboarding').addEventListener('click', (e) => { if (e.target.id === 'onboarding') root.Onboarding.finish(); });
}

function openSettingsFromLogin() {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  const style = ['aurora', 'paper', 'slate'];
  const next = style[(style.indexOf(document.documentElement.dataset.style) + 1) % 3];
  applyTheme(theme, next);
  showLoginNotice('外观已切换：' + (theme === 'dark' ? '暗色' : '明亮') + ' · ' + ({ aurora: '极光', paper: '纸张', slate: '石墨' })[next] + '（登录后可在设置中固定）');
}

function num(v) {
  if (!Number.isFinite(v)) return '—';
  return String(Number(v.toPrecision(8)));
}

/* ============================================================
   启动
   ============================================================ */
async function main() {
  bind();
  // 版本号以 config.js 的 APP_VERSION 为准（index.html 里那份静态文本只是没跑 JS 时的兜底，
  // 有测试比对两者一致）。放在 main() 而不是 paintProfile()：版本是静态信息，
  // 不该等登录、读到档案之后才填 —— 设置页一打开就得是对的。
  const verEl = $('app-version');
  if (verEl && root.GAOSHU_CONFIG && root.GAOSHU_CONFIG.APP_VERSION) {
    verEl.textContent = root.GAOSHU_CONFIG.APP_VERSION;
  }
  root.UI.init();
  root.Graph.init();
  root.Calculator.init();
  root.Photo.init();
  root.Practice.init();
  root.Checkin.init();
  if (root.Quiz) root.Quiz.init();
  root.Onboarding.init();
  resizeComposer();

  // 微信登录的前置条件随环境而变，提前说清楚，别让人点了才撞墙。
  const wxNote = $('wechat-inside');
  const wxMobile = $('wechat-mobile');
  const originProblem = oauthOriginProblem();
  if (originProblem) {
    if (wxNote) {
      wxNote.textContent = '微信登录只能在已发布的正式网址上使用，而' + originProblem + '。平台会拒绝这种回调地址，并返回一张提到 Google 的错误页（并不是真的跳去 Google）。请改用 ' + publishedOrigin() + '/ 打开，或改用「注册」标签收验证码注册后设置密码登录。';
      wxNote.hidden = false;
    }
  } else if (isWechatBrowser()) {
    if (wxNote) {
      wxNote.textContent = '你正在微信里打开本页：直接点下方「微信登录」即可。页面会显示「在微信中轻触允许即可登录」，点一下允许就完成登录。';
      wxNote.hidden = false;
    }
  } else if (isMobile()) {
    // 手机端在非微信浏览器里扫不了自己的屏幕，直接把三步走摆出来。
    if (wxMobile) wxMobile.hidden = false;
    if (wxNote) wxNote.hidden = true;
  }

  // 云服务脚本没到位的话，后面每个登录方式都会失败；这里直接说清楚，别让用户猜。
  if (!root.CloudKit.sdkReady()) {
    showLoginView();
    showLoginError('云服务脚本没有加载成功（站内副本和 CDN 都没拉到），登录和验证码都无法使用。请连上网络后按 Ctrl+F5 强制刷新页面。');
    return;
  }

  const wechatUser = await handleWechatCallback();
  if (wechatUser) { await boot(wechatUser); return; }

  try {
    const { session } = await root.CloudKit.getSession();
    if (session && session.user) await boot(session.user);
    else showLoginView();
  } catch (e) {
    showLoginView();
    showLoginError('连接云服务失败：' + root.CloudKit.describe(e) + ' 请检查网络后刷新页面。');
  }

  try {
    const cloud = await root.CloudKit.init();
    cloud.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') { state.user = null; showLoginView(); }
      if (event === 'SIGNED_IN' && session && session.user && !state.user) boot(session.user);
    });
  } catch (e) { /* 忽略 */ }
}

root.App = { state, main, toast, sendToChat, startPhotoConversation, showView, refreshHome, flushPendingRefresh, num, toggleTheme, askSetPassword };
document.addEventListener('DOMContentLoaded', main);
})(typeof window !== 'undefined' ? window : globalThis);
