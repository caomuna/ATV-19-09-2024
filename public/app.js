const $ = (selector) => document.querySelector(selector);
const state = { mode: 'login', busy: false };
const form = $('#auth-form');
const notice = $('#notice');

function showNotice(message, type = 'error') {
  notice.textContent = message;
  notice.className = `notice ${type}`;
  notice.hidden = false;
}
function clearNotice() { notice.hidden = true; notice.textContent = ''; }
function setBusy(busy) {
  state.busy = busy;
  $('#submit-button').disabled = busy;
  $('#submit-label').textContent = busy ? 'Aguarde...' : state.mode === 'login' ? 'Entrar na plataforma' : 'Criar minha conta';
}
function setMode(mode) {
  state.mode = mode;
  const registering = mode === 'register';
  $('#name-field').hidden = !registering;
  $('#email-field').hidden = !registering;
  $('#name').required = registering;
  $('#email').required = registering;
  $('#password').autocomplete = registering ? 'new-password' : 'current-password';
  $('#form-kicker').textContent = registering ? 'COMECE POR AQUI' : 'BEM-VINDO DE VOLTA';
  $('#form-title').textContent = registering ? 'Crie sua conta' : 'Acesse sua conta';
  $('#form-description').textContent = registering ? 'Preencha os dados para criar seu acesso.' : 'Entre com suas credenciais para continuar.';
  $('#submit-label').textContent = registering ? 'Criar minha conta' : 'Entrar na plataforma';
  $('#password-hint').textContent = registering ? '8+ caracteres, letra e número' : 'Mínimo de 8 caracteres';
  $('#login-tab').classList.toggle('active', !registering);
  $('#register-tab').classList.toggle('active', registering);
  $('#login-tab').setAttribute('aria-selected', String(!registering));
  $('#register-tab').setAttribute('aria-selected', String(registering));
  $('#switch-copy').innerHTML = registering ? 'Já tem uma conta? <button id="switch-mode" type="button">Entrar</button>' : 'Ainda não tem uma conta? <button id="switch-mode" type="button">Criar agora</button>';
  $('#switch-mode').addEventListener('click', () => setMode(registering ? 'login' : 'register'));
  clearNotice();
}
async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  if (response.status === 204) return { response, data: null };
  const data = await response.json().catch(() => ({}));
  return { response, data };
}
function showDashboard(user) {
  $('#auth-view').hidden = true;
  $('#dashboard-view').hidden = false;
  $('#welcome-name').textContent = user.name.split(' ')[0];
  $('#profile-name').textContent = user.name;
  $('#profile-email').textContent = user.email;
  $('#profile-username').textContent = `@${user.username}`;
  $('#avatar').textContent = user.name.trim().charAt(0).toUpperCase();
}
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (state.busy) return;
  clearNotice();
  const payload = {
    username: $('#username').value.trim(),
    password: $('#password').value
  };
  if (state.mode === 'register') {
    payload.name = $('#name').value.trim();
    payload.email = $('#email').value.trim();
  }
  setBusy(true);
  try {
    const endpoint = state.mode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const { response, data } = await api(endpoint, { method: 'POST', body: JSON.stringify(payload) });
    if (!response.ok) throw new Error(data.error || 'Não foi possível concluir a operação.');
    if (state.mode === 'register') {
      showNotice('Conta criada. Agora entre com seu usuário e senha.', 'success');
      form.reset();
      setMode('login');
      showNotice('Conta criada com sucesso. Faça login para continuar.', 'success');
    } else {
      showDashboard(data.user);
    }
  } catch (error) {
    showNotice(error instanceof Error ? error.message : 'Erro de conexão. Tente novamente.');
  } finally { setBusy(false); }
});
$('#login-tab').addEventListener('click', () => setMode('login'));
$('#register-tab').addEventListener('click', () => setMode('register'));
$('#switch-mode').addEventListener('click', () => setMode('register'));
$('#password-toggle').addEventListener('click', () => {
  const input = $('#password');
  const visible = input.type === 'password';
  input.type = visible ? 'text' : 'password';
  $('#password-toggle').textContent = visible ? 'Ocultar' : 'Mostrar';
  $('#password-toggle').setAttribute('aria-label', visible ? 'Ocultar senha' : 'Mostrar senha');
});
$('#logout-button').addEventListener('click', async () => {
  $('#logout-button').disabled = true;
  try {
    const { response } = await api('/api/auth/logout', { method: 'POST' });
    if (!response.ok && response.status !== 401) throw new Error('Não foi possível encerrar a sessão.');
  } catch (error) {
    $('#dashboard-notice').textContent = error instanceof Error ? error.message : 'Erro ao sair.';
  } finally {
    $('#dashboard-view').hidden = true;
    $('#auth-view').hidden = false;
    form.reset();
    setMode('login');
    $('#logout-button').disabled = false;
  }
});
(async function restoreSession() {
  try {
    const { response, data } = await api('/api/auth/me', { method: 'GET', headers: {} });
    if (response.ok) showDashboard(data.user);
  } catch { /* A pessoa continua na tela de login quando não há sessão. */ }
})();
