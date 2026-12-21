declare global {
  const __APP_VERSION__: string;
}

export enum FontFamily {
  SANS = 'font-sans',
  SERIF = 'font-serif',
  MONO = 'font-mono'
}

export type LogoAlignment = 'left' | 'center' | 'right';

export interface WatermarkConfig {
  enabled: boolean;
  imageUrl: string | null;
  opacity: number;
  size: number;
  grayscale: boolean;
}

export interface BrandingConfig {
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  fontFamily: FontFamily;
  logoWidth: number;
  logoAlignment: LogoAlignment;
  watermark: WatermarkConfig;
}

export interface TextStyle {
  size: number;
  color: string;
  alignment: 'left' | 'center' | 'right';
}

export interface DocumentConfig {
  headerText: string;
  footerText: string;
  city: string;
  showDate: boolean;
  showPageNumbers: boolean;
  showSignature: boolean;
  showLeftBlock: boolean;
  showRightBlock: boolean;
  titleStyle: TextStyle;
  leftBlockStyle: {
    size: number;
    color: string;
  };
  rightBlockStyle: {
    size: number;
    color: string;
  };
}

export interface EvidenceItem {
  title: string;
  imageUrl: string;
}

export type InventoryCategory = 'Construção' | 'Limpeza' | 'Alimentação' | 'Material de Uso' | 'Ferramentas' | 'Serviços';

export interface PurchaseItem {
  id: string;
  name: string;
  quantity: number;
  unit: 'Pacote' | 'Caixa' | 'Kg' | 'Unidade' | 'Serviço' | 'Metro Cúbico (m³)' | string;
  code?: string;
  unit_value?: number;
  brand?: string;
  details?: string;
  isTendered?: boolean; // false = Não Licitado (Item de Inventário)
  originalProtocol?: string;
  category?: InventoryCategory;
  inventory_item_id?: string; // Add explicit reference to origin inventory item
  fornecedor?: string;
}

export interface InventoryItem {
  id: string;
  code?: string;
  name: string;
  brand?: string;
  details?: string;
  quantity: number;
  unit: string;
  unit_value?: number;
  reserved_quantity?: number; // Quantity allocated to pending orders
  category: InventoryCategory;
  is_tendered: boolean;
  original_order_protocol?: string;
  original_item_id?: string;
  created_at?: string;
  import_id?: string;
  fornecedor?: string;
}

export interface InventoryImport {
  id: string;
  filename: string;
  imported_by: string;
  imported_at: string;
  items_added: number;
  items_updated: number;
  items_ignored: number;
}

export interface ContentData {
  title: string;
  body: string;
  protocol?: string;
  protocolId?: string;
  signatureName: string;
  signatureRole: string;
  signatureSector: string;
  leftBlockText: string;
  rightBlockText: string;
  subType?: 'diaria' | 'custeio';
  showDiariaSignatures?: boolean;
  showExtraField?: boolean;
  extraFieldText?: string;
  processType?: string;
  completionForecast?: string;
  evidenceItems?: EvidenceItem[];
  purchaseItems?: PurchaseItem[];
  priority?: 'Normal' | 'Média' | 'Alta' | 'Urgência';
  priorityJustification?: string;
  requesterName?: string;
  requesterRole?: string;
  requesterSector?: string;
  destination?: string;
  departureDateTime?: string;
  returnDateTime?: string;
  lodgingCount?: number;
  authorizedBy?: string;
  distanceKm?: number;
  requestedValue?: string;
  descriptionReason?: string;
  description?: string; // Add description
  promptText?: string;
  paymentForecast?: string;
  selectedAccount?: string;
  fichaOrcamentaria?: string;
  resolucaoDescricao?: string;
  resolucaoNumero?: string;
  useDigitalSignature?: boolean;
  digitalSignature?: {
    enabled: boolean;
    method: string;
    ip: string;
    date: string;
    id: string; // Add ID as required
    signerName?: string;
    signerRole?: string;
  };
  contabilidadeApproval?: {
    status: 'pending' | 'accepted' | 'rejected';
    acceptedBy?: string;
    acceptedAt?: string;
    dotacaoRecursoAtestado?: boolean;
    notes?: string;
  };
  signatures?: { name: string; role: string; sector: string; id?: string }[];

  currentStageIndex?: number;
  viewingStageIndex?: number;
  images?: {
    id: string;
    url: string;
    width?: number;
    height?: number;
    display_width?: number; // % or px
    align?: 'left' | 'center' | 'right';
  }[];
  attachments?: Attachment[];
  finalDocumentUrl?: string;
  finalDocumentName?: string;
  licitacaoStages?: any[];
  licitacaoActiveDraft?: any;
  itens?: any[];
  objeto?: string;
}

export interface UIConfig {
  loginLogoUrl: string | null;
  loginLogoHeight: number;
  headerLogoUrl: string | null;
  headerLogoHeight: number;
  homeLogoPosition: 'left' | 'center';
}

export interface AppState {
  branding: BrandingConfig;
  document: DocumentConfig;
  content: ContentData;
  ui: UIConfig;
  view?: string; // Add optional view property for compatibility
  sub?: string;
  selectedId?: string;
  sectors?: Sector[];
}

export type UserRole = 'admin' | 'collaborator' | 'compras' | 'marketing' | 'licitacao' | 'contabilidade';

