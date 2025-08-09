$(document).ready(function () {
  let anexos = [];

  const novaLinhaProduto = () => `
    <tr>
      <td><input type="text" class="form-control" required /></td>
      <td><input type="text" class="form-control" required /></td>
      <td><input type="number" class="form-control" min="0" required /></td>
      <td><input type="number" class="form-control" min="0" step="0.01" required /></td>
      <td><input type="text" class="form-control" readonly /></td>
      <td>
        <button type="button" class="btn btn-danger btn-sm btnExcluirProduto" title="Excluir produto">
          <i class="bi bi-trash"></i>
        </button>
      </td>
    </tr>
  `;

  $("#tabelaProdutos tbody").html(novaLinhaProduto());

  $("#cep").on("blur", function () {
    const cep = $(this).val().replace(/\D/g, "");
    if (cep.length === 8) {
      $.getJSON(`https://viacep.com.br/ws/${cep}/json/`, function (data) {
        if (!data.erro) {
          const enderecoCompleto =
            data.logradouro +
            (data.bairro ? ", " + data.bairro : "") +
            ", " +
            data.localidade +
            " - " +
            data.uf;
          $("#endereco").val(enderecoCompleto);
          $("#endereco").removeClass("is-invalid").addClass("is-valid");
        } else {
          alert("CEP não encontrado.");
          $("#endereco").val("");
          $("#endereco").addClass("is-invalid");
        }
      });
    } else {
      alert("CEP inválido. Digite 8 números.");
      $("#endereco").val("");
      $("#endereco").addClass("is-invalid");
    }
  });

  $(document).on(
    "input",
    "#tabelaProdutos tbody tr input[type='number']",
    function () {
      const row = $(this).closest("tr");
      const quantidade = parseFloat(row.find("td:nth-child(3) input").val()) || 0;
      const valorUnitario = parseFloat(row.find("td:nth-child(4) input").val()) || 0;
      const valorTotal = (quantidade * valorUnitario).toFixed(2);
      row.find("td:nth-child(5) input").val(valorTotal);
    }
  );

  $("#btnAdicionarProduto").click(function () {
    $("#tabelaProdutos tbody").append(novaLinhaProduto());
  });

  $(document).on("click", ".btnExcluirProduto", function () {
    $(this).closest("tr").remove();
  });

  $("#anexo").on("change", function (e) {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = function (evt) {
        anexos.push({
          nome: file.name,
          tipo: file.type,
          tamanho: file.size,
          base64: evt.target.result,
        });
        sessionStorage.setItem("anexos", JSON.stringify(anexos));
        atualizarListaAnexos();
      };
      reader.readAsDataURL(file);
    });
    $(this).val("");
  });

  function atualizarListaAnexos() {
    const ul = $("#listaAnexos");
    ul.empty();
    anexos.forEach((anexo, idx) => {
      ul.append(`
        <li class="list-group-item d-flex justify-content-between align-items-center">
          <span class="file-name" title="${anexo.nome}">${anexo.nome}</span>
          <div>
            <button class="btn btn-outline-primary btn-sm btnVisualizar" data-index="${idx}" title="Visualizar">
              <i class="bi bi-eye"></i>
            </button>
            <button class="btn btn-outline-danger btn-sm btnExcluirAnexo" data-index="${idx}" title="Excluir">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </li>
      `);
    });
  }

  function carregarAnexosSession() {
    const dados = sessionStorage.getItem("anexos");
    if (dados) {
      anexos = JSON.parse(dados);
      atualizarListaAnexos();
    }
  }
  carregarAnexosSession();

  $(document).on("click", ".btnVisualizar", function () {
    const idx = $(this).data("index");
    const anexo = anexos[idx];
    if (!anexo) return alert("Arquivo não encontrado.");
    const link = document.createElement("a");
    link.href = anexo.base64;
    link.download = anexo.nome;
    document.body.appendChild(link);
    link.click();
    link.remove();
  });

  $(document).on("click", ".btnExcluirAnexo", function () {
    const idx = $(this).data("index");
    anexos.splice(idx, 1);
    sessionStorage.setItem("anexos", JSON.stringify(anexos));
    atualizarListaAnexos();
  });

  function validarCampo(el) {
    if (!el.val() || !el.val().toString().trim()) {
      el.addClass("is-invalid").removeClass("is-valid");
      return false;
    } else {
      el.removeClass("is-invalid").addClass("is-valid");
      return true;
    }
  }

  function validarFormulario() {
    let valido = true;
    [
      "#razaoSocial",
      "#nomeFantasia",
      "#cnpj",
      "#cep",
      "#endereco",
      "#contato",
      "#telefone",
      "#email",
    ].forEach((selector) => {
      const el = $(selector);
      if (!validarCampo(el)) valido = false;
    });

    const linhas = $("#tabelaProdutos tbody tr");
    if (linhas.length === 0) {
      alert("Inclua pelo menos um produto.");
      valido = false;
    } else {
      linhas.each(function () {
        const inputs = $(this).find("input");
        inputs.each(function () {
          if (!validarCampo($(this))) valido = false;
        });
      });
    }

    if (anexos.length === 0) {
      alert("Anexe pelo menos um documento.");
      valido = false;
    }

    return valido;
  }

  $("#formFornecedor").on("submit", function (e) {
    e.preventDefault();

    if (!validarFormulario()) return;

    const modalLoading = new bootstrap.Modal($("#modalLoading"));
    modalLoading.show();

    const produtos = [];
    $("#tabelaProdutos tbody tr").each(function () {
      const inputs = $(this).find("input");
      produtos.push({
        descricao: inputs.eq(0).val(),
        unidadeMedida: inputs.eq(1).val(),
        quantidadeEstoque: Number(inputs.eq(2).val()),
        valorUnitario: Number(inputs.eq(3).val()),
        valorTotal: Number(inputs.eq(4).val()),
      });
    });

    const jsonDados = {
      razaoSocial: $("#razaoSocial").val(),
      nomeFantasia: $("#nomeFantasia").val(),
      cnpj: $("#cnpj").val(),
      inscricaoEstadual: $("#inscricaoEstadual").val(),
      inscricaoMunicipal: $("#inscricaoMunicipal").val(),
      cep: $("#cep").val(),
      endereco: $("#endereco").val(),
      contato: $("#contato").val(),
      telefone: $("#telefone").val(),
      email: $("#email").val(),
      produtos: produtos,
      anexos: anexos.map((a) => ({ nome: a.nome, tipo: a.tipo, tamanho: a.tamanho })),
    };

    const jsonString = JSON.stringify(jsonDados, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "fornecedor.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);

    setTimeout(() => {
      modalLoading.hide();
      alert("Fornecedor salvo com sucesso!");

      this.reset();
      anexos = [];
      atualizarListaAnexos();
      $("#tabelaProdutos tbody").html(novaLinhaProduto());
      $("input").removeClass("is-valid is-invalid");
    }, 1500);
  });

  $("#btnLimpar").click(() => {
    anexos = [];
    atualizarListaAnexos();
    $("#tabelaProdutos tbody").html(novaLinhaProduto());
    $("input").removeClass("is-valid is-invalid");
  });
});
