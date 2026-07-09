// Hand-written typed API client for the Sinal backend (api-server at /api).
// The backend routes are hand-written (not OpenAPI codegen), so these hooks are
// the contract for the frontend. Import everything from "@/lib/api".

import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";

const API_BASE = "/api";

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(status: number, message: string, data: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  console.log("[MOCK API] Intercepting request to:", path);

  // A tiny delay to simulate network
  await new Promise(r => setTimeout(r, 200));

  let data: any = {};

  if (path === "/auth/me" || path.startsWith("/auth/login")) {
    data = { user: { userId: "mock-id", tenantId: "mock-tenant", email: "bruno.okamoto@example.com" } };
  } else if (path.startsWith("/auth/logout")) {
    data = { ok: true };
  } else if (path.includes("/metrics/overview")) {
    data = { received: 85240, sent: 43210, audios: 1250, audioMinutes: 1450.5 };
  } else if (path.includes("/metrics/private/categories")) {
    data = [
      { category: "Suporte Técnico", count: 420 },
      { category: "Vendas", count: 385 },
      { category: "Dúvidas Gerais", count: 245 },
      { category: "Financeiro", count: 150 },
      { category: "Parcerias", count: 90 },
      { category: "Outros", count: 40 }
    ];
  } else if (path.includes("/metrics/private/sentiment")) {
    data = [
      { sentiment: "positive", count: 820 },
      { sentiment: "neutral", count: 410 },
      { sentiment: "negative", count: 135 }
    ];
  } else if (path.includes("/metrics/private/volume-summary")) {
    data = { current: 1540, previous: 1280, pctChange: 20.3 };
  } else if (path.includes("/metrics/private/volume-compare")) {
    const series = [];
    for(let i=0; i<14; i++) {
        series.push({ offset: i, day: `2023-06-${(18-i).toString().padStart(2, '0')}`, current: Math.floor(100 + Math.random()*50), previous: Math.floor(80 + Math.random()*40) });
    }
    data = { days: 14, current: 1540, previous: 1280, pctChange: 20.3, series };
  } else if (path.includes("/metrics/private/volume")) {
    data = [];
    for(let i=14; i>=0; i--) {
        data.push({ day: `2023-06-${(18-i).toString().padStart(2, '0')}`, received: 80 + Math.floor(Math.random()*50), sent: 40 + Math.floor(Math.random()*30) });
    }
  } else if (path.includes("/contacts/vip")) {
    data = [
      { id: "1", display_name: "Igor", primary_phone: "+5511999990001", description: "Salvo no segundo cérebro", dominant_category: "Suporte Técnico", last_interaction_at: new Date().toISOString(), open_tasks: 2, labels: [{id:"l1", name:"Segundo Cérebro", color:"#0000FF"}] },
      { id: "2", display_name: "Luciano", primary_phone: "+5511999990002", description: "Salvo no segundo cérebro", dominant_category: "Vendas", last_interaction_at: new Date(Date.now()-86400000).toISOString(), open_tasks: 0, labels: [{id:"l1", name:"Segundo Cérebro", color:"#0000FF"}] },
      { id: "3", display_name: "Mariana Silva", primary_phone: "+5511999990003", description: "Cliente antigo", dominant_category: "Financeiro", last_interaction_at: new Date(Date.now()-186400000).toISOString(), open_tasks: 1, labels: [{id:"l3", name:"VIP", color:"#FFD700"}] },
      { id: "4", display_name: "Carlos Eduardo", primary_phone: "+5511999990004", description: "Fornecedor", dominant_category: "Parcerias", last_interaction_at: new Date().toISOString(), open_tasks: 0, labels: [] }
    ];
  } else if (path.includes("/metrics/private/response-time")) {
    data = { avg_minutes: 12.5, median_minutes: 8.0, sample: 1250, work_window: { start_hour: 9, end_hour: 18, tz: "America/Sao_Paulo", weekdays_only: true } };
  } else if (path.includes("/metrics/private/intelligence")) {
    data = [
      { topic: "Problema no login do sistema", count: 45, prev_count: 20, person_count: 32, people: [{name: "Igor", count: 3}, {name: "Mariana", count: 1}] },
      { topic: "Dúvidas sobre Supabase", count: 28, prev_count: 10, person_count: 15, people: [{name: "Luciano", count: 2}] },
      { topic: "Automação N8N travando", count: 18, prev_count: 5, person_count: 8, people: [] },
      { topic: "Pedido de reembolso", count: 12, prev_count: 15, person_count: 10, people: [] },
      { topic: "Nova funcionalidade pedida", count: 8, prev_count: 2, person_count: 5, people: [] }
    ];
  } else if (path.includes("/metrics/private/pending")) {
    data = [
      { chat_id: "c1", name: "WhatsApp Blá", contact_id: "c1", unanswered: true, last_text: "Queria saber mais sobre o N8N", last_at: new Date().toISOString(), category: "Vendas", summary: "Sem match no segundo cérebro", open_tasks: 0, tasks: [], reason: "unanswered" },
      { chat_id: "c2", name: "João Pereira", contact_id: "c2", unanswered: false, last_text: "Obrigado pela ajuda!", last_at: new Date(Date.now()-3600000).toISOString(), category: "Suporte", summary: "Cliente satisfeito", open_tasks: 1, tasks: [{id:"t1", title:"Verificar fatura do João", direction:"mine", due_at:new Date(Date.now()+86400000).toISOString()}], reason: "tasks" }
    ];
  } else if (path.includes("/metrics/private/top-contacts")) {
    data = [
      { phone: "+5511900000000", name: "Igor", messages: 1350, received: 800, sent: 550, last_at: new Date().toISOString() },
      { phone: "+5511900000001", name: "Luciano", messages: 950, received: 480, sent: 470, last_at: new Date().toISOString() },
      { phone: "+5511900000002", name: "Mariana Silva", messages: 550, received: 300, sent: 250, last_at: new Date().toISOString() },
      { phone: "+5511900000003", name: "Carlos Eduardo", messages: 320, received: 150, sent: 170, last_at: new Date().toISOString() },
      { phone: "+5511900000004", name: "WhatsApp Blá", messages: 120, received: 100, sent: 20, last_at: new Date().toISOString() }
    ];
  } else if (path.includes("/metrics/private/trending")) {
    data = [
      { topic: "Setup do N8N", count: 145 }, 
      { topic: "Integração Supabase", count: 112 },
      { topic: "Problema no Login", count: 89 },
      { topic: "Treinamento IA", count: 65 },
      { topic: "Falha de pagamento", count: 42 }
    ];
  } else if (path.includes("/metrics/private/unanswered")) {
    data = [
      { phone: "+5511911111111", name: "Pessoa sem match", text: "Vocês fazem automação de WhatsApp?", last_at: new Date().toISOString(), category: "Vendas", summary: "Novo prospecto", requires_reply: true },
      { phone: "+5511922222222", name: "Cliente Confuso", text: "Não consigo acessar o dashboard.", last_at: new Date(Date.now()-7200000).toISOString(), category: "Suporte", summary: "Dúvida de acesso", requires_reply: true }
    ];
  } else if (path.includes("/metrics/private/invites")) {
    data = [
      { message_id: "m1", category: "Grupo de Networking", summary: "Convite para grupo de tecnologia", topics: ["IA", "Tech"], direction: "inbound", name: "Pedro", phone: "+5511933333333", at: new Date().toISOString(), text: "Entra nesse grupo de IA galera!", message_count: 5, status: "aberto", contact_id: "c3" }
    ];
  } else if (path.includes("/metrics/private/content-ideas")) {
    data = [
      { topic: "Como plugar o N8N no WhatsApp", count: 125, person_count: 85, question_count: 40 },
      { topic: "Vantagens do Supabase vs Firebase", count: 90, person_count: 60, question_count: 35 },
      { topic: "Treinando LLMs locais", count: 55, person_count: 40, question_count: 15 }
    ];
  } else if (path.includes("/labels")) {
    data = [
      { id: "l1", name: "Segundo Cérebro", color: "#0000FF", contact_count: 510 },
      { id: "l2", name: "Sem Match", color: "#FF0000", contact_count: 105 },
      { id: "l3", name: "VIP", color: "#FFD700", contact_count: 12 },
      { id: "l4", name: "Fornecedor", color: "#808080", contact_count: 45 }
    ];
  } else if (path.includes("/topics")) {
    if (path.includes("/groups")) {
      data = [
        { id: "g1", label: "Mercado Financeiro", scope: "group", period_start: null, period_end: null, person_count: 200, message_count: 1250, trend: "up", summary: "Discussões sobre ações", group_count: 3 }
      ];
    } else {
      data = [
        { id: "t1", label: "Automações N8N", scope: "private", period_start: null, period_end: null, person_count: 300, message_count: 850, trend: "up", summary: "Dúvidas sobre setup e fluxos", group_count: 0 },
        { id: "t2", label: "Integração Supabase", scope: "private", period_start: null, period_end: null, person_count: 210, message_count: 620, trend: "down", summary: "Conexão de banco e auth", group_count: 0 },
        { id: "t3", label: "Problemas de Login", scope: "private", period_start: null, period_end: null, person_count: 150, message_count: 400, trend: "up", summary: "Erros de senha e acesso", group_count: 0 }
      ];
    }
  } else if (path.includes("/groups")) {
    if (path.includes("/digest")) {
      data = { 
        digest: { summary: "Muitas mensagens sobre a nova versão do N8N" }, 
        recentExcerpts: [
          { message_id: "gm1", sender_name: "Thiago", message_created_at: new Date().toISOString(), text: "Alguém já testou o N8N v1.0?" },
          { message_id: "gm2", sender_name: "Fernanda", message_created_at: new Date().toISOString(), text: "Ficou muito mais rápido!" }
        ] 
      };
    } else {
      data = [
        { chat_id: "g1", name: "Comunidade Automação", message_count: 5500, participants: 250, last_activity_at: new Date().toISOString(), is_support: false },
        { chat_id: "g2", name: "Suporte VIP", message_count: 1200, participants: 15, last_activity_at: new Date(Date.now()-3600000).toISOString(), is_support: true },
        { chat_id: "g3", name: "Devs Brasil", message_count: 8500, participants: 1024, last_activity_at: new Date(Date.now()-86400000).toISOString(), is_support: false }
      ];
    }
  } else if (path.includes("/mentions")) {
    data = { 
      mentions: [
        { id: "m1", mention_type: "brand", sentiment: "positive", created_at: new Date().toISOString(), entity_name: "Signal", entity_type: "product", sender_name: "Igor", chat_name: null, contact_phone: "+5511900000000", message_created_at: new Date().toISOString(), text: "O Signal WhatsApp ficou incrível!" },
        { id: "m2", mention_type: "person", sentiment: "neutral", created_at: new Date().toISOString(), entity_name: "Bruno", entity_type: "person", sender_name: "Luciano", chat_name: "Comunidade Automação", contact_phone: null, message_created_at: new Date().toISOString(), text: "Será que o Bruno já viu essa atualização do Supabase?" }
      ], 
      kpis: [
        { mention_type: "brand", count: 45 },
        { mention_type: "person", count: 120 }
      ] 
    };
  } else if (path.includes("/entities")) {
    data = [
      { id: "e1", tenant_id: "mock-tenant", name: "Signal", type: "product", aliases: ["Sinal", "Signal WhatsApp"], mention_count: 45, created_at: new Date().toISOString() },
      { id: "e2", tenant_id: "mock-tenant", name: "Bruno", type: "person", aliases: ["Okamoto"], mention_count: 120, created_at: new Date().toISOString() }
    ];
  } else if (path.includes("/contacts/list") || path.endsWith("/contacts")) {
    data = [
      { id: "c1", tenant_id: "mock-tenant", display_name: "Igor", email: "igor@mock.local", description: "Contato Salvo", primary_phone: "+5511999990001", source: "whatsapp", google_resource_name: null, dominant_category: "Suporte", last_interaction_at: new Date().toISOString(), open_tasks: 0, msg_count: 1350, labels: [{id:"l1", name:"Segundo Cérebro", color:"#0000FF"}], created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: "c2", tenant_id: "mock-tenant", display_name: "Luciano", email: "luciano@mock.local", description: "Contato Salvo", primary_phone: "+5511999990002", source: "whatsapp", google_resource_name: null, dominant_category: "Vendas", last_interaction_at: new Date().toISOString(), open_tasks: 1, msg_count: 950, labels: [{id:"l1", name:"Segundo Cérebro", color:"#0000FF"}], created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: "c3", tenant_id: "mock-tenant", display_name: "Mariana Silva", email: "mariana@mock.local", description: "Cliente antigo", primary_phone: "+5511999990003", source: "whatsapp", google_resource_name: null, dominant_category: "Financeiro", last_interaction_at: new Date(Date.now()-86400000).toISOString(), open_tasks: 0, msg_count: 550, labels: [{id:"l3", name:"VIP", color:"#FFD700"}], created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
      { id: "c4", tenant_id: "mock-tenant", display_name: "WhatsApp Blá", email: null, description: "Sem match no cérebro", primary_phone: "+5511999990004", source: "whatsapp", google_resource_name: null, dominant_category: "Geral", last_interaction_at: new Date(Date.now()-3600000).toISOString(), open_tasks: 0, msg_count: 120, labels: [{id:"l2", name:"Sem Match", color:"#FF0000"}], created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
    ];
  } else if (path.includes("/contacts/")) {
    if (path.includes("/metrics")) {
      data = { total: 1350, sent: 550, received: 800, days: 120, first_at: new Date(Date.now()-10368000000).toISOString(), last_at: new Date().toISOString(), topics: [{topic: "N8N", count: 450}, {topic: "Supabase", count: 200}] };
    } else if (path.includes("/messages") || path.includes("/thread")) {
      data = [
        { message_id: "m1", direction: "inbound", message_created_at: new Date(Date.now()-7200000).toISOString(), text: "Oi Bruno, tudo bem?" },
        { message_id: "m2", direction: "outbound", message_created_at: new Date(Date.now()-7000000).toISOString(), text: "Tudo ótimo, e com você?" },
        { message_id: "m3", direction: "inbound", message_created_at: new Date(Date.now()-6800000).toISOString(), text: "Consegui conectar o N8N!" },
        { message_id: "m4", direction: "outbound", message_created_at: new Date().toISOString(), text: "Que massa! Deu algum erro de webhook?" }
      ];
    } else if (path.includes("/links")) {
      data = [
        { message_id: "l1", direction: "inbound", message_created_at: new Date().toISOString(), url: "https://n8n.io" },
        { message_id: "l2", direction: "outbound", message_created_at: new Date().toISOString(), url: "https://supabase.com" }
      ];
    } else if (path.includes("/analysis")) {
      data = { analysis: "Igor é um contato altamente engajado, focado em desenvolvimento de automações. Mostra bastante interesse em Supabase e N8N.", generatedAt: new Date().toISOString(), messageCount: 1350 };
    } else if (path.includes("/tasks")) {
      data = [
        { id: "t2", tenant_id: "mock", contact_id: "c1", title: "Responder sobre o webhook", note: "Verificar documentação", direction: "mine", source_message_id: "m3", due_at: new Date(Date.now()+86400000).toISOString(), done: false, done_at: null, created_at: new Date().toISOString(), contact_name: "Igor" }
      ];
    } else {
      data = { id: "c1", tenant_id: "mock-tenant", display_name: "Igor", email: "igor@mock.local", description: "Contato Salvo", primary_phone: "+5511999990001", source: "whatsapp", google_resource_name: null, dominant_category: "Suporte", last_interaction_at: new Date().toISOString(), open_tasks: 1, msg_count: 1350, labels: [{id:"l1", name:"Segundo Cérebro", color:"#0000FF"}], created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    }
  } else if (path.includes("/tasks")) {
    data = [
      { id: "t2", tenant_id: "mock", contact_id: "c1", title: "Responder sobre o webhook", note: "Verificar documentação", direction: "mine", source_message_id: "m3", due_at: new Date(Date.now()+86400000).toISOString(), done: false, done_at: null, created_at: new Date().toISOString(), contact_name: "Igor" },
      { id: "t3", tenant_id: "mock", contact_id: "c2", title: "Agendar call de demonstração", note: null, direction: "mine", source_message_id: "m5", due_at: new Date(Date.now()+172800000).toISOString(), done: false, done_at: null, created_at: new Date().toISOString(), contact_name: "Luciano" }
    ];
  } else if (path.includes("/saved")) {
    data = [
      { id: "s1", tenant_id: "mock", kind: "note", source_type: "contact", source_id: "c1", text: "Lembrar de perguntar sobre a API Evolution", created_at: new Date().toISOString() }
    ];
  } else if (path.includes("/media/summary")) {
    data = { 
      total: 12500, 
      byType: [
        { raw_type: "image", total: 8500, group_count: 5000, private_count: 3500 },
        { raw_type: "audio", total: 2500, group_count: 500, private_count: 2000 },
        { raw_type: "document", total: 1000, group_count: 800, private_count: 200 },
        { raw_type: "video", total: 500, group_count: 400, private_count: 100 }
      ] 
    };
  } else if (path.includes("/media/stats")) {
    data = { 
      range: { min_at: new Date(Date.now()-2592000000).toISOString(), max_at: new Date().toISOString() }, 
      byType: [
        { key: "image", total: 8500, inbound: 6000, outbound: 2500, group_count: 5000, private_count: 3500 },
        { key: "audio", total: 2500, inbound: 2000, outbound: 500, group_count: 500, private_count: 2000 }
      ] 
    };
  } else if (path.includes("/media/messages")) {
    data = [
      { message_id: "mm1", direction: "inbound", message_created_at: new Date().toISOString(), chat_id: "c1", chat_name: "Igor", sender: "Igor", type: "image", text: null },
      { message_id: "mm2", direction: "inbound", message_created_at: new Date(Date.now()-3600000).toISOString(), chat_id: "g1", chat_name: "Comunidade Automação", sender: "Thiago", type: "audio", text: null }
    ];
  } else if (path.includes("/media/timeseries")) {
    data = [
      { bucket: "2023-06-12", total: 450, audio: 100, image: 300, document: 30, sticker: 10, video: 10 },
      { bucket: "2023-06-19", total: 600, audio: 150, image: 400, document: 20, sticker: 15, video: 15 }
    ];
  } else if (path.includes("/search")) {
    data = { 
      people: [{ id: "c1", name: "Igor", phone: "+5511999990001", last_at: new Date().toISOString() }], 
      groups: [{ chat_id: "g1", name: "Comunidade Automação", message_count: 5500 }], 
      topics: [{ id: "t1", label: "Automações N8N", scope: "private", message_count: 850 }] 
    };
  } else if (path.includes("/refresh/status")) {
    data = null;
  } else {
    data = []; // Fallback empty array
  }

  return data as T;
}

function qs(params: Record<string, string | number | boolean | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/* ----------------------------- Types ----------------------------- */

export interface AuthUser {
  userId: string;
  tenantId: string;
  email: string | null;
}

export type RefreshStatus = "running" | "completed" | "failed";
export type RefreshTrigger = "manual" | "scheduled";
export interface RefreshJobResult {
  label: string;
  script: string;
  code: number;
}
export interface RefreshRun {
  id: string;
  tenantId: string;
  status: RefreshStatus;
  trigger: RefreshTrigger;
  startedAt: string;
  finishedAt: string | null;
  jobs: RefreshJobResult[] | null;
  error: string | null;
}

export interface SentimentRow {
  sentiment: string;
  count: number;
}
export interface CategoryRow {
  category: string;
  count: number;
}
export interface VolumeRow {
  day: string;
  received: number;
  sent: number;
}
export interface TopContact {
  phone: string;
  name: string | null;
  messages: number;
  received: number;
  sent: number;
  last_at: string | null;
}
export interface TrendingRow {
  topic: string;
  count: number;
}
export interface UnansweredItem {
  phone: string;
  name: string | null;
  text: string | null;
  last_at: string | null;
  category: string | null;
  summary: string | null;
  requires_reply: boolean | null;
}
export type InviteStatus = "aberto" | "resolvido" | "ignorado";
export interface InviteItem {
  message_id: string;
  category: string | null;
  summary: string | null;
  topics: string[] | null;
  direction: string | null;
  name: string | null;
  phone: string | null;
  at: string | null;
  text: string | null;
  message_count: number;
  status: InviteStatus;
  contact_id: string | null;
}
export interface ResponseTime {
  avg_minutes: number | null;
  median_minutes: number | null;
  sample: number;
  work_window?: {
    start_hour: number;
    end_hour: number;
    tz: string;
    weekdays_only: boolean;
  };
}
export interface VolumeSparkPoint {
  day: string;
  received: number;
}
export interface VolumeSummary {
  current: number;
  previous: number;
  pctChange: number;
  avgPerDay: number;
  days: number;
  sparkline: VolumeSparkPoint[];
}
export interface IntelligencePerson {
  name: string | null;
  count: number;
}
export interface IntelligenceRow {
  topic: string;
  count: number;
  prev_count: number;
  person_count: number;
  people: IntelligencePerson[];
}
export interface TopicExample {
  message_id: string;
  direction: string;
  message_created_at: string | null;
  sender_name: string | null;
  text: string | null;
}
export interface TopicGroup {
  chat_id: string;
  chat_name: string;
  message_count: number;
}
export interface PendingTask {
  id: string;
  title: string | null;
  direction: "mine" | "theirs" | null;
  due_at: string | null;
}
export interface PendingContact {
  chat_id: string;
  name: string | null;
  contact_id: string | null;
  unanswered: boolean;
  last_text: string | null;
  last_at: string | null;
  category: string | null;
  summary: string | null;
  open_tasks: number;
  tasks: PendingTask[];
  reason: string;
}
export interface ThreadMessage {
  message_id: string;
  direction: string;
  message_created_at: string | null;
  text: string | null;
}
export interface OverviewResp {
  received: number;
  sent: number;
  audios: number;
  audioMinutes: number | null;
}
export interface VolumeComparePoint {
  offset: number;
  day: string;
  current: number;
  previous: number;
}
export interface VolumeCompare {
  days: number;
  current: number;
  previous: number;
  pctChange: number;
  series: VolumeComparePoint[];
}
export interface ContentIdea {
  topic: string;
  count: number;
  person_count: number;
  question_count: number;
}
export interface GroupTopic {
  topic: string;
  count: number;
  group_count: number;
}
export interface VipContact {
  id: string;
  display_name: string | null;
  primary_phone: string | null;
  description: string | null;
  dominant_category: string | null;
  last_interaction_at: string | null;
  open_tasks: number;
  labels: ContactLabel[];
}

export interface Topic {
  id: string;
  label: string;
  scope: string | null;
  period_start: string | null;
  period_end: string | null;
  person_count: number | null;
  message_count: number | null;
  trend: string | null;
  summary: string | null;
  group_count: number;
}
export interface TopicGroupRef {
  chat_id: string;
  name: string | null;
  message_count: number | null;
}
export interface TopicExcerpt {
  message_id: string;
  chat_name: string | null;
  sender_name: string | null;
  message_created_at: string | null;
  text: string | null;
}
export interface TopicDetail {
  topic: Record<string, unknown>;
  groups: TopicGroupRef[];
  excerpts: TopicExcerpt[];
}

export interface Group {
  chat_id: string;
  name: string | null;
  message_count: number;
  participants: number;
  last_activity_at: string | null;
  is_support: boolean;
}
export interface GroupExcerpt {
  message_id: string;
  sender_name: string | null;
  message_created_at: string | null;
  text: string | null;
}
export interface GroupDigest {
  digest: Record<string, unknown> | null;
  recentExcerpts: GroupExcerpt[];
}

export interface Mention {
  id: string;
  mention_type: string | null;
  sentiment: string | null;
  created_at: string | null;
  entity_name: string | null;
  entity_type: string | null;
  sender_name: string | null;
  chat_name: string | null;
  contact_phone: string | null;
  message_created_at: string | null;
  text: string | null;
}
export interface MentionKpi {
  mention_type: string | null;
  count: number;
}
export interface MentionsResp {
  mentions: Mention[];
  kpis: MentionKpi[];
}

export interface Entity {
  id: string;
  tenant_id: string;
  name: string;
  type: string;
  aliases: string[] | null;
  mention_count: number;
  created_at?: string | null;
}

export interface ContactLabel {
  id: string;
  name: string | null;
  color: string | null;
}
export interface Label {
  id: string;
  name: string | null;
  color: string | null;
  contact_count: number;
}
export interface Contact {
  id: string;
  tenant_id: string;
  display_name: string | null;
  email: string | null;
  description: string | null;
  primary_phone: string | null;
  source: string | null;
  google_resource_name: string | null;
  dominant_category: string | null;
  last_interaction_at: string | null;
  open_tasks: number;
  msg_count: number;
  labels: ContactLabel[];
  ai_analysis?: string | null;
  ai_analysis_at?: string | null;
  ai_analysis_msg_count?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
}
export interface ContactMessage {
  message_id: string;
  direction: string;
  message_created_at: string | null;
  text: string | null;
}

export interface ContactMetricsTopic {
  topic: string;
  count: number;
}
export interface ContactMetrics {
  total: number;
  sent: number;
  received: number;
  days: number;
  first_at: string | null;
  last_at: string | null;
  topics: ContactMetricsTopic[];
}
export interface ContactLink {
  message_id: string;
  direction: string;
  message_created_at: string | null;
  url: string;
}
export interface ContactAnalysis {
  analysis: string | null;
  generatedAt: string | null;
  messageCount: number | null;
}

export interface ContactListFilters {
  label?: string;
  q?: string;
  category?: string;
  hasTasks?: boolean;
  sort?: "last_interaction" | "volume" | "name";
}

export interface Task {
  id: string;
  tenant_id: string;
  contact_id: string | null;
  title: string;
  note: string | null;
  direction: "mine" | "theirs" | null;
  source_message_id: string | null;
  due_at: string | null;
  done: boolean;
  done_at: string | null;
  created_at: string | null;
  contact_name: string | null;
}

export interface SavedItem {
  id: string;
  tenant_id: string;
  kind: string;
  source_type: string | null;
  source_id: string | null;
  text: string | null;
  created_at: string | null;
}

export interface MediaTypeRow {
  raw_type: string;
  total: number;
  group_count: number;
  private_count: number;
}
export interface MediaSummary {
  total: number;
  byType: MediaTypeRow[];
}
export interface MediaBreakdownRow {
  chat_id: string;
  name: string | null;
  total: number;
  audio: number;
  image: number;
  document: number;
  sticker: number;
  video: number;
  last_at: string | null;
}
export type MediaGranularity = "day" | "week" | "month";
export interface MediaTimeseriesPoint {
  bucket: string;
  total: number;
  audio: number;
  image: number;
  document: number;
  sticker: number;
  video: number;
}
export interface MediaTypeStat {
  key: string;
  total: number;
  inbound: number;
  outbound: number;
  group_count: number;
  private_count: number;
}
export interface MediaStats {
  range: { min_at: string | null; max_at: string | null };
  byType: MediaTypeStat[];
}
export interface MediaMessagesFilter {
  type?: string;
  scope?: "private" | "group";
  chatId?: string;
  direction?: "inbound" | "outbound";
}
export interface MediaMessage {
  message_id: string;
  direction: string;
  message_created_at: string | null;
  chat_id: string;
  chat_name: string | null;
  sender: string | null;
  type: string;
  text: string | null;
}

/* ----------------------------- Query keys ----------------------------- */

export interface SearchPerson {
  id: string;
  name: string | null;
  phone: string | null;
  last_at: string | null;
}
export interface SearchGroup {
  chat_id: string;
  name: string | null;
  message_count: number;
}
export interface SearchTopic {
  id: string;
  label: string;
  scope: string | null;
  message_count: number | null;
}
export interface SearchResp {
  people: SearchPerson[];
  groups: SearchGroup[];
  topics: SearchTopic[];
}

export const qk = {
  me: ["auth", "me"] as const,
  overview: (days?: number) => ["metrics", "overview", days] as const,
  categories: (days?: number) =>
    ["metrics", "private", "categories", days] as const,
  sentiment: ["metrics", "private", "sentiment"] as const,
  volume: (days?: number) => ["metrics", "private", "volume", days] as const,
  volumeSummary: (days?: number) =>
    ["metrics", "private", "volume-summary", days] as const,
  volumeCompare: (days?: number) =>
    ["metrics", "private", "volume-compare", days] as const,
  contentIdeas: (days?: number) =>
    ["metrics", "private", "content-ideas", days] as const,
  groupTopics: (days?: number) =>
    ["metrics", "groups", "topics", days] as const,
  vip: ["contacts", "vip"] as const,
  responseTime: (days?: number) =>
    ["metrics", "private", "response-time", days] as const,
  intelligence: (days?: number, limit?: number) =>
    ["metrics", "private", "intelligence", days, limit] as const,
  topicExamples: (topic?: string, days?: number) =>
    ["metrics", "private", "topic-examples", topic, days] as const,
  groupTopicExamples: (topic?: string, days?: number) =>
    ["metrics", "groups", "topic-examples", topic, days] as const,
  pending: (days?: number) => ["metrics", "private", "pending", days] as const,
  thread: (chatId?: string) =>
    ["metrics", "private", "thread", chatId] as const,
  topContacts: (limit?: number) =>
    ["metrics", "private", "top-contacts", limit] as const,
  trending: (limit?: number) =>
    ["metrics", "private", "trending", limit] as const,
  unanswered: (limit?: number) =>
    ["metrics", "private", "unanswered", limit] as const,
  invites: (days?: number) => ["metrics", "private", "invites", days] as const,
  labels: ["labels"] as const,
  topics: (scope?: string, crossgroup?: boolean) =>
    ["topics", scope, crossgroup] as const,
  topic: (id: string) => ["topics", id] as const,
  groups: (limit?: number) => ["groups", limit] as const,
  groupDigest: (chatId: string) => ["groups", chatId, "digest"] as const,
  mentions: (entity?: string, type?: string, includeSupport?: boolean) =>
    ["mentions", entity, type, includeSupport ?? false] as const,
  entities: ["entities"] as const,
  contacts: ["contacts"] as const,
  contactsList: (f: ContactListFilters) => ["contacts", "list", f] as const,
  contactMessages: (id: string) => ["contacts", id, "messages"] as const,
  contactMetrics: (id: string) => ["contacts", id, "metrics"] as const,
  contactLinks: (id: string) => ["contacts", id, "links"] as const,
  contactAnalysis: (id: string) => ["contacts", id, "analysis"] as const,
  contactTasks: (id: string) => ["contacts", id, "tasks"] as const,
  tasks: (filter?: string) => ["tasks", filter] as const,
  saved: (kind?: string) => ["saved", kind] as const,
  mediaSummary: ["media", "summary"] as const,
  mediaStats: ["media", "stats"] as const,
  mediaTimeseries: (g: string) => ["media", "timeseries", g] as const,
  mediaByContact: (limit?: number) => ["media", "by-contact", limit] as const,
  mediaByGroup: (limit?: number) => ["media", "by-group", limit] as const,
  mediaMessages: (f: MediaMessagesFilter | null) => ["media", "messages", f] as const,
  googleStatus: ["google", "status"] as const,
  search: (q: string) => ["search", q] as const,
  refreshStatus: ["refresh", "status"] as const,
};

/* ----------------------------- Auth ----------------------------- */

export function useMe(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: qk.me,
    queryFn: () => apiFetch<{ user: AuthUser }>("/auth/me"),
    retry: false,
    enabled: options?.enabled ?? true,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { email: string; password: string }) =>
      apiFetch<{ user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.me });
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ ok: true }>("/auth/logout", { method: "POST" }),
    onSuccess: () => {
      qc.clear();
    },
  });
}

