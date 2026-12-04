const express = require('express');
const router = express.Router();
const transaccionController = require('../controllers/transaccionController');
const { authMiddleware, esAdmin } = require('../middleware/authMiddleware');
const soloAdmin = [authMiddleware, esAdmin]; // modificar datos: solo administracion

// Rutas
// Lectura tambien solo administracion: ahora incluye pagos con nombre de socios.
router.get('/', soloAdmin, transaccionController.getAll);
router.get('/tipo/:tipo', soloAdmin, transaccionController.getByTipo);
router.get('/balance', soloAdmin, transaccionController.getBalance);
router.get('/periodo', soloAdmin, transaccionController.getPeriodo);
router.post('/', soloAdmin, transaccionController.create);

module.exports = router;