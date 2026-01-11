import { useState, useEffect } from 'react';
import { API_URL, type Member, type SystemUser } from '../types';
import {
  Card,
  AttendanceBadge,
  AttendanceList,
} from '../components/UiElements';
import {
  CalendarRange,
  Search,
  RefreshCcw,
  UserX,
  ShieldAlert,
} from 'lucide-react';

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

interface FrequenciaProps {
  user: SystemUser | null;
}

export default function Frequencia({ user }: FrequenciaProps) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // 1. Time Machine: Busca sempre que o mês mudar
  useEffect(() => {
    fetchData(selectedMonth);
  }, [selectedMonth]);

  const fetchData = async (monthIndex: number) => {
    setLoading(true);
    try {
      const response = await fetch(
        `${API_URL}?action=getMembers&month=${monthIndex}`
      );
      const data = await response.json();
      if (Array.isArray(data)) {
        setMembers(data);
      }
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  // 2. Filtro de Segurança (Líder só vê seu Depto) + Busca por Nome
  const filteredMembers = members.filter((m) => {
    const matchesSearch = m.nomeCompleto
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    let hasPermission = false;
    if (user?.role === 'admin') {
      hasPermission = true;
    } else if (user?.allowedDeptos && m.departamentos) {
      hasPermission = m.departamentos.some(
        (dept) =>
          user.allowedDeptos.includes(dept) ||
          user.allowedDeptos.includes('TODOS')
      );
    }

    return matchesSearch && hasPermission;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-4 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <CalendarRange className="text-blue-600" />
            Controle de Frequência
          </h1>
          <p className="text-sm text-gray-500">
            {user?.role === 'admin'
              ? 'Visão Geral Administrativa'
              : `Visão Restrita: ${user?.allowedDeptos.join(', ')}`}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-gray-200 px-3 py-2 rounded-lg shadow-sm">
          <span className="text-xs font-bold text-gray-500 uppercase">
            Referência:
          </span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="bg-transparent font-bold text-blue-700 outline-none cursor-pointer text-sm"
          >
            {MESES.map((m, i) => (
              <option key={i} value={i}>
                {m} / {new Date().getFullYear()}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-3 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Pesquisar membro..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-100 outline-none shadow-sm"
        />
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <RefreshCcw className="w-10 h-10 animate-spin mb-4 text-blue-300" />
          <p>Carregando dados de {MESES[selectedMonth]}...</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredMembers.length > 0 ? (
            filteredMembers.map((member) => (
              <Card
                key={member.id}
                className="p-4 flex flex-col gap-3 hover:shadow-lg transition-shadow border-l-4 border-l-blue-500"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3
                      className="font-bold text-gray-800 line-clamp-1"
                      title={member.nomeCompleto}
                    >
                      {member.nomeCompleto}
                    </h3>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-600 rounded uppercase font-bold">
                        {member.cargo}
                      </span>
                      {member.departamentos.map((d) => (
                        <span
                          key={d}
                          className="text-[10px] px-2 py-0.5 bg-blue-50 text-blue-600 rounded border border-blue-100"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {member.frequencia && (
                  <div className="flex justify-between items-center bg-gray-50 p-2 rounded border border-gray-100">
                    <span className="text-xs text-gray-500 font-medium">
                      Assiduidade:
                    </span>
                    <AttendanceBadge
                      presentes={member.frequencia.presentes}
                      total={member.frequencia.total}
                    />
                  </div>
                )}

                {member.frequencia && member.frequencia.total > 0 ? (
                  <AttendanceList historico={member.frequencia.historico} />
                ) : (
                  <div className="text-xs text-gray-400 italic text-center py-2 border-t border-dashed">
                    Sem dados para este mês.
                  </div>
                )}
              </Card>
            ))
          ) : (
            <div className="col-span-full py-12 text-center text-gray-400 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <ShieldAlert size={48} className="mx-auto mb-2 opacity-20" />
              <p>Nenhum membro encontrado.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
