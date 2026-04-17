import { useState, useEffect, useMemo, FormEvent } from 'react';
import { 
  Trophy, 
  Users, 
  ShoppingCart, 
  FileText, 
  Settings, 
  Star, 
  Trash2, 
  CheckCircle2, 
  XCircle, 
  Send, 
  Calendar, 
  Clock, 
  MessageSquare, 
  Shield, 
  MapPin, 
  Zap, 
  Target, 
  Sword, 
  ExternalLink,
  ChevronRight,
  Lock,
  Unlock,
  LogOut,
  Search
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Player, Proposta, SalasState, Rota, Tier, Status, TournamentEvent, Partner } from './types';
import { ROTAS, ROTA_INFO, TIER_INFO, TIER_ORDER } from './constants';
import { supabase } from './lib/supabase';
import { ChatAgent } from './components/ChatAgent';

const isSupabaseConfigured = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

export default function App() {
  const [activeTab, setActiveTab] = useState<'inscricao' | 'salas' | 'mercado' | 'tawr'>('inscricao');
  const [players, setPlayers] = useState<Player[]>([]);
  const [propostas, setPropostas] = useState<Proposta[]>([]);
  const [salas, setSalas] = useState<SalasState>({});
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isPropostasAdminOpen, setIsPropostasAdminOpen] = useState(false);
  const [filtroMercado, setFiltroMercado] = useState<Tier | ''>('');
  const [isUserAdmin, setIsUserAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [champions, setChampions] = useState<{ name: string; image: string }[]>([]);
  const [championSearch, setChampionSearch] = useState('');
  const [adminSearch, setAdminSearch] = useState('');
  
  const [calendarEvents, setCalendarEvents] = useState<TournamentEvent[]>(() => [
    { id: '1', date: '13 Mar', name: 'Open Series', org: 'Riot Games', type: 'Comunidade', status: 'in progress', color: 'border-agua/30 text-agua' },
    { id: '2', date: '09 Mar', name: 'CNWR', org: 'THC', type: 'Qualificatório', status: 'in progress', color: 'border-fogo/30 text-fogo' },
    { id: '3', date: '10 Jun', is_previsao: true, name: 'TAWR Acesso', org: 'CN TAWR', type: 'Academia', status: 'upcoming', color: 'border-tawr-gold/30 text-tawr-gold' },
    { id: '4', date: '23 Jul', is_previsao: true, name: 'TAWRJ', org: 'CN TAWR', type: 'Presencial', status: 'upcoming', color: 'border-atirador/30 text-atirador' },
    { id: '5', date: '20 Set', is_previsao: true, name: 'TAWR VII', org: 'CN TAWR', type: 'LAS', status: 'upcoming', color: 'border-suporte/30 text-suporte' },
    { id: '6', date: '28 Nov', name: 'TAWR Stars', org: 'CN TAWR', type: 'Festivo', status: 'upcoming', color: 'border-selva/30 text-selva' },
  ]);
  const [partners, setPartners] = useState<Partner[]>(() => [
    { id: '1', name: 'CN Targon', url: 'http://instagram.com/custanada.gaming', destaque: true, logo_url: 'https://api.dicebear.com/7.x/initials/svg?seed=CN%20Targon&backgroundColor=c0a080' },
    { id: '2', name: 'Goatz', url: 'https://www.instagram.com/goatz_wr/', destaque: false, logo_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Goatz&backgroundColor=c0a080' },
    { id: '3', name: 'To Careca de Saber', url: 'http://instagram.com/tocarecadesaberoficial', destaque: false, logo_url: 'https://api.dicebear.com/7.x/initials/svg?seed=To%20Careca&backgroundColor=c0a080' },
    { id: '4', name: 'Wolfoxy', url: 'http://Instagram.com/wolfoxyplay', destaque: true, logo_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Wolfoxy&backgroundColor=c0a080' },
    { id: '5', name: 'Golden Pizza Marica', url: 'https://www.instagram.com/goldenpizzasmarica/', destaque: false, logo_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Golden%20Pizza&backgroundColor=c0a080' },
    { id: '6', name: 'Valhalla Team', url: 'https://www.instagram.com/valhallateambr/', destaque: false, logo_url: 'https://api.dicebear.com/7.x/initials/svg?seed=Valhalla&backgroundColor=c0a080' },
  ]);

  const [editingEvent, setEditingEvent] = useState<TournamentEvent | null>(null);
  const [isEventFormOpen, setIsEventFormOpen] = useState(false);

  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [isPartnerFormOpen, setIsPartnerFormOpen] = useState(false);
  
  // Modals
  const [classifyPlayerId, setClassifyPlayerId] = useState<string | null>(null);
  const [classifyTier, setClassifyTier] = useState<Tier>('fogo');
  const [classifyRotas, setClassifyRotas] = useState<Rota[]>(['topo']);
  const [selectedCharacterUrl, setSelectedCharacterUrl] = useState<string | null>(null);
  const [propostaPlayerId, setPropostaPlayerId] = useState<string | null>(null);
  
  // Toast
  const [toast, setToast] = useState<{ msg: string; icon: string } | null>(null);

  // Fetch Data from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    fetchPlayers();
    fetchPropostas();
    fetchCalendarEvents();
    fetchPartners();

    // Real-time subscriptions
    const playersSubscription = supabase
      .channel('players_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players' }, () => fetchPlayers())
      .subscribe();

    const propostasSubscription = supabase
      .channel('propostas_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'propostas' }, () => fetchPropostas())
      .subscribe();

    const calendarSubscription = supabase
      .channel('calendar_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tawr_calendar_events' }, () => fetchCalendarEvents())
      .subscribe();

    const partnersSubscription = supabase
      .channel('partners_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tawr_partners' }, () => fetchPartners())
      .subscribe();

    return () => {
      supabase.removeChannel(playersSubscription);
      supabase.removeChannel(propostasSubscription);
      supabase.removeChannel(calendarSubscription);
      supabase.removeChannel(partnersSubscription);
    };
  }, []);

  // Fetch Champions from Data Dragon
  useEffect(() => {
    const fetchChampions = async () => {
      try {
        const response = await fetch('https://ddragon.leagueoflegends.com/cdn/14.5.1/data/pt_BR/champion.json');
        const data = await response.json();
        const champs = Object.values(data.data).map((c: any) => ({
          name: c.name,
          image: `https://ddragon.leagueoflegends.com/cdn/14.5.1/img/champion/${c.id}.png`
        }));
        setChampions(champs);
      } catch (error) {
        console.error('Error fetching champions:', error);
      }
    };
    fetchChampions();
  }, []);

  const fetchPlayers = async () => {
    if (!isSupabaseConfigured) return;
    const { data, error } = await supabase.from('players').select('*');
    if (error) console.error('Error fetching players:', error);
    else if (data) setPlayers(data);
  };

  const fetchPropostas = async () => {
    if (!isSupabaseConfigured) return;
    const { data, error } = await supabase.from('propostas').select('*');
    if (error) console.error('Error fetching propostas:', error);
    else if (data) setPropostas(data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
  };

  const fetchCalendarEvents = async () => {
    if (!isSupabaseConfigured) return;
    const { data, error } = await supabase.from('tawr_calendar_events').select('*').order('date', { ascending: true });
    if (error) console.error('Error fetching calendar events:', error);
    else if (data) setCalendarEvents(data);
  };

  const fetchPartners = async () => {
    if (!isSupabaseConfigured) return;
    const { data, error } = await supabase.from('tawr_partners').select('*');
    if (error) console.error('Error fetching partners:', error);
    else if (data) setPartners(data);
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (msg: string, icon: string = '✅') => {
    setToast({ msg, icon });
  };

  const handleAdminLogin = (e: FormEvent) => {
    e.preventDefault();
    if (adminPassword === 'AdTG26@') { // Updated admin password
      setIsUserAdmin(true);
      setShowAdminLogin(false);
      setAdminPassword('');
      showToast('Acesso administrativo concedido!', '🔓');
    } else {
      showToast('Senha incorreta!', '❌');
    }
  };

  // --- Registration Logic ---
  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;
    
    const form = e.currentTarget;
    if (!isSupabaseConfigured) {
      showToast('Configuração do Supabase ausente!', '❌');
      return;
    }
    const formData = new FormData(form);
    const nome = formData.get('nome') as string;
    const contato = formData.get('contato') as string;
    const nasc = formData.get('nasc') as string;
    const rota = formData.get('rota') as Rota;

    // Client-side validation
    if (!nome || nome.trim().length < 3) {
      showToast('O nome deve ter pelo menos 3 caracteres.', '⚠️');
      return;
    }
    if (!contato || contato.trim().length < 5) {
      showToast('Informe um contato válido (mín. 5 caracteres).', '⚠️');
      return;
    }
    if (!nasc) {
      showToast('A data de nascimento é obrigatória.', '⚠️');
      return;
    }
    
    const birthDate = new Date(nasc);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    if (age < 13) {
      showToast('Você deve ter pelo menos 13 anos para se inscrever.', '🔞');
      return;
    }
    if (age > 100) {
      showToast('Data de nascimento inválida.', '⚠️');
      return;
    }

    if (!rota) {
      showToast('Selecione uma rota principal!', '⚠️');
      return;
    }

    setIsSubmitting(true);
    showToast('Enviando inscrição...', '⏳');

    const { error } = await supabase.from('players').insert([{
      nome,
      contato,
      nasc,
      rota,
      rotas: [rota],
      tier: null,
      status: 'pending',
      destaque: false
    }]);

    setIsSubmitting(false);

    if (error) {
      showToast('Erro ao enviar inscrição.', '❌');
      console.error('Supabase Insert Error:', error.message, error.details, error.hint);
    } else {
      form.reset();
      showToast(`Inscrição de ${nome} enviada! Aguarde a avaliação.`, '✅');
    }
  };

  // --- Admin Logic ---
  const toggleDestaque = async (id: string) => {
    if (!isSupabaseConfigured) return;
    const p = players.find(x => x.id === id);
    if (!p) return;
    
    const { error } = await supabase
      .from('players')
      .update({ destaque: !p.destaque })
      .eq('id', id);

    if (error) showToast('Erro ao atualizar destaque.', '❌');
    else showToast(p.destaque ? 'Removido dos destaques.' : 'Adicionado aos destaques! ⭐', p.destaque ? '☆' : '⭐');
  };

  const removePlayer = async (id: string) => {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.from('players').delete().eq('id', id);
    if (error) showToast('Erro ao remover atleta.', '❌');
    else showToast('Atleta removido.', '🗑️');
  };

  const openClassify = (id: string) => {
    const p = players.find(x => x.id === id);
    if (p) {
      setClassifyPlayerId(id);
      setClassifyTier(p.tier || 'fogo');
      setClassifyRotas(p.rotas && p.rotas.length > 0 ? p.rotas : [p.rota || 'topo']);
      setSelectedCharacterUrl(p.character_url || null);
    }
  };

  const confirmClassify = async () => {
    if (classifyPlayerId === null || !isSupabaseConfigured) return;
    
    const { error } = await supabase
      .from('players')
      .update({ 
        tier: classifyTier, 
        rota: classifyRotas[0] || 'topo',
        rotas: classifyRotas,
        status: 'approved',
        character_url: selectedCharacterUrl 
      })
      .eq('id', classifyPlayerId);

    if (error) {
      console.error('Supabase Error:', error);
      showToast(`Erro: ${error.message}`, '❌');
    } else {
      const p = players.find(x => x.id === classifyPlayerId);
      setClassifyPlayerId(null);
      setSelectedCharacterUrl(null);
      setChampionSearch('');
      const tInfo = TIER_INFO[classifyTier];
      showToast(`${p?.nome} classificado como ${tInfo?.label || classifyTier}!`, tInfo?.emoji || '✅');
    }
  };

  // --- Salas Logic ---
  const divisoesCompletas = useMemo(() => {
    return TIER_ORDER.filter(tier => {
      const inTier = players.filter(p => p.tier === tier && p.status === 'approved');
      return ROTAS.filter(r => r !== 'flex').every(rota => 
        inTier.some(p => (p.rotas && (p.rotas.includes(rota) || p.rotas.includes('flex'))) || p.rota === rota || p.rota === 'flex')
      );
    });
  }, [players]);

  const runSorteio = () => {
    if (divisoesCompletas.length === 0) return;

    const newSalas: SalasState = {};
    divisoesCompletas.forEach(tier => {
      const inTier = players.filter(p => p.tier === tier && p.status === 'approved');
      const team: any[] = [];
      ROTAS.filter(r => r !== 'flex').forEach(rota => {
        const candidates = inTier.filter(p => 
          (p.rotas && (p.rotas.includes(rota) || p.rotas.includes('flex'))) || 
          p.rota === rota || 
          p.rota === 'flex'
        );
        if (candidates.length) {
          const chosen = candidates[Math.floor(Math.random() * candidates.length)];
          team.push({ nome: chosen.nome, rota: rota, id: chosen.id });
        }
      });
      newSalas[tier] = team;
    });

    setSalas(newSalas);
    showToast(`Sorteio realizado para ${divisoesCompletas.length} divisões!`, '🎲');
  };

  // --- Mercado Logic ---
  const handleProposta = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (propostaPlayerId === null || !isSupabaseConfigured || isSubmitting) return;
    const formData = new FormData(e.currentTarget);
    const patrocinador = formData.get('patrocinador') as string;
    const contato = formData.get('contato') as string;
    const valor = formData.get('valor') as string;

    // Client-side validation
    if (!patrocinador || patrocinador.trim().length < 2) {
      showToast('O nome do patrocinador deve ter pelo menos 2 caracteres.', '⚠️');
      return;
    }
    if (!contato || contato.trim().length < 5) {
      showToast('Informe um contato válido para a proposta.', '⚠️');
      return;
    }
    if (!valor || valor.trim().length === 0) {
      showToast('O valor da proposta é obrigatório.', '⚠️');
      return;
    }

    setIsSubmitting(true);
    showToast('Enviando proposta...', '⏳');

    const p = players.find(x => x.id === propostaPlayerId);
    const { error } = await supabase.from('propostas').insert([{
      jogadorId: propostaPlayerId,
      jogadorNome: p?.nome || '',
      patrocinador,
      contato,
      valor,
      status: 'pendente',
      data: new Date().toLocaleDateString('pt-BR')
    }]);

    setIsSubmitting(false);

    if (error) {
      showToast('Erro ao enviar proposta.', '❌');
    } else {
      setPropostaPlayerId(null);
      showToast(`Proposta enviada para ${p?.nome}!`, '💼');
    }
  };

  const responderProposta = async (id: string, status: 'aceita' | 'recusada') => {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase
      .from('propostas')
      .update({ status })
      .eq('id', id);

    if (error) {
      showToast('Erro ao responder proposta.', '❌');
    } else {
      const pr = propostas.find(x => x.id === id);
      showToast(status === 'aceita' ? `Proposta de ${pr?.patrocinador} aceita! ✔` : `Proposta recusada.`, status === 'aceita' ? '✅' : '❌');
    }
  };

  // --- Tournament Calendar Admin ---
  const addOrUpdateEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !isSupabaseConfigured) return;

    const eventToSave = { ...editingEvent };
    if (!eventToSave.id) {
      delete (eventToSave as any).id;
      const { error } = await supabase.from('tawr_calendar_events').insert([eventToSave]);
      if (error) showToast('Erro ao criar evento.', '❌');
      else showToast('Evento criado!', '📅');
    } else {
      const { error } = await supabase.from('tawr_calendar_events').update(eventToSave).eq('id', eventToSave.id);
      if (error) showToast('Erro ao atualizar evento.', '❌');
      else showToast('Evento atualizado!', '📅');
    }

    setIsEventFormOpen(false);
    setEditingEvent(null);
  };

  const deleteEvent = async (id: string) => {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.from('tawr_calendar_events').delete().eq('id', id);
    if (error) showToast('Erro ao remover evento.', '❌');
    else showToast('Evento removido.', '🗑️');
  };

  // --- Partners Admin ---
  const addOrUpdatePartner = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPartner || !isSupabaseConfigured) return;

    let finalPartner = { ...editingPartner };
    
    // Auto-logo logic for Instagram (Using a more robust approach)
    if (finalPartner.url.includes('instagram.com')) {
      const parts = finalPartner.url.split('instagram.com/')[1]?.split('/');
      const username = parts?.[0]?.split('?')?.[0]?.replace('@', '');
      if (username) {
        // Fallback robust initials generator if the scrapers fail
        finalPartner.logo_url = `https://api.dicebear.com/7.x/initials/svg?seed=${username}&backgroundColor=c0a080&fontFamily=Arial&fontSize=40&fontWeight=700`;
      }
    } else {
      finalPartner.logo_url = '';
    }

    if (!finalPartner.id) {
      delete (finalPartner as any).id;
      const { error } = await supabase.from('tawr_partners').insert([finalPartner]);
      if (error) showToast('Erro ao criar parceiro.', '❌');
      else showToast('Parceiro criado!', '🤝');
    } else {
      const { error } = await supabase.from('tawr_partners').update(finalPartner).eq('id', finalPartner.id);
      if (error) showToast('Erro ao atualizar parceiro.', '❌');
      else showToast('Parceiro atualizado!', '🤝');
    }

    setIsPartnerFormOpen(false);
    setEditingPartner(null);
  };

  const deletePartner = async (id: string) => {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.from('tawr_partners').delete().eq('id', id);
    if (error) showToast('Erro ao remover parceiro.', '❌');
    else showToast('Parceiro removido.', '🗑️');
  };

  // --- Countdown Logic ---
  const [timeLeft, setTimeLeft] = useState({ dias: 0, horas: 0, min: 0, seg: 0 });
  useEffect(() => {
    const target = new Date('2026-09-20T20:00:00');
    const timer = setInterval(() => {
      const now = new Date();
      const diff = target.getTime() - now.getTime();
      if (diff <= 0) {
        setTimeLeft({ dias: 0, horas: 0, min: 0, seg: 0 });
        clearInterval(timer);
      } else {
        setTimeLeft({
          dias: Math.floor(diff / 86400000),
          horas: Math.floor((diff % 86400000) / 3600000),
          min: Math.floor((diff % 3600000) / 60000),
          seg: Math.floor((diff % 60000) / 1000)
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-bg text-text font-sans overflow-x-hidden relative">
      <div className="bg-grid"></div>
      <div className="bg-glow"></div>

      {!isSupabaseConfigured && (
        <div className="fixed top-0 left-0 w-full bg-fogo/20 border-b border-fogo/30 py-2 px-4 z-[100] text-center text-[0.6rem] font-mono uppercase tracking-widest text-fogo backdrop-blur-md">
          ⚠️ Supabase não configurado. Adicione <span className="text-white font-bold">VITE_SUPABASE_URL</span> e <span className="text-white font-bold">VITE_SUPABASE_ANON_KEY</span> em Configurações (Settings) &gt; Secrets no AI Studio ou no Painel do Netlify.
        </div>
      )}

      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-bg/80 backdrop-blur-xl border-b border-border px-4 md:px-8 flex items-center justify-between h-20">
        <div className="flex items-center gap-8">
          <div className="font-display text-2xl font-bold tracking-[4px] text-accent uppercase flex items-center gap-3">
            <img 
              src="https://kstvsikhjmnsjzktmuut.supabase.co/storage/v1/object/public/eagle/aguia.png" 
              alt="CN Targon Logo" 
              className="w-12 h-12 object-contain invert brightness-200"
              referrerPolicy="no-referrer"
            />
            <span className="hidden sm:inline"><span className="text-zinc-400">CN</span> <span className="text-text">Targon</span></span>
          </div>
          
          <div className="hidden lg:flex h-full items-center gap-1">
            {[
              { id: 'inscricao', label: 'Inscrição', icon: <FileText className="w-4 h-4" /> },
              { id: 'salas', label: 'Salas', icon: <Users className="w-4 h-4" /> },
              { id: 'mercado', label: 'Mercado', icon: <ShoppingCart className="w-4 h-4" /> },
              { id: 'tawr', label: 'TAWR', icon: <Trophy className="w-4 h-4" />, color: 'text-yellow-400' },
            ].filter(tab => tab.id !== 'salas' || isUserAdmin).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-md text-[0.7rem] font-bold tracking-widest uppercase transition-all flex items-center gap-2 ${
                  activeTab === tab.id 
                    ? (tab.color || 'bg-accent/10 text-accent') 
                    : 'text-muted hover:text-text hover:bg-white/5'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {isUserAdmin ? (
            <div className="flex items-center gap-3">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-[0.6rem] text-muted uppercase font-bold tracking-tighter">Acesso Admin</span>
                <span className="text-[0.7rem] text-accent font-mono">Status: Online</span>
              </div>
              <button 
                onClick={() => {
                  setIsUserAdmin(false);
                  if (activeTab === 'salas') setActiveTab('inscricao');
                }}
                className="p-2 rounded-full bg-surface2 border border-border text-muted hover:text-fogo transition-colors"
                title="Sair do Admin"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowAdminLogin(true)}
              className="tech-button flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 text-[0.65rem] md:text-xs"
            >
              <Lock className="w-3 h-3" /> Admin
            </button>
          )}
        </div>
      </nav>

      <main className="relative z-10 p-4 md:p-8 max-w-6xl mx-auto">
        <AnimatePresence mode="wait">
          {/* --- PAGE: INSCRIÇÃO --- */}
          {activeTab === 'inscricao' && (
            <motion.div
              key="inscricao"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <h1 className="font-display text-3xl font-bold tracking-wider uppercase mb-1">Inscrição de Atletas</h1>
              <p className="text-muted text-sm mb-8">Formulário público de entrada — preencha os dados para participar da seletiva CN Targon</p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="tech-card p-6 rounded-xl">
                  <h3 className="font-display text-xl font-bold tracking-wide mb-1 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-accent" /> Formulário de Inscrição
                  </h3>
                  <p className="text-muted text-xs mb-6">Preencha corretamente. Após o envio, sua inscrição será avaliada pelo admin.</p>
                  
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[0.7rem] text-muted uppercase tracking-wider">Seu Nome ou Nick *</label>
                        <input 
                          name="nome" 
                          type="text" 
                          placeholder="Ex: João Silva" 
                          className="w-full bg-surface2 border border-border rounded-md px-3 py-2 text-sm focus:border-accent outline-none" 
                          required 
                          minLength={3}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[0.7rem] text-muted uppercase tracking-wider">Contato (Discord / WhatsApp) *</label>
                        <input 
                          name="contato" 
                          type="text" 
                          placeholder="Ex: discord#1234" 
                          className="w-full bg-surface2 border border-border rounded-md px-3 py-2 text-sm focus:border-accent outline-none" 
                          required 
                          minLength={5}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[0.7rem] text-muted uppercase tracking-wider">Data de Nascimento *</label>
                        <input 
                          name="nasc" 
                          type="date" 
                          className="w-full bg-surface2 border border-border rounded-md px-3 py-2 text-sm focus:border-accent outline-none" 
                          required 
                          max={new Date().toISOString().split('T')[0]}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[0.7rem] text-muted uppercase tracking-wider">Rota Principal *</label>
                        <select name="rota" className="w-full bg-surface2 border border-border rounded-md px-3 py-2 text-sm focus:border-accent outline-none" required>
                          <option value="">— Selecione —</option>
                          {ROTAS.map(r => (
                            <option key={r} value={r}>{ROTA_INFO[r]?.emoji || '❓'} {ROTA_INFO[r]?.label || r}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex justify-end pt-2">
                      <button 
                        type="submit" 
                        disabled={isSubmitting}
                        className={`tech-button tech-button-primary flex items-center gap-2 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {isSubmitting ? (
                          <>Enviando... <Clock className="w-4 h-4 animate-spin" /></>
                        ) : (
                          <>Enviar Inscrição <ChevronRight className="w-4 h-4" /></>
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="bg-surface border border-border p-6 rounded-xl h-fit">
                  <h3 className="font-display text-lg font-bold tracking-wide mb-4 text-muted uppercase">Como funciona?</h3>
                  <div className="space-y-4 text-sm text-muted leading-relaxed">
                    <div className="flex gap-3">
                      <span className="text-accent font-bold">01</span>
                      <p>Preencha o formulário acima com seus dados reais.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-accent font-bold">02</span>
                      <p>Seu cadastro entra como <strong className="text-pendente">Pendente</strong> até avaliação do admin.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-agua font-bold">03</span>
                      <p>Após aprovação, você é classificado em uma das 4 divisões: <strong className="text-fogo">Fogo</strong>, <strong className="text-terra">Terra</strong>, <strong className="text-agua">Água</strong> ou <strong className="text-ar">Ar</strong>.</p>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-accent font-bold">04</span>
                      <p>Quando cada rota tiver pelo menos 1 jogador aprovado na divisão, o sorteio 5v5 é liberado.</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Destaques Section */}
              <div className="mt-12">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-wider uppercase flex items-center gap-2">
                      <Star className="w-6 h-6 text-tawr-gold" /> Jogadores em Destaque
                    </h2>
                    <p className="text-muted text-xs">Atletas selecionados pelo CN Targon</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {players.filter(p => p.destaque && p.tier && p.status === 'approved').map(p => (
                    <motion.div
                      key={p.id}
                      whileHover={{ y: -5 }}
                      className={`bg-surface border border-border p-4 rounded-xl flex flex-col items-center gap-3 relative overflow-hidden group transition-all hover:shadow-xl hover:shadow-black/40`}
                    >
                      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${
                        p.tier === 'fogo' ? 'from-fogo to-transparent' :
                        p.tier === 'terra' ? 'from-terra to-transparent' :
                        p.tier === 'agua' ? 'from-agua to-transparent' :
                        'from-ar to-transparent'
                      }`} />
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center font-display text-2xl font-bold border-2 overflow-hidden ${
                        p.tier === 'fogo' ? 'bg-fogo/10 border-fogo/35 text-fogo' :
                        p.tier === 'terra' ? 'bg-terra/10 border-terra/35 text-terra' :
                        p.tier === 'agua' ? 'bg-agua/10 border-agua/35 text-agua' :
                        'bg-ar/10 border-ar/35 text-ar'
                      }`}>
                        {p.avatar_url ? (
                          <img src={p.avatar_url} alt={p.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : p.character_url ? (
                          <img src={p.character_url} alt={p.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : p.tier && TIER_INFO[p.tier]?.character ? (
                          <img src={TIER_INFO[p.tier].character} alt={p.nome} className="w-full h-full object-cover opacity-80" referrerPolicy="no-referrer" />
                        ) : (
                          p.nome.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
                        )}
                      </div>
                      <div className="text-center">
                        <div className="font-display font-bold text-sm tracking-wide leading-tight mb-2">{p.nome}</div>
                        <div className="flex flex-col items-center gap-1">
                          <div className="flex gap-1 flex-wrap justify-center">
                          {p.rotas && p.rotas.length > 0 ? p.rotas.map(r => (
                            <span key={r} className={`rota-badge rota-${r} text-[0.6rem]`}>
                              {ROTA_INFO[r]?.emoji} {ROTA_INFO[r]?.label}
                            </span>
                          )) : (
                            <span className={`rota-badge rota-${p.rota} text-[0.6rem]`}>{ROTA_INFO[p.rota]?.emoji} {ROTA_INFO[p.rota]?.label}</span>
                          )}
                        </div>
                          {p.tier && (
                            <span className={`tier-badge tier-${p.tier} text-[0.6rem]`}>
                              {TIER_INFO[p.tier]?.emoji || '❓'} {TIER_INFO[p.tier]?.label || p.tier}
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  {players.filter(p => p.destaque && p.tier && p.status === 'approved').length === 0 && (
                    <div className="col-span-full text-center py-12 text-muted text-sm italic">
                      Nenhum jogador em destaque ainda.
                    </div>
                  )}
                </div>
              </div>

              {/* Admin Panel Toggle */}
              {isUserAdmin && (
                <div className="mt-16 border-t border-border pt-6">
                  <button 
                    onClick={() => setIsAdminOpen(!isAdminOpen)}
                    className="flex items-center gap-2 text-muted font-mono text-[0.7rem] uppercase tracking-widest hover:text-ar transition-colors"
                  >
                    <Settings className="w-4 h-4" /> Painel Admin
                  </button>
                  {isAdminOpen && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-6"
                    >
                      <div className="flex flex-wrap gap-4 mb-8">
                        <div className="tech-card rounded-lg px-6 py-3 flex flex-col items-center min-w-[100px]">
                          <span className="font-display text-2xl font-bold leading-none">{players.length}</span>
                          <span className="text-[0.6rem] text-muted uppercase tracking-wider mt-1">Total</span>
                        </div>
                        <div className="tech-card rounded-lg px-6 py-3 flex flex-col items-center min-w-[100px]">
                          <span className="font-display text-2xl font-bold leading-none text-pendente">{players.filter(p => p.status === 'pending').length}</span>
                          <span className="text-[0.6rem] text-muted uppercase tracking-wider mt-1">Pendentes</span>
                        </div>
                        <div className="tech-card rounded-lg px-6 py-3 flex flex-col items-center min-w-[100px]">
                          <span className="font-display text-2xl font-bold leading-none text-agua">{players.filter(p => p.status === 'approved').length}</span>
                          <span className="text-[0.6rem] text-muted uppercase tracking-wider mt-1">Aprovados</span>
                        </div>
                        <div className="tech-card rounded-lg px-6 py-3 flex flex-col items-center min-w-[100px]">
                          <span className="font-display text-2xl font-bold leading-none text-ar">{players.filter(p => p.tier).length}</span>
                          <span className="text-[0.6rem] text-muted uppercase tracking-wider mt-1">Classificados</span>
                        </div>
                      </div>

                      <div className="tech-card rounded-xl overflow-hidden">
                        <div className="p-4 border-b border-border bg-black/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <h3 className="font-display text-sm font-bold tracking-wider text-muted uppercase">Lista de Atletas</h3>
                          <div className="relative max-w-xs w-full">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                            <input 
                              type="text" 
                              placeholder="Buscar atleta pelo nome..." 
                              value={adminSearch}
                              onChange={(e) => setAdminSearch(e.target.value)}
                              className="w-full bg-surface2 border border-border rounded-md pl-10 pr-4 py-2 text-xs focus:border-accent outline-none"
                            />
                          </div>
                        </div>
                        <div className="overflow-x-auto custom-scrollbar">
                          <table className="w-full text-left text-xs min-w-[800px]">
                            <thead>
                              <tr className="border-b border-border text-muted uppercase font-mono text-[0.65rem]">
                                <th className="px-4 py-3">Nome</th>
                                <th className="px-4 py-3">Contato</th>
                                <th className="px-4 py-3">Nasc</th>
                                <th className="px-4 py-3">Rota</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Divisão</th>
                                <th className="px-4 py-3 text-center">Destaque</th>
                                <th className="px-4 py-3">Ações</th>
                              </tr>
                            </thead>
                            <tbody>
                              {players
                                .filter(p => p.nome.toLowerCase().includes(adminSearch.toLowerCase()))
                                .map(p => (
                                <tr key={p.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                  <td className="px-4 py-3 font-semibold">
                                    <div className="flex items-center gap-2">
                                      <div className="w-6 h-6 rounded-full bg-surface2 border border-border overflow-hidden flex items-center justify-center text-[0.5rem]">
                                        {p.avatar_url ? (
                                          <img src={p.avatar_url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                        ) : p.character_url ? (
                                          <img src={p.character_url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                        ) : p.tier && TIER_INFO[p.tier]?.character ? (
                                          <img src={TIER_INFO[p.tier].character} alt="" className="w-full h-full object-cover opacity-80" referrerPolicy="no-referrer" />
                                        ) : (
                                          p.nome[0].toUpperCase()
                                        )}
                                      </div>
                                      {p.nome}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-muted">{p.contato}</td>
                                  <td className="px-4 py-3 text-muted">{p.nasc ? new Date(p.nasc + 'T12:00:00').toLocaleDateString('pt-BR') : '—'}</td>
                                  <td className="px-4 py-3">
                                    <div className="flex gap-1 flex-wrap">
                                      {p.rotas && p.rotas.length > 0 ? p.rotas.map(r => (
                                        <span key={r} className={`rota-badge rota-${r}`}>
                                          {ROTA_INFO[r]?.emoji} {ROTA_INFO[r]?.label}
                                        </span>
                                      )) : (
                                        <span className={`rota-badge rota-${p.rota}`}>
                                          {ROTA_INFO[p.rota]?.emoji || '❓'} {ROTA_INFO[p.rota]?.label || p.rota}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3">
                                    <span className={`status-badge status-${p.status === 'pending' ? 'pending' : (p.tier ? 'sorted' : 'approved')}`}>
                                      {p.status === 'pending' ? 'Pendente' : (p.tier ? 'Classificado' : 'Aprovado')}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3">
                                    {p.tier ? (
                                      <span className={`tier-badge tier-${p.tier}`}>
                                        {TIER_INFO[p.tier]?.emoji || '❓'} {TIER_INFO[p.tier]?.label || p.tier}
                                      </span>
                                    ) : (
                                      <span className="text-muted">—</span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <button onClick={() => toggleDestaque(p.id)} className="hover:scale-125 transition-transform">
                                      {p.destaque ? '⭐' : '☆'}
                                    </button>
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="flex gap-2">
                                      <button 
                                        onClick={() => openClassify(p.id)}
                                        className="bg-green-500/15 border border-green-500/30 text-green-500 text-[0.65rem] font-bold uppercase px-2 py-1 rounded hover:bg-green-500/25"
                                      >
                                        Classificar
                                      </button>
                                      <button 
                                        onClick={() => removePlayer(p.id)}
                                        className="bg-fogo/15 border border-fogo/30 text-fogo text-[0.65rem] font-bold uppercase px-2 py-1 rounded hover:bg-fogo/25"
                                      >
                                        Remover
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="tech-card rounded-xl overflow-hidden mt-8">
                        <div className="p-4 border-b border-border bg-black/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-tawr-gold/10 rounded-lg text-tawr-gold">
                              <Calendar className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-display text-sm font-bold tracking-wider text-muted uppercase">Gestão de Torneios</h3>
                              <p className="text-[0.6rem] text-muted">Controle o status e informações do calendário da TAWR</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => {
                              setEditingEvent({
                                id: '',
                                date: '',
                                name: '',
                                org: '',
                                type: '',
                                status: 'open',
                                color: 'border-agua/30 text-agua',
                                is_previsao: false
                              });
                              setIsEventFormOpen(true);
                            }}
                            className="bg-accent/10 border border-accent/30 text-accent text-[0.65rem] font-bold uppercase px-4 py-2 rounded hover:bg-accent/20 transition-all flex items-center gap-2"
                          >
                            <Zap className="w-3 h-3" /> Adicionar Evento
                          </button>
                        </div>
                        <div className="overflow-x-auto custom-scrollbar">
                          <table className="w-full text-left text-xs min-w-[800px]">
                            <thead>
                              <tr className="border-b border-border text-muted uppercase font-mono text-[0.65rem]">
                                <th className="px-4 py-3">Data</th>
                                <th className="px-4 py-3">Torneio</th>
                                <th className="px-4 py-3">Org</th>
                                <th className="px-4 py-3">Tipo</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3 text-right">Ações</th>
                              </tr>
                            </thead>
                            <tbody>
                              {calendarEvents.map(ev => (
                                <tr key={ev.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                  <td className="px-4 py-3 font-mono">{ev.date}</td>
                                  <td className="px-4 py-3 font-bold">{ev.name}</td>
                                  <td className="px-4 py-3 text-muted">{ev.org}</td>
                                  <td className="px-4 py-3">
                                    <span className={`text-[0.6rem] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-white/5 border border-white/10 rounded ${ev.color.split(' ')[1]}`}>
                                      {ev.type}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3">
                                    <select 
                                      value={ev.status}
                                      onChange={(e) => {
                                        const newStatus = e.target.value as any;
                                        setCalendarEvents(calendarEvents.map(x => x.id === ev.id ? {...x, status: newStatus} : x));
                                      }}
                                      className="bg-surface2 border border-border rounded px-2 py-1 text-[0.65rem] outline-none focus:border-accent transition-colors"
                                    >
                                      <option value="open">Aberto</option>
                                      <option value="in progress">Em Andamento</option>
                                      <option value="upcoming">Em Breve</option>
                                      <option value="closed">Encerrado</option>
                                    </select>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="flex justify-end gap-2">
                                      <button 
                                        onClick={() => {
                                          setEditingEvent(ev);
                                          setIsEventFormOpen(true);
                                        }}
                                        className="p-1.5 hover:bg-accent/10 text-muted hover:text-accent rounded transition-colors"
                                        title="Editar"
                                      >
                                        <Settings className="w-4 h-4" />
                                      </button>
                                      <button 
                                        onClick={() => deleteEvent(ev.id)}
                                        className="p-1.5 hover:bg-red-500/10 text-muted hover:text-red-500 rounded transition-colors"
                                        title="Remover"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="tech-card rounded-xl overflow-hidden mt-8">
                        <div className="p-4 border-b border-border bg-black/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-accent/10 rounded-lg text-accent">
                              <Star className="w-5 h-5" />
                            </div>
                            <div>
                              <h3 className="font-display text-sm font-bold tracking-wider text-muted uppercase">Gestão de Parceiros</h3>
                              <p className="text-[0.6rem] text-muted">Gerencie logo, links e destaque de patrocinadores</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => {
                              setEditingPartner({
                                id: '',
                                name: '',
                                url: '',
                                logo_url: '',
                                destaque: false
                              });
                              setIsPartnerFormOpen(true);
                            }}
                            className="bg-accent/10 border border-accent/30 text-accent text-[0.65rem] font-bold uppercase px-4 py-2 rounded hover:bg-accent/20 transition-all flex items-center gap-2"
                          >
                            <Zap className="w-3 h-3" /> Adicionar Parceiro
                          </button>
                        </div>
                        <div className="overflow-x-auto custom-scrollbar">
                          <table className="w-full text-left text-xs min-w-[800px]">
                            <thead>
                              <tr className="border-b border-border text-muted uppercase font-mono text-[0.65rem]">
                                <th className="px-4 py-3">Parceiro</th>
                                <th className="px-4 py-3">Link Instagram</th>
                                <th className="px-4 py-3">Logo URL</th>
                                <th className="px-4 py-3">Destaque</th>
                                <th className="px-4 py-3 text-right">Ações</th>
                              </tr>
                            </thead>
                            <tbody>
                              {partners.map(p => (
                                <tr key={p.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                                  <td className="px-4 py-3 font-bold">{p.name}</td>
                                  <td className="px-4 py-3 text-muted truncate max-w-[200px]">{p.url}</td>
                                  <td className="px-4 py-3 text-muted truncate max-w-[200px]">{p.logo_url || '—'}</td>
                                  <td className="px-4 py-3">
                                    <span className={`text-[0.6rem] font-bold uppercase px-2 py-0.5 rounded ${p.destaque ? 'bg-tawr-gold/20 text-tawr-gold' : 'bg-white/5 text-muted'}`}>
                                      {p.destaque ? 'Sim' : 'Não'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <div className="flex justify-end gap-2">
                                      <button 
                                        onClick={() => {
                                          setEditingPartner(p);
                                          setIsPartnerFormOpen(true);
                                        }}
                                        className="p-1.5 hover:bg-accent/10 text-muted hover:text-accent rounded transition-colors"
                                        title="Editar"
                                      >
                                        <Settings className="w-4 h-4" />
                                      </button>
                                      <button 
                                        onClick={() => deletePartner(p.id)}
                                        className="p-1.5 hover:bg-red-500/10 text-muted hover:text-red-500 rounded transition-colors"
                                        title="Remover"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* --- PAGE: SALAS --- */}
          {activeTab === 'salas' && isUserAdmin && (
            <motion.div
              key="salas"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <h1 className="font-display text-3xl font-bold tracking-wider uppercase mb-1">Salas 5v5</h1>
              <p className="text-muted text-sm mb-8">Cada sala precisa de 1 jogador por rota (Topo, Selva, Meio, Atirador, Suporte) para ser formada</p>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div>
                  <h3 className="font-display text-xl font-bold tracking-wide uppercase flex items-center gap-2">
                    <Zap className="w-5 h-5 text-ar" /> Sorteio por Divisão
                  </h3>
                  <p className="text-muted text-xs mt-1">O botão fica ativo quando ao menos uma divisão tiver todas as 5 rotas preenchidas.</p>
                </div>
                <button 
                  onClick={runSorteio}
                  disabled={divisoesCompletas.length === 0}
                  className="bg-gradient-to-br from-ar to-purple-600 text-white font-bold text-sm uppercase tracking-wider px-8 py-3 rounded-md hover:brightness-110 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-ar/20 flex items-center gap-2"
                >
                  <Zap className="w-4 h-4" /> Realizar Sorteio
                </button>
              </div>

              <div className="space-y-6 mb-12">
                {TIER_ORDER.map(tier => {
                  const t = TIER_INFO[tier];
                  const inTier = players.filter(p => p.tier === tier && p.status === 'approved');
                  const cobertas = ROTAS.filter(r => r !== 'flex').filter(rota => 
                    inTier.some(p => (p.rotas && (p.rotas.includes(rota) || p.rotas.includes('flex'))) || p.rota === rota || p.rota === 'flex')
                  );
                  
                  return (
                    <div key={tier} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[0.7rem] text-muted font-mono font-bold uppercase tracking-widest">
                          {t?.emoji || '❓'} {t?.label || tier} — {cobertas.length}/5 rotas
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {ROTAS.filter(r => r !== 'flex').map(rota => {
                          const r = ROTA_INFO[rota];
                          const ok = cobertas.includes(rota);
                          return (
                            <div 
                              key={rota} 
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-[0.75rem] font-mono font-bold uppercase transition-all ${
                                ok ? 'opacity-100 border-white/20' : 'opacity-30 border-white/5'
                              }`}
                            >
                              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: r?.color || 'gray' }} />
                              {r?.emoji || '❓'} {r?.label || rota}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {Object.keys(salas).length > 0 ? (
                  TIER_ORDER.map(tier => {
                    if (!salas[tier]) return null;
                    const t = TIER_INFO[tier];
                    const members = salas[tier]!;
                    const complete = members.length === 5 && ROTAS.filter(r => r !== 'flex').every(r => members.some(m => m.rota === r));

                    return (
                      <motion.div
                        key={tier}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`sala-card sala-${tier} flex flex-col`}
                      >
                        <div className={`font-display text-lg font-bold tracking-widest uppercase mb-1 ${
                          tier === 'fogo' ? 'text-fogo' : tier === 'terra' ? 'text-terra' : tier === 'agua' ? 'text-agua' : 'text-ar'
                        }`}>
                          {t?.emoji || '❓'} {t?.label || tier}
                        </div>
                        <div className="text-[0.7rem] text-muted mb-4">{members.length}/5 jogadores</div>
                        
                        <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[0.65rem] font-mono font-bold uppercase mb-4 border ${
                          complete ? 'bg-green-500/15 text-green-500 border-green-500/30' : 'bg-pendente/15 text-pendente border-pendente/30'
                        }`}>
                          {complete ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {complete ? 'Sala completa — pronta' : 'Incompleta'}
                        </div>

                        <ul className="space-y-2 mt-auto">
                          {ROTAS.map(rota => {
                            const r = ROTA_INFO[rota];
                            const m = members.find(x => x.rota === rota);
                            return (
                              <li key={rota} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                                <div className="flex items-center gap-2">
                                  <div className={`w-1.5 h-1.5 rounded-full ${t.dotCls}`} />
                                  <span className={`text-sm ${m ? 'text-text font-medium' : 'text-muted italic'}`}>
                                    {m ? m.nome : 'Vaga aberta'}
                                  </span>
                                </div>
                                <span className={`rota-badge rota-${rota} text-[0.6rem] px-1.5 py-0.5`}>
                                  {r?.emoji || '❓'} {r?.label || rota}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </motion.div>
                    );
                  })
                ) : (
                  <div className="col-span-full text-center py-20 bg-surface/50 border border-dashed border-border rounded-2xl">
                    <div className="text-4xl mb-4 opacity-50">🎯</div>
                    <p className="text-muted">Classifique atletas em todas as 5 rotas de uma divisão para liberar o sorteio.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* --- PAGE: MERCADO --- */}
          {activeTab === 'mercado' && (
            <motion.div
              key="mercado"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <h1 className="font-display text-3xl font-bold tracking-wider uppercase mb-1">Mercado de Transferências</h1>
              <p className="text-muted text-sm mb-8">Patrocinadores podem enviar propostas para os jogadores em destaque</p>

              <div className="flex flex-wrap gap-2 mb-8">
                <button 
                  onClick={() => setFiltroMercado('')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border ${
                    filtroMercado === '' ? 'bg-accent text-black border-accent' : 'bg-surface text-muted border-border hover:border-white/20'
                  }`}
                >
                  Todos
                </button>
                {TIER_ORDER.map(tier => {
                  const t = TIER_INFO[tier];
                  const isActive = filtroMercado === tier;
                  const tierColors: Record<Tier, string> = {
                    fogo: isActive ? 'bg-fogo text-black border-fogo' : 'hover:border-fogo/40',
                    terra: isActive ? 'bg-terra text-black border-terra' : 'hover:border-terra/40',
                    agua: isActive ? 'bg-agua text-black border-agua' : 'hover:border-agua/40',
                    ar: isActive ? 'bg-ar text-black border-ar' : 'hover:border-ar/40'
                  };

                  return (
                    <button
                      key={tier}
                      onClick={() => setFiltroMercado(tier)}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border ${
                        isActive ? tierColors[tier] : `bg-surface text-muted border-border ${tierColors[tier]}`
                      }`}
                    >
                      {t?.emoji || '❓'} {t?.label || tier}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {players
                  .filter(p => p.destaque && p.tier && p.status === 'approved')
                  .filter(p => !filtroMercado || p.tier === filtroMercado)
                  .map(p => {
                    const t = TIER_INFO[p.tier!];
                    const r = ROTA_INFO[p.rota];
                    const propostasCount = propostas.filter(pr => pr.jogadorId === p.id).length;
                    const pendentesCount = propostas.filter(pr => pr.jogadorId === p.id && pr.status === 'pendente').length;

                    const tierColorClass = p.tier === 'fogo' ? 'text-fogo' : p.tier === 'terra' ? 'text-terra' : p.tier === 'agua' ? 'text-agua' : 'text-ar';

                    return (
                      <motion.div
                        key={p.id}
                        whileHover={{ y: -5 }}
                        className={`bg-surface border border-border rounded-2xl overflow-hidden group transition-all hover:shadow-2xl hover:shadow-black/50`}
                      >
                        <div className={`p-6 flex flex-col items-center gap-3 relative ${tierColorClass}`}>
                          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-current to-transparent opacity-50" />
                          <div className={`w-16 h-16 rounded-full flex items-center justify-center font-display text-2xl font-bold border-2 overflow-hidden ${
                            p.tier === 'fogo' ? 'bg-fogo/10 border-fogo/35 text-fogo' :
                            p.tier === 'terra' ? 'bg-terra/10 border-terra/35 text-terra' :
                            p.tier === 'agua' ? 'bg-agua/10 border-agua/35 text-agua' :
                            'bg-ar/10 border-ar/35 text-ar'
                          }`}>
                            {p.avatar_url ? (
                              <img src={p.avatar_url} alt={p.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : p.character_url ? (
                              <img src={p.character_url} alt={p.nome} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : p.tier && TIER_INFO[p.tier]?.character ? (
                              <img src={TIER_INFO[p.tier].character} alt={p.nome} className="w-full h-full object-cover opacity-80" referrerPolicy="no-referrer" />
                            ) : (
                              p.nome.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
                            )}
                          </div>
                          <div className="text-center">
                            <div className="font-display font-bold text-base tracking-wide mb-2">{p.nome}</div>
                            <div className="flex gap-1 justify-center">
                              <div className="flex gap-1 flex-wrap justify-center">
                              {p.rotas && p.rotas.length > 0 ? p.rotas.map(r => (
                                <span key={r} className={`rota-badge rota-${r} text-[0.6rem]`}>
                                  {ROTA_INFO[r]?.emoji} {ROTA_INFO[r]?.label}
                                </span>
                              )) : (
                                <span className={`rota-badge rota-${p.rota} text-[0.6rem]`}>{ROTA_INFO[p.rota]?.emoji} {ROTA_INFO[p.rota]?.label}</span>
                              )}
                            </div>
                              {p.tier && (
                                <span className={`tier-badge tier-${p.tier} text-[0.6rem]`}>{t?.emoji || '❓'} {t?.label || p.tier}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="border-t border-border p-4 flex items-center justify-between bg-black/10">
                          <div className="font-mono text-[0.65rem] text-muted">
                            {propostasCount > 0 ? (
                              <>
                                <span className="text-pendente font-bold">{propostasCount}</span> proposta{propostasCount > 1 ? 's' : ''}
                                {pendentesCount > 0 && <span className="text-pendente"> · {pendentesCount} pendente</span>}
                              </>
                            ) : 'Sem propostas'}
                          </div>
                          <button 
                            onClick={() => setPropostaPlayerId(p.id)}
                            className="bg-accent text-black font-bold text-[0.7rem] uppercase tracking-wider px-4 py-1.5 rounded hover:brightness-110 transition-all"
                          >
                            Propor →
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                {players.filter(p => p.destaque && p.tier && p.status === 'approved').length === 0 && (
                  <div className="col-span-full text-center py-20">
                    <div className="text-5xl mb-4 opacity-30">🏪</div>
                    <p className="text-muted">Nenhum jogador disponível no mercado.</p>
                    <p className="text-muted text-xs mt-1">Marque atletas como destaque no painel admin.</p>
                  </div>
                )}
              </div>

              {/* Propostas Admin */}
              {isUserAdmin && (
                <div className="mt-16 border-t border-border pt-6">
                  <button 
                    onClick={() => setIsPropostasAdminOpen(!isPropostasAdminOpen)}
                    className="flex items-center gap-2 text-muted font-mono text-[0.7rem] uppercase tracking-widest hover:text-pendente transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" /> Propostas Recebidas 
                    {propostas.filter(p => p.status === 'pendente').length > 0 && (
                      <span className="bg-pendente/20 text-pendente px-2 rounded-full text-[0.6rem] font-bold">
                        {propostas.filter(p => p.status === 'pendente').length}
                      </span>
                    )}
                  </button>
                  {isPropostasAdminOpen && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-6 space-y-4"
                    >
                      <h3 className="font-display text-lg font-bold tracking-wider uppercase">Gestão de Propostas</h3>
                      <div className="grid grid-cols-1 gap-4">
                        {propostas.length > 0 ? (
                          [...propostas].reverse().map(pr => (
                            <div 
                              key={pr.id} 
                              className={`tech-card p-5 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 ${
                                pr.status === 'pendente' ? 'border-l-pendente' : pr.status === 'aceita' ? 'border-l-green-500' : 'border-l-fogo opacity-60'
                              }`}
                            >
                              <div className="space-y-1">
                                <div className="font-bold text-sm flex items-center gap-2">
                                  <ShoppingCart className="w-4 h-4 text-muted" /> {pr.patrocinador}
                                </div>
                                <div className="font-mono text-green-500 text-sm font-bold">R$ {pr.valor}</div>
                                <div className="text-xs text-muted flex items-center gap-2">
                                  <MessageSquare className="w-3 h-3" /> {pr.contato}
                                </div>
                                <div className="text-[0.65rem] text-accent font-medium mt-1">
                                  👤 {pr.jogadorNome} · {pr.data}
                                </div>
                              </div>
                              <div className="flex flex-col items-end gap-3">
                                <span className={`text-[0.6rem] font-mono font-bold uppercase px-2 py-1 rounded border ${
                                  pr.status === 'pendente' ? 'bg-pendente/15 text-pendente border-pendente/30' :
                                  pr.status === 'aceita' ? 'bg-green-500/15 text-green-500 border-green-500/30' :
                                  'bg-fogo/15 text-fogo border-fogo/30'
                                }`}>
                                  {pr.status === 'pendente' ? 'Pendente' : pr.status === 'aceita' ? 'Aceita ✔' : 'Recusada ✖'}
                                </span>
                                {pr.status === 'pendente' && (
                                  <div className="flex gap-2">
                                    <button 
                                      onClick={() => responderProposta(pr.id, 'aceita')}
                                      className="bg-green-500 text-black font-bold text-[0.65rem] uppercase px-3 py-1.5 rounded hover:brightness-110 transition-all"
                                    >
                                      Aceitar
                                    </button>
                                    <button 
                                      onClick={() => responderProposta(pr.id, 'recusada')}
                                      className="bg-fogo/15 border border-fogo/30 text-fogo font-bold text-[0.65rem] uppercase px-3 py-1.5 rounded hover:bg-fogo/25 transition-all"
                                    >
                                      Recusar
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-muted text-sm italic py-4">Nenhuma proposta recebida ainda.</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* --- PAGE: TAWR --- */}
          {activeTab === 'tawr' && (
            <motion.div
              key="tawr"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-12"
            >
              {/* Hero */}
              <div className="tawr-hero p-8 md:p-16 text-center relative">
                <div className="inline-block font-mono text-[0.65rem] tracking-[4px] text-tawr-gold border border-tawr-gold/40 px-4 py-1 rounded-full uppercase mb-6">
                  🏆 Torneio Oficial · América Latina
                </div>
                <h1 className="font-display text-6xl md:text-8xl font-bold tracking-[10px] uppercase bg-gradient-to-b from-yellow-400 via-tawr-gold to-yellow-800 bg-clip-text text-transparent leading-none mb-4">
                  TAWR
                </h1>
                <p className="font-mono text-sm text-white/50 tracking-[3px] uppercase mb-10">Torneio das Américas de Wild Rift</p>
                
                <div className="flex flex-wrap justify-center gap-8 md:gap-16">
                  {[
                    { val: '6', label: 'Edições' },
                    { val: '8', label: 'Países já participaram' },
                    { val: '900+', label: 'Atletas totais' },
                    { val: 'R$15k+', label: 'Premiação já paga' },
                  ].map(s => (
                    <div key={s.label} className="text-center">
                      <div className="font-display text-3xl font-bold text-tawr-gold leading-none">{s.val}</div>
                      <div className="text-[0.6rem] text-white/40 uppercase tracking-widest mt-2">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Next Edition */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-tawr-gold font-display text-lg font-bold tracking-widest uppercase">
                  <Calendar className="w-5 h-5" /> Próxima Edição TAWR — Previsão
                  <div className="flex-1 h-px bg-tawr-gold/15" />
                </div>
                <div className="bg-tawr-gold/5 border border-tawr-gold/20 rounded-2xl p-6 md:p-10 flex flex-col md:flex-row items-center gap-8 md:gap-12">
                  <div className="text-center min-w-[120px]">
                    <div className="font-display text-6xl font-bold text-tawr-gold leading-none">20</div>
                    <div className="font-mono text-xs text-white/50 tracking-widest uppercase mt-2"> Setembro · 2026</div>
                  </div>
                  <div className="hidden md:block w-px h-20 bg-tawr-gold/20" />
                  <div className="flex-1 text-center md:text-left">
                    <h3 className="font-display text-2xl font-bold text-tawr-gold tracking-wide mb-2">TAWR 7ª edição </h3>
                    <p className="text-muted text-sm leading-relaxed mb-6">
                      Fase de grupos + eliminatórias. Inscrições abertas até <strong className="text-tawr-gold">10 de Setembro</strong>. Formato 5v5 + vagas de torneios parceiros.
                    </p>
                    <div className="flex flex-wrap justify-center md:justify-start gap-4">
                      {[
                        { val: timeLeft.dias, label: 'Dias' },
                        { val: timeLeft.horas, label: 'Horas' },
                        { val: timeLeft.min, label: 'Min' },
                        { val: timeLeft.seg, label: 'Seg' },
                      ].map(c => (
                        <div key={c.label} className="text-center min-w-[60px]">
                          <div className="font-mono text-2xl text-text leading-none">{String(c.val).padStart(2, '0')}</div>
                          <div className="text-[0.6rem] text-muted uppercase tracking-widest mt-1">{c.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tournament Calendar */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-tawr-gold font-display text-lg font-bold tracking-widest uppercase">
                  <Clock className="w-5 h-5" /> Calendário de Torneios da TAWR, Parceiros e Oficiais
                  <div className="flex-1 h-px bg-tawr-gold/15" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {calendarEvents.map((event, idx) => {
                    const getStatus = (s: string) => {
                      if (s === 'open') return { label: 'Inscrições Abertas', icon: '📝', color: 'text-green-400' };
                      if (s === 'ongoing' || s === 'in progress') return { label: 'Em Andamento', icon: '⚔️', color: 'text-yellow-400' };
                      if (s === 'closed') return { label: 'Encerrado', icon: '🔒', color: 'text-red-400' };
                      return { label: 'Em Breve', icon: '⏳', color: 'text-muted' };
                    };
                    const status = getStatus(event.status);
                    
                    return (
                      <div key={event.id || idx} className={`bg-surface border ${event.color} p-4 rounded-xl flex items-center gap-4 hover:bg-white/5 transition-colors group cursor-default relative overflow-hidden`}>
                        {event.is_previsao && (
                          <div className="absolute top-0 right-0 bg-white/10 px-2 py-0.5 rounded-bl text-[0.5rem] font-bold uppercase tracking-tight opacity-50">Previsão</div>
                        )}
                        <div className="text-center min-w-[70px] border-r border-white/10 pr-4">
                          <div className="font-display text-lg font-bold leading-none">{event.date.split(' ')[0]}</div>
                          <div className="text-[0.6rem] uppercase tracking-tighter opacity-70 mt-1 font-mono">{event.date.split(' ')[event.date.split(' ').length - 1]}</div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-display font-bold text-sm truncate group-hover:text-white transition-colors">{event.name}</div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-[0.55rem] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-white/5 border border-white/10 rounded whitespace-nowrap opacity-70">
                              {event.type}
                            </span>
                            <span className={`text-[0.55rem] font-bold uppercase tracking-widest flex items-center gap-1 ${status.color}`}>
                              {status.icon} {status.label}
                            </span>
                          </div>
                          <div className="text-[0.6rem] text-muted uppercase tracking-widest truncate mt-1">{event.org}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-[0.6rem] text-muted italic text-center">Torneios listados são de parceiros e podem garantir vagas diretas para a TAWR.</p>
              </div>

              {/* Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { icon: <FileText />, label: 'Inscrição', desc: 'Formulário oficial para inscrever seu time na TAWR VII', color: 'text-agua', border: 'border-agua/25', url: 'https://chat.whatsapp.com/FEFCQKpv0a41t6R2LG8Os7' },
                  { icon: <Sword />, label: 'Grupo Scrim', desc: 'WhatsApp para organizar partidas treino entre times', color: 'text-selva', border: 'border-selva/25', url: 'https://chat.whatsapp.com/JBuIPUh7LLq7AioEJN5Gon' },
                  { icon: <Target />, label: 'Recrutamento', desc: 'WhatsApp para jogadores que buscam equipe ou completar lineup', color: 'text-ar', border: 'border-ar/25', url: 'https://chat.whatsapp.com/J61x4pxwFhc21cAX8Hkqhd?mode=gi_t' },
                  { icon: <ShoppingCart />, label: 'Patrocínio', desc: 'WhatsApp direto com a organização para propostas comerciais', color: 'text-tawr-gold', border: 'border-tawr-gold/25', url: 'https://wa.me/5521993366033' },
                  { icon: <FileText />, label: 'Regulamento', desc: 'PDF completo com regras, formato e critérios da competição', color: 'text-topo', border: 'border-topo/25', url: 'https://drive.google.com/file/d/1bTXB0MBddpqUQozH3o2oLVmpKA-F2p3u/view?usp=drivesdk' },
                ].map(l => (
                  <a 
                    key={l.label}
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`bg-surface border ${l.border} p-6 rounded-2xl text-left group hover:-translate-y-1 transition-all hover:shadow-xl hover:shadow-black/40 flex flex-col h-full`}
                  >
                    <div className={`text-2xl mb-4 ${l.color}`}>{l.icon}</div>
                    <div className={`font-display text-lg font-bold tracking-wider uppercase mb-2 ${l.color}`}>{l.label}</div>
                    <p className="text-muted text-xs leading-relaxed mb-6">{l.desc}</p>
                    <div className="mt-auto flex items-center gap-1 text-muted text-[0.65rem] font-bold uppercase tracking-widest group-hover:text-text transition-colors">
                      Acessar <ChevronRight className="w-3 h-3" />
                    </div>
                  </a>
                ))}
              </div>

              {/* History & Hall of Fame */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="flex items-center gap-3 text-tawr-gold font-display text-lg font-bold tracking-widest uppercase">
                    <MessageSquare className="w-5 h-5" /> Nossa História
                    <div className="flex-1 h-px bg-tawr-gold/15" />
                  </div>
                  <div className="bg-surface border border-border p-8 rounded-2xl text-sm text-text/70 leading-loose space-y-4 tawr-history-bg">
                    <p>
                      A <strong className="text-tawr-gold">TAWR</strong> nasceu em 2023 de uma ideia simples: criar um espaço competitivo de verdade para os jogadores de Wild Rift. O que começou como uma iniciativa regional em São Paulo cresceu organicamente, movida pelo interesse de equipes e pela própria comunidade que manteve viva a chama da competição quando o cenário parecia estagnado.
                    </p>
                    <p>
                      Na primeira edição, com apenas <strong>16 times</strong>, o projeto ainda se chamava PWR. Com o sucesso e a demanda crescente na segunda e terceira edições, evoluímos para Liga Brasileira de Wild Rift (LBWR). No final de 2025, visando parcerias oficiais e a internacionalização, nos transformamos no Torneio das Américas de Wild Rift (TAWR), unindo o cenário do LAS (América Latina Sul).
                    </p>
                    <p>
                      Hoje, orgulhamo-nos de ter recebido equipes de <strong>8 países diferentes</strong>. Contamos com o apoio sólido de patrocinadores e uma parceria de longa data com a <strong>CN Targon</strong>, alcançando os maiores números do cenário amador: picos de <strong>1.000 espectadores ao vivo</strong> e mais de <strong>R$ 15.000</strong> distribuídos em premiações.
                    </p>
                    <p>
                      A nossa missão é clara: <strong className="text-tawr-gold">revelar os próximos grandes talentos</strong> do Wild Rift, não importa a nacionalidade, movidos por uma comunidade que move o cenário.
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center gap-3 text-tawr-gold font-display text-lg font-bold tracking-widest uppercase">
                    <Trophy className="w-5 h-5" /> Histórico de Campeões
                    <div className="flex-1 h-px bg-tawr-gold/15" />
                  </div>
                  <div className="space-y-4">
                    {[
                      { ed: 'TAWR I (PWR) · 2023', camp: 'Made In China - MIC', info: 'Maio · 2023 · 16 times' },
                      { ed: 'TAWR II (PWR) · 2023', camp: 'Exotic', info: 'Agosto · 2023 · 20 times' },
                      { ed: 'TAWR III (LBWR) · 2023', camp: 'Academia Targon', info: 'Novembro · 2023 · 20 times' },
                      { ed: 'TAWR IV (TAWR) · 2024', camp: 'Platanitos de kush - (LAS)', info: 'Outubro · 2024 · 32 times' },
                      { ed: 'TAWR V (TAWR) · 2025', camp: 'GNS Hello Kitty Fans', info: 'Fevereiro · 2025 · +40 times' },
                      { ed: 'TAWR VI (TAWR) · 2025', camp: 'Genesis CN', info: 'Agosto · 2025 · +55 times' },
                    ].map(h => (
                      <div key={h.ed} className="bg-surface2 border border-border p-5 rounded-xl relative overflow-hidden group hover:border-tawr-gold/30 transition-all">
                        <div className="absolute top-0 left-0 w-1 h-full bg-tawr-gold/30" />
                        <Trophy className="absolute top-4 right-4 w-6 h-6 text-tawr-gold/20 group-hover:text-tawr-gold/40 transition-all" />
                        <div className="font-mono text-[0.65rem] text-tawr-gold tracking-widest uppercase mb-1">{h.ed}</div>
                        <div className="font-display text-xl font-bold tracking-wide mb-1">{h.camp}</div>
                        <div className="text-xs text-muted">{h.info}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Partners */}
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-tawr-gold font-display text-lg font-bold tracking-widest uppercase">
                  <Users className="w-5 h-5" /> Parceiros & Patrocinadores
                  <div className="flex-1 h-px bg-tawr-gold/15" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {[...partners]
                    .sort((a, b) => (a.destaque === b.destaque ? 0 : a.destaque ? -1 : 1))
                    .map(p => {
                      const initials = p.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
                      const fallbackAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${p.name}&backgroundColor=c0a080`;
                      
                      return (
                        <a 
                          key={p.id}
                          href={p.url}
                          target="_blank"
                          rel="noreferrer"
                          className={`bg-surface2 border ${p.destaque ? 'border-tawr-gold/40 shadow-lg shadow-tawr-gold/5' : 'border-border'} p-4 rounded-xl hover:-translate-y-1 transition-all group flex flex-col items-center justify-center text-center gap-3 h-full relative`}
                        >
                          <div className="w-14 h-14 overflow-hidden rounded-lg bg-black/20 flex items-center justify-center relative">
                            {/* We use a hidden backup image to check if the main one fails */}
                            <img 
                              src={p.logo_url || fallbackAvatar} 
                              alt={p.name} 
                              className="w-full h-full object-contain" 
                              referrerPolicy="no-referrer" 
                              onError={(e) => {
                                const target = e.currentTarget;
                                if (target.src !== fallbackAvatar) {
                                  target.src = fallbackAvatar;
                                }
                              }}
                            />
                          </div>
                          <div className="space-y-1">
                            <div className="text-[0.65rem] md:text-[0.7rem] font-bold uppercase tracking-wider group-hover:text-tawr-gold transition-colors">{p.name}</div>
                            {p.destaque && <div className="text-[0.5rem] font-bold text-tawr-gold uppercase tracking-tighter flex items-center justify-center gap-0.5"><Star className="w-2 h-2" /> Destaque</div>}
                          </div>
                        </a>
                      );
                    })}
                  <button 
                    onClick={() => window.open('https://wa.me/5521993366033', '_blank')}
                    className="bg-surface2 border border-dashed border-border p-4 rounded-xl text-[0.7rem] font-bold text-muted hover:text-text hover:border-text transition-all flex flex-col items-center justify-center gap-2"
                  >
                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">+</div>
                    SEJA PARCEIRO
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* --- MODALS --- */}
      <AnimatePresence>
        {/* Partner Edit/Add Modal */}
        {isPartnerFormOpen && editingPartner && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsPartnerFormOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="tech-card p-6 md:p-8 rounded-2xl w-full max-w-lg mx-auto relative z-10 max-h-[95vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-xl font-bold tracking-widest uppercase">
                  {editingPartner.id ? 'Editar Parceiro' : 'Novo Parceiro'}
                </h3>
                <button onClick={() => setIsPartnerFormOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-muted transition-colors">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={addOrUpdatePartner} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Nome do Parceiro</label>
                  <input 
                    type="text" 
                    value={editingPartner.name}
                    onChange={(e) => setEditingPartner({...editingPartner, name: e.target.value})}
                    placeholder="Ex: CN Targon"
                    required
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-2 text-sm focus:border-accent outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Link Instagram</label>
                  <input 
                    type="url" 
                    value={editingPartner.url}
                    onChange={(e) => setEditingPartner({...editingPartner, url: e.target.value})}
                    placeholder="https://instagram.com/..."
                    required
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-2 text-sm focus:border-accent outline-none"
                  />
                </div>
                  <div className="flex items-center gap-2 py-2">
                  <input 
                    type="checkbox" 
                    id="isDestaque"
                    checked={editingPartner.destaque}
                    onChange={(e) => setEditingPartner({...editingPartner, destaque: e.target.checked})}
                    className="accent-tawr-gold w-4 h-4"
                  />
                  <label htmlFor="isDestaque" className="text-[0.65rem] text-muted uppercase tracking-widest font-bold cursor-pointer">Marcar como Destaque</label>
                </div>
                <div className="pt-4">
                  <button type="submit" className="tech-button tech-button-primary w-full py-3">
                    {editingPartner.id ? 'Salvar Alterações' : 'Adicionar Parceiro'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Event Edit/Add Modal */}
        {isEventFormOpen && editingEvent && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsEventFormOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="tech-card p-6 md:p-8 rounded-2xl w-full max-w-lg mx-auto relative z-10 max-h-[95vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-xl font-bold tracking-widest uppercase">
                  {editingEvent.id ? 'Editar Evento' : 'Novo Torneio'}
                </h3>
                <button onClick={() => setIsEventFormOpen(false)} className="p-2 hover:bg-white/10 rounded-full text-muted transition-colors">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={addOrUpdateEvent} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 col-span-1">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Data (ex: 20 Set)</label>
                  <input 
                    type="text" 
                    value={editingEvent.date}
                    onChange={(e) => setEditingEvent({...editingEvent, date: e.target.value})}
                    placeholder="20 Set"
                    required
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-2 text-sm focus:border-accent outline-none font-mono"
                  />
                </div>
                <div className="space-y-2 col-span-1">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Status</label>
                  <select 
                    value={editingEvent.status}
                    onChange={(e) => setEditingEvent({...editingEvent, status: e.target.value as any})}
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-2 text-sm focus:border-accent outline-none"
                  >
                    <option value="open">Aberto (📝)</option>
                    <option value="in progress">Em Andamento (⚔️)</option>
                    <option value="upcoming">Em Breve (⏳)</option>
                    <option value="closed">Encerrado (🔒)</option>
                  </select>
                </div>
                <div className="space-y-2 col-span-full">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Nome do Torneio</label>
                  <input 
                    type="text" 
                    value={editingEvent.name}
                    onChange={(e) => setEditingEvent({...editingEvent, name: e.target.value})}
                    placeholder="TAWR VIII"
                    required
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-2 text-sm focus:border-accent outline-none font-display font-bold"
                  />
                </div>
                <div className="space-y-2 col-span-full">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Organizador</label>
                  <input 
                    type="text" 
                    value={editingEvent.org}
                    onChange={(e) => setEditingEvent({...editingEvent, org: e.target.value})}
                    placeholder="CN Targon"
                    required
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-2 text-sm focus:border-accent outline-none"
                  />
                </div>
                <div className="space-y-2 col-span-1">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Tipo de Competição</label>
                  <input 
                    type="text" 
                    value={editingEvent.type}
                    onChange={(e) => setEditingEvent({...editingEvent, type: e.target.value})}
                    placeholder="Qualificatório"
                    required
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-2 text-sm focus:border-accent outline-none"
                  />
                </div>
                <div className="space-y-2 col-span-1">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Estilo Visual (Borda)</label>
                  <select 
                    value={editingEvent.color}
                    onChange={(e) => setEditingEvent({...editingEvent, color: e.target.value})}
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-2 text-sm focus:border-accent outline-none"
                  >
                    <option value="border-agua/30 text-agua">Azul (Água)</option>
                    <option value="border-fogo/30 text-fogo">Vermelho (Fogo)</option>
                    <option value="border-ar/30 text-ar">Ciano (Ar)</option>
                    <option value="border-terra/30 text-terra">Marrom (Terra)</option>
                    <option value="border-tawr-gold/30 text-tawr-gold">Ouro (TAWR)</option>
                    <option value="border-selva/30 text-selva">Verde (Selva)</option>
                    <option value="border-atirador/30 text-atirador">Laranja (Atirador)</option>
                  </select>
                </div>
                <div className="col-span-full flex items-center gap-2 mt-2">
                  <input 
                    type="checkbox" 
                    id="is_previsao"
                    checked={editingEvent.is_previsao}
                    onChange={(e) => setEditingEvent({...editingEvent, is_previsao: e.target.checked})}
                    className="accent-accent"
                  />
                  <label htmlFor="is_previsao" className="text-[0.65rem] text-muted uppercase tracking-widest font-bold cursor-pointer">Marcar como Previsão</label>
                </div>
                <div className="col-span-full pt-4">
                  <button type="submit" className="tech-button tech-button-primary w-full py-3">
                    {editingEvent.id ? 'Salvar Alterações' : 'Criar Evento'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
        {showAdminLogin && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowAdminLogin(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="tech-card p-6 md:p-8 rounded-2xl w-full max-w-sm mx-auto relative z-10 max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex flex-col items-center text-center mb-6">
                <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center text-accent mb-4">
                  <Shield className="w-6 h-6" />
                </div>
                <h3 className="font-display text-2xl font-bold tracking-widest uppercase">Acesso Restrito</h3>
                <p className="text-muted text-xs mt-2">Área exclusiva para administradores CN Targon</p>
              </div>
              
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[0.65rem] text-muted uppercase tracking-widest font-bold">Chave de Acesso</label>
                  <input 
                    type="password" 
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="w-full bg-surface2 border border-border rounded-md px-4 py-3 text-sm focus:border-accent outline-none font-mono"
                    autoFocus
                  />
                </div>
                <button type="submit" className="tech-button tech-button-primary w-full py-3">
                  Autenticar Sistema
                </button>
                <button 
                  type="button"
                  onClick={() => setShowAdminLogin(false)}
                  className="w-full text-[0.65rem] text-muted uppercase tracking-widest font-bold hover:text-text transition-colors mt-2"
                >
                  Cancelar
                </button>
              </form>
            </motion.div>
          </div>
        )}

        {/* Classify Modal */}
        {classifyPlayerId !== null && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setClassifyPlayerId(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="tech-card p-6 md:p-8 rounded-2xl w-full max-w-md mx-auto relative z-10 max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              {players.find(p => p.id === classifyPlayerId) ? (
                <>
                  <h3 className="font-display text-xl font-bold tracking-wide mb-2">Classificar Atleta</h3>
                  <p className="text-muted text-sm mb-6">
                    {players.find(p => p.id === classifyPlayerId)?.nome} — {ROTA_INFO[players.find(p => p.id === classifyPlayerId)?.rota!]?.emoji || '❓'} {ROTA_INFO[players.find(p => p.id === classifyPlayerId)?.rota!]?.label || 'Rota'}
                  </p>

                  <div className="flex items-center gap-4 mb-6 p-4 bg-white/5 rounded-xl border border-white/10">
                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-accent/30 bg-surface flex items-center justify-center">
                      {selectedCharacterUrl ? (
                        <img src={selectedCharacterUrl} alt="" className="w-full h-full object-cover" />
                      ) : TIER_INFO[classifyTier]?.character ? (
                        <img src={TIER_INFO[classifyTier].character} alt="" className="w-full h-full object-cover opacity-60" />
                      ) : (
                        <span className="text-2xl">?</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs text-muted uppercase tracking-widest mb-1">Preview do Atleta</div>
                      <div className={`font-display font-bold text-lg ${
                        classifyTier === 'fogo' ? 'text-fogo' :
                        classifyTier === 'terra' ? 'text-terra' :
                        classifyTier === 'agua' ? 'text-agua' :
                        'text-ar'
                      }`}>
                        {TIER_INFO[classifyTier]?.emoji} {TIER_INFO[classifyTier]?.label}
                      </div>
                      <div className="text-[0.6rem] text-muted-foreground italic">
                        {selectedCharacterUrl ? 'Personagem Customizado' : 'Personagem Padrão do Elemento'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1 space-y-1">
                        <label className="text-[0.7rem] text-muted uppercase tracking-wider">Divisão Elemental</label>
                        <select 
                          value={classifyTier}
                          onChange={(e) => setClassifyTier(e.target.value as Tier)}
                          className="w-full bg-surface2 border border-border rounded-md px-3 py-2 text-sm focus:border-accent outline-none"
                        >
                          {TIER_ORDER.map(t => (
                            <option key={t} value={t}>{TIER_INFO[t]?.emoji || '❓'} {TIER_INFO[t]?.label || t}</option>
                          ))}
                        </select>
                      </div>
                      <div className="flex-1 space-y-1">
                        <label className="text-[0.7rem] text-muted uppercase tracking-wider">Alterar Rotas (Admin)</label>
                        <div className="grid grid-cols-3 gap-2">
                          {ROTAS.map(r => {
                            const isSelected = classifyRotas.includes(r);
                            return (
                              <button
                                key={r}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    if (classifyRotas.length > 1) {
                                      setClassifyRotas(classifyRotas.filter(x => x !== r));
                                    }
                                  } else {
                                    setClassifyRotas([...classifyRotas, r]);
                                  }
                                }}
                                className={`flex items-center gap-1 px-2 py-1.5 rounded border text-[0.65rem] transition-all ${
                                  isSelected 
                                    ? 'bg-accent/20 border-accent text-accent' 
                                    : 'bg-surface2 border-border text-muted hover:border-white/20'
                                }`}
                              >
                                {ROTA_INFO[r]?.emoji} {ROTA_INFO[r]?.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[0.7rem] text-muted uppercase tracking-wider">Personagem Customizado</label>
                        {selectedCharacterUrl && (
                          <button 
                            onClick={() => setSelectedCharacterUrl(null)}
                            className="text-[0.6rem] text-fogo hover:underline"
                          >
                            Remover Customização
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                        <input 
                          type="text"
                          placeholder="Buscar campeão..."
                          value={championSearch}
                          onChange={(e) => setChampionSearch(e.target.value)}
                          className="w-full bg-surface2 border border-border rounded-md pl-10 pr-3 py-2 text-sm focus:border-accent outline-none"
                        />
                      </div>
                      
                      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-40 overflow-y-auto p-2 bg-black/20 rounded-lg border border-white/5 custom-scrollbar">
                        {champions.length === 0 ? (
                          <div className="col-span-5 py-8 text-center text-xs text-muted animate-pulse">
                            Carregando campeões...
                          </div>
                        ) : champions
                          .filter(c => c.name.toLowerCase().includes(championSearch.toLowerCase()))
                          .map(c => (
                            <button
                              key={c.name}
                              onClick={() => setSelectedCharacterUrl(c.image)}
                              className={`relative group aspect-square rounded-md overflow-hidden border-2 transition-all ${
                                selectedCharacterUrl === c.image ? 'border-accent scale-95' : 'border-transparent hover:border-white/20'
                              }`}
                              title={c.name}
                            >
                              <img src={c.image} alt={c.name} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="text-[0.5rem] text-white font-bold text-center px-1">{c.name}</span>
                              </div>
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>
                    <div className="flex gap-3 pt-2">
                      <button 
                        onClick={confirmClassify}
                        className="flex-1 tech-button tech-button-primary py-2"
                      >
                        Confirmar
                      </button>
                      <button 
                        onClick={() => setClassifyPlayerId(null)}
                        className="flex-1 tech-button py-2"
                      >
                        Cancelar
                      </button>
                    </div>
                  </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted">Atleta não encontrado.</p>
                  <button onClick={() => setClassifyPlayerId(null)} className="tech-button mt-4">Fechar</button>
                </div>
              )}
            </motion.div>
          </div>
        )}

        {/* Proposta Modal */}
        {propostaPlayerId !== null && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setPropostaPlayerId(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="tech-card p-6 md:p-8 rounded-2xl w-full max-w-md mx-auto relative z-10 max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              {players.find(p => p.id === propostaPlayerId) ? (
                <>
                  <h3 className="font-display text-xl font-bold tracking-wide mb-1">Enviar Proposta</h3>
                  <p className="text-muted text-sm mb-6">Interesse no atleta {players.find(p => p.id === propostaPlayerId)?.nome}</p>
                  
                  <form onSubmit={handleProposta} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[0.7rem] text-muted uppercase tracking-wider">Seu Nome / Patrocinador *</label>
                      <input 
                        name="patrocinador" 
                        type="text" 
                        placeholder="Ex: GG Energy" 
                        className="w-full bg-surface2 border border-border rounded-md px-3 py-2 text-sm focus:border-accent outline-none" 
                        required 
                        minLength={2}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[0.7rem] text-muted uppercase tracking-wider">Contato (Discord / WhatsApp) *</label>
                      <input 
                        name="contato" 
                        type="text" 
                        placeholder="Ex: discord#1234" 
                        className="w-full bg-surface2 border border-border rounded-md px-3 py-2 text-sm focus:border-accent outline-none" 
                        required 
                        minLength={5}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[0.7rem] text-muted uppercase tracking-wider">Valor da Proposta (R$) *</label>
                      <input 
                        name="valor" 
                        type="text" 
                        placeholder="Ex: 500,00" 
                        className="w-full bg-surface2 border border-border rounded-md px-3 py-2 text-sm focus:border-accent outline-none" 
                        required 
                      />
                    </div>
                    <div className="flex gap-3 pt-2">
                      <button 
                        type="submit" 
                        disabled={isSubmitting}
                        className={`flex-1 tech-button tech-button-primary py-2 flex items-center justify-center gap-2 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {isSubmitting ? 'Enviando...' : 'Enviar Proposta'}
                      </button>
                      <button 
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => setPropostaPlayerId(null)}
                        className="flex-1 tech-button py-2"
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted">Atleta não encontrado.</p>
                  <button onClick={() => setPropostaPlayerId(null)} className="tech-button mt-4">Fechar</button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className="fixed bottom-8 left-1/2 z-[200] bg-surface border border-accent/30 px-6 py-3 rounded-full shadow-2xl shadow-accent/20 flex items-center gap-3"
          >
            <span className="text-lg">{toast.icon}</span>
            <span className="text-sm font-bold tracking-wide">{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="relative z-10 py-12 pb-24 lg:pb-12 text-center text-muted text-[0.65rem] font-mono tracking-widest uppercase">
        © 2026 CN Targon · Todos os direitos reservados
      </footer>

      {/* Mobile Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-bg/90 backdrop-blur-xl border-t border-border px-2 py-3 flex items-center justify-around">
        {[
          { id: 'inscricao', label: 'Inscrição', icon: <FileText className="w-5 h-5" /> },
          { id: 'salas', label: 'Salas', icon: <Users className="w-5 h-5" /> },
          { id: 'mercado', label: 'Mercado', icon: <ShoppingCart className="w-5 h-5" /> },
          { id: 'tawr', label: 'TAWR', icon: <Trophy className="w-5 h-5" />, color: 'text-yellow-400' },
        ].filter(tab => tab.id !== 'salas' || isUserAdmin).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex flex-col items-center gap-1 transition-all ${
              activeTab === tab.id 
                ? (tab.color || 'text-accent') 
                : 'text-muted'
            }`}
          >
            {tab.icon}
            <span className="text-[0.6rem] font-bold uppercase tracking-tighter">{tab.label}</span>
          </button>
        ))}
      </div>

      <ChatAgent />
    </div>
  );
}
