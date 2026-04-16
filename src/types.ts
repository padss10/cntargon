export type Rota = 'topo' | 'selva' | 'meio' | 'atirador' | 'suporte' | 'flex';
export type Tier = 'fogo' | 'terra' | 'agua' | 'ar';
export type Status = 'pending' | 'approved';

export interface Player {
  id: string;
  nome: string;
  contato: string;
  nasc: string;
  rota: Rota;
  rotas?: Rota[];
  tier: Tier | null;
  status: Status;
  destaque: boolean;
  avatar_url?: string;
  character_url?: string;
}

export interface Proposta {
  id: string;
  jogadorId: string;
  jogadorNome: string;
  patrocinador: string;
  contato: string;
  valor: string;
  status: 'pendente' | 'aceita' | 'recusada';
  data: string;
}

export interface SalaMember {
  nome: string;
  rota: Rota;
  id: string;
}

export type SalasState = {
  [key in Tier]?: SalaMember[];
};

export interface TournamentEvent {
  id: string;
  date: string;
  name: string;
  org: string;
  type: string;
  status: 'open' | 'ongoing' | 'closed' | 'upcoming' | 'in progress';
  color: string;
  is_previsao?: boolean;
}

export interface Partner {
  id: string;
  name: string;
  url: string;
  logo_url?: string;
  destaque: boolean;
}
