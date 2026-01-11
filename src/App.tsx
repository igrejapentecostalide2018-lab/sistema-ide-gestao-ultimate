import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  LogOut,
  Church,
  ExternalLink,
  ShieldCheck,
  Lock,
  RefreshCw,
  FileText,
  Moon,
  Sun,
  Shield,
  CalendarCheck, // [PNR-IF] Icone novo
} from 'lucide-react';

import MemberForm from './components/MemberForm';
import Dashboard from './components/Dashboard';
import MembersTable from './components/MembersTable';
import UserManagement from './components/UserManagement';
import Toast from './components/Toast';
import MembershipCard from './components/MembershipCard';
import { Button, Card, Input } from './components/UiElements';
import Relatorios from './pages/Relatorios';
import Frequencia from './pages/Frequencia'; // [PNR-IF] Importação da Página

import {
  type Member,
  type SystemUser,
  type AttendanceData,
  API_URL_CURRENT,
  API_URL_HISTORICAL,
} from './types';

export default function App() {
  // --- ESTADOS DO SISTEMA ---
  const [members, setMembers] = useState<Member[]>([]);

  // Estados segregados para manter a integridade das duas fontes
  const [attendanceQualitative, setAttendanceQualitative] = useState<
    AttendanceData[]
  >([]); // Fonte 1 (Gestão - V45.1)
  const [attendanceQuantitative, setAttendanceQuantitative] = useState<
    AttendanceData[]
  >([]); // Fonte 2 (Estatística - V8.5)
  const [attendance, setAttendance] = useState<AttendanceData[]>([]); // Estado unificado para o Dashboard simples

  const [sysUsers, setSysUsers] = useState<SystemUser[]>([]);
  const [currentUser, setCurrentUser] = useState<SystemUser | null>(null);

  // --- ESTADOS DE INTERFACE ---
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [toast, setToast] = useState<{
    msg: string;
    type: 'success' | 'error';
  } | null>(null);

  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [cardMember, setCardMember] = useState<Member | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [darkMode]);

  const showToast = (msg: string, type: 'success' | 'error') =>
    setToast({ msg, type });

  // --- FUNÇÃO DE NORMALIZAÇÃO (BLINDAGEM CONTRA ERROS DE DADOS) ---
  const normalizeQuantitativeData = (data: any[]): AttendanceData[] => {
    if (!Array.isArray(data)) return [];

    return data
      .filter((item) => item !== null && item !== undefined)
      .map((item) => {
        const getVal = (keys: string[]) => {
          for (const k of keys) {
            if (item[k] !== undefined && item[k] !== '') return Number(item[k]);
            const lowerKey = Object.keys(item).find(
              (ik) => ik.toLowerCase() === k.toLowerCase()
            );
            if (
              lowerKey &&
              item[lowerKey] !== undefined &&
              item[lowerKey] !== ''
            )
              return Number(item[lowerKey]);
          }
          return 0;
        };

        const getStr = (keys: string[]) => {
          for (const k of keys) {
            if (item[k]) return String(item[k]);
          }
          return '';
        };

        return {
          data: getStr(['Data', 'data']) || '',
          departamento: 'Geral Executivo',
          quantidade: getVal(['Total', 'quantidade', 'total']),
          adultos: getVal(['Adultos', 'adultos']),
          criancas: getVal([
            'Crianças (0-12 anos)',
            'Crianças',
            'criancas',
            '0-12',
          ]),
          adolescentes: getVal([
            'Adolescentes (13-17 anos)',
            'Adolescentes',
            'adolescentes',
            '13-17',
          ]),
          visitantes: getVal(['Visitantes', 'visitantes']),
          obreiros: getVal(['Obreiros', 'obreiros']),
          pregador: getStr(['Pregador(a)', 'Pregador', 'pregador']),
          tipo: getStr(['Tipo de Relatório', 'Tipo', 'tipo']) || 'Culto',
        };
      });
  };

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const fetchAdminData = async () => {
        try {
          const [resMembers, resUsers] = await Promise.all([
            fetch(`${API_URL_CURRENT}?action=getMembers`),
            fetch(`${API_URL_CURRENT}?action=getUsers`),
          ]);

          const dataMembers = await resMembers.json();
          const dataUsers = await resUsers.json();

          setMembers(Array.isArray(dataMembers) ? dataMembers : []);

          if (Array.isArray(dataUsers)) {
            setSysUsers(
              dataUsers.map((u: any) => ({
                ...u,
                username: String(u.username),
                password: String(u.password),
              }))
            );
          }
        } catch (e) {
          console.warn('Erro ao carregar dados admin', e);
        }
      };

      const fetchAttendanceData = async () => {
        try {
          const results = await Promise.allSettled([
            fetch(`${API_URL_CURRENT}?action=getAttendance`),
            fetch(`${API_URL_HISTORICAL}?action=getAttendance`),
          ]);

          let dataQuali = [];
          let dataQuantiRaw: any = [];

          if (results[0].status === 'fulfilled') {
            dataQuali = await results[0].value.json();
          }

          if (results[1].status === 'fulfilled') {
            dataQuantiRaw = await results[1].value.json();
          }

          let dataQuantiList = [];
          if (dataQuantiRaw && dataQuantiRaw.attendanceRaw) {
            dataQuantiList = dataQuantiRaw.attendanceRaw;
          } else if (Array.isArray(dataQuantiRaw)) {
            dataQuantiList = dataQuantiRaw;
          }

          const formattedQuantitative =
            normalizeQuantitativeData(dataQuantiList);
          setAttendanceQuantitative(formattedQuantitative);

          const formattedQualitative = Array.isArray(dataQuali)
            ? dataQuali.map((item: any) => ({
                data: item.data,
                departamento: item.departamento,
                quantidade: Number(item.quantidade) || 0,
                tipo: 'departamento',
              }))
            : [];
          setAttendanceQualitative(formattedQualitative);
          setAttendance(formattedQualitative);
        } catch (e) {
          console.error('Erro no processamento de frequência', e);
        }
      };

      await Promise.all([fetchAdminData(), fetchAttendanceData()]);
    } catch (error) {
      showToast('Conexão instável. Alguns dados podem não carregar.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) fetchAllData();
  }, [currentUser, fetchAllData]);

  const handleSaveMember = async (data: any) => {
    const isEdit = !!data.id;
    const action = isEdit ? 'updateMember' : 'saveMember';
    if (isEdit) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === data.id ? { ...data, id: data.nomeCompleto } : m
        )
      );
      setEditingMember(null);
      navigate('/membros');
    } else {
      const newMember = { ...data, id: data.nomeCompleto };
      setMembers((prev) => [...prev, newMember]);
    }
    try {
      await fetch(API_URL_CURRENT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({ action: 'saveMember', data }),
      });
      showToast('Salvo com sucesso!', 'success');
      setTimeout(fetchAllData, 2000);
    } catch (e) {
      showToast('Erro ao salvar.', 'error');
    }
  };

  const deleteMember = async (id: string) => {
    if (!window.confirm('Confirmar exclusão?')) return;
    setMembers((prev) => prev.filter((m) => m.id !== id));
    try {
      await fetch(API_URL_CURRENT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({ action: 'deleteMember', id }),
      });
      showToast('Excluído.', 'success');
      setTimeout(fetchAllData, 2000);
    } catch (e) {
      showToast('Erro ao excluir.', 'error');
    }
  };

  const addUser = async (user: SystemUser) => {
    setSysUsers((prev) => [...prev, user]);
    try {
      await fetch(API_URL_CURRENT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({ action: 'saveUser', data: user }),
      });
      setTimeout(fetchAllData, 2000);
    } catch (e) {
      showToast('Erro ao salvar líder.', 'error');
    }
  };

  const deleteUser = async (username: string) => {
    if (!window.confirm('Remover acesso?')) return;
    setSysUsers((prev) => prev.filter((u) => u.username !== username));
    try {
      await fetch(API_URL_CURRENT, {
        method: 'POST',
        mode: 'no-cors',
        body: JSON.stringify({ action: 'deleteUser', username }),
      });
      setTimeout(fetchAllData, 2000);
    } catch (e) {
      showToast('Erro ao remover.', 'error');
    }
  };

  const handleLogin = () => {
    if (loginUser.toLowerCase() === 'admin' && loginPass === '27042024') {
      setCurrentUser({
        nome: 'Admin Master',
        username: 'admin',
        role: 'admin',
        allowedDeptos: ['TODOS'],
      });
      return;
    }
    const found = sysUsers.find(
      (u) =>
        String(u.username).toLowerCase().trim() ===
          String(loginUser).toLowerCase().trim() &&
        String(u.password).trim() === loginPass
    );
    if (found) setCurrentUser(found);
    else showToast('Acesso negado.', 'error');
  };

  const visibleMembers =
    currentUser?.role === 'admin'
      ? members
      : members.filter((m) =>
          m.departamentos.some((d) => currentUser?.allowedDeptos.includes(d))
        );

  const visibleAttendance =
    currentUser?.role === 'admin'
      ? attendance
      : attendance.filter((a) =>
          currentUser?.allowedDeptos.includes(a.departamento)
        );

  if (!currentUser && window.location.pathname !== '/auto-cadastro') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-green-700 flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 text-center shadow-2xl bg-white/95 border-none">
          <div className="mb-6 flex justify-center">
            <div className="bg-blue-600 p-5 rounded-full text-white">
              <Lock className="w-8 h-8" />
            </div>
          </div>
          <h1 className="text-3xl font-black text-gray-800">SISTEMA IDE</h1>
          <div className="space-y-4 mt-8 text-left">
            <Input
              placeholder="Usuário"
              value={loginUser}
              onChange={(e: any) => setLoginUser(e.target.value)}
              className="py-3"
            />
            <Input
              type="password"
              placeholder="Senha"
              value={loginPass}
              onChange={(e: any) => setLoginPass(e.target.value)}
              className="py-3"
            />
            <Button
              onClick={handleLogin}
              className="w-full py-4 bg-blue-700 hover:bg-black transition-all"
              disabled={loading}
            >
              ACESSAR SISTEMA
            </Button>
            <div className="text-xs font-bold text-center text-gray-400 uppercase tracking-widest mt-4">
              {loading ? (
                <>
                  <RefreshCw size={12} className="inline animate-spin" />{' '}
                  Conectando Bases...
                </>
              ) : (
                `Base: ${sysUsers.length} Usuários`
              )}
            </div>
          </div>
          <div className="mt-6 pt-6 border-t">
            <Link
              to="/auto-cadastro"
              className="text-sm text-blue-600 font-bold flex justify-center gap-2"
            >
              <ExternalLink size={14} /> Ficha de Auto-Cadastro
            </Link>
          </div>
        </Card>
        {toast && (
          <Toast
            message={toast.msg}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-50 dark:bg-gray-900 transition-colors">
      <aside className="w-full md:w-64 bg-white dark:bg-gray-800 border-r dark:border-gray-700 flex flex-col h-auto md:h-screen sticky top-0 z-20">
        <div className="p-6 border-b dark:border-gray-700 bg-gradient-to-r from-blue-900 to-blue-800 text-white">
          <h1 className="font-black text-xl flex items-center gap-2">
            <Church size={18} /> IGREJA IDE
          </h1>
          <div className="mt-4 flex items-center gap-3 bg-black/20 p-2 rounded-lg">
            <ShieldCheck size={14} className="text-yellow-400" />
            <div>
              <p className="text-xs font-bold">{currentUser?.nome}</p>
              <p className="text-[9px] uppercase font-bold opacity-70">
                {currentUser?.role === 'admin' ? 'Administrador' : 'Líder'}
              </p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link to="/">
            <Button variant="ghost" className="w-full justify-start">
              <LayoutDashboard size={18} /> Dashboard
            </Button>
          </Link>
          <Link to="/membros">
            <Button variant="ghost" className="w-full justify-start">
              <Users size={18} /> Membros
            </Button>
          </Link>

          {/* [PNR-IF] NOVO BOTÃO DE FREQUÊNCIA NO MENU LATERAL */}
          <Link to="/frequencia">
            <Button
              variant="ghost"
              className="w-full justify-start text-blue-600 font-bold"
            >
              <CalendarCheck size={18} /> Frequência
            </Button>
          </Link>

          <Link to="/relatorios">
            <Button variant="ghost" className="w-full justify-start">
              <FileText size={18} /> Relatórios
            </Button>
          </Link>
          <Link to="/novo">
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() => setEditingMember(null)}
            >
              <UserPlus size={18} /> Cadastro
            </Button>
          </Link>
          {currentUser?.role === 'admin' && (
            <Link to="/lideranca">
              <Button variant="ghost" className="w-full justify-start">
                <Shield size={18} /> Liderança
              </Button>
            </Link>
          )}
        </nav>
        <div className="p-4 border-t space-y-3">
          <Button
            onClick={() => setDarkMode(!darkMode)}
            variant="outline"
            className="w-full text-xs font-bold"
          >
            {darkMode ? <Sun size={14} /> : <Moon size={14} />}{' '}
            {darkMode ? 'Claro' : 'Escuro'}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setCurrentUser(null)}
            className="w-full bg-red-50 text-red-600 border-none"
          >
            <LogOut size={16} /> Sair
          </Button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 overflow-auto h-screen">
        <Routes>
          <Route
            path="/"
            element={
              <Dashboard
                members={visibleMembers}
                attendance={visibleAttendance}
                userRole={currentUser.role}
              />
            }
          />

          <Route
            path="/relatorios"
            element={
              <Relatorios
                members={visibleMembers}
                attendanceQualitative={attendanceQualitative}
                attendanceQuantitative={attendanceQuantitative}
                userRole={currentUser.role}
                allowedDeptos={currentUser.allowedDeptos}
              />
            }
          />

          {/* [PNR-IF] NOVA ROTA ADICIONADA AQUI */}
          <Route
            path="/frequencia"
            element={<Frequencia user={currentUser} />}
          />

          <Route
            path="/novo"
            element={
              <MemberForm
                onSubmit={handleSaveMember}
                initialData={editingMember}
                currentUser={currentUser}
                onCancel={() => {
                  setEditingMember(null);
                  navigate('/membros');
                }}
              />
            }
          />

          <Route
            path="/membros"
            element={
              <MembersTable
                members={visibleMembers}
                onDelete={deleteMember}
                onEdit={(m) => {
                  setEditingMember(m);
                  navigate('/novo');
                }}
                onCard={(m) => setCardMember(m)}
              />
            }
          />
          {currentUser?.role === 'admin' && (
            <Route
              path="/lideranca"
              element={
                <UserManagement
                  users={sysUsers}
                  onAddUser={addUser}
                  onDeleteUser={deleteUser}
                />
              }
            />
          )}
          <Route
            path="/auto-cadastro"
            element={
              <div className="flex justify-center p-4">
                <Card className="max-w-md w-full p-8 text-center border-t-4 border-blue-600 shadow-xl">
                  <Church className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                  <h1 className="text-2xl font-black text-blue-800 uppercase">
                    Ficha Digital
                  </h1>
                  <MemberForm onSubmit={handleSaveMember} isPublic={true} />
                </Card>
              </div>
            }
          />
        </Routes>
      </main>

      {toast && (
        <Toast
          message={toast.msg}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      {cardMember && (
        <MembershipCard
          member={cardMember}
          onClose={() => setCardMember(null)}
        />
      )}
    </div>
  );
}
