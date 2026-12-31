// Periodo de prueba (diciembre 2026): solo entra el personal de la APR. Los socios quedan
// bloqueados aunque su contrasena sea correcta, y se habilitan de a pocos por N° de cliente.
//
// Configuracion en configuracion_sistema (sin filas = valores por defecto):
//   periodo_prueba               'true' (defecto) bloquea a los socios; 'false' lo desactiva.
//   usuarios_habilitados_prueba  N° de cliente separados por coma, ej. 'SAFIP-0010,SAFIP-0025'.
const pool = require('../config/database');

const ROLES_CON_ACCESO = ['admin', 'operador', 'recaudador'];
const CODIGO = 'PERIODO_PRUEBA';
const MENSAJE = 'Estamos en periodo de prueba. Por ahora el acceso está disponible solo para la administración de la APR; '
  + 'los usuarios se irán habilitando de a poco. Gracias por su paciencia.';

const CACHE_MS = 60 * 1000;
let cache = { hasta: 0, activo: true, habilitados: new Set() };

async function configuracion() {
  if (Date.now() < cache.hasta) return cache;
  const { rows } = await pool.query(
    `SELECT clave, valor FROM configuracion_sistema WHERE clave IN ('periodo_prueba', 'usuarios_habilitados_prueba')`
  );
  const valor = (clave) => rows.find((r) => r.clave === clave)?.valor;
  cache = {
    hasta: Date.now() + CACHE_MS,
    activo: String(valor('periodo_prueba') ?? 'true').trim().toLowerCase() !== 'false',
    habilitados: new Set(String(valor('usuarios_habilitados_prueba') || '')
      .split(',').map((s) => s.trim().toUpperCase()).filter(Boolean))
  };
  return cache;
}

// usuario: { rol, numero_cliente }. true si no puede entrar.
async function accesoBloqueado(usuario) {
  if (ROLES_CON_ACCESO.includes(usuario?.rol)) return false;
  const cfg = await configuracion();
  if (!cfg.activo) return false;
  return !cfg.habilitados.has(String(usuario?.numero_cliente || '').toUpperCase());
}

module.exports = { accesoBloqueado, ROLES_CON_ACCESO, CODIGO, MENSAJE };
