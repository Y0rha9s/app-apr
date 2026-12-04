import { useState, useEffect } from 'react';
import { transaccionesService } from '../services/api';
import Card from '../components/Card';
import Button from '../components/Button';

function TransaccionesPage() {
  const hoy = new Date();
  const [periodo, setPeriodo] = useState({ mes: hoy.getMonth() + 1, anio: hoy.getFullYear() });
  const [movimientos, setMovimientos] = useState([]);
  const [balance, setBalance] = useState({ total_ingresos: 0, total_egresos: 0 });
  const [filtro, setFiltro] = useState('todas'); // 'todas', 'ingreso', 'egreso'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    cargarDatos();
  }, [periodo]);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      setError('');
      const { data } = await transaccionesService.getPeriodo(periodo.mes, periodo.anio);
      setMovimientos(data.movimientos || []);
      setBalance(data.balance || { total_ingresos: 0, total_egresos: 0 });
    } catch (err) {
      console.error('Error cargando datos:', err);
      setError(err.response?.data?.error || 'No se pudieron cargar los movimientos');
      setMovimientos([]);
      setBalance({ total_ingresos: 0, total_egresos: 0 });
    } finally {
      setLoading(false);
    }
  };

  const moverMes = (delta) => {
    setPeriodo(({ mes, anio }) => {
      const d = new Date(anio, mes - 1 + delta, 1);
      return { mes: d.getMonth() + 1, anio: d.getFullYear() };
    });
  };
  const esMesActual = periodo.mes === hoy.getMonth() + 1 && periodo.anio === hoy.getFullYear();
  const nombreMes = new Date(periodo.anio, periodo.mes - 1, 1).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
  const valorInputMes = `${periodo.anio}-${String(periodo.mes).padStart(2, '0')}`;
  const transacciones = filtro === 'todas' ? movimientos : movimientos.filter(m => m.tipo === filtro);

  const formatearMonto = (monto) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(monto);
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleDateString('es-CL');
  };

  const balanceTotal = parseFloat(balance.total_ingresos || 0) - parseFloat(balance.total_egresos || 0);

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <h1 className="text-4xl font-bold mb-6">Panel Admin - Ingresos y Egresos</h1>

      {/* Selector de mes */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <Button variant="neutral" onClick={() => moverMes(-1)}>‹ Mes anterior</Button>
        <input
          type="month"
          value={valorInputMes}
          max={`${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`}
          onChange={(e) => {
            const [anio, mes] = e.target.value.split('-').map(Number);
            if (anio && mes) setPeriodo({ mes, anio });
          }}
          className="border-2 border-gray-300 rounded-lg px-3 py-2 text-lg"
        />
        <Button variant="neutral" onClick={() => moverMes(1)} disabled={esMesActual}>Mes siguiente ›</Button>
        {!esMesActual && (
          <Button variant="primary" onClick={() => setPeriodo({ mes: hoy.getMonth() + 1, anio: hoy.getFullYear() })}>Mes actual</Button>
        )}
        <span className="text-xl font-semibold capitalize text-gray-700">{nombreMes}</span>
        {loading && <span className="text-gray-500">Cargando...</span>}
      </div>
      {error && <div className="mb-6 p-4 bg-red-100 text-red-800 rounded-lg">{error}</div>}

      {/* Resumen Balance */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="bg-green-50 border-l-4 border-green-600">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Ingresos</h3>
          <p className="text-3xl font-bold text-green-600">
            {formatearMonto(balance.total_ingresos || 0)}
          </p>
        </Card>

        <Card className="bg-red-50 border-l-4 border-red-600">
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Total Egresos</h3>
          <p className="text-3xl font-bold text-red-600">
            {formatearMonto(balance.total_egresos || 0)}
          </p>
        </Card>

        <Card className={`${balanceTotal >= 0 ? 'bg-blue-50 border-blue-600' : 'bg-orange-50 border-orange-600'} border-l-4`}>
          <h3 className="text-lg font-semibold text-gray-700 mb-2">Balance</h3>
          <p className={`text-3xl font-bold ${balanceTotal >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
            {formatearMonto(balanceTotal)}
          </p>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="mb-8">
        <div className="flex flex-wrap gap-4 mb-6">
          <Button
            variant={filtro === 'todas' ? 'primary' : 'neutral'}
            onClick={() => setFiltro('todas')}
            className="flex-1 md:flex-none"
          >
            Todas
          </Button>
          <Button 
            variant={filtro === 'ingreso' ? 'success' : 'neutral'}
            onClick={() => setFiltro('ingreso')}
            className="flex-1 md:flex-none"
          >
            Ingresos
          </Button>
          <Button 
            variant={filtro === 'egreso' ? 'danger' : 'neutral'}
            onClick={() => setFiltro('egreso')}
            className="flex-1 md:flex-none"
          >
            Egresos
          </Button>
        </div>
      </Card>

      {/* Tabla de transacciones */}
      <Card title={`Movimientos de ${nombreMes} (${transacciones.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-100 border-b-2 border-gray-300">
              <tr>
                <th className="p-4 text-lg font-semibold">Fecha</th>
                <th className="p-4 text-lg font-semibold">Tipo</th>
                <th className="p-4 text-lg font-semibold">Categoría</th>
                <th className="p-4 text-lg font-semibold">Descripción</th>
                <th className="p-4 text-lg font-semibold text-right">Monto</th>
              </tr>
            </thead>
            <tbody>
              {transacciones.map((transaccion) => (
                <tr key={transaccion.id} className="border-b hover:bg-gray-50">
                  <td className="p-4 text-base">{formatearFecha(transaccion.fecha)}</td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      transaccion.tipo === 'ingreso' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {transaccion.tipo === 'ingreso' ? 'Ingreso' : 'Egreso'}
                    </span>
                  </td>
                  <td className="p-4 text-base">{transaccion.categoria}</td>
                  <td className="p-4 text-base">{transaccion.descripcion}</td>
                  <td className={`p-4 text-base font-bold text-right ${
                    transaccion.tipo === 'ingreso' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formatearMonto(transaccion.monto)}
                  </td>
                </tr>
              ))}
              {!loading && transacciones.length === 0 && (
                <tr><td colSpan={5} className="p-6 text-center text-gray-500">Sin movimientos en este mes</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export default TransaccionesPage;