export type AppPermission =
  | 'parent_criar_oficio' | 'parent_admin' | 'parent_compras' | 'parent_diarias' | 'parent_diarias_editor'
  | 'parent_diarias_historico' | 'parent_diarias_novo_evento' | 'parent_diarias_lancamentos' | 'parent_diarias_gestores'
  | 'parent_diarias_viajar' | 'parent_diarias_adiantamento' | 'parent_frotas' | 'parent_agendamento_veiculo'
  | 'parent_agendamento_veiculo_agendar' | 'parent_agendamento_veiculo_dia' | 'parent_agendamento_veiculo_meus'
  | 'parent_agendamento_veiculo_aprovacoes' | 'parent_agendamento_veiculo_dashboard' | 'parent_agendamento_veiculo_transporte'
  | 'sub_agendamento_agendar' | 'sub_agendamento_dia' | 'sub_agendamento_historico'
  | 'sub_agendamento_aprovacoes' | 'sub_agendamento_dashboard' | 'sub_agendamento_transporte'
  | 'parent_abastecimento' | 'parent_abastecimento_novo' | 'parent_abastecimento_gestao' | 'parent_abastecimento_dashboard'
  | 'parent_calendario'
  | 'parent_rh' | 'parent_rh_horas_extras' | 'parent_rh_historico' | 'sub_rh_horas_extras' | 'sub_rh_historico'
  | 'parent_projetos' | 'parent_marketing' | 'parent_compras_itens' | 'parent_compras_dados'
  | 'parent_licitacao' | 'parent_licitacao_processos' | 'parent_licitacao_triagem'
  | 'parent_consultas' | 'parent_consultas_novo_agendamento' | 'parent_consultas_liberar_vagas'
  | 'parent_consultas_acompanhar' | 'parent_consultas_acompanhar_leitura' | 'parent_consultas_definir_agenda' | 'parent_consultas_dados'
  | 'parent_consultas_pacientes' | 'parent_consultas_procedimentos' | 'parent_consultas_gestor'
  | 'sub_consultas_novo_agendamento' | 'sub_consultas_liberar_vagas'
  | 'sub_consultas_acompanhar' | 'sub_consultas_acompanhar_leitura' | 'sub_regulacao_acompanhar_leitura'
  | 'sub_consultas_definir_agenda' | 'sub_consultas_dados'
  | 'sub_consultas_pacientes' | 'sub_consultas_procedimentos' | 'sub_consultas_gestor'
  | 'parent_farmacia' | 'parent_farmacia_criar' | 'parent_farmacia_editar' | 'parent_farmacia_excluir'
  | 'parent_farmacia_aprovar' | 'parent_farmacia_consultar' | 'parent_farmacia_retirar' | 'parent_farmacia_estoque'
  | 'parent_farmacia_dashboard' | 'parent_farmacia_pacientes' | 'parent_farmacia_gestor' | 'parent_farmacia_lista_live'
  | 'sub_farmacia_consultar' | 'sub_farmacia_retirar' | 'sub_farmacia_estoque'
  | 'sub_farmacia_dashboard' | 'sub_farmacia_pacientes' | 'sub_farmacia_gestor' | 'sub_farmacia_lista_live'
  | 'parent_frotas_dashboard' | 'parent_frotas_leve' | 'parent_frotas_pesado' | 'parent_frotas_acessorio'
  | 'parent_noticias' | 'parent_upload' | 'parent_art' | 'sub_art_criar' | 'sub_art_historico'
  | 'sub_art_logos' | 'sub_art_referencias'
  | 'parent_documentos' | 'sub_documentos_acompanhamento' | 'sub_documentos_novo' | 'sub_documentos_visualizar'
  | (string & {});

export type BlockType = 'oficio' | 'compras' | 'diarias' | 'agendamento' | 'abastecimento' | 'vs_calendar' | 'vs_novo' | 'vs_day' | 'vs_history' | 'vs_approvals' | 'vs_consultar' | 'vs_transporte' | 'dashboard' | 'calendario' | 'rh' | 'projetos' | 'marketing' | 'licitacao' | 'consultas' | 'farmacia' | 'art' | 'documentos';

export type FarmaciaOrigemEstoque = 'COMPRADO' | 'DOADO' | 'FORNECIDO PELO ESTADO';

export interface FarmaciaMedicamento {
  id: string;
  nome: string;
  categoria: 'CBAF' | 'CESAF' | 'CEAF';
  quantidade: number;
  unidade: string;
  validade: string; // YYYY-MM-DD
  lote: string;
  limite_minimo: number;
  tipo?: string;
  dosagem?: string;
  fornecedor?: string;
  principio_ativo?: string;
  alto_custo?: boolean;
  origem?: FarmaciaOrigemEstoque;
  doador_nome?: string;
  documento_origem?: string;
  criado_em?: string;
  atualizado_em?: string;
}

export interface FarmaciaMovimentacao {
  id: string;
  medicamento_id?: string;
  tipo: 'Entrada' | 'Saída' | 'Ajuste';
  quantidade: number;
  medicamento_nome: string;
  medicamento_categoria: 'CBAF' | 'CESAF' | 'CEAF';
  medicamento_tipo?: string;
  medicamento_dosagem?: string;
  lote: string;
  validade: string;
  origem?: FarmaciaOrigemEstoque;
  doador_nome?: string;
  documento_origem?: string;
  paciente_nome?: string;
  paciente_cpf?: string;
  tipo_profissional?: string;
  conselho_profissional?: string;
  medico_crm?: string;
  medico_uf?: string;
  medico_nome?: string;
  medico_consulta_data?: string;
  responsavel_nome: string;
  responsavel_id?: string;
  data: string;
  observacoes?: string;
  criado_em?: string;
}

export interface FarmaciaConfig {
  chave: string;
  valor: any;
}

export interface FarmaciaMedico {
  id?: string;
  tipo_profissional?: string;
  conselho?: string;
  crm: string;
  uf: string;
  nome: string;
  especialidade?: string;
  criado_em?: string;
  atualizado_em?: string;
}


export interface User {
  id: string;
  username: string;
  password?: string;
  tempPassword?: string;
  tempPasswordExpiresAt?: number;
  mustChangePassword?: boolean;
  name: string;
  role: UserRole;
  testRole?: UserRole | null;
  realRole?: UserRole;
  sector?: string;
  sectorId?: string;
  jobTitle?: string;
  jobId?: string;
  allowedSignatureIds?: string[];
  permissions: AppPermission[];
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  twoFactorEnabled2?: boolean;
  twoFactorSecret2?: string;
  email?: string;
  whatsapp?: string;
  status?: 'active' | 'blocked';
  google_connected?: boolean;
  impersonatedBy?: {
    id: string;
    name: string;
    username: string;
    email?: string;
    role: UserRole;
    sector?: string;
  };
  google_email?: string;
  google_connected_at?: string;
  last_google_sync_at?: string;
}