/* ----------------------------- Data refresh ----------------------------- */

// Polls the status of the incremental data-refresh pipeline. While a cycle is
// running it self-refetches every few seconds so the button reflects live state.
export function useRefreshStatus() {
  return useQuery({
    queryKey: qk.refreshStatus,
    queryFn: () => apiFetch<{ run: RefreshRun | null }>("/refresh/status"),
    refetchInterval: (query) =>
      query.state.data?.run?.status === "running" ? 3000 : false,
  });
}

// Starts a manual refresh. Resolves with the running cycle (HTTP 202); throws
// ApiError 409 ("already_running") when a cycle is already in flight.
export function useStartRefresh() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ run: RefreshRun }>("/refresh", { method: "POST" }),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.refreshStatus });
    },
  });
}

/* ----------------------------- Metrics ----------------------------- */

export function useOverview(days?: number) {
  return useQuery({
    queryKey: qk.overview(days),
    queryFn: () => apiFetch<OverviewResp>(`/metrics/overview${qs({ days })}`),
  });
}

export function useCategories(days?: number) {
  return useQuery({
    queryKey: qk.categories(days),
    queryFn: () =>
      apiFetch<{ categories: CategoryRow[] }>(
        `/metrics/private/categories${qs({ days })}`,
      ),
    select: (d) => d.categories,
  });
}

