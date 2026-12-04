const pool = require('../config/database');

const transaccionModel = {
  // Obtener todas las transacciones
  getAll: async () => {
    const result = await pool.query('SELECT * FROM transacciones ORDER BY fecha DESC');
    return result.rows;
  },

  // Obtener transacciones por tipo (ingreso o egreso)
  getByTipo: async (tipo) => {
    const result = await pool.query('SELECT * FROM transacciones WHERE tipo = $1 ORDER BY fecha DESC', [tipo]);
    return result.rows;
  },

  // Obtener transacciones por mes/año
  getByPeriodo: async (mes, anio) => {
    const result = await pool.query(
      'SELECT * FROM transacciones WHERE EXTRACT(MONTH FROM fecha) = $1 AND EXTRACT(YEAR FROM fecha) = $2 ORDER BY fecha DESC',
      [mes, anio]
    );
    return result.rows;
  },

  // Crear transacción
  create: async (transaccion) => {
    const { tipo, categoria, descripcion, monto, fecha, usuario_id } = transaccion;
    const result = await pool.query(
      'INSERT INTO transacciones (tipo, categoria, descripcion, monto, fecha, usuario_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [tipo, categoria, descripcion, monto, fecha, usuario_id]
    );
    return result.rows[0];
  },

  // Movimientos reales de un mes: los pagos de boletas (ingresos), los egresos de caja
  // y lo registrado a mano en transacciones. Antes solo se leia "transacciones", que
  // esta casi vacia, por eso el modulo mostraba $0.
  getMovimientosPeriodo: async (mes, anio) => {
    const result = await pool.query(
      `SELECT * FROM (
         SELECT 'pago-' || p.id AS id, 'ingreso' AS tipo,
                'Pago ' || COALESCE(p.metodo_pago, '') AS categoria,
                COALESCE(u.numero_cliente || ' - ', '') || COALESCE(u.nombre, 'Socio') AS descripcion,
                p.monto, p.fecha_pago AS fecha
           FROM pagos p LEFT JOIN usuarios u ON u.id = p.usuario_id
          WHERE EXTRACT(MONTH FROM p.fecha_pago) = $1 AND EXTRACT(YEAR FROM p.fecha_pago) = $2
         UNION ALL
         SELECT 'egreso-' || e.id, 'egreso', COALESCE(e.categoria, 'Egreso de caja'),
                COALESCE(e.descripcion, ''), e.monto, e.fecha_egreso
           FROM egresos_caja e
          WHERE EXTRACT(MONTH FROM e.fecha_egreso) = $1 AND EXTRACT(YEAR FROM e.fecha_egreso) = $2
         UNION ALL
         SELECT 'trans-' || t.id, t.tipo, COALESCE(t.categoria, ''), COALESCE(t.descripcion, ''), t.monto, t.fecha
           FROM transacciones t
          WHERE EXTRACT(MONTH FROM t.fecha) = $1 AND EXTRACT(YEAR FROM t.fecha) = $2
       ) m ORDER BY fecha DESC`,
      [mes, anio]
    );
    return result.rows;
  },

  // Balance del mes con las mismas fuentes que getMovimientosPeriodo
  getBalance: async (mes, anio) => {
    const result = await pool.query(
      `SELECT
         (SELECT COALESCE(SUM(monto), 0) FROM pagos
           WHERE EXTRACT(MONTH FROM fecha_pago) = $1 AND EXTRACT(YEAR FROM fecha_pago) = $2)
       + (SELECT COALESCE(SUM(monto), 0) FROM transacciones
           WHERE tipo = 'ingreso' AND EXTRACT(MONTH FROM fecha) = $1 AND EXTRACT(YEAR FROM fecha) = $2) AS total_ingresos,
         (SELECT COALESCE(SUM(monto), 0) FROM egresos_caja
           WHERE EXTRACT(MONTH FROM fecha_egreso) = $1 AND EXTRACT(YEAR FROM fecha_egreso) = $2)
       + (SELECT COALESCE(SUM(monto), 0) FROM transacciones
           WHERE tipo = 'egreso' AND EXTRACT(MONTH FROM fecha) = $1 AND EXTRACT(YEAR FROM fecha) = $2) AS total_egresos`,
      [mes, anio]
    );
    return result.rows[0];
  }
};

module.exports = transaccionModel;