export interface Signature {
  id: string;
  name: string;
  role: string;
  sector: string;
}

export interface StatusMovement {
  statusLabel: string;
  date: string;
  userName: string;
  justification?: string;
  tag?: string;
}

export interface Attachment {
  id: string;
  name: string;
  url: string;
  type: string;
  date: string;
  expenseType?: 'Hospedagem' | 'Combustível' | 'Alimentação' | 'Estacionamento' | 'Outros' | string;
  expenseValue?: string;
}

export interface Order {
  id: string;
  protocol: string;
  title: string;
  status: 'pending' | 'completed' | 'canceled' | 'approved' | 'rejected' | 'awaiting_approval' | 'in_progress' | 'finishing' | 'payment_account' | 'awaiting_ficha' | 'finalized';
  purchaseStatus?: 'recebido' | 'coletando_orcamento' | 'aprovacao_orcamento' | 'coletando_dotacao' | 'realizado' | 'concluido' | 'cancelado';
  statusHistory?: StatusMovement[];
  createdAt: string;
  userId: string;
  userName: string;
  blockType: BlockType;
  documentSnapshot?: AppState;
  paymentStatus?: 'pending' | 'contabilidade' | 'paid';
  paymentDate?: string | null;
  contabilidadeApproval?: ContentData['contabilidadeApproval'];
  budgetFileUrl?: string;
  attachments?: Attachment[];
  documentos?: any[];
  completionForecast?: string;
  stage?: string;
  requestingSector?: string;
  description?: string;
  is_public?: boolean;
  assigned_user_id?: string;
  priority?: 'Normal' | 'Média' | 'Alta' | 'Urgência' | 'normal'; // Allow lowercase 'normal' for back compatibility
  updatedAt?: string; // Add updatedAt
  cienteParalisacao?: {
    ciente: boolean;
    tag: string;
    solicitanteId?: string;
    solicitanteNome: string;
    dataHora: string;
    dataSaoPaulo: string;
    periodoParalisacao: string;
  };
}

export interface Person {
  id: string;
  name: string;
  jobId?: string;
  sectorId?: string;
  role?: string;
  birth_date?: string;
  driver_code?: number;
}

export interface Sector {
  id: string;
  name: string;
  full_name?: string;
}

export interface Job {
  id: string;
  name: string;
}

export type HorasExtrasEntryStatus = 'Pendente' | 'Aprovado';

export interface HorasExtrasEntry {
  userId: string;
  name: string;
  jobTitle: string;
  sector: string;
  hours: number;
  adicionalNoturno: number;
  isCedido?: boolean;
  status?: HorasExtrasEntryStatus;
  justificativa?: string;
}

export interface RhHorasExtras {
  id: string;
  created_at?: string;
  month: string;
  sector: string;
  entries: HorasExtrasEntry[];
  user_id: string;
  user_name: string;
  signature_name: string;
  signature_role: string;
  signature_sector: string;
  updated_at?: string;
}

export type AccountStatus = 'Ativa' | 'Pendente';

export interface PurchaseAccount {
  id: string;
  agency: string;
  account_number: string;
  description: string;
  sector: string;
  status: AccountStatus;
  ficha?: string;
  resolucao?: string;
  created_at: string;
  created_by?: string;
}

// Fleet Module Types
export type VehicleType = 'leve' | 'pesado' | 'acessorio';

export type VehicleStatus = 'operacional' | 'manutencao' | 'vistoria' | 'documentacao' | 'nao_liberado' | 'leilao' | 'leiloado' | 'batido';
export type MaintenanceStatus = 'em_dia' | 'andamento' | 'vencido';

export interface VehicleBrand {
  id: string;
  name: string;
  category: VehicleType;
}

export interface Vehicle {
  id: string;
  type: VehicleType;
  model: string;
  plate: string;
  brand: string;
  year: string;
  color: string;
  renavam: string;
  chassis: string;
  sectorId: string;
  responsiblePersonId?: string;
  documentUrl?: string;
  documentName?: string;
  vehicleImageUrl?: string;
  status: VehicleStatus;
  maintenanceStatus: MaintenanceStatus;
  vehicleCategory?: 'Carro' | 'Moto' | 'Van' | 'Ônibus' | 'Máquina Pesada' | 'Caminhão' | 'Acessórios';
  availableForScheduling?: 'Sim' | 'Não';
  availableForConsultation?: 'Sim' | 'Não';
  fuelTypes?: string[];
  requestManagerIds?: string[];
  maxKml?: number;
  minKml?: number;
  currentKm?: number;
  oilLastChange?: number;
  oilNextChange?: number;
  oilCalculationBase?: 500 | 1000 | 2000 | 3000 | 5000 | 7000 | 10000;
  timingBeltLastChange?: number;
  timingBeltNextChange?: number;
  timingBeltCalculationBase?: 10000 | 20000 | 40000 | 50000 | 60000 | 80000 | 100000;
  passengerCapacity?: number;
}

export interface VehicleDocument {
  id: string;
  vehicle_id: string;
  name: string;
  description?: string;
  file_url: string;
  file_type?: string;
  created_at?: string;
}

export type ScheduleStatus = 'pendente' | 'confirmado' | 'em_curso' | 'concluido' | 'cancelado';

export interface VehicleSchedule {
  id: string;
  protocol: string;
  vehicleId: string;
  driverId: string;
  serviceSectorId?: string;
  requesterPersonId?: string;
  departureDateTime: string;
  returnDateTime: string;
  destination: string;
  purpose: string;
  status: ScheduleStatus;
  requesterId: string;
  createdAt: string;
  vehicleLocation?: string;
  authorizedByName?: string;
  passengers?: CrewMember[];
  patientCount?: number;
  companionCount?: number;
  cancellationReason?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  overrideRestRules?: boolean;
}

