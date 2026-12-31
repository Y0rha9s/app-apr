const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const usuarioModel = require('../models/usuarioModel');
const { accesoBloqueado, CODIGO, MENSAJE } = require('../utils/accesoPrueba');

const authController = {
  // Login
  login: async (req, res) => {
    try {
      const { rut, password } = req.body;

      // Validar campos
      if (!rut || !password) {
        return res.status(400).json({ error: 'RUT y contraseña son requeridos' });
      }

      // Buscar usuario por RUT
      const usuario = await usuarioModel.getByRut(rut);
      
      if (!usuario) {
        return res.status(401).json({ error: 'RUT o contraseña incorrectos' });
      }

      // Todos los roles (admin incluido) se validan contra el hash bcrypt guardado en la base.
      // Antes cualquier admin entraba con la clave fija 'demo123'. Una clave guardada sin hash
      // no se acepta: todas las altas de usuarios la guardan con bcrypt.
      const stored = typeof usuario.password === 'string' ? usuario.password : '';
      const passwordValido = stored.startsWith('$2') && await bcrypt.compare(String(password), stored);

      if (!passwordValido) {
        return res.status(401).json({ error: 'RUT o contraseña incorrectos' });
      }

      // Periodo de prueba: los socios no entran aunque la contrasena sea correcta.
      if (await accesoBloqueado(usuario)) {
        return res.status(403).json({ error: MENSAJE, codigo: CODIGO });
      }

      // Generar token JWT
      const token = jwt.sign(
        { 
          id: usuario.id, 
          rut: usuario.rut, 
          rol: usuario.rol 
        },
        process.env.JWT_SECRET
        // Sin vencimiento a proposito (decision con la APR: muchos socios son adultos mayores y
        // los administradores entran a diario). Para volver a limitarlo: { expiresIn: '30d' }
      );

      // Retornar datos del usuario (sin password)
      const { password: _, ...usuarioSinPassword } = usuario;

      res.json({
        token,
        usuario: usuarioSinPassword
      });

    } catch (error) {
      console.error('Error en login:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  },

  // Verificar token
  verificarToken: async (req, res) => {
    try {
      const usuario = await usuarioModel.getById(req.usuario.id);
      const { password: _, ...usuarioSinPassword } = usuario;
      res.json(usuarioSinPassword);
    } catch (error) {
      res.status(500).json({ error: 'Error verificando token' });
    }
  }
};

module.exports = authController;
