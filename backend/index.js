import express from "express";
import cors from "cors";
import Cursor from "pg-cursor";
import { pool } from "./db.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json());

function leerCursor(cursor, cantidad) {
  return new Promise((resolve, reject) => {
    cursor.read(cantidad, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(rows);
    });
  });
}

function cerrarCursor(cursor) {
  return new Promise((resolve, reject) => {
    cursor.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

app.get("/", (_req, res) => {
  res.status(200).json({
    ok: true,
    mensaje: "API de países funcionando.",
  });
});

/*
  GET /paises?limite=5&pagina=1

  La consulta usa pg-cursor. El cursor lee en bloques y el backend
  devuelve solamente la página solicitada.
*/
app.get("/paises", async (req, res) => {
  const limite = Number(req.query.limite ?? 5);
  const pagina = Number(req.query.pagina ?? 1);

  if (![5, 10, 20].includes(limite)) {
    return res.status(400).json({
      ok: false,
      mensaje: "El límite debe ser 5, 10 o 20.",
    });
  }

  if (!Number.isInteger(pagina) || pagina < 1) {
    return res.status(400).json({
      ok: false,
      mensaje: "La página debe ser un número entero mayor o igual a 1.",
    });
  }

  const client = await pool.connect();
  let cursor;

  try {
    const qTotal = {
      text: `
        SELECT COUNT(*)::integer AS total
        FROM paises
      `,
      values: [],
    };

    const resultadoTotal = await client.query(qTotal);
    const total = resultadoTotal.rows[0].total;
    const totalPaginas = Math.max(1, Math.ceil(total / limite));

    if (pagina > totalPaginas && total > 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "La página solicitada no existe.",
      });
    }

    const sql = `
      SELECT
        p.nombre,
        p.continente,
        p.poblacion,
        pp.pib_2019,
        pp.pib_2020
      FROM paises p
      INNER JOIN paises_pib pp
        ON pp.nombre = p.nombre
      ORDER BY p.nombre ASC
    `;

    cursor = client.query(new Cursor(sql));

    const filasAntes = (pagina - 1) * limite;

    if (filasAntes > 0) {
  await leerCursor(cursor, filasAntes);
}

const rows = await leerCursor(cursor, limite);

await cerrarCursor(cursor);
cursor = null;

    res.status(200).json({
      ok: true,
      data: rows,
      paginacion: {
        pagina,
        limite,
        total,
        totalPaginas,
        haySiguiente: pagina < totalPaginas,
        hayAnterior: pagina > 1,
      },
    });
  } catch (error) {
    console.error("Error en GET /paises:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error interno al obtener la lista de países.",
    });
  } finally {
    if (cursor) {
  try {
    await cerrarCursor(cursor);
  } catch (error) {
    console.error("Error al cerrar cursor:", error.message);
  }
}

    client.release();
  }
});

/*
  POST /paises
  Body:
  {
    "nombre": "...",
    "continente": "...",
    "poblacion": 100,
    "pib_2019": 200,
    "pib_2020": 300
  }
*/
app.post("/paises", async (req, res) => {
  const nombre = String(req.body.nombre ?? "").trim();
  const continente = String(req.body.continente ?? "").trim();
  const poblacion = Number(req.body.poblacion);
  const pib2019 = Number(req.body.pib_2019);
  const pib2020 = Number(req.body.pib_2020);

  if (!nombre || !continente) {
    return res.status(400).json({
      ok: false,
      mensaje: "Debe ingresar nombre y continente.",
    });
  }

  if (
    !Number.isInteger(poblacion) ||
    poblacion < 0 ||
    !Number.isInteger(pib2019) ||
    pib2019 < 0 ||
    !Number.isInteger(pib2020) ||
    pib2020 < 0
  ) {
    return res.status(400).json({
      ok: false,
      mensaje:
        "Población, PIB 2019 y PIB 2020 deben ser números enteros mayores o iguales a cero.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query({
      text: "BEGIN",
      values: [],
    });

    const qPais = {
      text: `
        INSERT INTO paises (nombre, continente, poblacion)
        VALUES ($1, $2, $3)
        RETURNING nombre, continente, poblacion
      `,
      values: [nombre, continente, poblacion],
    };

    const resultadoPais = await client.query(qPais);

    const qPib = {
      text: `
        INSERT INTO paises_pib (nombre, pib_2019, pib_2020)
        VALUES ($1, $2, $3)
        RETURNING nombre, pib_2019, pib_2020
      `,
      values: [nombre, pib2019, pib2020],
    };

    const resultadoPib = await client.query(qPib);

    const qAuditoria = {
      text: `
        INSERT INTO paises_data_web (nombre_pais, accion)
        VALUES ($1, $2)
      `,
      values: [nombre, 1],
    };

    await client.query(qAuditoria);

    await client.query({
      text: "COMMIT",
      values: [],
    });

    res.status(201).json({
      ok: true,
      mensaje: "País agregado correctamente. Transacción confirmada.",
      data: {
        ...resultadoPais.rows[0],
        ...resultadoPib.rows[0],
        accion: 1,
      },
    });
  } catch (error) {
    await client.query({
      text: "ROLLBACK",
      values: [],
    });

    if (error.code === "23505") {
      return res.status(409).json({
        ok: false,
        mensaje:
          "El país ya existe o ya tiene un registro de auditoría. La transacción fue revertida.",
      });
    }

    console.error("Error en POST /paises:", error);

    res.status(500).json({
      ok: false,
      mensaje:
        "Error interno al agregar el país. La transacción fue revertida.",
    });
  } finally {
    client.release();
  }
});

