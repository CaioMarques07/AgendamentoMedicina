/**
 * agendamentos.js
 * Criação, edição, filtro e mudança de status de agendamentos.
 * Valida se o médico atende no dia da semana escolhido, dentro
 * do seu horário de expediente, e impede horários duplicados.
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
const form = document.getElementById('form-agendamento');

const selPaciente = document.getElementById('pacienteId');
const selMedico = document.getElementById('medicoId');
const inputData = document.getElementById('data');
const inputHora = document.getElementById('hora');
const campoStatus = document.getElementById('campo-status');
const selStatus = document.getElementById('status');

const filtroData = document.getElementById('filtro-data');
const filtroMedico = document.getElementById('filtro-medico');
const filtroStatus = document.getElementById('filtro-status');
const filtroPaciente = document.getElementById('filtro-paciente');

/* ---------- preencher selects ---------- */

function preencherSelects() {
  const pacientes = Pacientes.listar();
  const medicos = Medicos.listar();

  selPaciente.innerHTML = '<option value="">Selecione...</option>' +
    pacientes.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
  document.getElementById('hint-sem-paciente').style.display = pacientes.length ? 'none' : 'block';

  selMedico.innerHTML = '<option value="">Selecione...</option>' +
    medicos.map(m => `<option value="${m.id}">${m.nome} — ${m.especialidade}</option>`).join('');
  document.getElementById('hint-sem-medico').style.display = medicos.length ? 'none' : 'block';

  filtroMedico.innerHTML = '<option value="">Todos</option>' +
    medicos.map(m => `<option value="${m.id}">${m.nome}</option>`).join('');
}

function atualizarDicaMedico() {
  const medico = Medicos.buscarPorId(selMedico.value);
  const hint = document.getElementById('hint-medico-horario');
  if (!medico) { hint.textContent = ''; return; }
  hint.textContent = `Atende ${formatarDias(medico.dias)} das ${medico.inicio} às ${medico.fim}.`;
}

function formatarDias(dias) {
  return (dias || []).slice().sort().map(d => DiasSemana[d]).join(', ');
}

/* ---------- modal ---------- */

