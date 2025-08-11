$(document).ready(function () {
  const STORAGE_KEY = "rex_report_data";

  function loadData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function updateTable(data) {
    const $body = $("#report-body");
    $body.empty();

    data.forEach(row => {
      $body.append(`
    <tr class="border-t text-center">
          <td class="px-4 py-2">${row.sprint}</td>
          <td class="px-4 py-2">${row.planned}</td>
          <td class="px-4 py-2">${row.delivered}</td>
          <td class="px-4 py-2">${row.throughput}</td>
          <td class="px-4 py-2">${row.cycle}</td>
          <td class="px-4 py-2">${row.lead}</td>
          <td class="px-4 py-2">${row.sle}</td>
          <td class="px-4 py-2">${row.capacity}</td>
          <td class="px-4 py-2">${row.consumed}</td>
        </tr>
      `);
    });

    updateAverages(data);
  }

  function updateAverages(data) {
    function avg(key) {
      const total = data.reduce((sum, item) => sum + Number(item[key]), 0);
      return data.length ? (total / data.length).toFixed(1) : "-";
    }

    $("#avg-throughput").text(avg("throughput"));
    $("#avg-cycle").text(avg("cycle"));
    $("#avg-lead").text(avg("lead"));
    $("#avg-sle").text(avg("sle"));
    $("#avg-capacity").text(avg("consumed"));
  }

  $("#data-form").on("submit", function (e) {
    e.preventDefault();
    const formData = Object.fromEntries(new FormData(this).entries());
    const data = loadData();
    data.push(formData);
    saveData(data);
    updateTable(data);
    this.reset();
  });

  updateTable(loadData());
});

const SPRINT_CONFIG_KEY = "rex_sprint_config";

// Preencher campos ao carregar
$(document).ready(function () {
  const config = JSON.parse(localStorage.getItem(SPRINT_CONFIG_KEY) || "{}");
  if (config.dias_sprint) $('[name=dias_sprint]').val(config.dias_sprint);
  if (config.horas_produtivas) $('[name=horas_produtivas]').val(config.horas_produtivas);
  atualizarCalculoSprint();
});

// Salvar campos ao alterar
$('[name=dias_sprint], [name=horas_produtivas]').on('input', function () {
  const dias_sprint = $('[name=dias_sprint]').val();
  const horas_produtivas = $('[name=horas_produtivas]').val();
  localStorage.setItem(SPRINT_CONFIG_KEY, JSON.stringify({ dias_sprint, horas_produtivas }));
});

$("#calcular-btn").on("click", function () {
  const horasDia = parseFloat($("#horas-dia").val());
  const estimativaDias = parseFloat($("#estimativa-dias").val());
  const totalSprint = parseFloat($("#total-sprint").val()) || 200;

  if (isNaN(horasDia) || isNaN(estimativaDias)) {
    alert("Preencha todos os campos corretamente.");
    return;
  }

  const horasNecessarias = horasDia * estimativaDias;
  const resultadoDiv = $("#resultado");

  if (horasNecessarias <= totalSprint) {
    resultadoDiv
      .removeClass("bg-red-500")
      .addClass("bg-green-500")
      .text(`✅ A história cabe na sprint! (${horasNecessarias}h ≤ ${totalSprint}h)`)
      .show();
  } else {
    resultadoDiv
      .removeClass("bg-green-500")
      .addClass("bg-red-500")
      .text(`❌ A história NÃO cabe na sprint! (${horasNecessarias}h > ${totalSprint}h)`)
      .show();
  }
});

// ...existing code...

let atividades = [];

function calcularHorasAtividades() {
  return atividades.reduce((total, a) => {
    return total + (a.dias * 60 * 60 + a.horas * 60 * 60 + a.minutos * 60) / 3600;
  }, 0);
}

function atualizarTabelaAtividades() {
  const tbody = $('#atividades-body');
  tbody.empty();
  atividades.forEach((a, idx) => {
    tbody.append(`
      <tr>
        <td class="border px-2 py-1 text-center">${a.nome}</td>
        <td class="border px-2 py-1 text-center">${a.dias}</td>
        <td class="border px-2 py-1 text-center">${a.horas}</td>
        <td class="border px-2 py-1 text-center">${a.minutos}</td>
        <td class="border px-2 py-1 text-center">
          <button class="text-red-500" onclick="removerAtividade(${idx})">Remover</button>
        </td>
      </tr>
    `);
  });
}

window.removerAtividade = function(idx) {
  atividades.splice(idx, 1);
  atualizarTabelaAtividades();
  atualizarCalculoSprint();
};

$('#atividade-form').on('submit', function(e) {
  e.preventDefault();
  const nome = $(this).find('[name=nome_atividade]').val();
  const dias = parseInt($(this).find('[name=dias_atividade]').val()) || 0;
  const horas = parseInt($(this).find('[name=horas_atividade]').val()) || 0;
  const minutos = parseInt($(this).find('[name=minutos_atividade]').val()) || 0;
  atividades.push({ nome, dias, horas, minutos });
  atualizarTabelaAtividades();
  atualizarCalculoSprint();
  this.reset();
});

$('#capacity-form input').on('input', atualizarCalculoSprint);

function atualizarCalculoSprint() {
  const diasSprint = parseInt($('[name=dias_sprint]').val()) || 0;
  const horasProdutivas = parseInt($('[name=horas_produtivas]').val()) || 0;
  const horasAusentes = parseFloat($('[name=horas_ausentes]').val()) || 0;
  const horasTreinamento = parseFloat($('[name=horas_treinamento]').val()) || 0;

  const horasDisponiveis = (diasSprint * horasProdutivas) - horasAusentes - horasTreinamento;
  $('#horas-disponiveis').text(horasDisponiveis > 0 ? horasDisponiveis.toFixed(2) + 'h' : '0h');

  const horasAtividades = atividades.reduce((total, a) => {
    return total + (a.dias * horasProdutivas) + a.horas + (a.minutos / 60);
  }, 0);

  const horasRestantes = horasDisponiveis - horasAtividades;
  let status = '';
  let cor = '';

  if (horasRestantes < 0) {
    status = `❌ Faltam ${Math.abs(horasRestantes).toFixed(2)}h`;
    cor = 'bg-red-500 text-white';
  } else if (horasRestantes <= 8) {
    status = `⚠️ Sobra apenas ${horasRestantes.toFixed(2)}h`;
    cor = 'bg-yellow-400 text-black';
  } else {
    status = `✅ Sobra ${horasRestantes.toFixed(2)}h`;
    cor = 'bg-green-500 text-white';
  }
  $('#status-sprint').text(status).removeClass().addClass('ml-2 px-2 py-1 rounded font-bold ' + cor);
}
