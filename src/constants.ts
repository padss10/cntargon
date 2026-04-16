import { Rota, Tier } from './types';

export const ROTAS: Rota[] = ['topo', 'selva', 'meio', 'atirador', 'suporte', 'flex'];

export const ROTA_INFO: Record<Rota, { label: string; emoji: string; color: string }> = {
  topo: { label: 'Topo', emoji: '🏔️', color: 'var(--topo)' },
  selva: { label: 'Selva', emoji: '🌿', color: 'var(--selva)' },
  meio: { label: 'Meio', emoji: '⚡', color: 'var(--meio)' },
  atirador: { label: 'Atirador', emoji: '🎯', color: 'var(--atirador)' },
  suporte: { label: 'Suporte', emoji: '🛡️', color: 'var(--suporte)' },
  flex: { label: 'Flex', emoji: '🔄', color: '#a855f7' },
};

export const TIER_INFO: Record<Tier, { label: string; emoji: string; cls: string; dotCls: string; character: string }> = {
  fogo: { 
    label: 'Fogo', 
    emoji: '🔥', 
    cls: 'fogo', 
    dotCls: 'dot-fogo',
    character: 'https://ddragon.leagueoflegends.com/cdn/14.5.1/img/champion/Brand.png'
  },
  terra: { 
    label: 'Terra', 
    emoji: '🌍', 
    cls: 'terra', 
    dotCls: 'dot-terra',
    character: 'https://ddragon.leagueoflegends.com/cdn/14.5.1/img/champion/Malphite.png'
  },
  agua: { 
    label: 'Água', 
    emoji: '💧', 
    cls: 'agua', 
    dotCls: 'dot-agua',
    character: 'https://ddragon.leagueoflegends.com/cdn/14.5.1/img/champion/Nami.png'
  },
  ar: { 
    label: 'Ar', 
    emoji: '🌬️', 
    cls: 'ar', 
    dotCls: 'dot-ar',
    character: 'https://ddragon.leagueoflegends.com/cdn/14.5.1/img/champion/Janna.png'
  },
};

export const TIER_ORDER: Tier[] = ['fogo', 'terra', 'agua', 'ar'];
