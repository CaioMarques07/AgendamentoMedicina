/**
 * pacientes.js
 * CRUD completo de pacientes: listagem com busca, cadastro,
 * edição e remoção, com validação de formulário e máscaras.
 */

function toast(mensagem, tipo) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = mensagem;
  el.className = 'toast show' + (tipo === 'erro' ? ' toast-error' : '');
  clearTimeout(el._timeout);
  el._timeout = setTimeout(() => el.classList.remove('show'), 3200);
}

const modalOverlay = document.getElementById('modal-overlay');
const form = document.getElementById('form-paciente');
const inputBusca = document.getElementById('busca');

function abrirModal(paciente) {
  form.reset();
  limparErros();
  document.getElementById('paciente-id').value = paciente ? paciente.id : '';
  document.getElementById('modal-titulo').textContent = paciente ? 'Editar paciente' : 'Novo paciente';

  if (paciente) {
    document.getElementById('nome').value = paciente.nome;
    document.getElementById('cpf').value = paciente.cpf;
    document.getElementById('dataNascimento').value = paciente.dataNascimento;
    document.getElementById('telefone').value = paciente.telefone;
    document.getElementById('email').value = paciente.email || '';
    document.getElementById('endereco').value = paciente.endereco || '';
  }
  modalOverlay.classList.add('open');
  document.getElementById('nome').focus();
}

function fecharModal() {
  modalOverlay.classList.remove('open');
}

function limparErros() {
  form.querySelectorAll('.field').forEach(f => f.classList.remove('has-error'));
}

function marcarErro(id) {
  document.getElementById(id).closest('.field').classList.add('has-error');
}

function validarCPF(valor) {
  return valor.replace(/\D/g, '').length === 11;
}

function validarTelefone(valor) {
  const n = valor.replace(/\D/g, '').length;
  return n === 10 || n === 11;
}

function validarFormulario() {
  limparErros();
  let ok = true;
  const nome = document.getElementById('nome').value.trim();
  const cpf = document.getElementById('cpf').value.trim();
  const nascimento = document.getElementById('dataNascimento').value;
  const telefone = document.getElementById('telefone').value.trim();

  if (!nome) { marcarErro('nome'); ok = false; }
  if (!validarCPF(cpf)) { marcarErro('cpf'); ok = false; }
  if (!nascimento) { marcarErro('dataNascimento'); ok = false; }
  if (!validarTelefone(telefone)) { marcarErro('telefone'); ok = false; }

  return ok;
}

function renderTabela() {
  const termo = inputBusca.value.trim().toLowerCase();
  let pacientes = Pacientes.listar();

  if (termo) {
    pacientes = pacientes.filter(p =>
      p.nome.toLowerCase().includes(termo) ||
      (p.cpf || '').includes(termo) ||
      (p.telefone || '').includes(termo)
    );
  }

  const tbody = document.getElementById('tbody-pacientes');
  const vazio = document.getElementById('estado-vazio');

  if (pacientes.length === 0) {
    tbody.innerHTML = '';
    vazio.style.display = 'block';
    return;
  }
  vazio.style.display = 'none';

  tbody.innerHTML = pacientes.map(p => `
    <tr>
      <td><strong>${p.nome}</strong></td>
      <td>${calcularIdade(p.dataNascimento)} anos</td>
      <td>${p.cpf}</td>
      <td>${p.telefone}</td>
      <td>${p.email || '<span class="text-muted">—</span>'}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-ghost btn-sm" data-editar="${p.id}">Editar</button>
          <button class="btn btn-danger btn-sm" data-remover="${p.id}">Remover</button>
        </div>
      </td>
    </tr>
  `).join('');
}

/* ---------- eventos ---------- */

document.getElementById('btn-novo-paciente').addEventListener('click', () => abrirModal(null));
document.getElementById('modal-close').addEventListener('click', fecharModal);
document.getElementById('btn-cancelar').addEventListener('click', fecharModal);
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) fecharModal(); });

document.getElementById('cpf').addEventListener('input', (e) => { e.target.value = mascararCPF(e.target.value); });
document.getElementById('telefone').addEventListener('input', (e) => { e.target.value = mascararTelefone(e.target.value); });

inputBusca.addEventListener('input', renderTabela);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validarFormulario()) {
    toast('Verifique os campos destacados.', 'erro');
    return;
  }
  const paciente = {
    id: document.getElementById('paciente-id').value || null,
    nome: document.getElementById('nome').value.trim(),
    cpf: document.getElementById('cpf').value.trim(),
    dataNascimento: document.getElementById('dataNascimento').value,
    telefone: document.getElementById('telefone').value.trim(),
    email: document.getElementById('email').value.trim(),
    endereco: document.getElementById('endereco').value.trim()
  };
  const editando = !!paciente.id;
  Pacientes.salvar(paciente);
  fecharModal();
  renderTabela();
  toast(editando ? 'Paciente atualizado com sucesso.' : 'Paciente cadastrado com sucesso.');
});

document.getElementById('tbody-pacientes').addEventListener('click', (e) => {
  const idEditar = e.target.getAttribute('data-editar');
  const idRemover = e.target.getAttribute('data-remover');
  if (idEditar) {
    abrirModal(Pacientes.buscarPorId(idEditar));
  }
  if (idRemover) {
    const paciente = Pacientes.buscarPorId(idRemover);
    const temAgendamentos = Agendamentos.listar().some(a => a.pacienteId === idRemover);
    const confirmMsg = temAgendamentos
      ? `${paciente.nome} possui agendamentos registrados. Remover mesmo assim?`
      : `Remover o paciente ${paciente.nome}?`;
    if (confirm(confirmMsg)) {
      Pacientes.remover(idRemover);
      renderTabela();
      toast('Paciente removido.');
    }
  }
});

document.addEventListener('DOMContentLoaded', () => setTimeout(renderTabela, 0));