export function useSentiment() {
  return useQuery({
    queryKey: qk.sentiment,
    queryFn: () =>
      apiFetch<{ sentiment: SentimentRow[] }>("/metrics/private/sentiment"),
    select: (d) => d.sentiment,
  });
}

export function useVolume(days = 90) {
  return useQuery({
    queryKey: qk.volume(days),
    queryFn: () =>
      apiFetch<{ volume: VolumeRow[] }>(
        `/metrics/private/volume${qs({ days })}`,
      ),
    select: (d) => d.volume,
  });
}

export function useTopContacts(limit = 20) {
  return useQuery({
    queryKey: qk.topContacts(limit),
    queryFn: () =>
      apiFetch<{ contacts: TopContact[] }>(
        `/metrics/private/top-contacts${qs({ limit })}`,
      ),
    select: (d) => d.contacts,
  });
}

export function useTrending(limit = 15) {
  return useQuery({
    queryKey: qk.trending(limit),
    queryFn: () =>
      apiFetch<{ trending: TrendingRow[] }>(
        `/metrics/private/trending${qs({ limit })}`,
      ),
    select: (d) => d.trending,
  });
}

export function useUnanswered(limit = 50) {
  return useQuery({
    queryKey: qk.unanswered(limit),
    queryFn: () =>
      apiFetch<{ unanswered: UnansweredItem[] }>(
        `/metrics/private/unanswered${qs({ limit })}`,
      ),
    select: (d) => d.unanswered,
  });
}