export interface CrewMember {
  id?: string;
  patientId?: string;
  name: string;
  cpf?: string;
  birthDate?: string;
  nickname?: string;
  phone?: string;
  departureLocation?: string;
  departureTime?: string;
  destinationPoint?: string;
  appointmentTime?: string;
  appointmentLocation?: string;
  procedureName?: string;
  destination?: string;
  notes?: string;
  type?: 'paciente' | 'acompanhante' | 'passageiro' | string;
  isMinor?: boolean;
  ageOnTripDate?: number;
  companionId?: string;
  companionName?: string;
  companionForPatientId?: string;
  companionForPatientName?: string;
  relationship?: string;
  needsCompanion?: boolean;
  needsAdaptedTransport?: boolean;
}

export type ProjetoStatus = 'Aguardando Admin' | 'Em Andamento' | 'Concluído' | 'Cancelado';
export type ProjetoHistoryAction = 'Criado' | 'Encaminhado' | 'Mensagem' | 'Anexo' | 'Status Alterado';

export interface ProjetoObjective {
  id: string;
  name: string;
  responsible: string;
  details: string;
  status: 'Não Iniciado' | 'Em Andamento' | 'Concluído';
  attachments?: { url: string; name: string; caption?: string }[];
}

export interface Projeto {
  id: string;
  name: string;
  description?: string;
  responsible_id: string;
  status: ProjetoStatus;
  start_date?: string;
  end_date?: string;
  current_owner_id?: string;
  current_sector_id?: string;
  objectives?: ProjetoObjective[];
  created_by: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProjetoHistory {
  id: string;
  project_id: string;
  user_id: string;
  sector_id?: string;
  action: ProjetoHistoryAction;
  message?: string;
  attachments?: { url: string; name: string; caption?: string }[];
  created_at?: string;
}

export interface DiariaEvento {
  id: string;
  pessoas: { id: string; name: string }[];
  destino: string;
  data_saida: string;
  data_retorno: string | null;
  motivo: string;
  setor_id?: string;
  user_id: string;
  user_name: string;
  created_at?: string;
  status?: 'aguardando_aprovacao' | 'aguardando_gestor' | 'aguardando_administrador' | 'aprovado' | 'rejeitado_gestor' | 'concluido' | 'viagem_programada' | 'em_viagem' | string;
  justificativa_gestor?: string;
  comprovantes_gestor?: any[];
  valor_diaria?: number;
  relatorio_viagem?: string;
  hospedagem?: boolean;
  hospedagem_dias?: number;
  veiculo?: string;
  veiculo_outro?: string;
  distancia?: number;
  gestor_transferido_cargo?: string;
  digital_signature?: {
    enabled: boolean;
    method: string;
    ip: string;
    date: string;
    id: string;
    signerName?: string;
  };
  permitir_despesas_pos_finalizacao?: boolean;
  checklist?: any;
  modo_inicio?: 'manual' | 'automatico' | string;
  saida_validada?: boolean;
  ultimo_checkpoint?: {
    cidade: string;
    lat?: number;
    lon?: number;
    timestamp: string;
    fora_origem?: boolean;
  };
}

export interface ConsultaPaciente {
  id: string;
  name: string;
  cpf: string;
  birth_date?: string;
  nickname?: string;
  phone?: string;
  phone_fixed?: string;
  neighborhood?: string;
  street?: string;
  city?: string;
  sus_number?: string;
  agente_saude?: string;
  created_at?: string;
  updated_at?: string;
}

export const AGENTES_DE_SAUDE = [
  'Alexandra Martins Gandra',
  'Amanda Beatriz Ferreira',
  'Claudia A Da Silva Souza',
  'Debhora Aparecida Mendes',
  'Ermelinda Solange De Oliveira',
  'Luciana E Martins Folgado',
  'Marco Tulio De Oliveira',
  'Maria Aparecida Vitor Profeta',
  'Maria Jose Ferreira',
  'Reginaldo Da Silva Marques',
  'Rosimar A De Andrade Araujo',
  'Rosimary Magalhaes Silva',
  'Rosimeire De Castro',
  'Rosimere Vieira Santos',
  'Silvana Maria A De P Guilherme',
];

export interface ConsultaEspecialista {
  id: string;
  nome: string;
  especialidade: string;
  grupo: string;
  status: 'Ativo' | 'Inativo';
  created_at?: string;
  updated_at?: string;
}

export interface ConsultaProcedimento {
  id: string;
  name: string;
  code?: string;
  type: 'Exame' | 'Consulta' | 'Cirurgia';
  available_quantity: number;
  total_quantity: number;
  status: 'Ativo' | 'Inativo';
  recurso?: 'Não Se Aplica' | 'FM' | 'PPI';
  parent_id?: string | null;
  parent_name?: string | null;
  especialista_id?: string | null;
  especialista?: ConsultaEspecialista | null;
  created_at?: string;
  updated_at?: string;
}

export type TipoAtendimentoConsulta = 'INTERNO' | 'EXTERNO';

export interface PauseHistoryItem {
  action: 'pause' | 'resume';
  user_id?: string;
  user_name?: string;
  reason?: string;
  timestamp: string;
}

export interface ConsultaAgendamento {
  id: string;
  patient_id: string;
  procedimento_id: string;
  appointment_date?: string | null;
  appointment_time?: string;
  solicitation_date?: string;
  quantity: number;
  priority: 'Normal' | 'Urgência' | 'Especial';
  queue_position?: number;
  special_sequence?: number;
  status: 'Solicitado' | 'Agendado' | 'Realizado' | 'Cancelado' | 'Não Realizado' | 'Fila de espera' | 'Aguardando Data' | 'Retorno' | 'Pausada' | 'Cancelamento Pendente' | 'Suspensa — Exclusão Pendente' | 'Excluído';
  created_by: string;
  created_at?: string;
  is_retorno?: boolean;
  retorno_tipo?: '1º Retorno' | '2º Retorno' | '3º Retorno' | '4º Retorno' | '5º Retorno' | string;
  retorno_grau?: number;
  tipo_atendimento?: TipoAtendimentoConsulta;
  prestador?: string;
  municipio?: string;
  convenio?: string;
  vaga_id?: string;
  paciente?: ConsultaPaciente;
  procedimento?: ConsultaProcedimento;
  responsavel?: { name: string };
  cancellation_reason?: string;
  canceled_by?: string;
  canceled_by_name?: string;
  canceled_at?: string;
  
