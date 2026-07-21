# Evaluación final Módulo 7

Aplicación full stack para administrar información de países, su población y sus datos de PIB de los años 2019 y 2020.

## Objetivos de la aplicación

- Construir un backend con Node.js, Express y PostgreSQL.
- Utilizar `pg` y `pg-cursor` para consultar países en bloques.
- Implementar operaciones transaccionales con `BEGIN`, `COMMIT` y `ROLLBACK`.
- Agregar países en las tablas `paises`, `paises_pib` y `paises_data_web`.
- Eliminar países y registrar la acción realizada.
- Crear un frontend que consuma la API mediante `fetch()`.
- Permitir seleccionar 5, 10 o 20 registros por página.
- Mostrar mensajes de éxito y error enviados desde el backend.

## Tecnologías utilizadas

- Node.js
- Express
- PostgreSQL
- pg
- pg-cursor
- JavaScript
- HTML5
- CSS3
- Fetch API

## Autor/a

**Marcela Jiménez Bravo**

## URL del repositorio

Reemplazar esta línea después de crear el repositorio:

**https://github.com/Marcela-JB/evaluacion-final-modulo-7**

## Estructura

```text
MARCELA-EVALUACION-FINAL-M7/
├── backend/
│   ├── index.js
│   ├── db.js
│   ├── database.sql
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── pantallazos/
└── README.md
```

## Configuración de la base de datos

Abrir SQL Shell y ejecutar:

```sql
CREATE DATABASE evaluacion_m7;
```

Luego:

```sql
\c evaluacion_m7
```

Ejecutar el archivo `backend/database.sql`. Ejemplo:

```sql
\i 'C:/Users/Lenovo/Desktop/CURSO SENCE 2026/MODULO 7/EVALUACION FINAL/MARCELA-EVALUACION-FINAL-M7/backend/database.sql'
```

## Variables de entorno

Copiar `backend/.env.example` y cambiar el nombre de la copia a `.env`.

```env
DB_USER=postgres
DB_HOST=localhost
DB_NAME=evaluacion_m7
DB_PASSWORD=TU_CLAVE_POSTGRES
DB_PORT=5432
PORT=3000
```

## Instalación

Desde la carpeta `backend`:

```bash
npm install
```

## Ejecución

```bash
npm start
```

También puede utilizarse:

```bash
npm run dev
```

El backend estará disponible en:

```text
http://localhost:3000
```

Abrir `frontend/index.html` con Live Server.

## Endpoints

### Obtener países

```http
GET /paises?limite=5&pagina=1
```

Valores permitidos para `limite`:

- 5
- 10
- 20

### Agregar país

```http
POST /paises
```

Ejemplo de body:

```json
{
  "nombre": "Peru",
  "continente": "America",
  "poblacion": 34000000,
  "pib_2019": 7020,
  "pib_2020": 6120
}
```

### Eliminar país

```http
DELETE /paises?nombre=Peru
```

## Evidencias sugeridas

- Listado de 5 registros.
- Botón siguiente mostrando la segunda página.
- Creación exitosa de un país.
- Eliminación exitosa.
- Mensaje de error o rollback.
