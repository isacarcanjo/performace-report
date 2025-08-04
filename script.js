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
