-- EVALUACIÓN FINAL MÓDULO 7
-- Crear primero la base de datos si aún no existe:
--
-- CREATE DATABASE evaluacion_m7;
-- \c evaluacion_m7

DROP TABLE IF EXISTS paises_pib;
DROP TABLE IF EXISTS paises;
DROP TABLE IF EXISTS paises_data_web;

CREATE TABLE paises (
  nombre VARCHAR(200) NOT NULL,
  continente VARCHAR(200),
  poblacion INTEGER,
  PRIMARY KEY (nombre)
);

INSERT INTO paises (nombre, continente, poblacion) VALUES
  ('Luxemburgo', 'Europa', 602005),
  ('Suiza', 'Europa', 8500000),
  ('Noruega', 'Europa', 5367580),
  ('Estados Unidos', 'America', 325719178),
  ('Holanda', 'Europa', 6100000),
  ('Finlandia', 'Europa', 5513000),
  ('Alemania', 'Europa', 83149300),
  ('Japon', 'Asia', 126150000),
  ('España', 'Europa', 47329981),
  ('Chile', 'America', 19107216),
  ('Mexico', 'America', 128649565),
  ('Brasil', 'America', 212216052),
  ('Argentina', 'America', 45195777);

CREATE TABLE paises_pib (
  nombre VARCHAR(200) NOT NULL,
  pib_2019 INTEGER,
  pib_2020 INTEGER,
  PRIMARY KEY (nombre),
  CONSTRAINT fk_paises
    FOREIGN KEY (nombre)
    REFERENCES paises(nombre)
);

INSERT INTO paises_pib (nombre, pib_2019, pib_2020) VALUES
  ('Luxemburgo', 115200, 116730),
  ('Suiza', 85160, 86670),
  ('Noruega', 82770, 78330),
  ('Estados Unidos', 65060, 67430),
  ('Holanda', 54130, 53870),
  ('Finlandia', 50880, 50770),
  ('Alemania', 49690, 47990),
  ('Japon', 41420, 43040),
  ('España', 31910, 30730),
  ('Chile', 16280, 15850),
  ('Mexico', 9870, 10410),
  ('Brasil', 9160, 8960),
  ('Argentina', 9050, 9730);

CREATE TABLE paises_data_web (
  nombre_pais VARCHAR(200) NOT NULL,
  accion INTEGER,
  PRIMARY KEY (nombre_pais)
);

INSERT INTO paises_data_web (nombre_pais, accion) VALUES
  ('Luxemburgo', 1),
  ('Suiza', 1),
  ('Noruega', 1),
  ('Estados Unidos', 1),
  ('Holanda', 1),
  ('Finlandia', 1);

SELECT
  p.nombre,
  p.continente,
  p.poblacion,
  pp.pib_2019,
  pp.pib_2020
FROM paises p
INNER JOIN paises_pib pp
  ON pp.nombre = p.nombre
ORDER BY p.nombre;
