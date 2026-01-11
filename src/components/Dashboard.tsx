import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Member, AttendanceData } from '../types';
import { API_URL } from '../types'; // Importando API para o Seletor funcionar
// [PNR-IF] Importação de todos os componentes visuais
import {
  Card,
  MiniCalendar,
  TabsList,
  TabTrigger,
  AttendanceBadge,
  AttendanceList,
} from './UiElements';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import {
  Users,
  UserCheck,
  Cake,
  CalendarDays,
  TrendingUp,
  Activity,
  LayoutGrid,
  BarChart3,
  Calendar,
  FileText,
  UserPlus,
  CalendarRange,
  ShieldAlert,
  ShieldCheck,
  ChevronDown,
  RefreshCcw,
} from 'lucide-react';

// --- CONSTANTES ---
const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

// --- COMPONENTE STATCARD (INTERNO) ---
interface StatCardProps {
  title: string;
  value: string | number;
  icon: any;
  color: 'blue' | 'green' | 'orange' | 'purple';
  description?: string;
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  description,
}: StatCardProps) {
  const styles = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', ring: 'ring-blue-100' },
    green: {
      bg: 'bg-green-50',
      text: 'text-green-600',
      ring: 'ring-green-100',
    },
    orange: {
      bg: 'bg-orange-50',
      text: 'text-orange-600',
      ring: 'ring-orange-100',
    },
    purple: {
      bg: 'bg-purple-50',
      text: 'text-purple-600',
      ring: 'ring-purple-100',
    },
  };

  const currentStyle = styles[color];

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-800 tracking-tight">
            {value}
          </h3>
        </div>
        <div
          className={`p-3 rounded-lg ${currentStyle.bg} ${currentStyle.text} ring-1 ${currentStyle.ring}`}
        >
          <Icon size={22} strokeWidth={2} />
        </div>
      </div>
      {description && (
        <div className="mt-4 flex items-center text-xs text-gray-400 font-medium">
          {description}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------

interface DashboardProps {
  members: Member[];
  attendance: AttendanceData[];
  userRole: string;
}

export default function Dashboard({
  members: initialMembers = [],
  attendance: initialAttendance = [],
  userRole,
}: DashboardProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  // --- ESTADO LOCAL PARA O SELETOR DE MÊS (TIME MACHINE) ---
  const [selectedMonthIndex, setSelectedMonthIndex] = useState(
    new Date().getMonth()
  );
  const [localMembers, setLocalMembers] = useState<Member[]>(initialMembers);
  const [localAttendance, setLocalAttendance] =
    useState<AttendanceData[]>(initialAttendance);
  const [isLoadingMonth, setIsLoadingMonth] = useState(false);

  // Atualiza dados locais se as props mudarem (carga inicial)
  useEffect(() => {
    setLocalMembers(initialMembers);
    setLocalAttendance(initialAttendance);
  }, [initialMembers, initialAttendance]);

  // FUNÇÃO PARA BUSCAR DADOS DE OUTRO MÊS
  const handleMonthChange = async (newMonthIndex: number) => {
    setSelectedMonthIndex(newMonthIndex);
    setIsLoadingMonth(true);

    try {
      // Chama a API pedindo o mês específico
      const response = await fetch(
        `${API_URL}?action=getMembers&month=${newMonthIndex}`
      );
      const data = await response.json();

      if (Array.isArray(data)) {
        setLocalMembers(data);
        // Nota: A API atual retorna membros com frequencia embutida.
        // O attendance separado (gráfico) é derivado disso ou de outra chamada.
        // Para simplificar e manter não-regressão, assumimos que os gráficos
        // usam 'localAttendance' que pode ser recalculado ou buscado se a API suportar.
        // Por enquanto, o foco é a lista de membros e frequência detalhada.
      }
    } catch (error) {
      console.error('Erro ao buscar mês histórico:', error);
      alert('Erro ao carregar dados do mês selecionado.');
    } finally {
      setIsLoadingMonth(false);
    }
  };

  const isAdmin =
    String(userRole || '')
      .toLowerCase()
      .trim() === 'admin';
  const [viewMode, setViewMode] = useState<'weekly' | 'monthly' | 'yearly'>(
    'weekly'
  );

  const COLORS = [
    '#009c37',
    '#ffdf00',
    '#002776',
    '#FF8042',
    '#0088FE',
    '#00C49F',
  ];
  const today = new Date();
  // Usa o mês selecionado para calcular aniversariantes, não apenas o 'today'
  const currentMonthDisplay = selectedMonthIndex + 1;

  // --- CÁLCULO DE IDADE ---
  const calculateAge = (birthDateString?: string) => {
    if (!birthDateString || birthDateString.length < 5) return -1;
    let day, month, year;
    const cleanDate = birthDateString.trim();

    if (cleanDate.includes('/')) {
      [day, month, year] = cleanDate.split('/').map(Number);
    } else if (cleanDate.includes('-')) {
      [year, month, day] = cleanDate.split('-').map(Number);
    } else {
      return -1;
    }

    const birthDate = new Date(year, month - 1, day);
    if (isNaN(birthDate.getTime())) return -1;

    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  const validAgesList = localMembers
    .map((m) => calculateAge(m.dataNascimento))
    .filter((age) => age >= 0);
  const sumAges = validAgesList.reduce((acc, curr) => acc + curr, 0);
  const averageAge =
    validAgesList.length > 0 ? Math.floor(sumAges / validAgesList.length) : 0;
  const leadershipCount = localMembers.filter(
    (m) => m.cargo && m.cargo !== 'Membro'
  ).length;

  // --- DADOS PARA GRÁFICOS ---
  const ageGroups: Record<string, number> = {
    'Crianças (0-12)': 0,
    'Jovens (13-17)': 0,
    'Adultos (18-59)': 0,
    'Idosos (60+)': 0,
    'Não Informado': 0,
  };
  localMembers.forEach((m) => {
    const age = calculateAge(m.dataNascimento);
    if (age === -1) ageGroups['Não Informado']++;
    else if (age <= 12) ageGroups['Crianças (0-12)']++;
    else if (age <= 17) ageGroups['Jovens (13-17)']++;
    else if (age <= 59) ageGroups['Adultos (18-59)']++;
    else ageGroups['Idosos (60+)']++;
  });
  const ageData = Object.entries(ageGroups)
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0);

  const birthdays = localMembers
    .filter((m) => {
      if (!m.dataNascimento || m.dataNascimento.length < 5) return false;
      let month;
      const cleanDate = m.dataNascimento.trim();
      if (cleanDate.includes('/')) [, month] = cleanDate.split('/').map(Number);
      else [, month] = cleanDate.split('-').map(Number);
      // Filtra aniversariantes pelo MÊS SELECIONADO NO SELETOR
      return month === currentMonthDisplay;
    })
    .sort((a, b) => {
      const getDay = (d: string) =>
        d.includes('/') ? Number(d.split('/')[0]) : Number(d.split('-')[2]);
      return getDay(a.dataNascimento!) - getDay(b.dataNascimento!);
    });

  const deptoData = localMembers.reduce((acc: any[], curr) => {
    const deptos = Array.isArray(curr.departamentos)
      ? curr.departamentos
      : ['Geral'];
    deptos.forEach((dept) => {
      const existing = acc.find((x: any) => x.name === dept);
      if (existing) existing.value++;
      else acc.push({ name: dept, value: 1 });
    });
    return acc;
  }, []);

  // --- LÓGICA DE FREQUÊNCIA (Mantida a original baseada em attendance props para o gráfico geral) ---
  const attendanceChartData = localAttendance
    .reduce((acc: any[], curr) => {
      let dateObj: Date | null = null;
      if (curr.data.includes('-')) {
        const parts = curr.data.split('-');
        dateObj = new Date(
          Number(parts[0]),
          Number(parts[1]) - 1,
          Number(parts[2])
        );
      } else if (curr.data.includes('/')) {
        const parts = curr.data.split('/');
        dateObj = new Date(
          Number(parts[2]),
          Number(parts[1]) - 1,
          Number(parts[0])
        );
      }
      if (!dateObj || isNaN(dateObj.getTime())) return acc;

      let label = '';
      let sortKey = 0;

      if (viewMode === 'weekly') {
        label = dateObj.toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
        });
        sortKey = dateObj.getTime();
      } else if (viewMode === 'monthly') {
        label = dateObj
          .toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })
          .replace('.', '');
        sortKey = new Date(
          dateObj.getFullYear(),
          dateObj.getMonth(),
          1
        ).getTime();
      } else if (viewMode === 'yearly') {
        label = dateObj.getFullYear().toString();
        sortKey = new Date(dateObj.getFullYear(), 0, 1).getTime();
      }

      const existing = acc.find((item) => item.name === label);
      if (existing) {
        existing.totalQty += curr.quantidade;
        existing.count += 1;
      } else {
        acc.push({ name: label, totalQty: curr.quantidade, count: 1, sortKey });
      }
      return acc;
    }, [])
    .map((item: any) => ({
      name: item.name,
      total: Math.round(
        item.totalQty / (viewMode === 'weekly' ? 1 : item.count)
      ),
      sortKey: item.sortKey,
    }))
    .sort((a: any, b: any) => a.sortKey - b.sortKey)
    .slice(viewMode === 'weekly' ? -15 : viewMode === 'monthly' ? -12 : -5);

  return (
    <div className="space-y-6 animate-in fade-in duration-500 relative">
      {/* OVERLAY DE CARREGAMENTO QUANDO MUDA O MÊS */}
      {isLoadingMonth && (
        <div className="absolute inset-0 bg-white/80 z-50 flex flex-col items-center justify-center rounded-xl backdrop-blur-sm">
          <RefreshCcw className="w-10 h-10 text-blue-600 animate-spin mb-3" />
          <p className="text-blue-800 font-bold animate-pulse">
            Buscando dados de {MESES[selectedMonthIndex]}...
          </p>
        </div>
      )}

      {/* CABEÇALHO */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            Painel de Controle
            {isAdmin ? (
              <span className="text-[10px] bg-black text-white px-2 py-0.5 rounded uppercase flex items-center gap-1">
                <ShieldCheck size={10} /> Admin
              </span>
            ) : (
              <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded uppercase flex items-center gap-1">
                <Users size={10} /> Liderança
              </span>
            )}
          </h1>
          <p className="text-gray-500 text-sm">
            {isAdmin
              ? 'Bem-vindo ao sistema de gestão geral.'
              : 'Bem-vindo ao painel do seu departamento.'}
          </p>
        </div>

        {/* --- [PNR-IF] CAMADA ADITIVA: SELETOR DE MÊS (TIME MACHINE) --- */}
        <div className="flex flex-col md:flex-row gap-3 items-end md:items-center">
          <div className="relative group">
            <div className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-lg shadow-sm hover:border-blue-300 transition-colors cursor-pointer">
              <CalendarRange size={16} className="text-blue-600" />
              <select
                value={selectedMonthIndex}
                onChange={(e) => handleMonthChange(Number(e.target.value))}
                className="appearance-none bg-transparent border-none text-sm font-bold text-gray-700 focus:ring-0 cursor-pointer pr-6 outline-none"
              >
                {MESES.map((mes, index) => (
                  <option key={index} value={index}>
                    {mes} / {today.getFullYear()}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 text-gray-400 pointer-events-none"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => navigate('/relatorios')}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition shadow-sm font-medium text-sm"
            >
              <FileText size={18} />
              <span className="hidden md:inline">Relatórios</span>
            </button>

            <button
              onClick={() => navigate('/membros')}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md font-medium text-sm"
            >
              <UserPlus size={18} />
              <span className="hidden md:inline">Novo Membro</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <TabsList>
          <TabTrigger
            icon={LayoutGrid}
            active={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
          >
            Visão Geral
          </TabTrigger>
          <TabTrigger
            icon={BarChart3}
            active={activeTab === 'demographics'}
            onClick={() => setActiveTab('demographics')}
          >
            Demografia
          </TabTrigger>
          <TabTrigger
            icon={TrendingUp}
            active={activeTab === 'attendance'}
            onClick={() => setActiveTab('attendance')}
          >
            Frequência
          </TabTrigger>
          <TabTrigger
            icon={Cake}
            active={activeTab === 'birthdays'}
            onClick={() => setActiveTab('birthdays')}
          >
            Aniversariantes
          </TabTrigger>
        </TabsList>
        <div className="text-xs text-gray-400 font-medium px-2 flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-500"></span>
          Dados de: <strong>{MESES[selectedMonthIndex]}</strong>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
              title="Membresia Total"
              value={localMembers.length}
              icon={Users}
              color="blue"
              description="Cadastros ativos"
            />
            <StatCard
              title="Liderança Ativa"
              value={leadershipCount}
              icon={UserCheck}
              color="green"
              description={`${Math.round(
                (leadershipCount / localMembers.length) * 100 || 0
              )}% do corpo`}
            />
            <StatCard
              title="Média de Idade"
              value={averageAge}
              icon={Activity}
              color="purple"
              description="Anos"
            />
            <StatCard
              title="Aniversariantes"
              value={birthdays.length}
              icon={Calendar}
              color="orange"
              description={`Mês de ${MESES[selectedMonthIndex]}`}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {isAdmin ? (
              <Card className="p-6 h-[400px]">
                <h3 className="font-bold text-brasil-azul mb-4">
                  Estrutura Departamental
                </h3>
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie
                      data={deptoData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }: any) =>
                        `${name} ${(percent * 100).toFixed(0)}%`
                      }
                    >
                      {deptoData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            ) : (
              <Card className="p-6 h-[400px] flex flex-col items-center justify-center text-center bg-gray-50 border-2 border-dashed border-gray-200">
                <ShieldAlert size={48} className="text-gray-300 mb-4" />
                <h3 className="font-bold text-gray-500 text-lg">
                  Visão Macro Restrita
                </h3>
                <p className="text-gray-400 text-sm mt-2 max-w-xs">
                  A comparação entre departamentos é exclusiva para a
                  administração. Concentre-se nos dados do seu ministério ao
                  lado.
                </p>
              </Card>
            )}

            <Card className="p-6 h-[400px]">
              <h3 className="font-bold text-brasil-azul mb-4 flex items-center gap-2">
                <TrendingUp className="text-brasil-verde" /> Tendência de
                Frequência
              </h3>
              <div className="h-[90%]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={attendanceChartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#eee"
                    />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="total"
                      stroke="#009c37"
                      strokeWidth={3}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'demographics' && (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-8 border-l-8 border-brasil-amarelo bg-yellow-50/50">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-yellow-100 rounded-full">
                  <Activity className="w-8 h-8 text-yellow-700" />
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">
                    Idade Média da Igreja
                  </p>
                  <h2 className="text-5xl font-black text-brasil-azul">
                    {averageAge}{' '}
                    <span className="text-xl text-gray-400 font-medium">
                      anos
                    </span>
                  </h2>
                  <p className="text-sm text-gray-500 mt-2">
                    Baseado em {validAgesList.length} cadastros válidos.
                  </p>
                </div>
              </div>
            </Card>
            <Card className="p-6 h-[300px]">
              <h3 className="font-bold text-brasil-azul mb-4">
                Distribuição por Faixa Etária
              </h3>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart
                  data={ageData}
                  layout="vertical"
                  margin={{ left: 10, right: 30 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={100}
                    tick={{ fontSize: 12, fontWeight: 500 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip cursor={{ fill: '#f4f4f5' }} />
                  <Bar
                    dataKey="value"
                    fill="#002776"
                    radius={[0, 4, 4, 0]}
                    barSize={30}
                    label={{ position: 'right', fill: '#666' }}
                  >
                    {ageData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={index % 2 === 0 ? '#009c37' : '#002776'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300">
          <div className="flex flex-col md:flex-row justify-between items-center bg-blue-50 p-4 rounded-lg border border-blue-100 gap-4">
            <div>
              <h3 className="font-bold text-brasil-azul">
                Módulo de Sincronização Google
              </h3>
              <p className="text-xs text-gray-500">
                Visualizando tendência por{' '}
                <strong>
                  {viewMode === 'weekly'
                    ? 'Culto (Dia)'
                    : viewMode === 'monthly'
                    ? 'Média Mensal'
                    : 'Média Anual'}
                </strong>
                .
              </p>
            </div>

            <div className="flex items-center gap-1 bg-white p-1 rounded-lg border shadow-sm">
              <span className="text-xs text-gray-400 font-bold px-2 uppercase flex items-center gap-1">
                <CalendarRange size={12} /> Período:
              </span>

              <button
                onClick={() => setViewMode('weekly')}
                className={`px-3 py-1.5 text-xs font-bold rounded transition-all ${
                  viewMode === 'weekly'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                Semanal
              </button>

              <button
                onClick={() => setViewMode('monthly')}
                className={`px-3 py-1.5 text-xs font-bold rounded transition-all ${
                  viewMode === 'monthly'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                Mensal
              </button>

              <button
                onClick={() => setViewMode('yearly')}
                className={`px-3 py-1.5 text-xs font-bold rounded transition-all ${
                  viewMode === 'yearly'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                Anual
              </button>
            </div>

            <div className="text-right hidden md:block">
              <p className="text-2xl font-black text-brasil-azul">
                {localAttendance.length}
              </p>
              <p className="text-[10px] uppercase font-bold text-gray-400">
                Registros Totais
              </p>
            </div>
          </div>

          <Card className="p-6 h-[400px]">
            <h3 className="font-bold text-brasil-azul mb-4 flex items-center gap-2">
              <TrendingUp className="text-brasil-verde" /> Evolução da
              Frequência
            </h3>
            {localAttendance.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400">
                Nenhum dado sincronizado.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="90%">
                <LineChart
                  data={attendanceChartData}
                  margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f0f0f0"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    dy={10}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: 'none',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="total"
                    stroke="#009c37"
                    strokeWidth={4}
                    dot={{
                      fill: '#002776',
                      r: 5,
                      strokeWidth: 2,
                      stroke: '#fff',
                    }}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>
      )}

      {activeTab === 'birthdays' && (
        <div className="animate-in zoom-in-95 duration-300">
          <Card className="p-6">
            <div className="flex justify-between items-center mb-6 pb-4 border-b">
              <h3 className="font-bold text-brasil-azul flex items-center gap-2 text-lg">
                <Cake className="text-red-500" /> Aniversariantes de{' '}
                {MESES[selectedMonthIndex]}
              </h3>
              <span className="bg-red-100 text-red-700 font-bold px-3 py-1 rounded-full text-xs">
                {birthdays.length} Celebrações
              </span>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {birthdays.length === 0 ? (
                <div className="col-span-3 py-12 text-center text-gray-400">
                  <CalendarDays size={48} className="mx-auto mb-2 opacity-20" />
                  <p>Nenhum aniversário registrado neste mês.</p>
                </div>
              ) : (
                birthdays.map((m) => {
                  const cleanDate = m.dataNascimento!.trim();
                  const day = cleanDate.includes('/')
                    ? Number(cleanDate.split('/')[0])
                    : Number(cleanDate.split('-')[2]);
                  const monthName = MESES[selectedMonthIndex]
                    .substring(0, 3)
                    .toUpperCase();
                  const age = calculateAge(m.dataNascimento);
                  // Verifica se é hoje considerando que o mês selecionado é o atual
                  const isToday =
                    day === today.getDate() &&
                    selectedMonthIndex === today.getMonth();

                  return (
                    <div
                      key={m.id}
                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all hover:shadow-md ${
                        isToday
                          ? 'bg-yellow-50 border-yellow-300 ring-2 ring-yellow-100'
                          : 'bg-white border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <MiniCalendar day={day} month={monthName} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-gray-800 leading-tight">
                            {m.nomeCompleto}
                          </p>
                          {isToday && (
                            <span className="bg-red-500 text-white text-[9px] px-2 py-0.5 rounded animate-pulse font-bold">
                              HOJE
                            </span>
                          )}
                        </div>

                        {/* [PNR-IF] CAMADA ADITIVA: Exibe badge e LISTA DETALHADA se houver dados */}
                        {m.frequencia && m.frequencia.total > 0 && (
                          <div className="mt-1 w-full">
                            <div className="mb-2">
                              <AttendanceBadge
                                presentes={m.frequencia.presentes}
                                total={m.frequencia.total}
                              />
                            </div>
                            {/* LISTA DETALHADA COM BOTÃO */}
                            <AttendanceList
                              historico={m.frequencia.historico}
                            />
                          </div>
                        )}

                        <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                          <Activity size={12} className="text-green-500" />{' '}
                          Completando{' '}
                          <span className="font-bold text-gray-700">
                            {age} anos
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
