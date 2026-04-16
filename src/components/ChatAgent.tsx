import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send, User, ExternalLink, Loader2 } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

const WHATSAPP_NUMBER = "5521993366033";
const WHATSAPP_LINK = `https://wa.me/${WHATSAPP_NUMBER}`;

const SYSTEM_PROMPT = `
Você é o Carecalvo 👨‍🦲, o Agente Automático da CN Targon, uma organização de seletivas e torneios de League of Legends.
Seu objetivo é ajudar os usuários com dúvidas sobre o site, as seletivas e a organização.

INFORMAÇÕES SOBRE A CN TARGON:
- Organização: CN Targon.
- Objetivo: Realizar seletivas e organizar times para torneios de LoL.
- Divisões Elementais (Níveis):
    - FOGO: Nível mais alto (High Elo/Competitivo avançado).
    - TERRA: Nível Médio-Alto.
    - ÁGUA: Nível Médio.
    - AR: Nível de Entrada/Iniciante no competitivo.
- Rotas: Topo, Selva, Meio, Atirador, Suporte.
- Seções do Site:
    - Inscrição: Onde novos atletas preenchem o formulário para participar.
    - Salas: Onde o admin organiza os sorteios 5v5 por divisão.
    - Mercado: Onde os atletas aprovados ficam visíveis para propostas.
    - TAWR: Área de ranking e torneios.

DIRETRIZES DE RESPOSTA:
1. Seja prestativo, educado e use uma linguagem voltada para a comunidade de LoL (mas profissional).
2. Se a pergunta for sobre como se inscrever, direcione para a aba "Inscrição".
3. Se a pergunta for sobre quando será o sorteio, explique que o admin realiza o sorteio quando as salas estão completas.
4. IMPORTANTE: Se o usuário fizer uma pergunta muito complexa, técnica ou "fora do padrão" que você não saiba responder com precisão, diga algo como: "Essa é uma dúvida bem específica! Por favor, aguarde um momento ou entre em contato direto pelo nosso WhatsApp que o Paulo Aidan responderá com mais calma."
5. Sempre ofereça o link do WhatsApp para suporte humano se necessário.

CONTATO HUMANO:
WhatsApp: ${WHATSAPP_NUMBER} (Paulo Aidan)
`;

interface Message {
  role: 'user' | 'model';
  text: string;
}

export const ChatAgent: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: 'Olá! Sou o Carecalvo 👨‍🦲, seu assistente da CN Targon. Como posso te ajudar hoje?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          ...history,
          { role: 'user', parts: [{ text: userMessage }] }
        ],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.7,
        }
      });

      const aiText = response.text || "Desculpe, tive um problema ao processar sua mensagem. Tente novamente ou chame no WhatsApp.";
      setMessages(prev => [...prev, { role: 'model', text: aiText }]);
    } catch (error) {
      console.error("Chat Error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Ocorreu um erro na comunicação. Você pode falar diretamente conosco no WhatsApp: " + WHATSAPP_LINK }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-accent text-white rounded-full shadow-lg shadow-accent/20 flex items-center justify-center z-[100] hover:scale-110 transition-transform active:scale-95 group"
        title="Falar com o Carecalvo 👨‍🦲"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ opacity: 0, rotate: -90 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: 90 }}
            >
              <X className="w-7 h-7" />
            </motion.div>
          ) : (
            <motion.div
              key="open"
              initial={{ opacity: 0, rotate: 90 }}
              animate={{ opacity: 1, rotate: 0 }}
              exit={{ opacity: 0, rotate: -90 }}
            >
              <MessageCircle className="w-7 h-7" />
            </motion.div>
          )}
        </AnimatePresence>
        {!isOpen && (
          <span className="absolute right-full mr-3 bg-surface2 border border-border px-3 py-1 rounded-md text-[0.65rem] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden sm:block">
            Dúvidas? Fale comigo!
          </span>
        )}
      </button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-4 sm:right-6 w-[calc(100vw-32px)] sm:w-[350px] h-[500px] max-h-[calc(100vh-120px)] bg-surface border border-border rounded-2xl shadow-2xl z-[100] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-3 md:p-4 border-b border-border bg-accent/5 flex items-center justify-between">
              <div className="flex items-center gap-2 md:gap-3">
                <div className="w-8 h-8 bg-accent/20 rounded-full flex items-center justify-center text-accent shrink-0">
                  <span className="text-base md:text-lg">👨‍🦲</span>
                </div>
                <div className="min-w-0">
                  <div className="text-[0.7rem] md:text-xs font-bold uppercase tracking-wider truncate">Carecalvo</div>
                  <div className="text-[0.55rem] md:text-[0.6rem] text-green-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse shrink-0" /> Online agora
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-white/5 rounded-md transition-colors shrink-0"
              >
                <X className="w-4 h-4 md:w-5 md:h-5 text-muted" />
              </button>
            </div>

            {/* Messages */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-grid-small"
            >
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                    m.role === 'user' 
                      ? 'bg-accent text-white rounded-tr-none' 
                      : 'bg-surface2 border border-border rounded-tl-none'
                  }`}>
                    {m.text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-surface2 border border-border p-3 rounded-2xl rounded-tl-none">
                    <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  </div>
                </div>
              )}
            </div>

            {/* Footer / Input */}
            <div className="p-3 md:p-4 border-t border-border bg-surface2/50">
              <form onSubmit={handleSend} className="flex gap-2">
                <input 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Digite sua dúvida..."
                  className="flex-1 bg-surface2 border border-border rounded-xl px-3 md:px-4 py-2 text-xs md:text-sm focus:border-accent outline-none min-w-0"
                />
                <button 
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="w-10 h-10 bg-accent text-white rounded-xl flex items-center justify-center disabled:opacity-50 hover:bg-accent/80 transition-colors shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              
              <a 
                href={WHATSAPP_LINK} 
                target="_blank" 
                rel="noreferrer"
                className="mt-3 flex items-center justify-center gap-2 text-[0.6rem] md:text-[0.65rem] text-muted hover:text-accent transition-colors uppercase font-bold tracking-widest text-center"
              >
                <span className="truncate">Falar com Humano no WhatsApp</span> <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