export function useInvites(days?: number) {
  return useQuery({
    queryKey: qk.invites(days),
    queryFn: () =>
      apiFetch<{ invites: InviteItem[] }>(
        `/metrics/private/invites${qs({ days })}`,
      ),
    select: (d) => d.invites,
  });
}

// Persist an invite's triage status (per contact / chat_id). Optimistically
// patches every cached invites list so the Kanban card moves columns instantly.
export function useUpdateInviteStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      chatId: string;
      status: InviteStatus;
      sourceMessageId?: string | null;
      direction?: string | null;
      name?: string | null;
      contactId?: string | null;
    }) =>
      apiFetch<{ triage: unknown }>("/metrics/private/invites/status", {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onMutate: async (data) => {
      await qc.cancelQueries({ queryKey: ["metrics", "private", "invites"] });
      // Snapshot every matching invites cache for rollback on error.
      const prev = qc.getQueriesData<{ invites: InviteItem[] }>({
        queryKey: ["metrics", "private", "invites"],
      });
      // The cache holds the raw queryFn result ({ invites: [...] }); React
      // Query's `select` only transforms what the hook returns to the
      // component, NOT the cached shape (same pattern as patchPendingCaches).
      qc.setQueriesData<{ invites: InviteItem[] }>(
        { queryKey: ["metrics", "private", "invites"] },
        (old) =>
          old
            ? {
                invites: old.invites.map((i) =>
                  i.phone === data.chatId ? { ...i, status: data.status } : i,
                ),
              }
            : old,
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      ctx?.prev?.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSettled: () =>
      qc.invalidateQueries({ queryKey: ["metrics", "private", "invites"] }),
  });
}

// Convert an invite into a task. Marks the invite 'resolvido' server-side, so we
// refresh both invites and tasks caches.
export function useInviteToTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      chatId: string;
      title: string;
      direction?: "mine" | "theirs" | null;
      sourceMessageId?: string | null;
      contactId?: string | null;
      name?: string | null;
      inviteDirection?: string | null;
      dueAt?: string | null;
    }) =>
      apiFetch<{ task: Task }>("/metrics/private/invites/to-task", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["metrics", "private", "invites"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: qk.contacts });
    },
  });
}

