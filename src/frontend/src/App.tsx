import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from './services/api';
import type { Exercise, Lesson, User } from './services/api';
import { ChessBoard } from './components/ChessBoard';

type TabKey = 'dashboard' | 'lessons' | 'exercises' | 'manage';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('lessons');
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('jandry@pucese.edu.ec');
  const [password, setPassword] = useState('Password123');
  const [role, setRole] = useState<'STUDENT' | 'TEACHER' | 'ADMIN'>('STUDENT');

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<number | null>(null);
  const [nivelFilter, setNivelFilter] = useState<string>('TODAS');

  const [titulo, setTitulo] = useState('');
  const [nivel, setNivel] = useState<'PRINCIPIANTE' | 'INTERMEDIO' | 'AVANZADO'>('PRINCIPIANTE');
  const [categoria, setCategoria] = useState('APERTURA');
  const [contenido, setContenido] = useState('');
  const [jugadasText, setJugadasText] = useState('');

  const [moveInputs, setMoveInputs] = useState<Record<number, string>>({});
  const [exerciseFeedback, setExerciseFeedback] = useState<Record<number, { ok: boolean; text: string }>>({});
  const [solvedIds, setSolvedIds] = useState<number[]>([]);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const loadChessData = async () => {
    try {
      const [lessonsData, exercisesData] = await Promise.all([
        api.getLessons(),
        api.getExercises(),
      ]);
      setLessons(lessonsData);
      setExercises(exercisesData);
      if (lessonsData.length > 0) {
        setSelectedLessonId((prev) => prev ?? lessonsData[0].id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar datos');
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('chessmind_token');
    if (!token) return;

    api
      .getProfile()
      .then((profile: User) => {
        setUser(profile);
        loadChessData();
      })
      .catch(() => {
        localStorage.removeItem('chessmind_token');
      });
  }, []);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      if (isRegister) {
        await api.register(name, email, password, role);
        setStatusMsg('Cuenta creada. Iniciando sesión...');
      }
      const res = await api.login(email, password);
      localStorage.setItem('chessmind_token', res.token);
      setUser(res.user);
      await loadChessData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error de autenticación');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('chessmind_token');
    setUser(null);
    setLessons([]);
    setExercises([]);
    setSelectedLessonId(null);
  };

  const handleCreateLesson = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    try {
      const jugadas = jugadasText
        .split(',')
        .map((j) => j.trim())
        .filter(Boolean);
      const created = await api.createLesson({ titulo, nivel, categoria, contenido, jugadas });
      setTitulo('');
      setContenido('');
      setJugadasText('');
      setStatusMsg('Lección guardada correctamente en PostgreSQL.');
      await loadChessData();
      setSelectedLessonId(created.lesson.id);
      setActiveTab('lessons');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar lección');
    }
  };

  const handleVerifyExercise = async (id: number, customMoves?: string[]) => {
    const raw = moveInputs[id] || '';
    const moves =
      customMoves ??
      raw
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
    if (moves.length === 0) return;

    try {
      const res = await api.verifyExercise(id, moves);
      setExerciseFeedback((prev) => ({
        ...prev,
        [id]: {
          ok: res.correct,
          text: res.pista ? `${res.message} — Pista: ${res.pista}` : res.message,
        },
      }));
      if (res.correct && !solvedIds.includes(id)) {
        setSolvedIds((prev) => [...prev, id]);
      }
    } catch (err: unknown) {
      setExerciseFeedback((prev) => ({
        ...prev,
        [id]: {
          ok: false,
          text: err instanceof Error ? err.message : 'Error al validar ejercicio',
        },
      }));
    }
  };

  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div className="card" style={{ width: '100%', maxWidth: 420 }}>
          <h1 className="brand-title" style={{ fontSize: '1.75rem' }}>CHESSMIND AI</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4, marginBottom: 20 }}>
            Plataforma Adaptativa de Enseñanza de Ajedrez · PUCESE
          </p>

          {error && (
            <div style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5', padding: 10, borderRadius: 8, marginBottom: 14 }}>
              {error}
            </div>
          )}
          {statusMsg && (
            <div style={{ background: 'rgba(16,185,129,0.15)', color: '#6ee7b7', padding: 10, borderRadius: 8, marginBottom: 14 }}>
              {statusMsg}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {isRegister && (
              <>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Nombre completo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <select
                  className="form-input"
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'STUDENT' | 'TEACHER' | 'ADMIN')}
                >
                  <option value="STUDENT">Estudiante</option>
                  <option value="TEACHER">Docente</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </>
            )}
            <input
              className="form-input"
              type="email"
              placeholder="Correo institucional"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              className="form-input"
              type="password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary" style={{ marginTop: 4 }}>
              {isRegister ? 'Crear cuenta' : 'Ingresar al sistema'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            style={{ marginTop: 16, background: 'none', border: 'none', color: '#93c5fd', cursor: 'pointer', textDecoration: 'underline' }}
          >
            {isRegister ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate aquí'}
          </button>
        </div>
      </div>
    );
  }

  const filteredLessons =
    nivelFilter === 'TODAS' ? lessons : lessons.filter((l) => l.nivel === nivelFilter);
  const currentLesson =
    filteredLessons.find((l) => l.id === selectedLessonId) || filteredLessons[0] || null;
  const canManage = user.role === 'TEACHER' || user.role === 'ADMIN';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <div className="brand-box">
            <h1 className="brand-title">CHESSMIND AI</h1>
            <span className="brand-subtitle">Academia Adaptativa de Ajedrez</span>
          </div>

          <nav className="nav-list">
            <button
              type="button"
              className={`nav-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              Panel General
            </button>
            <button
              type="button"
              className={`nav-btn ${activeTab === 'lessons' ? 'active' : ''}`}
              onClick={() => setActiveTab('lessons')}
            >
              Lecciones y Tablero ({lessons.length})
            </button>
            <button
              type="button"
              className={`nav-btn ${activeTab === 'exercises' ? 'active' : ''}`}
              onClick={() => setActiveTab('exercises')}
            >
              Ejercicios Tácticos ({exercises.length})
            </button>
            {canManage && (
              <button
                type="button"
                className={`nav-btn ${activeTab === 'manage' ? 'active' : ''}`}
                onClick={() => setActiveTab('manage')}
              >
                + Crear Contenido
              </button>
            )}
          </nav>
        </div>

        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16 }}>
          <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>{user.name}</div>
          <div style={{ fontSize: '0.76rem', color: 'var(--accent-primary)', marginBottom: 12 }}>
            Rol: {user.role}
          </div>
          <button type="button" className="btn-danger" style={{ width: '100%' }} onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2 style={{ margin: 0 }}>
              {activeTab === 'dashboard' && 'Resumen de Rendimiento y Motor Adaptativo'}
              {activeTab === 'lessons' && 'Aula Interactiva de Aperturas y Estrategia'}
              {activeTab === 'exercises' && 'Entrenamiento Táctico en Tablero'}
              {activeTab === 'manage' && 'Gestión Curricular (PostgreSQL)'}
            </h2>
            <small style={{ color: 'var(--text-secondary)' }}>
              Conectado a PostgreSQL · Usuario activo: {user.email}
            </small>
          </div>
          <span className="badge badge-green">Estado: En línea</span>
        </header>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5', padding: 12, borderRadius: 8, marginBottom: 16 }}>
            {error}
          </div>
        )}
        {statusMsg && (
          <div style={{ background: 'rgba(16,185,129,0.15)', color: '#6ee7b7', padding: 12, borderRadius: 8, marginBottom: 16 }}>
            {statusMsg}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <>
            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-label">Lecciones Disponibles</div>
                <div className="kpi-value">{lessons.length}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Ejercicios Tácticos</div>
                <div className="kpi-value">{exercises.length}</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Tácticas Resueltas</div>
                <div className="kpi-value" style={{ color: 'var(--accent-primary)' }}>
                  {solvedIds.length}
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-label">Nivel Recomendado</div>
                <div className="kpi-value" style={{ fontSize: '1.3rem', color: '#93c5fd' }}>
                  {solvedIds.length >= 3 ? 'INTERMEDIO' : 'PRINCIPIANTE'}
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>Ruta de Aprendizaje Sugerida</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                El motor adaptativo evalúa tus resultados en ejercicios tácticos y ajusta el repertorio recomendado.
                Selecciona <strong>Lecciones y Tablero</strong> en el menú lateral para reproducir las variantes paso a paso.
              </p>
              <button type="button" className="btn-primary" onClick={() => setActiveTab('lessons')}>
                Ir al tablero de estudio
              </button>
            </div>
          </>
        )}

        {activeTab === 'lessons' && (
          <>
            <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
              {['TODAS', 'PRINCIPIANTE', 'INTERMEDIO', 'AVANZADO'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={nivelFilter === lvl ? 'btn-primary' : 'btn-secondary'}
                  onClick={() => setNivelFilter(lvl)}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="split-layout">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {filteredLessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    onClick={() => setSelectedLessonId(lesson.id)}
                    className={`lesson-item ${currentLesson?.id === lesson.id ? 'selected' : ''}`}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong>{lesson.titulo}</strong>
                      <span className="badge">{lesson.nivel}</span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {lesson.categoria} · {lesson.jugadas.length} jugadas
                    </div>
                  </div>
                ))}
              </div>

              {currentLesson ? (
                <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
                  <ChessBoard fen={currentLesson.fen} moves={currentLesson.jugadas} />

                  <div>
                    <span className="badge badge-green" style={{ marginBottom: 10 }}>
                      {currentLesson.nivel} · {currentLesson.categoria}
                    </span>
                    <h3 style={{ margin: '6px 0 12px', fontSize: '1.4rem' }}>{currentLesson.titulo}</h3>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                      {currentLesson.contenido}
                    </p>
                    <div style={{ marginTop: 18, padding: 12, borderRadius: 8, background: 'var(--bg-sidebar)', fontSize: '0.85rem' }}>
                      <strong>Instrucción:</strong> Usa los botones <em>Siguiente &gt;</em> o haz clic sobre cada jugada debajo del tablero para visualizar el desarrollo de las piezas.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="card">No hay lecciones registradas para este filtro.</div>
              )}
            </div>
          </>
        )}

        {activeTab === 'exercises' && (
          <div style={{ display: 'grid', gap: 20 }}>
            {exercises.length === 0 ? (
              <div className="card">
                <h3 style={{ marginTop: 0 }}>Sin ejercicios tácticos registrados</h3>
                <p style={{ color: 'var(--text-secondary)' }}>
                  Aún no hay problemas tácticos cargados en PostgreSQL. En el siguiente paso añadiremos el formulario y ejemplos iniciales.
                </p>
              </div>
            ) : (
              exercises.map((ex) => (
                <div key={ex.id} className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
                  <ChessBoard
                    fen={ex.fen}
                    interactive
                    onMove={(uci) => {
                      setMoveInputs((prev) => ({ ...prev, [ex.id]: uci }));
                      handleVerifyExercise(ex.id, [uci]);
                    }}
                  />
                  <div>
                    <span className="badge">{ex.nivel}</span>
                    <h3 style={{ margin: '8px 0' }}>{ex.titulo}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      Haz clic en una pieza del tablero y luego en su casilla de destino para resolver la táctica.
                    </p>
                    <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                      <input
                        className="form-input"
                        type="text"
                        placeholder="O escribe jugada UCI (ej. e2e4)"
                        value={moveInputs[ex.id] || ''}
                        onChange={(e) => setMoveInputs({ ...moveInputs, [ex.id]: e.target.value })}
                      />
                      <button type="button" className="btn-primary" onClick={() => handleVerifyExercise(ex.id)}>
                        Verificar
                      </button>
                    </div>
                    {exerciseFeedback[ex.id] && (
                      <div
                        style={{
                          marginTop: 12,
                          padding: 10,
                          borderRadius: 8,
                          background: exerciseFeedback[ex.id].ok ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                          color: exerciseFeedback[ex.id].ok ? '#6ee7b7' : '#fca5a5',
                          fontWeight: 600,
                        }}
                      >
                        {exerciseFeedback[ex.id].text}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'manage' && canManage && (
          <div className="card" style={{ maxWidth: 640 }}>
            <h3 style={{ marginTop: 0 }}>Registrar Nueva Lección en PostgreSQL</h3>
            <form onSubmit={handleCreateLesson} style={{ display: 'grid', gap: 14 }}>
              <input
                className="form-input"
                type="text"
                placeholder="Título de la lección (ej. Defensa Siciliana)"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                required
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <select
                  className="form-input"
                  value={nivel}
                  onChange={(e) => setNivel(e.target.value as 'PRINCIPIANTE' | 'INTERMEDIO' | 'AVANZADO')}
                >
                  <option value="PRINCIPIANTE">PRINCIPIANTE</option>
                  <option value="INTERMEDIO">INTERMEDIO</option>
                  <option value="AVANZADO">AVANZADO</option>
                </select>
                <input
                  className="form-input"
                  type="text"
                  placeholder="Categoría (APERTURA, TACTICA, FINAL)"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                />
              </div>
              <textarea
                className="form-input"
                placeholder="Explicación estratégica y objetivos de la lección..."
                value={contenido}
                onChange={(e) => setContenido(e.target.value)}
                required
                rows={4}
              />
              <input
                className="form-input"
                type="text"
                placeholder="Jugadas separadas por coma (ej. e4, c5, Cf3, d6, d4)"
                value={jugadasText}
                onChange={(e) => setJugadasText(e.target.value)}
              />
              <button type="submit" className="btn-primary">
                Guardar lección en base de datos
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;