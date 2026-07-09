/**
 * medicos.js
 * CRUD completo de médicos: listagem com busca, cadastro,
 * edição e remoção, incluindo dias e horário de atendimento.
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
const form = document.getElementById('form-medico');
const inputBusca = document.getElementById('busca');
const checkboxesDias = () => Array.from(document.querySelectorAll('#dias-atendimento input[type="checkbox"]'));

function abrirModal(medico) {
  form.reset();
  limparErros();
  checkboxesDias().forEach(c => c.checked = false);
  document.getElementById('medico-id').value = medico ? medico.id : '';
  document.getElementById('modal-titulo').textContent = medico ? 'Editar médico' : 'Novo médico';

  if (medico) {
    document.getElementById('nome').value = medico.nome;
    document.getElementById('especialidade').value = medico.especialidade;
    document.getElementById('crm').value = medico.crm;
    document.getElementById('inicio').value = medico.inicio;
    document.getElementById('fim').value = medico.fim;
    checkboxesDias().forEach(c => { c.checked = (medico.dias || []).includes(Number(c.value)); });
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

function validarFormulario() {
  limparErros();
  let ok = true;
  const nome = document.getElementById('nome').value.trim();
  const especialidade = document.getElementById('especialidade').value.trim();
  const crm = document.getElementById('crm').value.trim();
  const inicio = document.getElementById('inicio').value;
  const fim = document.getElementById('fim').value;
  const diasSelecionados = checkboxesDias().filter(c => c.checked);

  if (!nome) { marcarErro('nome'); ok = false; }
  if (!especialidade) { marcarErro('especialidade'); ok = false; }
  if (!crm) { marcarErro('crm'); ok = false; }
  if (!inicio || !fim || inicio >= fim) { marcarErro('inicio'); marcarErro('fim'); ok = false; }
  document.getElementById('erro-dias').style.display = diasSelecionados.length ? 'none' : 'block';
  if (!diasSelecionados.length) ok = false;

  return ok;
}

function formatarDias(dias) {
  return (dias || []).slice().sort().map(d => DiasSemana[d]).join(', ');
}

function renderTabela() {
  const termo = inputBusca.value.trim().toLowerCase();
  let medicos = Medicos.listar();

  if (termo) {
    medicos = medicos.filter(m =>
      m.nome.toLowerCase().includes(termo) ||
      m.especialidade.toLowerCase().includes(termo)
    );
  }

  const tbody = document.getElementById('tbody-medicos');
  const vazio = document.getElementById('estado-vazio');

  if (medicos.length === 0) {
    tbody.innerHTML = '';
    vazio.style.display = 'block';
    return;
  }
  vazio.style.display = 'none';

  tbody.innerHTML = medicos.map(m => `
    <tr>
      <td><strong>${m.nome}</strong></td>
      <td>${m.especialidade}</td>
      <td>${m.crm}</td>
      <td>${formatarDias(m.dias)}</td>
      <td>${m.inicio} – ${m.fim}</td>
      <td>
        <div class="table-actions">
          <button class="btn btn-ghost btn-sm" data-editar="${m.id}">Editar</button>
          <button class="btn btn-danger btn-sm" data-remover="${m.id}">Remover</button>
        </div>
      </td>
    </tr>
  `).join('');
}

/* ---------- eventos ---------- */

document.getElementById('btn-novo-medico').addEventListener('click', () => abrirModal(null));
document.getElementById('modal-close').addEventListener('click', fecharModal);
document.getElementById('btn-cancelar').addEventListener('click', fecharModal);
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) fecharModal(); });

inputBusca.addEventListener('input', renderTabela);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validarFormulario()) {
    toast('Verifique os campos destacados.', 'erro');
    return;
  }
  const medico = {
    id: document.getElementById('medico-id').value || null,
    nome: document.getElementById('nome').value.trim(),
    especialidade: document.getElementById('especialidade').value.trim(),
    crm: document.getElementById('crm').value.trim(),
    inicio: document.getElementById('inicio').value,
    fim: document.getElementById('fim').value,
    dias: checkboxesDias().filter(c => c.checked).map(c => Number(c.value))
  };
  const editando = !!medico.id;
  Medicos.salvar(medico);
  fecharModal();
  renderTabela();
  toast(editando ? 'Médico atualizado com sucesso.' : 'Médico cadastrado com sucesso.');
});

document.getElementById('tbody-medicos').addEventListener('click', (e) => {
  const idEditar = e.target.getAttribute('data-editar');
  const idRemover = e.target.getAttribute('data-remover');
  if (idEditar) {
    abrirModal(Medicos.buscarPorId(idEditar));
  }
  if (idRemover) {
    const medico = Medicos.buscarPorId(idRemover);
    const temAgendamentos = Agendamentos.listar().some(a => a.medicoId === idRemover);
    const confirmMsg = temAgendamentos
      ? `${medico.nome} possui agendamentos registrados. Remover mesmo assim?`
      : `Remover o médico ${medico.nome}?`;
    if (confirm(confirmMsg)) {
      Medicos.remover(idRemover);
      renderTabela();
      toast('Médico removido.');
    }
  }
});

document.addEventListener('DOMContentLoaded', () => setTimeout(renderTabela, 0));