export function useResponseTime(days?: number) {
  return useQuery({
    queryKey: qk.responseTime(days),
    queryFn: () =>
      apiFetch<ResponseTime>(`/metrics/private/response-time${qs({ days })}`),
  });
}

export function useVolumeSummary(days?: number) {
  return useQuery({
    queryKey: qk.volumeSummary(days),
    queryFn: () =>
      apiFetch<VolumeSummary>(`/metrics/private/volume-summary${qs({ days })}`),
  });
}

export function useVolumeCompare(days?: number) {
  return useQuery({
    queryKey: qk.volumeCompare(days),
    queryFn: () =>
      apiFetch<VolumeCompare>(`/metrics/private/volume-compare${qs({ days })}`),
  });
}

export function useContentIdeas(days?: number) {
  return useQuery({
    queryKey: qk.contentIdeas(days),
    queryFn: () =>
      apiFetch<{ ideas: ContentIdea[] }>(
        `/metrics/private/content-ideas${qs({ days })}`,
      ),
    select: (d) => d.ideas,
  });
}

export function useGroupTopics(days?: number) {
  return useQuery({
    queryKey: qk.groupTopics(days),
    queryFn: () =>
      apiFetch<{ topics: GroupTopic[] }>(
        `/metrics/groups/topics${qs({ days })}`,
      ),
    select: (d) => d.topics,
  });
}