function abrirModal(agendamento) {
  form.reset();
  limparErros();
  preencherSelects();
  document.getElementById('agendamento-id').value = agendamento ? agendamento.id : '';
  document.getElementById('modal-titulo').textContent = agendamento ? 'Editar agendamento' : 'Novo agendamento';
  campoStatus.style.display = agendamento ? 'block' : 'none';
  inputData.min = agendamento ? '' : hojeISO();

  if (agendamento) {
    selPaciente.value = agendamento.pacienteId;
    selMedico.value = agendamento.medicoId;
    inputData.value = agendamento.data;
    inputHora.value = agendamento.hora;
    document.getElementById('motivo').value = agendamento.motivo || '';
    document.getElementById('observacoes').value = agendamento.observacoes || '';
    selStatus.value = agendamento.status;
  } else {
    inputData.value = hojeISO();
  }
  atualizarDicaMedico();
  modalOverlay.classList.add('open');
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

/* ---------- validação ---------- */

function validarFormulario() {
  limparErros();
  let ok = true;

  const pacienteId = selPaciente.value;
  const medicoId = selMedico.value;
  const data = inputData.value;
  const hora = inputHora.value;
  const motivo = document.getElementById('motivo').value.trim();
  const agendamentoId = document.getElementById('agendamento-id').value || null;

  if (!pacienteId) { marcarErro('pacienteId'); ok = false; }
  if (!medicoId) { marcarErro('medicoId'); ok = false; }
  if (!motivo) { marcarErro('motivo'); ok = false; }

  if (!data) {
    marcarErro('data');
    ok = false;
  }

  if (medicoId && data && hora) {
    const medico = Medicos.buscarPorId(medicoId);
    const diaSemana = new Date(`${data}T00:00:00`).getDay();
    const atendeNoDia = medico.dias.includes(diaSemana);
    const dentroDoHorario = hora >= medico.inicio && hora < medico.fim;

    if (!atendeNoDia || !dentroDoHorario) {
      marcarErro('data');
      document.getElementById('erro-data').textContent =
        `${medico.nome} atende ${formatarDias(medico.dias)}, das ${medico.inicio} às ${medico.fim}.`;
      ok = false;
    } else if (Agendamentos.existeConflito({ medicoId, data, hora, ignorarId: agendamentoId })) {
      marcarErro('hora');
      ok = false;
    }
  }

  return ok;
}

/* ---------- tabela / filtros ---------- */

function agendamentosFiltrados() {
  let lista = Agendamentos.listar();

  if (filtroData.value) lista = lista.filter(a => a.data === filtroData.value);
  if (filtroMedico.value) lista = lista.filter(a => a.medicoId === filtroMedico.value);
  if (filtroStatus.value) lista = lista.filter(a => a.status === filtroStatus.value);
  if (filtroPaciente.value.trim()) {
    const termo = filtroPaciente.value.trim().toLowerCase();
    lista = lista.filter(a => {
      const p = Pacientes.buscarPorId(a.pacienteId);
      return p && p.nome.toLowerCase().includes(termo);
    });
  }
  return lista;
}

function renderTabela() {
  const lista = agendamentosFiltrados();
  const tbody = document.getElementById('tbody-agendamentos');
  const vazio = document.getElementById('estado-vazio');

  if (lista.length === 0) {
    tbody.innerHTML = '';
    vazio.style.display = 'block';
    return;
  }
  vazio.style.display = 'none';

  tbody.innerHTML = lista.map(a => {
    const paciente = Pacientes.buscarPorId(a.pacienteId);
    const medico = Medicos.buscarPorId(a.medicoId);
    const podeConcluirOuCancelar = a.status !== Status.CONCLUIDO && a.status !== Status.CANCELADO;
    return `
      <tr>
        <td>${formatarData(a.data)}</td>
        <td>${a.hora}</td>
        <td>${paciente ? paciente.nome : '<span class="text-muted">Removido</span>'}</td>
        <td>${medico ? medico.nome : '<span class="text-muted">Removido</span>'}</td>
        <td>${a.motivo || '—'}</td>
        <td><span class="badge badge-${a.status}">${StatusLabel[a.status]}</span></td>
        <td>
          <div class="table-actions">
            ${a.status === Status.AGENDADO ? `<button class="btn btn-ghost btn-sm" data-confirmar="${a.id}">Confirmar</button>` : ''}
            ${podeConcluirOuCancelar ? `<button class="btn btn-ghost btn-sm" data-concluir="${a.id}">Concluir</button>` : ''}
            <button class="btn btn-ghost btn-sm" data-editar="${a.id}">Editar</button>
            ${podeConcluirOuCancelar ? `<button class="btn btn-danger btn-sm" data-cancelar="${a.id}">Cancelar</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

/* ---------- eventos ---------- */

document.getElementById('btn-novo-agendamento').addEventListener('click', () => abrirModal(null));
document.getElementById('modal-close').addEventListener('click', fecharModal);
document.getElementById('btn-cancelar').addEventListener('click', fecharModal);
modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) fecharModal(); });

selMedico.addEventListener('change', atualizarDicaMedico);

[filtroData, filtroMedico, filtroStatus].forEach(el => el.addEventListener('change', renderTabela));
filtroPaciente.addEventListener('input', renderTabela);

document.getElementById('btn-limpar-filtros').addEventListener('click', () => {
  filtroData.value = '';
  filtroMedico.value = '';
  filtroStatus.value = '';
  filtroPaciente.value = '';
  renderTabela();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validarFormulario()) {
    toast('Verifique os campos destacados.', 'erro');
    return;
  }
  const id = document.getElementById('agendamento-id').value || null;
  const agendamento = {
    id,
    pacienteId: selPaciente.value,
    medicoId: selMedico.value,
    data: inputData.value,
    hora: inputHora.value,
    motivo: document.getElementById('motivo').value.trim(),
    observacoes: document.getElementById('observacoes').value.trim(),
    status: id ? selStatus.value : Status.AGENDADO
  };
  Agendamentos.salvar(agendamento);
  fecharModal();
  renderTabela();
  toast(id ? 'Agendamento atualizado com sucesso.' : 'Agendamento criado com sucesso.');
});

document.getElementById('tbody-agendamentos').addEventListener('click', (e) => {
  const idEditar = e.target.getAttribute('data-editar');
  const idConfirmar = e.target.getAttribute('data-confirmar');
  const idConcluir = e.target.getAttribute('data-concluir');
  const idCancelar = e.target.getAttribute('data-cancelar');

  if (idEditar) abrirModal(Agendamentos.buscarPorId(idEditar));

  if (idConfirmar) {
    Agendamentos.atualizarStatus(idConfirmar, Status.CONFIRMADO);
    renderTabela();
    toast('Agendamento confirmado.');
  }
  if (idConcluir) {
    Agendamentos.atualizarStatus(idConcluir, Status.CONCLUIDO);
    renderTabela();
    toast('Agendamento marcado como concluído.');
  }
  if (idCancelar) {
    if (confirm('Cancelar este agendamento?')) {
      Agendamentos.atualizarStatus(idCancelar, Status.CANCELADO);
      renderTabela();
      toast('Agendamento cancelado.');
    }
  }
});

document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  preencherSelects();
  renderTabela();
}, 0));
