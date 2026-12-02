'use strict';
let csrf = '';
let timer;
const loginForm = document.getElementById('login-form');
const installForm = document.getElementById('install-form');
const progress = document.getElementById('progress');
const notice = document.getElementById('notice');
function message(text) { notice.textContent = text; notice.hidden = !text; }
function clearSecrets() { for (const id of ['codigo', 'senha', 'confirmacao_senha', 'senha_aplicativo']) document.getElementById(id).value = ''; }
function finished() {
  clearTimeout(timer); clearSecrets();
  loginForm.hidden = installForm.hidden = true; progress.hidden = false;
  document.getElementById('progress-title').textContent = 'Sua loja está instalada!';
  document.getElementById('progress-message').textContent = 'O instalador foi bloqueado. Entre no painel para conferir a autorização do e-mail, cadastrar produtos, entrega e pagamentos.';
  document.getElementById('bar').style.width = '100%';
  document.querySelector('[role=progressbar]').setAttribute('aria-valuenow', '6');
  document.getElementById('open-store').hidden = false;
  document.getElementById('retry').hidden = true;
  timer = setTimeout(() => window.location.replace('/admin/login'), 5000);
}
async function request(path, data) {
  const response = await fetch('/instalar/api/' + path, {
    method: data ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
    headers: data ? {'Content-Type': 'application/json', 'X-CSRFToken': csrf} : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  if (response.status === 410) { finished(); return null; }
  const body = await response.json();
  if (!response.ok) throw new Error(body.detail || 'Não foi possível continuar. Tente novamente.');
  return body;
}
function showStatus(state) {
  if (state.estado === 'concluido') { finished(); return; }
  document.getElementById('dominio').value = state.dominio || '';
  if (state.estado === 'aguardando') { loginForm.hidden = true; installForm.hidden = false; return; }
  loginForm.hidden = installForm.hidden = true; progress.hidden = false;
  document.getElementById('progress-message').textContent = state.mensagem;
  document.querySelector('[role=progressbar]').setAttribute('aria-valuenow', String(state.etapa));
  document.getElementById('bar').style.width = ((state.etapa / 6) * 100) + '%';
  const steps = document.getElementById('steps'); steps.replaceChildren();
  (state.etapas || []).forEach((text, index) => {
    const li = document.createElement('li'); li.textContent = text;
    li.className = index < state.etapa ? 'done' : index === state.etapa ? 'current' : ''; steps.append(li);
  });
  document.getElementById('retry').hidden = state.estado !== 'erro';
  if (state.estado === 'instalando') timer = setTimeout(poll, 2500);
}
async function poll() {
  clearTimeout(timer);
  try { const state = await request('estado'); if (state) { message(''); showStatus(state); } }
  catch (error) {
    message('Não foi possível atualizar o progresso. A instalação pode continuar no servidor. ' + error.message);
    timer = setTimeout(poll, 5000);
  }
}
loginForm.addEventListener('submit', async event => {
  event.preventDefault(); message(''); const button = loginForm.querySelector('button'); button.disabled = true;
  try {
    const data = await request('entrar', {codigo: document.getElementById('codigo').value.trim()});
    document.getElementById('codigo').value = '';
    if (data) { csrf = data.csrf; await poll(); }
  } catch (error) { message(error.message); }
  finally { button.disabled = false; }
});
installForm.addEventListener('submit', async event => {
  event.preventDefault(); message(''); const button = document.getElementById('install-button'); button.disabled = true;
  const data = Object.fromEntries(new FormData(installForm)); data.backup_retencao = Number(data.backup_retencao);
  try {
    if (data.senha !== data.confirmacao_senha) throw new Error('As senhas do administrador devem ser iguais.');
    const response = await request('iniciar', data);
    if (response) { clearSecrets(); await poll(); }
  } catch (error) { message(error.message); }
  finally { button.disabled = false; }
});
document.getElementById('retry').addEventListener('click', () => {
  clearTimeout(timer); progress.hidden = true; installForm.hidden = false; message('Informe novamente a mesma senha e e-mail usados na primeira tentativa.');
});