export function useVip() {
  return useQuery({
    queryKey: qk.vip,
    queryFn: () => apiFetch<{ contacts: VipContact[] }>("/contacts/vip"),
    select: (d) => d.contacts,
  });
}

export function useIntelligence(days?: number, limit?: number) {
  return useQuery({
    queryKey: qk.intelligence(days, limit),
    queryFn: () =>
      apiFetch<{ intelligence: IntelligenceRow[] }>(
        `/metrics/private/intelligence${qs({ days, limit })}`,
      ),
    select: (d) => d.intelligence,
  });
}

export function usePending(days?: number) {
  return useQuery({
    queryKey: qk.pending(days),
    queryFn: () =>
      apiFetch<{ pending: PendingContact[] }>(
        `/metrics/private/pending${qs({ days })}`,
      ),
    select: (d) => d.pending,
  });
}

export function usePendingThread(chatId: string | undefined) {
  return useQuery({
    queryKey: qk.thread(chatId),
    queryFn: () =>
      apiFetch<{ messages: ThreadMessage[] }>(
        `/metrics/private/thread${qs({ chatId })}`,
      ),
    enabled: !!chatId,
    select: (d) => d.messages,
  });
}

/* ----------------------- Pending actions (worklist) ----------------------- */

// Mirror the server-side reason string (see metrics.ts /pending) so optimistic
// cache updates keep the drawer/list labels consistent until the refetch lands.
function pendingReason(unanswered: boolean, openTasks: number): string {
  const taskLabel = `${openTasks} tarefa${openTasks > 1 ? "s" : ""} em aberto`;
  if (unanswered && openTasks > 0) return `Não respondida · ${taskLabel}`;
  if (unanswered) return "Mensagem não respondida";
  return taskLabel;
}

// Apply an updater to every cached pending list (one per selected period), then
// drop any contact that no longer has a reason to stay on the worklist.
function patchPendingCaches(
  qc: ReturnType<typeof useQueryClient>,
  updater: (c: PendingContact) => PendingContact,
) {
  qc.setQueriesData<{ pending: PendingContact[] }>(
    { queryKey: ["metrics", "private", "pending"] },
    (old) => {
      if (!old) return old;
      const pending = old.pending
        .map(updater)
        .filter((c) => c.unanswered || c.open_tasks > 0);
      return { pending };
    },
  );
}

// Mark an open task done from the pending drawer, optimistically removing it
// from the worklist (and the contact if it was their last open pendency).
export function useCompletePendingTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId }: { taskId: string; chatId: string }) =>
      apiFetch<{ task: Task }>(`/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ done: true }),
      }),
    onMutate: async ({ taskId, chatId }) => {
      await qc.cancelQueries({ queryKey: ["metrics", "private", "pending"] });
      const prev = qc.getQueriesData<{ pending: PendingContact[] }>({
        queryKey: ["metrics", "private", "pending"],
      });
      patchPendingCaches(qc, (c) => {
        if (c.chat_id !== chatId) return c;
        const tasks = c.tasks.filter((t) => t.id !== taskId);
        return {
          ...c,
          tasks,
          open_tasks: tasks.length,
          reason: pendingReason(c.unanswered, tasks.length),
        };
      });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      ctx?.prev?.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["metrics", "private", "pending"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: qk.contacts });
    },
  });
}

// Snooze (or dismiss) an "unanswered" pendency for a chosen number of days,
// optimistically clearing the unanswered flag (and removing the contact if no
// open tasks remain).
export function useSnoozePending() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ chatId, days }: { chatId: string; days: number }) =>
      apiFetch<{ ok: true }>("/metrics/private/pending/snooze", {
        method: "POST",
        body: JSON.stringify({ chatId, days }),
      }),
    onMutate: async ({ chatId }) => {
      await qc.cancelQueries({ queryKey: ["metrics", "private", "pending"] });
      const prev = qc.getQueriesData<{ pending: PendingContact[] }>({
        queryKey: ["metrics", "private", "pending"],
      });
      patchPendingCaches(qc, (c) => {
        if (c.chat_id !== chatId) return c;
        return {
          ...c,
          unanswered: false,
          reason: pendingReason(false, c.open_tasks),
        };
      });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      ctx?.prev?.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["metrics", "private", "pending"] });
    },
  });
}

export function useTopicExamples(topic: string | undefined, days?: number) {
  return useQuery({
    queryKey: qk.topicExamples(topic, days),
    queryFn: () =>
      apiFetch<{ examples: TopicExample[] }>(
        `/metrics/private/topic-examples${qs({ topic, days })}`,
      ),
    enabled: !!topic,
    select: (d) => d.examples,
  });
}

export function useGroupTopicExamples(topic: string | undefined, days?: number) {
  return useQuery({
    queryKey: qk.groupTopicExamples(topic, days),
    queryFn: () =>
      apiFetch<{ examples: TopicExample[]; groups: TopicGroup[] }>(
        `/metrics/groups/topic-examples${qs({ topic, days })}`,
      ),
    enabled: !!topic,
  });
}

/* ----------------------------- Labels (tags) ----------------------------- */

export function useLabels() {
  return useQuery({
    queryKey: qk.labels,
    queryFn: () => apiFetch<{ labels: Label[] }>("/labels"),
    select: (d) => d.labels,
  });
}

export function useCreateLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; color?: string | null }) =>
      apiFetch<{ label: Label }>("/labels", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.labels }),
  });
}

export function useDeleteLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ ok: true }>(`/labels/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.labels });
      qc.invalidateQueries({ queryKey: qk.contacts });
    },
  });
}

