const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { accesoBloqueado, ROLES_CON_ACCESO, CODIGO, MENSAJE } = require('../utils/accesoPrueba');

const authMiddleware = async (req, res, next) => {
  let decoded;
  try {
    // Obtener token del header
    const token = req.headers.authorization?.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({ error: 'Token no proporcionado' });
    }

    // Verificar token
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }

  // Periodo de prueba: las sesiones de socios ya abiertas (los tokens no vencen) tambien se cortan.
  // El 401 hace que el frontend cierre la sesion y muestre el aviso en el login.
  if (!ROLES_CON_ACCESO.includes(decoded.rol)) {
    try {
      const { rows: [u] } = await pool.query('SELECT rol, numero_cliente FROM usuarios WHERE id = $1', [decoded.id]);
      if (!u || await accesoBloqueado(u)) {
        return res.status(401).json({ error: MENSAJE, codigo: CODIGO });
      }
    } catch (error) {
      return res.status(503).json({ error: 'No se pudo verificar el acceso. Intenta más tarde.' });
    }
  }

  // Agregar datos del usuario al request
  req.usuario = decoded;
  next();
};

// Middleware para verificar rol admin
const esAdmin = (req, res, next) => {
  if (req.usuario.rol !== 'admin') {
    return res.status(403).json({ error: 'Acceso denegado. Requiere rol de administrador' });
  }
  next();
};

// Middleware para verificar que el rol del usuario este entre los permitidos
const soloRoles = (...roles) => (req, res, next) => {
  if (!roles.includes(req.usuario?.rol)) {
    return res.status(403).json({ error: 'Acceso denegado. No tienes permiso para esta accion' });
  }
  next();
};

// Lee el token si viene y es valido (deja req.usuario), pero NO rechaza si falta: para rutas
// que hoy son publicas y solo quieren saber quien las ejecuto.
const authOpcional = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) req.usuario = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    // token invalido: se ignora
  }
  next();
};

module.exports = { authMiddleware, esAdmin, soloRoles, authOpcional };