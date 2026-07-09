/**
 * storage.js
 * Camada de persistência do sistema (usa localStorage do navegador).
 * Todas as páginas (pacientes, médicos, agendamentos, dashboard)
 * usam este arquivo para ler/gravar dados, garantindo uma única
 * fonte de verdade para o sistema inteiro.
 */

const DB_KEYS = {
  PACIENTES: 'clinica_pacientes',
  MEDICOS: 'clinica_medicos',
  AGENDAMENTOS: 'clinica_agendamentos',
  SEED: 'clinica_seed_v1'
};

const DiasSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const Status = {
  AGENDADO: 'agendado',
  CONFIRMADO: 'confirmado',
  CONCLUIDO: 'concluido',
  CANCELADO: 'cancelado'
};

const StatusLabel = {
  agendado: 'Agendado',
  confirmado: 'Confirmado',
  concluido: 'Concluído',
  cancelado: 'Cancelado'
};

/* ---------- utilidades genéricas ---------- */

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function ler(chave) {
  try {
    const raw = localStorage.getItem(chave);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Erro ao ler storage', chave, e);
    return [];
  }
}

function gravar(chave, valor) {
  localStorage.setItem(chave, JSON.stringify(valor));
}

function formatarData(iso) {
  if (!iso) return '';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function formatarDataHoraExtenso(iso) {
  if (!iso) return '';
  const data = new Date(`${iso}T00:00:00`);
  return data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
}

function hojeISO() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function calcularIdade(dataNascimentoISO) {
  if (!dataNascimentoISO) return '-';
  const nasc = new Date(`${dataNascimentoISO}T00:00:00`);
  const hoje = new Date();
  let idade = hoje.getFullYear() - nasc.getFullYear();
  const m = hoje.getMonth() - nasc.getMonth();
  if (m < 0 || (m === 0 && hoje.getDate() < nasc.getDate())) idade--;
  return idade;
}

function mascararCPF(valor) {
  return valor
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function mascararTelefone(valor) {
  return valor
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2');
}

/* ---------- API: Pacientes ---------- */

const Pacientes = {
  listar() {
    return ler(DB_KEYS.PACIENTES).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  },
  buscarPorId(id) {
    return ler(DB_KEYS.PACIENTES).find(p => p.id === id) || null;
  },
  salvar(paciente) {
    const lista = ler(DB_KEYS.PACIENTES);
    if (paciente.id) {
      const idx = lista.findIndex(p => p.id === paciente.id);
      if (idx >= 0) lista[idx] = paciente;
    } else {
      paciente.id = uid('pac');
      paciente.criadoEm = new Date().toISOString();
      lista.push(paciente);
    }
    gravar(DB_KEYS.PACIENTES, lista);
    return paciente;
  },
  remover(id) {
    const lista = ler(DB_KEYS.PACIENTES).filter(p => p.id !== id);
    gravar(DB_KEYS.PACIENTES, lista);
  }
};

/* ---------- API: Médicos ---------- */

const Medicos = {
  listar() {
    return ler(DB_KEYS.MEDICOS).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  },
  buscarPorId(id) {
    return ler(DB_KEYS.MEDICOS).find(m => m.id === id) || null;
  },
  salvar(medico) {
    const lista = ler(DB_KEYS.MEDICOS);
    if (medico.id) {
      const idx = lista.findIndex(m => m.id === medico.id);
      if (idx >= 0) lista[idx] = medico;
    } else {
      medico.id = uid('med');
      medico.criadoEm = new Date().toISOString();
      lista.push(medico);
    }
    gravar(DB_KEYS.MEDICOS, lista);
    return medico;
  },
  remover(id) {
    const lista = ler(DB_KEYS.MEDICOS).filter(m => m.id !== id);
    gravar(DB_KEYS.MEDICOS, lista);
  }
};

/* ---------- API: Agendamentos ---------- */

const Agendamentos = {
  listar() {
    return ler(DB_KEYS.AGENDAMENTOS).sort((a, b) => {
      const da = `${a.data}T${a.hora}`;
      const db_ = `${b.data}T${b.hora}`;
      return da.localeCompare(db_);
    });
  },
  buscarPorId(id) {
    return ler(DB_KEYS.AGENDAMENTOS).find(a => a.id === id) || null;
  },
  doDia(dataISO) {
    return this.listar().filter(a => a.data === dataISO);
  },
  existeConflito({ medicoId, data, hora, ignorarId }) {
    return ler(DB_KEYS.AGENDAMENTOS).some(a =>
      a.medicoId === medicoId &&
      a.data === data &&
      a.hora === hora &&
      a.status !== Status.CANCELADO &&
      a.id !== ignorarId
    );
  },
  salvar(agendamento) {
    const lista = ler(DB_KEYS.AGENDAMENTOS);
    if (agendamento.id) {
      const idx = lista.findIndex(a => a.id === agendamento.id);
      if (idx >= 0) lista[idx] = agendamento;
    } else {
      agendamento.id = uid('agd');
      agendamento.status = agendamento.status || Status.AGENDADO;
      agendamento.criadoEm = new Date().toISOString();
      lista.push(agendamento);
    }
    gravar(DB_KEYS.AGENDAMENTOS, lista);
    return agendamento;
  },
  atualizarStatus(id, status) {
    const lista = ler(DB_KEYS.AGENDAMENTOS);
    const idx = lista.findIndex(a => a.id === id);
    if (idx >= 0) {
      lista[idx].status = status;
      gravar(DB_KEYS.AGENDAMENTOS, lista);
    }
  },
  remover(id) {
    const lista = ler(DB_KEYS.AGENDAMENTOS).filter(a => a.id !== id);
    gravar(DB_KEYS.AGENDAMENTOS, lista);
  }
};

/* ---------- dados de exemplo (primeira execução) ---------- */

function semearDadosIniciais() {
  if (localStorage.getItem(DB_KEYS.SEED)) return;

  const medicos = [
    { id: uid('med'), nome: 'Dra. Helena Marques', crm: 'CRM 45123-SP', especialidade: 'Clínica Geral', dias: [1, 2, 3, 4, 5], inicio: '08:00', fim: '17:00', criadoEm: new Date().toISOString() },
    { id: uid('med'), nome: 'Dr. Rafael Costa', crm: 'CRM 78219-SP', especialidade: 'Cardiologia', dias: [1, 3, 5], inicio: '09:00', fim: '18:00', criadoEm: new Date().toISOString() },
    { id: uid('med'), nome: 'Dra. Beatriz Andrade', crm: 'CRM 33087-SP', especialidade: 'Pediatria', dias: [2, 4], inicio: '08:00', fim: '15:00', criadoEm: new Date().toISOString() }
  ];

  const pacientes = [
    { id: uid('pac'), nome: 'João Pedro Almeida', cpf: '123.456.789-01', telefone: '(19) 99123-4567', email: 'joao.almeida@email.com', dataNascimento: '1987-04-12', criadoEm: new Date().toISOString() },
    { id: uid('pac'), nome: 'Mariana Souza Lima', cpf: '234.567.891-02', telefone: '(19) 99234-5678', email: 'mariana.lima@email.com', dataNascimento: '1995-11-03', criadoEm: new Date().toISOString() },
    { id: uid('pac'), nome: 'Carlos Eduardo Ferreira', cpf: '345.678.912-03', telefone: '(19) 99345-6789', email: 'carlos.ferreira@email.com', dataNascimento: '1970-08-22', criadoEm: new Date().toISOString() }
  ];

  gravar(DB_KEYS.MEDICOS, medicos);
  gravar(DB_KEYS.PACIENTES, pacientes);

  const hoje = hojeISO();
  const agendamentos = [
    { id: uid('agd'), pacienteId: pacientes[0].id, medicoId: medicos[0].id, data: hoje, hora: '09:00', motivo: 'Consulta de rotina', status: Status.CONFIRMADO, observacoes: '', criadoEm: new Date().toISOString() },
    { id: uid('agd'), pacienteId: pacientes[1].id, medicoId: medicos[1].id, data: hoje, hora: '10:30', motivo: 'Avaliação cardiológica', status: Status.AGENDADO, observacoes: 'Paciente relata dores no peito leves', criadoEm: new Date().toISOString() },
    { id: uid('agd'), pacienteId: pacientes[2].id, medicoId: medicos[0].id, data: hoje, hora: '14:00', motivo: 'Retorno', status: Status.AGENDADO, observacoes: '', criadoEm: new Date().toISOString() }
  ];
  gravar(DB_KEYS.AGENDAMENTOS, agendamentos);

  localStorage.setItem(DB_KEYS.SEED, '1');
}

document.addEventListener('DOMContentLoaded', semearDadosIniciais);