export function useSeedLabels() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ labels: Label[] }>("/labels/seed", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.labels }),
  });
}

export function useAssignLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, labelId }: { contactId: string; labelId: string }) =>
      apiFetch<{ ok: true }>(`/contacts/${contactId}/labels`, {
        method: "POST",
        body: JSON.stringify({ labelId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.contacts });
      qc.invalidateQueries({ queryKey: qk.labels });
    },
  });
}

export function useUnassignLabel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, labelId }: { contactId: string; labelId: string }) =>
      apiFetch<{ ok: true }>(`/contacts/${contactId}/labels/${labelId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.contacts });
      qc.invalidateQueries({ queryKey: qk.labels });
    },
  });
}

/* ----------------------------- Search ----------------------------- */

export function useSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: qk.search(term),
    queryFn: () => apiFetch<SearchResp>(`/search${qs({ q: term })}`),
    enabled: term.length >= 2,
    placeholderData: (prev) => prev,
  });
}

/* ----------------------------- Topics ----------------------------- */

export function useTopics(opts?: { scope?: string; crossgroup?: boolean }) {
  return useQuery({
    queryKey: qk.topics(opts?.scope, opts?.crossgroup),
    queryFn: () =>
      apiFetch<{ topics: Topic[] }>(
        `/topics${qs({ scope: opts?.scope, crossgroup: opts?.crossgroup })}`,
      ),
    select: (d) => d.topics,
  });
}

export function useTopic(
  id: string | undefined,
  options?: Partial<UseQueryOptions<TopicDetail>>,
) {
  return useQuery({
    queryKey: qk.topic(id ?? ""),
    queryFn: () => apiFetch<TopicDetail>(`/topics/${id}`),
    enabled: !!id,
    ...options,
  });
}

/* ----------------------------- Groups ----------------------------- */

export function useGroups(limit = 50) {
  return useQuery({
    queryKey: qk.groups(limit),
    queryFn: () =>
      apiFetch<{ groups: Group[] }>(`/groups${qs({ limit })}`),
    select: (d) => d.groups,
  });
}

export function useGroupDigest(chatId: string | undefined) {
  return useQuery({
    queryKey: qk.groupDigest(chatId ?? ""),
    queryFn: () => apiFetch<GroupDigest>(`/groups/${chatId}/digest`),
    enabled: !!chatId,
  });
}

// Mark / unmark a group as "suporte/ruído" (hidden by default on Mentions).
export function useSetGroupSupport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ chatId, isSupport }: { chatId: string; isSupport: boolean }) =>
      apiFetch<{ ok: true }>(`/groups/${chatId}/support`, {
        method: isSupport ? "POST" : "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["groups"] });
      qc.invalidateQueries({ queryKey: ["mentions"] });
    },
  });
}

/* ----------------------------- Mentions ----------------------------- */

export function useMentions(opts?: {
  entity?: string;
  type?: string;
  includeSupport?: boolean;
}) {
  return useQuery({
    queryKey: qk.mentions(opts?.entity, opts?.type, opts?.includeSupport),
    queryFn: () =>
      apiFetch<MentionsResp>(
        `/mentions${qs({
          entity: opts?.entity,
          type: opts?.type,
          includeSupport: opts?.includeSupport ? 1 : undefined,
        })}`,
      ),
  });
}

/* ----------------------------- Entities ----------------------------- */

export function useEntities() {
  return useQuery({
    queryKey: qk.entities,
    queryFn: () => apiFetch<{ entities: Entity[] }>("/entities"),
    select: (d) => d.entities,
  });
}

export function useCreateEntity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      name: string;
      type: string;
      aliases?: string[];
    }) =>
      apiFetch<{ entity: Entity }>("/entities", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.entities }),
  });
}

export function useUpdateEntity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: { name?: string; type?: string; aliases?: string[] };
    }) =>
      apiFetch<{ entity: Entity }>(`/entities/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.entities });
      qc.invalidateQueries({ queryKey: ["mentions"] });
    },
  });
}

export function useDeleteEntity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ ok: true }>(`/entities/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.entities });
      qc.invalidateQueries({ queryKey: ["mentions"] });
    },
  });
}

/* ----------------------------- Contacts ----------------------------- */

export function useContacts(filters: ContactListFilters = {}) {
  return useQuery({
    queryKey: qk.contactsList(filters),
    queryFn: () =>
      apiFetch<{ contacts: Contact[] }>(
        `/contacts${qs({
          label: filters.label,
          q: filters.q,
          category: filters.category,
          hasTasks: filters.hasTasks ? "true" : undefined,
          sort: filters.sort,
        })}`,
      ),
    select: (d) => d.contacts,
  });
}

export function useContactMessages(id: string | undefined) {
  return useQuery({
    queryKey: qk.contactMessages(id ?? ""),
    queryFn: () =>
      apiFetch<{ messages: ContactMessage[] }>(`/contacts/${id}/messages`),
    enabled: !!id,
    select: (d) => d.messages,
  });
}

export function useContactMetrics(id: string | undefined) {
  return useQuery({
    queryKey: qk.contactMetrics(id ?? ""),
    queryFn: () =>
      apiFetch<{ metrics: ContactMetrics }>(`/contacts/${id}/metrics`),
    enabled: !!id,
    select: (d) => d.metrics,
  });
}

export function useContactLinks(id: string | undefined) {
  return useQuery({
    queryKey: qk.contactLinks(id ?? ""),
    queryFn: () =>
      apiFetch<{ links: ContactLink[] }>(`/contacts/${id}/links`),
    enabled: !!id,
    select: (d) => d.links,
  });
}

export function useContactAnalysis(id: string | undefined) {
  return useQuery({
    queryKey: qk.contactAnalysis(id ?? ""),
    queryFn: () =>
      apiFetch<ContactAnalysis>(`/contacts/${id}/analysis`),
    enabled: !!id,
  });
}

export function useGenerateContactAnalysis() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<ContactAnalysis>(`/contacts/${id}/analysis`, { method: "POST" }),
    onSuccess: (data, id) => {
      qc.setQueryData(qk.contactAnalysis(id), data);
      qc.invalidateQueries({ queryKey: qk.contacts });
    },
  });
}

export function useContactTasks(id: string | undefined) {
  return useQuery({
    queryKey: qk.contactTasks(id ?? ""),
    queryFn: () => apiFetch<{ tasks: Task[] }>(`/contacts/${id}/tasks`),
    enabled: !!id,
    select: (d) => d.tasks,
  });
}

export function useUpdateContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: {
        displayName?: string;
        email?: string | null;
        description?: string | null;
        primaryPhone?: string | null;
      };
    }) =>
      apiFetch<{ contact: Contact }>(`/contacts/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.contacts }),
  });
}

