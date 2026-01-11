// --- CONFIGURAÇÃO DE FONTES DE DADOS (DUAL-SOURCE) ---

// 1. Fonte Primária (V50.0): API com Suporte a Viagem no Tempo e Frequência Detalhada
export const API_URL_CURRENT =
  'https://script.google.com/macros/s/AKfycby4LZ40-7XvBcLMn3ccEG_Sxq6PdAlvJhunpIK12t41FNjErlqybjx-xNiEpD_1s4vzXg/exec';

// 2. Fonte Secundária (V8.5 - Histórico): Dados Quantitativos para Relatório Executivo
export const API_URL_HISTORICAL =
  'https://script.google.com/macros/s/AKfycbwqusBlluQE39v90qNeOO9H5SejCdnuWHd3uaDZLEQu892DQcGqpN4X4qx-SBs7vK4AgA/exec';

// Fallback de compatibilidade
export const API_URL = API_URL_CURRENT;

// --- TIPAGENS GLOBAIS ---

export const CARGOS = [
  'Membro',
  'Obreiro',
  'Diácono',
  'Presbítero',
  'Evangelista',
  'Pastor',
  'Missionário',
  'Cooperador',
];

export const DEPARTAMENTOS = [
  'Geral',
  'Mocidade',
  'Crianças',
  'Círculo de Oração',
  'Obreiros',
  'Banda',
];

export interface Member {
  id: string;
  nomeCompleto: string;
  cargo: string;
  departamentos: string[];
  telefone?: string;
  dataNascimento?: string;
  dataBatismo?: string;

  // [PNR-IF] CAMADA ADITIVA: Dados de Frequência Individual
  frequencia?: {
    presentes: number;
    total: number;
    ultimaPresenca?: string;

    // Histórico detalhado para visualização dia a dia
    historico?: {
      data: string;
      status: boolean;
    }[];
  };
}

export interface SystemUser {
  username: string;
  password?: string;
  nome: string;
  role: 'admin' | 'lider';
  allowedDeptos: string[];
}

export interface AttendanceData {
  data: string;
  departamento: string;
  quantidade: number;
  pregador?: string;
  tipo?: string;
  adultos?: number;
  visitantes?: number;
  criancas?: number;
  adolescentes?: number;
  obreiros?: number;
}
