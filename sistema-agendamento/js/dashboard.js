/**
 * dashboard.js
 * Monta os cartões de estatísticas e a "trilha do dia" (day-rail)
 * com os agendamentos de hoje.
 */

function toast(mensagem, tipo) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = mensagem;
  el.className = 'toast show' + (tipo === 'erro' ? ' toast-error' : '');
  clearTimeout(el._timeout);
  el._timeout = setTimeout(() => el.classList.remove('show'), 3200);
}

function renderStats() {
  const pacientes = Pacientes.listar();
  const medicos = Medicos.listar();
  const agendamentos = Agendamentos.listar();
  const hoje = hojeISO();

  const agendamentosHoje = agendamentos.filter(a => a.data === hoje && a.status !== Status.CANCELADO);
  const proximosDias = agendamentos.filter(a => a.data > hoje && a.status !== Status.CANCELADO).length;
  const pendentesConfirmacao = agendamentos.filter(a => a.status === Status.AGENDADO).length;

  const stats = [
    { label: 'Pacientes cadastrados', value: pacientes.length, hint: 'Total ativo na base' },
    { label: 'Médicos ativos', value: medicos.length, hint: 'Disponíveis para agenda' },
    { label: 'Consultas hoje', value: agendamentosHoje.length, hint: `${formatarData(hoje)}` },
    { label: 'Aguardando confirmação', value: pendentesConfirmacao, hint: `${proximosDias} agendadas nos próximos dias` }
  ];

  document.getElementById('stats-grid').innerHTML = stats.map(s => `
    <div class="stat-card">
      <div class="stat-label">${s.label}</div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-hint">${s.hint}</div>
    </div>
  `).join('');
}

function renderAgendaHoje() {
  const hoje = hojeISO();
  const rail = document.getElementById('day-rail');
  const contagem = document.getElementById('contagem-hoje');
  const lista = Agendamentos.doDia(hoje).sort((a, b) => a.hora.localeCompare(b.hora));

  contagem.textContent = `${lista.length} ${lista.length === 1 ? 'consulta' : 'consultas'}`;

  if (lista.length === 0) {
    rail.innerHTML = `<div class="day-rail-empty">Nenhuma consulta marcada para hoje. Que tal <a href="agendamentos.html" style="color:var(--color-primary); font-weight:600;">criar um agendamento</a>?</div>`;
    return;
  }

  rail.innerHTML = lista.map(a => {
    const paciente = Pacientes.buscarPorId(a.pacienteId);
    const medico = Medicos.buscarPorId(a.medicoId);
    return `
      <div class="day-rail-item is-${a.status}">
        <span class="day-rail-time">${a.hora}</span>
        <span class="day-rail-info">
          <div class="name">${paciente ? paciente.nome : 'Paciente removido'}</div>
          <div class="meta">${medico ? medico.nome : 'Médico removido'} · ${a.motivo || 'Sem motivo informado'}</div>
        </span>
        <span class="badge badge-${a.status}" style="float:right">${StatusLabel[a.status]}</span>
      </div>
    `;
  }).join('');
}

function init() {
  document.getElementById('data-extenso').textContent =
    `Hoje é ${formatarDataHoraExtenso(hojeISO())}.`;
  renderStats();
  renderAgendaHoje();
}

document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0));