  // Pausa e Retomada
  is_paused?: boolean;
  paused_at?: string;
  paused_by?: string;
  paused_by_name?: string;
  pause_reason?: string;
  resumed_at?: string;
  resumed_by?: string;
  resumed_by_name?: string;
  pause_history?: PauseHistoryItem[];
  original_status?: string;

  // Confirmação de Comparecimento e Contato
  confirmed_at?: string;
  confirmed_by?: string;
  confirmed_by_name?: string;
  confirmation_origin?: string;
  contato_confirmado?: boolean;
  declaracao_contato?: string;
  contato_data?: string;

  // Solicitação de Cancelamento e Exclusão
  cancelamento_pendente?: boolean;
  exclusao_pendente?: boolean;
  is_deleted?: boolean;
  deleted_at?: string | null;
  deleted_by?: string | null;
  deleted_by_name?: string | null;
  deletion_reason?: string | null;

  // Demanda de Transporte Municipal Integrado
  transporte_necessario?: boolean;
  transporte_acompanhantes?: number;
  transporte_adaptado?: boolean;
  transporte_observacoes?: string;
  transporte_demanda_id?: string;
  solicitacao_cancelamento?: ConsultaSolicitacaoCancelamento;
}

export type TipoSolicitacaoGestao = 'Cancelamento' | 'Exclusão';
export type SolicitacaoCancelamentoStatus = 'Aguardando Aprovação' | 'Aprovada' | 'Rejeitada';

export interface ConsultaSolicitacaoCancelamento {
  id: string;
  tipo?: TipoSolicitacaoGestao;
  motivo?: string;
  agendamento_id: string;
  paciente_nome: string;
  paciente_cpf?: string;
  procedimento_id?: string;
  procedimento_nome: string;
  procedimento_codigo?: string;
  procedimento_categoria?: string;
  protocolo?: string;
  prioridade?: string;
  posicao_anterior?: number | null;
  data_original_solicitacao?: string;
  situacao_agendamento?: string;
  data_agendada?: string | null;
  solicitante_id: string;
  solicitante_nome: string;
  solicitante_setor?: string;
  justificativa_solicitacao: string;
  status: SolicitacaoCancelamentoStatus;
  aprovador_id?: string | null;
  aprovador_nome?: string | null;
  decisao_justificativa?: string | null;
  decidido_em?: string | null;
  criado_em?: string;
  atualizado_em?: string;
}

export interface ConsultaVaga {
  id: string;
  procedimento_id: string;
  data: string;
  hora: string;
  status: 'Disponível' | 'Ocupada' | 'Pausada';
  tipo_atendimento: TipoAtendimentoConsulta;
  prestador?: string;
  municipio?: string;
  convenio?: string;
  created_at?: string;
}

export interface OperationCode {
  code: string;
  module: string;
  record_id: string;
  created_at?: string;
}

// --- BOLETIM DE MÉTRICAS E NOTÍCIAS ---

export interface BoletimFarmaciaMetricas {
  totalAtendimentos: number;
  totalMedicamentosDispensados: number;
  totalPacientesAtendidos: number;
  totalItensEstoqueAtivos: number;
  topMedicamentos: { nome: string; quantidade: number }[];
  comparativoSemanaAnterior?: {
    atendimentosDiffPerc: number;
    dispensacoesDiffPerc: number;
  };
}

export interface BoletimConsultasMetricas {
  totalAgendamentos: number;
  totalPacientesAtendidos: number;
  totalRealizados: number;
  totalAgendados: number;
  totalFilaEspera: number;
  taxaAtendimento: number;
  topProcedimentos: { nome: string; quantidade: number; tipo: string }[];
  comparativoSemanaAnterior?: {
    agendamentosDiffPerc: number;
    pacientesDiffPerc: number;
  };
}

export interface BoletimVeiculosMetricas {
  totalSolicitacoes: number;
  totalViagensRealizadas: number;
  totalPassageiros: number;
  veiculosUtilizados: number;
  veiculosFrotaAtivos: number;
  topDestinos: { destino: string; viagens: number }[];
  topSecretarias: { secretaria: string; viagens: number }[];
  comparativoSemanaAnterior?: {
    viagensDiffPerc: number;
    passageirosDiffPerc: number;
  };
}

export interface BoletimMetricas {
  id: string;
  tipo: 'Semanal' | 'Mensal';
  titulo: string;
  subtitulo: string;
  descricao: string;
  numeroSemana?: number;
  mes: number; // 1-12
  ano: number;
  dataInicio: string; // YYYY-MM-DD
  dataFim: string; // YYYY-MM-DD
  dataGeracao: string; // ISO string
  isMensalConsolidado: boolean;
  farmacia: BoletimFarmaciaMetricas;
  consultas: BoletimConsultasMetricas;
  veiculos: BoletimVeiculosMetricas;
}

export interface JornalMateria {
  id: string;
  titulo: string; // Manchete gerada pela IA
  subtitulo: string; // Lead / subtítulo
  conteudo: string; // Corpo completo da matéria
  categoria: string; // ex: 'GOVERNO & GESTÃO', 'SAÚDE PÚBLICA', 'EVENTOS & CULTURA', etc.
  dataPublicacao: string; // ISO string ou formatada
  dataEvento?: string; // Data do compromisso
  horaEvento?: string; // Horário
  imagemUrl?: string; // Imagem inserida no calendário / upload
  autor: string; // "Assessoria de Comunicação & Imprensa"
  destaqueFrase?: string; // Frase de impacto / aspas
  eventoId?: string; // ID do evento no calendário
  tipoEvento?: string; // 'Pessoal', 'Reunião', 'Evento', etc.
  setor?: string; // Setor / Secretaria Municipal responsável
  setorId?: string; // ID do setor oficial
  person_ids?: string[]; // IDs das pessoas envolvidas
  pessoasEnvolvidas?: Array<{ id?: string; name: string; jobName?: string; sectorName?: string }>; // Pessoas envolvidas com cargos
  oculta?: boolean; // Se true, visível apenas para administradores
  destaque?: boolean; // Se true, postagem / matéria em destaque principal
  aprovada?: boolean; // Se false, matéria do calendário aguarda aprovação de admin
  status?: 'pendente' | 'aprovada' | 'publicada';
  visualizacoes?: number;
  curtidas?: number;
  imagemPosicao?: string; // Posição do enquadramento da imagem (ex: '50% 25%', 'top', 'center', 'bottom')
}

// ==========================================
// MÓDULO ART — GERADOR INTELIGENTE DE ARTES
// ==========================================

export type ArtFormatType = 'vertical' | 'quadrado'; // vertical: 1080x1920, quadrado: 1080x1080

export type ArtLogoPosition = 'top_left' | 'top_right' | 'bottom_left' | 'bottom_right' | 'center_top' | 'center_bottom';

export interface ArtLogoItem {
  id: string;
  name: string;
  dataUrl: string; // Base64 ou URL da imagem
  isDefault: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ArtReferenceItem {
  id: string;
  index: number; // 0 a 8 (espaço visual até 9 referências)
  name: string;
  dataUrl: string; // Base64 ou URL da imagem
  createdAt: string;
  notes?: string;
}

export interface ArtGraphicElement {
  id?: string;
  type: 'shape' | 'badge' | 'line' | 'gradient' | 'frame' | 'glow' | 'accent' | 'tag';
  color?: string;
  opacity?: number;
  borderRadius?: number;
  position?: { x: number; y: number; width?: number; height?: number };
  content?: string;
  style?: string;
}

export interface ArtPhotoTreatment {
  brightness?: number; // 0.9 a 1.2
  contrast?: number; // 0.9 a 1.3
  saturation?: number; // 0.9 a 1.3
  colorGradingTone?: 'cool_civic' | 'warm_golden' | 'cinematic_neutral' | 'vibrant' | string;
  vignetteStrength?: number; // 0 a 0.6
  overlayGradientOpacity?: number; // 0.3 a 0.85
  lightingEffect?: 'soft_glow' | 'sunlight_leak' | 'stage_light' | 'cinematic_flare' | 'none' | string;
}

export interface ArtVariation {
  id: string;
  styleName: 'Institucional' | 'Moderna' | 'Impactante' | string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  backgroundColor: string;
  gradientBackground?: string;
  fontFamilyTitle: string;
  fontFamilyBody: string;
  logoPosition: ArtLogoPosition;
  logoSizePercent: number; // Ex: 16% a 24% da largura
  logoOpacity: number;
  layoutType: 'split' | 'hero_image' | 'overlay' | 'framed' | 'minimal';
  headlineVisualWeight?: 'bold' | 'extra_bold' | 'black';
  elements: ArtGraphicElement[];
  headlineSummary?: string; // Título refinado pela IA
  subtitleSummary?: string; // Subtítulo refinado pela IA
  bodySummary?: string; // Corpo resumido com concisão preservando fatos
  // Diretriz Central da IA - Módulo Art
  impactWord?: string; // Ex: 'GRANDE FINAL', 'NESTE SÁBADO', 'EVENTO GRATUITO', 'PARTICIPE', 'NOVIDADE', 'VEM AÍ'
  impactWordEffect?: 'glow' | '3d_shadow' | 'metallic' | 'glass_badge' | 'bold_outline' | 'illuminated';
  titleEffect?: '3d_depth' | 'subtle_glow' | 'clean_drop_shadow' | 'bold_punch';
  titleHighlightWords?: string[]; // Palavras do título que recebem destaque cromático, tamanho ampliado e efeito 3D
  photoTreatment?: ArtPhotoTreatment;
  contextualTheme?: string;
  haikeiShape?: 'wave' | 'blob' | 'halftone' | 'minimal' | string;
  badgeLabel?: string;
  libraryIcons?: string[];
}

export interface ArtPublication {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  eventDate?: string;
  eventTime?: string;
  eventLocation?: string;
  category: string;
  ctaText?: string;
  notesForAI?: string;
  userImages: string[]; // Fotos enviadas pelo usuário
  primaryImageIndex: number;
  selectedLogoId?: string;
  logoSnapshot?: ArtLogoItem;
  referencesUsed: ArtReferenceItem[];
  variations: ArtVariation[];
  selectedVariationIndex: number;
  activeFormat: ArtFormatType;
  createdAt: string;
  updatedAt?: string;
  createdByName?: string;
  createdByEmail?: string;
}

// ==========================================
// MÓDULO DOCUMENTOS
// ==========================================

export type DocumentoPrazoAlerta = 'no_prazo' | 'prazo_proximo' | 'etapa_atrasada' | 'geral_vencido';

export interface DocumentoPrazoInfo {
  alerta: DocumentoPrazoAlerta;
  alertaLabel: string;
  geralRestanteTexto: string;
  geralVencido: boolean;
  geralMilissegundosRestantes: number;
  etapaRestanteTexto: string;
  etapaAtrasada: boolean;
  etapaMilissegundosRestantes: number;
}

export interface DocumentoFluxo {
  id: string;
  numero_sequencial?: string;
  tipo_documento: string; // Ex: Projeto de Lei, Suplementação, Requerimento, Ofício, Parecer, Resposta, Convênio, Outros
  titulo: string; // Assunto / descrição do documento
  descricao?: string;
  anexo_url?: string;
  anexo_nome?: string;
  anexo_tamanho?: number;
  
