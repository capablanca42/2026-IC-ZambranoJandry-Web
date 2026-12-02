import { useState, type FormEvent } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';

type Role = 'STUDENT' | 'TEACHER' | 'ADMIN';

interface UserSession {
  name: string;
  email: string;
  role: Role;
  token: string;
}

const API_URL = 'http://localhost:3000/api/v1/auth';

export default function App() {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isRegister, setIsRegister] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('STUDENT');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [game, setGame] = useState(() => new Chess());
  const [tutorFeedback, setTutorFeedback] = useState(
    'Mueve una pieza blanca para iniciar la práctica de apertura. El tutor evaluará tu desarrollo.'
  );

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const endpoint = isRegister ? `${API_URL}/register` : `${API_URL}/login`;
      const body = isRegister ? { name, email, password, role } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.mensaje || data.error?.message || 'Error de autenticación');
      }

      if (isRegister) {
        setIsRegister(false);
        setErrorMsg('Registro exitoso. Ahora inicia sesión con tus credenciales.');
      } else {
        setUser({
          name: data.user?.name || 'Jandry Zambrano',
          email: data.user?.email || email,
          role: data.user?.role || 'STUDENT',
          token: data.token,
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'No se pudo conectar con el servidor';
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const enterDemoMode = (demoRole: Role) => {
    setUser({
      name: 'Jandry Zambrano',
      email: 'jandry@pucese.edu.ec',
      role: demoRole,
      token: 'demo-jwt-token',
    });
  };

  const onDrop = (sourceSquare: string, targetSquare: string): boolean => {
    try {
      const gameCopy = new Chess(game.fen());
      const move = gameCopy.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: 'q',
      });

      if (!move) return false;
      setGame(gameCopy);

      if (gameCopy.isCheckmate()) {
        setTutorFeedback('¡Jaque mate! Excelente remate táctico.');
      } else if (gameCopy.inCheck()) {
        setTutorFeedback(`Jugada ${move.san}: ¡Jaque al rey rival!`);
      } else if (['e4', 'd4', 'Nf3', 'Nc3', 'Bc4', 'Bb5'].includes(move.san)) {
        setTutorFeedback(`Buena jugada teórica (${move.san}): controlas el centro y desarrollas piezas.`);
      } else {
        setTutorFeedback(`Movimiento registrado: ${move.san}. Mantén activa la coordinación de tus piezas.`);
      }

      return true;
    } catch {
      return false;
    }
  };

  const resetBoard = () => {
    setGame(new Chess());
    setTutorFeedback('Tablero reiniciado. Listo para practicar una nueva línea.');
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <div className="mb-6 text-center">
            <span className="inline-block px-3 py-1 text-xs font-semibold tracking-wider uppercase bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
              Sistema Tutor Inteligente
            </span>
            <h1 className="text-2xl font-bold mt-3 text-white">CHESSMIND AI</h1>
            <p className="text-sm text-slate-400 mt-1">
              {isRegister ? 'Crear nueva cuenta en la plataforma' : 'Inicia sesión para continuar tu entrenamiento'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Jandry Zambrano"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Correo electrónico</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@pucese.edu.ec"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Contraseña</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Rol asignado (RBAC)</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-emerald-500"
                >
                  <option value="STUDENT">Estudiante (STUDENT)</option>
                  <option value="TEACHER">Docente (TEACHER)</option>
                  <option value="ADMIN">Administrador (ADMIN)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-sm transition cursor-pointer"
            >
              {loading ? 'Procesando...' : isRegister ? 'Registrar usuario' : 'Ingresar al sistema'}
            </button>
          </form>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setIsRegister(!isRegister);
                setErrorMsg('');
              }}
              className="text-xs text-sky-400 hover:underline cursor-pointer"
            >
              {isRegister ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate aquí'}
            </button>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-800">
            <p className="text-[11px] text-center text-slate-500 mb-2">
              Vista previa rápida de interfaz por rol (RBAC):
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['STUDENT', 'TEACHER', 'ADMIN'] as Role[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => enterDemoMode(r)}
                  className="py-1.5 px-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-medium transition cursor-pointer"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center font-bold text-lg">
            ♞
          </div>
          <div>
            <h1 className="font-bold text-base text-white leading-tight">CHESSMIND AI</h1>
            <p className="text-xs text-slate-400">Plataforma Adaptativa de Enseñanza de Ajedrez</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-medium text-white">{user.name}</p>
            <span className="text-[11px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30 font-semibold">
              Rol: {user.role}
            </span>
          </div>
          <button
            onClick={() => setUser(null)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-rose-600/80 text-xs font-medium rounded-lg transition cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold text-white">Tablero de Entrenamiento Interactivo</h2>
              <p className="text-xs text-slate-400">Arrastra las piezas para validar movimientos legales (chess.js)</p>
            </div>
            <button
              onClick={resetBoard}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs rounded-lg font-medium transition cursor-pointer"
            >
              Reiniciar posición
            </button>
          </div>

          <div className="max-w-[460px] mx-auto rounded-lg overflow-hidden shadow-lg">
            <Chessboard
              options={{
                position: game.fen(),
                onPieceDrop: ({ sourceSquare, targetSquare }) =>
                  targetSquare ? onDrop(sourceSquare, targetSquare) : false,
              }}
            />
          </div>

          <div className="mt-4 p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs text-slate-400 break-all">
            <span className="text-slate-200 font-semibold">FEN actual:</span> {game.fen()}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Módulo Tutor IA Adaptativo
            </span>
            <p className="mt-2 text-sm text-slate-200 leading-relaxed bg-slate-950 p-4 rounded-xl border border-slate-800">
              {tutorFeedback}
            </p>
            <div className="mt-3">
              <p className="text-xs font-medium text-slate-400 mb-1">Historial de jugadas (SAN):</p>
              <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-xs text-sky-300 min-h-[38px]">
                {game.history().length > 0 ? game.history().join('  •  ') : 'Sin jugadas registradas aún'}
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <h3 className="font-semibold text-white text-sm mb-3">
              {user.role === 'STUDENT' && 'Tu Ruta Curricular (Nivel: PRINCIPIANTE)'}
              {user.role === 'TEACHER' && 'Panel de Supervisión Docente'}
              {user.role === 'ADMIN' && 'Consola de Administración del Sistema'}
            </h3>

            {user.role === 'STUDENT' && (
              <ul className="space-y-2 text-xs text-slate-300">
                <li className="p-3 rounded-lg bg-slate-950 border border-emerald-500/30 flex justify-between">
                  <span>1. Principios de Apertura y Centro</span>
                  <span className="text-emerald-400 font-semibold">Activo</span>
                </li>
                <li className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex justify-between">
                  <span>2. Evaluación Diagnóstica Inicial</span>
                  <span className="text-amber-400">Pendiente</span>
                </li>
                <li className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex justify-between">
                  <span>3. Retos Tácticos Nivel 1</span>
                  <span className="text-slate-500">Bloqueado</span>
                </li>
              </ul>
            )}

            {user.role === 'TEACHER' && (
              <div className="space-y-2 text-xs text-slate-300">
                <p className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                  Estudiantes activos en cohorte: <strong className="text-white">18</strong>
                </p>
                <p className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                  ACPL promedio del grupo: <strong className="text-emerald-400">42.5 cp</strong>
                </p>
              </div>
            )}

            {user.role === 'ADMIN' && (
              <div className="space-y-2 text-xs text-slate-300">
                <p className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                  Estado API REST: <strong className="text-emerald-400">/api/v1/auth operativo</strong>
                </p>
                <p className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                  Control RBAC activo: <strong className="text-sky-400">STUDENT / TEACHER / ADMIN</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}