export function usePromoteContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { phone: string; displayName?: string }) =>
      apiFetch<{ contact: Contact }>("/contacts/promote", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.contacts }),
  });
}

/* ----------------------------- Tasks ----------------------------- */

export function useTasks(filter?: string) {
  return useQuery({
    queryKey: qk.tasks(filter),
    queryFn: () =>
      apiFetch<{ tasks: Task[] }>(`/tasks${qs({ filter })}`),
    select: (d) => d.tasks,
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      title: string;
      note?: string | null;
      contactId?: string | null;
      direction?: "mine" | "theirs" | null;
      sourceMessageId?: string | null;
      dueAt?: string | null;
    }) =>
      apiFetch<{ task: Task }>("/tasks", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    // When the task is linked to a contact, optimistically add it to any open
    // pending worklist for that contact so the drawer list + count update
    // immediately (e.g. a quick "remind me to reply" from the pending drawer).
    onMutate: async (data) => {
      if (!data.contactId) return { prevPending: undefined };
      await qc.cancelQueries({ queryKey: ["metrics", "private", "pending"] });
      const prevPending = qc.getQueriesData<{ pending: PendingContact[] }>({
        queryKey: ["metrics", "private", "pending"],
      });
      const tempId = `temp-${Date.now()}`;
      patchPendingCaches(qc, (c) => {
        if (c.contact_id !== data.contactId) return c;
        const tasks = [
          ...c.tasks,
          {
            id: tempId,
            title: data.title,
            direction: data.direction ?? "mine",
            due_at: data.dueAt ?? null,
          },
        ];
        return {
          ...c,
          tasks,
          open_tasks: tasks.length,
          reason: pendingReason(c.unanswered, tasks.length),
        };
      });
      return { prevPending };
    },
    onError: (_e, _v, ctx) => {
      ctx?.prevPending?.forEach(([key, data]) => qc.setQueryData(key, data));
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: qk.contacts });
      qc.invalidateQueries({ queryKey: ["metrics", "private", "pending"] });
      if (res.task.contact_id) {
        qc.invalidateQueries({
          queryKey: qk.contactTasks(res.task.contact_id),
        });
      }
    },
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: {
        done?: boolean;
        title?: string;
        note?: string | null;
        dueAt?: string | null;
      };
    }) =>
      apiFetch<{ task: Task }>(`/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: qk.contacts });
      if (res.task.contact_id) {
        qc.invalidateQueries({
          queryKey: qk.contactTasks(res.task.contact_id),
        });
      }
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ task: Task }>(`/tasks/${id}`, {
        method: "DELETE",
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: qk.contacts });
      qc.invalidateQueries({ queryKey: ["metrics", "private", "pending"] });
      if (res.task.contact_id) {
        qc.invalidateQueries({
          queryKey: qk.contactTasks(res.task.contact_id),
        });
      }
    },
  });
}

export function useClearCompletedTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ tasks: Task[]; deleted: number }>("/tasks/completed", {
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      qc.invalidateQueries({ queryKey: qk.contacts });
      qc.invalidateQueries({ queryKey: ["metrics", "private", "pending"] });
    },
  });
}

/* ----------------------------- Saved ----------------------------- */

export function useSaved(kind?: string) {
  return useQuery({
    queryKey: qk.saved(kind),
    queryFn: () =>
      apiFetch<{ saved: SavedItem[] }>(`/saved${qs({ kind })}`),
    select: (d) => d.saved,
  });
}

export function useCreateSaved() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      kind: string;
      sourceType?: string | null;
      sourceId?: string | null;
      text?: string | null;
    }) =>
      apiFetch<{ saved: SavedItem }>("/saved", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved"] }),
  });
}

export function useDeleteSaved() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ ok: true }>(`/saved/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved"] }),
  });
}

/* ----------------------------- Media ----------------------------- */

export function useMediaSummary() {
  return useQuery({
    queryKey: qk.mediaSummary,
    queryFn: () => apiFetch<MediaSummary>("/media/summary"),
  });
}

export function useMediaStats() {
  return useQuery({
    queryKey: qk.mediaStats,
    queryFn: () => apiFetch<MediaStats>("/media/stats"),
  });
}

export function useMediaTimeseries(granularity: MediaGranularity = "day") {
  return useQuery({
    queryKey: qk.mediaTimeseries(granularity),
    queryFn: () =>
      apiFetch<{ granularity: MediaGranularity; points: MediaTimeseriesPoint[] }>(
        `/media/timeseries${qs({ granularity })}`,
      ),
    select: (d) => d.points,
  });
}

export function useMediaByContact(limit = 50) {
  return useQuery({
    queryKey: qk.mediaByContact(limit),
    queryFn: () =>
      apiFetch<{ contacts: MediaBreakdownRow[] }>(
        `/media/by-contact${qs({ limit })}`,
      ),
    select: (d) => d.contacts,
  });
}

export function useMediaByGroup(limit = 50) {
  return useQuery({
    queryKey: qk.mediaByGroup(limit),
    queryFn: () =>
      apiFetch<{ groups: MediaBreakdownRow[] }>(
        `/media/by-group${qs({ limit })}`,
      ),
    select: (d) => d.groups,
  });
}

export function useMediaMessages(filter: MediaMessagesFilter | null) {
  return useQuery({
    queryKey: qk.mediaMessages(filter),
    queryFn: () =>
      apiFetch<{ total: number; messages: MediaMessage[] }>(
        `/media/messages${qs({ ...(filter ?? {}), limit: 200 })}`,
      ),
    enabled: !!filter,
  });
}

/* ----------------------------- Google Contacts ----------------------------- */

export interface GoogleStatus {
  connected: boolean;
  email: string | null;
}

export interface GoogleImportResult {
  imported: number;
  updated: number;
  skipped: number;
  total: number;
}

export function useGoogleStatus() {
  return useQuery({
    queryKey: qk.googleStatus,
    queryFn: () => apiFetch<GoogleStatus>("/google/status"),
  });
}

// Returns the Google consent URL. The frontend must open it in a real browser
// tab (Google cannot be displayed inside the embedded preview iframe). The OAuth
// state is stored server-side so the callback works without cookies.
export function getGoogleConnectUrl() {
  return apiFetch<{ url: string }>("/google/connect-url", { method: "POST" });
}

export function useGoogleDisconnect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<{ ok: true }>("/google/disconnect", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.googleStatus }),
  });
}

export function useGoogleImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<GoogleImportResult>("/google/import", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.contacts }),
  });
}

export function useExportContactToGoogle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ ok: true; resourceName: string }>(
        `/google/contacts/${id}/export`,
        { method: "POST" },
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.contacts }),
  });
}