/*
  DELETE /paises?nombre=Chile
*/
app.delete("/paises", async (req, res) => {
  const nombre = String(req.query.nombre ?? "").trim();

  if (!nombre) {
    return res.status(400).json({
      ok: false,
      mensaje: "Debe indicar el nombre del país que desea eliminar.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query({
      text: "BEGIN",
      values: [],
    });

    const qExiste = {
      text: `
        SELECT nombre
        FROM paises
        WHERE nombre = $1
      `,
      values: [nombre],
    };

    const resultadoExiste = await client.query(qExiste);

    if (resultadoExiste.rowCount === 0) {
      const error = new Error("El país no existe.");
      error.statusCode = 404;
      throw error;
    }

    const qEliminarPib = {
      text: `
        DELETE FROM paises_pib
        WHERE nombre = $1
      `,
      values: [nombre],
    };

    await client.query(qEliminarPib);

    const qEliminarPais = {
      text: `
        DELETE FROM paises
        WHERE nombre = $1
        RETURNING nombre, continente, poblacion
      `,
      values: [nombre],
    };

    const resultadoPais = await client.query(qEliminarPais);

    /*
      La tabla de auditoría tiene nombre_pais como PK.
      ON CONFLICT permite guardar la última acción sin romper la transacción.
    */
    const qAuditoria = {
      text: `
        INSERT INTO paises_data_web (nombre_pais, accion)
        VALUES ($1, $2)
        ON CONFLICT (nombre_pais)
        DO UPDATE SET accion = EXCLUDED.accion
      `,
      values: [nombre, 0],
    };

    await client.query(qAuditoria);

    await client.query({
      text: "COMMIT",
      values: [],
    });

    res.status(200).json({
      ok: true,
      mensaje: "País eliminado correctamente. Transacción confirmada.",
      rowCount: 1,
      data: {
        ...resultadoPais.rows[0],
        accion: 0,
      },
    });
  } catch (error) {
    await client.query({
      text: "ROLLBACK",
      values: [],
    });

    if (error.statusCode === 404) {
      return res.status(404).json({
        ok: false,
        mensaje: error.message,
      });
    }

    console.error("Error en DELETE /paises:", error);

    res.status(500).json({
      ok: false,
      mensaje:
        "Error interno al eliminar el país. La transacción fue revertida.",
    });
  } finally {
    client.release();
  }
});

app.use((_req, res) => {
  res.status(404).json({
    ok: false,
    mensaje: "Ruta no encontrada.",
  });
});

app.listen(PORT, async () => {
  try {
    await pool.query({
      text: "SELECT NOW() AS fecha_servidor",
      values: [],
    });

    console.log("Conexión con PostgreSQL establecida correctamente.");
    console.log(`Servidor disponible en http://localhost:${PORT}`);
  } catch (error) {
    console.error("Error de conexión con PostgreSQL:", error.message);
  }
});
