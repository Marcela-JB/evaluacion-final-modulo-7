const API = "http://localhost:3000";

const tablaPaises = document.getElementById("tablaPaises");
const limiteSelect = document.getElementById("limite");
const estadoPagina = document.getElementById("estadoPagina");
const btnAnterior = document.getElementById("btnAnterior");
const btnSiguiente = document.getElementById("btnSiguiente");
const respuestaJson = document.getElementById("respuestaJson");

let paginaActual = 1;

function mostrarMensaje(id, texto, tipo = "neutro") {
  const elemento = document.getElementById(id);
  elemento.textContent = texto;
  elemento.className = `mensaje ${tipo}`;
}

function formatearNumero(valor) {
  return new Intl.NumberFormat("es-CL").format(valor);
}

function renderizarPaises(paises) {
  if (!paises.length) {
    tablaPaises.innerHTML = `
      <tr>
        <td colspan="5">No hay países para mostrar.</td>
      </tr>
    `;
    return;
  }

  tablaPaises.innerHTML = paises
    .map(
      (pais) => `
        <tr>
          <td>${pais.nombre}</td>
          <td>${pais.continente}</td>
          <td>${formatearNumero(pais.poblacion)}</td>
          <td>${formatearNumero(pais.pib_2019)}</td>
          <td>${formatearNumero(pais.pib_2020)}</td>
        </tr>
      `
    )
    .join("");
}

async function solicitar(url, opciones = {}) {
  const response = await fetch(url, opciones);

  let data;

  try {
    data = await response.json();
  } catch {
    data = {
      ok: false,
      mensaje: "El servidor no entregó una respuesta JSON válida."
    };
  }

  respuestaJson.textContent = JSON.stringify(data, null, 2);

  return { response, data };
}

async function listarPaises() {
  const limite = Number(limiteSelect.value);

  try {
    const { response, data } = await solicitar(
      `${API}/paises?limite=${limite}&pagina=${paginaActual}`
    );

    if (!response.ok) {
      renderizarPaises([]);
      mostrarMensaje(
        "mensajeListado",
        `HTTP ${response.status} ${response.statusText}\n${data.mensaje}`,
        "error"
      );
      return;
    }

    renderizarPaises(data.data);

    const p = data.paginacion;

    estadoPagina.textContent =
      `Página ${p.pagina} de ${p.totalPaginas} — Total: ${p.total}`;

    btnAnterior.disabled = !p.hayAnterior;
    btnSiguiente.disabled = !p.haySiguiente;

    mostrarMensaje(
      "mensajeListado",
      `HTTP ${response.status} ${response.statusText}\nSe muestran ${data.data.length} registros mediante pg-cursor.`,
      "exito"
    );
  } catch (error) {
    mostrarMensaje(
      "mensajeListado",
      `No fue posible conectar con el backend: ${error.message}`,
      "error"
    );
  }
}

document.getElementById("btnListar").addEventListener("click", () => {
  paginaActual = 1;
  listarPaises();
});

limiteSelect.addEventListener("change", () => {
  paginaActual = 1;
  listarPaises();
});

btnAnterior.addEventListener("click", () => {
  if (paginaActual > 1) {
    paginaActual -= 1;
    listarPaises();
  }
});

btnSiguiente.addEventListener("click", () => {
  paginaActual += 1;
  listarPaises();
});

document
  .getElementById("formAgregar")
  .addEventListener("submit", async (event) => {
    event.preventDefault();

    const formData = new FormData(event.target);

    const body = {
      nombre: formData.get("nombre"),
      continente: formData.get("continente"),
      poblacion: Number(formData.get("poblacion")),
      pib_2019: Number(formData.get("pib_2019")),
      pib_2020: Number(formData.get("pib_2020"))
    };

    try {
      const { response, data } = await solicitar(
        `${API}/paises`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(body)
        }
      );

      mostrarMensaje(
        "mensajeAgregar",
        `HTTP ${response.status} ${response.statusText}\n${data.mensaje}`,
        response.ok ? "exito" : "error"
      );

      if (response.ok) {
        event.target.reset();
        paginaActual = 1;
        await listarPaises();
      }
    } catch (error) {
      mostrarMensaje(
        "mensajeAgregar",
        `No fue posible conectar con el backend: ${error.message}`,
        "error"
      );
    }
  });

document
  .getElementById("formEliminar")
  .addEventListener("submit", async (event) => {
    event.preventDefault();

    const nombre = new FormData(event.target).get("nombre");

    const confirmar = window.confirm(
      `¿Desea eliminar el país "${nombre}"?`
    );

    if (!confirmar) {
      return;
    }

    try {
      const { response, data } = await solicitar(
        `${API}/paises?nombre=${encodeURIComponent(nombre)}`,
        {
          method: "DELETE"
        }
      );

      mostrarMensaje(
        "mensajeEliminar",
        `HTTP ${response.status} ${response.statusText}\n${data.mensaje}`,
        response.ok ? "exito" : "error"
      );

      if (response.ok) {
        event.target.reset();
        paginaActual = 1;
        await listarPaises();
      }
    } catch (error) {
      mostrarMensaje(
        "mensajeEliminar",
        `No fue posible conectar con el backend: ${error.message}`,
        "error"
      );
    }
  });