  // Setor e Responsável Atual
  setor_atual: string; // Ex: Jurídico, Contabilidade, Administração, etc.
  responsavel_atual_id?: string;
  responsavel_atual_nome?: string;
  
  // Status (onde está atualmente) e Fase (situação do documento) - campos separados
  status: string; // Ex: "Em Análise do Jurídico", "Em Análise da Contabilidade", etc.
  fase: string; // Ex: "Protocolado na Câmara", "Resposta Judicial Concluída", "Parecer Concluído", "Aprovado", "Rejeitado", "Resposta Incompleta", "Documentos com Erro"
  
  // Controle Rigoroso de Prazos
  data_criacao: string; // ISO String (ex: 2026-09-30T10:29:35Z)
  prazo_geral_limite: string; // ISO String (data_criacao + 10 dias)
  data_etapa_inicio: string; // ISO String (data/hora da última movimentação)
  prazo_etapa_limite: string; // ISO String (menor entre data_etapa_inicio + 24h e prazo_geral_limite)
  
  // Dados de autoria e encerramento
  criado_por_id: string;
  criado_por_nome: string;
  concluido: boolean;
  concluido_em?: string;
  created_at?: string;
  updated_at?: string;
}

export interface DocumentoMovimentacao {
  id: string;
  documento_id: string;
  origem_setor: string;
  origem_usuario_id?: string;
  origem_usuario_nome?: string;
  destino_setor: string;
  destino_usuario_id?: string;
  destino_usuario_nome?: string;
  responsavel_id?: string;
  responsavel_nome?: string;
  data_hora: string; // Formatado com segundos: "30/09/2026 10:29:35"
  timestamp_iso: string; // ISO para ordenação e cálculos
  status: string;
  fase: string;
  observacao: string;
  tipo_evento: 'criacao' | 'encaminhamento' | 'alteracao' | 'anexo' | 'conclusao';
  anexo_url?: string;
  anexo_nome?: string;
  criado_por_id?: string;
  criado_por_nome?: string;
  created_at?: string;
}

// ==============================================================================
// TIPOS DO MÓDULO AUTOSENHA (GESTÃO DE SENHAS, FILAS E ATENDIMENTOS)
// ==============================================================================

export type AutoSenhaUnidadeId = 'psf1' | 'psf2' | 'upa';

export type AutoSenhaPrioridadeTipo = 'NORMAL' | 'PRIORITARIO' | 'ESPECIAL';

export type AutoSenhaPrioridadeCategoria =
  | 'Geral'
  | 'Idoso (60 a 79 anos)'
  | 'Idoso 80+ (Prioridade Especial)'
  | 'Gestante'
  | 'Lactante'
  | 'Pessoa com Deficiência (PCD)'
  | 'Pessoa com TEA (Autismo)'
  | 'Criança de Colo'
  | 'Outra Prioridade Legal';

export type AutoSenhaStatus =
  | 'AGUARDANDO'
  | 'CHAMANDO'
  | 'EM_ATENDIMENTO'
  | 'CONCLUIDO'
  | 'NAO_COMPARECEU'
  | 'CANCELADO';

export type AutoSenhaRegraAlternancia =
  | '1_P_1_N'
  | '2_P_1_N'
  | '3_P_1_N'
  | 'APENAS_PRIORIDADE';

export type AutoSenhaSituacaoOperacional = 'NORMAL' | 'ATENCAO' | 'ALTA_DEMANDA';

export interface AutoSenhaUnidade {
  id: AutoSenhaUnidadeId;
  nome: string;
  sigla: string;
  tipo: 'PSF' | 'UPA';
  ativo: boolean;
  horario_inicio: string;
  horario_fim: string;
  created_at?: string;
}

export interface AutoSenhaConfiguracao {
  id: string;
  unidade_id: AutoSenhaUnidadeId;
  regra_alternancia: AutoSenhaRegraAlternancia;
  proporcao_prioridade: number;
  proporcao_normal: number;
  contador_prioridade_atual: number;
  contador_normal_atual: number;
  limite_espera_atencao_min: number;
  limite_espera_critico_min: number;
  limite_fila_atencao_qtd: number;
  limite_fila_critico_qtd: number;
  som_habilitado: boolean;
  ocultar_sobrenome_tv: boolean;
  mensagem_rodape_tv?: string;
  created_at?: string;
  updated_at?: string;
}

export type AutoSenhaBlocoStatus = 'EM_FORMACAO' | 'FECHADO';

export interface AutoSenhaBloco {
  id: string;
  unidade_id: AutoSenhaUnidadeId;
  data_operacional: string; // YYYY-MM-DD
  numero_bloco: number;
  status: AutoSenhaBlocoStatus;
  total_pacientes: number;
  created_at: string;
  closed_at?: string;
}

export interface AutoSenhaItem {
  id: string;
  unidade_id: AutoSenhaUnidadeId;
  numero: string; // 'N001', 'P001', 'E001'
  numero_sequencial: number;
  data_operacional: string; // YYYY-MM-DD
  paciente_id?: string;
  paciente_cpf?: string;
  paciente_cartao_sus?: string;
  cidadao_nome: string;
  prioridade_tipo: AutoSenhaPrioridadeTipo;
  prioridade_categoria?: AutoSenhaPrioridadeCategoria | string;
  status: AutoSenhaStatus;
  bloco_id?: string;
  bloco_numero?: number;
  bloco_status?: AutoSenhaBlocoStatus;
  posicao_bloco?: number;
  posicao_provisoria?: boolean;
  guiche: string;
  atendente_id?: string;
  atendente_nome?: string;
  created_at: string;
  first_called_at?: string;
  last_called_at?: string;
  call_count: number;
  service_started_at?: string;
  service_finished_at?: string;
  wait_time_first_call_seconds?: number;
  wait_time_total_seconds?: number;
  service_duration_seconds?: number;
  motivo_encerramento?: string;
}

export interface AutoSenhaFilaBlocoItem {
  senha: AutoSenhaItem;
  bloco_numero: number;
  bloco_status: AutoSenhaBlocoStatus;
  posicao_no_bloco: number;
  posicao_global: number;
  slot_referencia: AutoSenhaPrioridadeTipo;
  posicao_provisoria: boolean;
}

export interface AutoSenhaChamadaHistorico {
  id: string;
  senha_id: string;
  unidade_id: AutoSenhaUnidadeId;
  numero_chamada: number;
  tipo_evento: 'CHAMADA_INICIAL' | 'RECHAMADA';
  guiche: string;
  operador_id?: string;
  operador_nome: string;
  timestamp_chamada: string;
}

export interface AutoSenhaAuditoria {
  id: string;
  unidade_id: AutoSenhaUnidadeId;
  senha_id?: string;
  senha_numero?: string;
  acao: string;
  descricao: string;
  detalhes?: any;
  usuario_id?: string;
  usuario_nome: string;
  created_at: string;
}

export interface AutoSenhaAvaliacaoUrgente {
  id: string;
  unidade_id: AutoSenhaUnidadeId;
  senha_id?: string;
  senha_numero?: string;
  paciente_id?: string;
  paciente_cpf?: string;
  cidadao_nome: string;
  motivo_queixa: string;
  status: 'PENDENTE' | 'ENCAMINHADO_PRESENCIAL' | 'ATENDIDO';
  solicitante_id?: string;
  solicitante_nome: string;
  created_at: string;
  encaminhado_em?: string;
  atendido_em?: string;
  atendido_por?: string;
  observacoes_desfecho?: string;
}

export interface AutoSenhaCapacidadeMetricas {
  unidade_id: AutoSenhaUnidadeId;
  unidade_nome: string;
  unidade_sigla: string;
  situacao: AutoSenhaSituacaoOperacional;
  aguardando_qtd: number;
  em_atendimento_qtd: number;
  concluidos_qtd: number;
  total_emitidas_qtd: number;
  normais_qtd: number;
  prioritarios_qtd: number;
  especiais_qtd: number;
  nao_compareceu_qtd: number;
  cancelados_qtd: number;
  tempo_medio_espera_seg: number;
  tempo_mediano_espera_seg: number;
  tempo_p90_espera_seg: number;
  maior_espera_atual_seg: number;
  tempo_medio_atendimento_seg: number;
  taxa_conclusao_pct: number;
  atendimentos_por_hora: number;
  ritmo_descricao: string;
  projecao_escoamento_min?: number;
  ultima_chamada_hora?: string;
  senha_atual?: AutoSenhaItem;
}

/**
 * Payload público sanitizado para os painéis SenhaTV (adequação obrigatória à LGPD:
 * contém exclusivamente identificação operacional da senha e guichê de destino, sem PII).
 */
export interface AutoSenhaTVItem {
  id: string;
  unidade_id: AutoSenhaUnidadeId;
  numero: string;
  guiche: string;
  status: AutoSenhaStatus;
  bloco_numero?: number;
  posicao_bloco?: number;
  first_called_at?: string;
  last_called_at?: string;
  call_count: number;
  created_at: string;
}

export interface AutoSenhaTVConfig {
  unidade_id: AutoSenhaUnidadeId;
  som_habilitado: boolean;
  mensagem_rodape_tv?: string;
}

export interface AutoSenhaTVPainelSnapshot {
  unidade_id: AutoSenhaUnidadeId;
  config: AutoSenhaTVConfig;
  senhaAtual: AutoSenhaTVItem | null;
  chamadasRecentes: AutoSenhaTVItem[];
  proximasSenhas: AutoSenhaTVItem[];
  totalAguardando: number;
  source: 'rpc' | 'select_publico' | 'fallback_local';
}

// =========================================================================
// CENTRAL DE TRANSPORTE DE PACIENTES — MODELAGEM INTEGRADA
// =========================================================================

export type TransporteStatus = 
  | 'Aguardando vaga'
  | 'Alocado'
  | 'Aguardando confirmação'
  | 'Confirmado'
  | 'Desistiu'
  | 'Cancelado';

export interface TransporteConfirmacaoContato {
  id: string;
  dataHora: string;
  usuarioId?: string;
  usuarioNome: string;
  meioContato: 'Telefone' | 'WhatsApp' | 'Pessoalmente' | 'Outro';
  resultado: 'Confirmado' | 'Ausente / Não atendeu' | 'Desistiu';
  observacao?: string;
}

export interface TransporteDemanda {
  id: string;
  agendamentoId: string;
  pacienteId: string;
  pacienteNome: string;
  pacienteCpf: string;
  pacienteDataNascimento?: string;
  pacienteTelefone?: string;
  pacienteApelido?: string;
  procedimentoId: string;
  procedimentoNome: string;
  procedimentoCodigo?: string;
  especialista?: string;
  tipoProcedimento: 'Consulta' | 'Exame' | 'Cirurgia';
  dataAtendimento: string; // YYYY-MM-DD
  horaAtendimento: string; // HH:mm
  municipioDestino: string;
  estabelecimentoSaude?: string;
  enderecoAtendimento?: string;
  necessitaAcompanhante: boolean;
  qtdAcompanhantes: number;
  necessitaVeiculoAdaptado: boolean;
  observacoes?: string;
  prioridade: 'Normal' | 'Urgência' | 'Especial';
  statusTransporte: TransporteStatus;
  viagemId?: string; // id do agendamento em vehicle_schedules
  veiculoId?: string;
  motoristaId?: string;
  alocadoEm?: string;
  alocadoPor?: string;
  historicoConfirmacao?: TransporteConfirmacaoContato[];
  createdAt: string;
  updatedAt: string;
}

declare const __LATEST_COMMIT__: string;

