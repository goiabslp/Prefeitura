import React, { useState, useRef, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createPortal } from 'react-dom';
import {
    ArrowLeft, Search, PackageX, FileText, Clock, Trash2,
    FileDown, Calendar, Edit3, TrendingUp, Loader2,
    CheckCircle2, AlertCircle, CalendarCheck, Check, RotateCcw,
    Paperclip, PackageCheck, FileSearch, Scale, Landmark, ShoppingCart, CheckCircle, XCircle, CheckCheck,
    Eye, History, X, Lock, User, MessageCircle, Sparkles, Plus, Upload, Download, AlertTriangle, ShieldAlert, Zap, Info, Network, Trash, ArrowRight, Edit2, MapPin, ChevronRight, MousePointer2,
    Filter, ChevronDown, Hash, Save
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { User as UserType, Order, AppState, BlockType, Attachment, Sector, PurchaseAccount } from '../types';
import { DocumentPreview } from './DocumentPreview';
import { uploadFile } from '../services/storageService';
import { AccountSelectionModal } from './compras/AccountSelectionModal';
import { CienteParalisacaoBadge } from './compras/CienteParalisacaoBadge';
import { updateOrderAccount } from '../services/comprasService';
import { formatLocalDate } from '../utils/dateUtils';
import { useOficios, useOficio, useUpdateOficioDescription, useInfiniteOficios } from '../hooks/useOficios';
import { usePurchaseOrders, usePurchaseOrder, useInfinitePurchaseOrders, useUpdatePurchaseOrderAccount, purchaseOrderKeys } from '../hooks/usePurchaseOrders';
import { useServiceRequests, useServiceRequest, useInfiniteServiceRequests } from '../hooks/useServiceRequests';
import { DiariasReportModal } from './diarias/DiariasReportModal';
import { polishMotivoWithAI } from '../services/geminiService';
import { supabase } from '../services/supabaseClient';
import { saveObjetoResumidoMap, fetchObjetoResumidoMap } from '../services/licitacaoService';


const HashIcon = ({ className }: { className?: string }) => (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="4" y1="9" x2="20" y2="9"></line>
        <line x1="4" y1="15" x2="20" y2="15"></line>
        <line x1="10" y1="3" x2="8" y2="21"></line>
        <line x1="16" x2="14" y2="21"></line>
    </svg>
);

interface TrackingScreenProps {
    onBack: () => void;
    currentUser: UserType;
    activeBlock: BlockType | null;
    orders: Order[];
    onDownloadPdf: (snapshot: AppState, blockType?: BlockType, order?: Order) => void;
    onClearAll: () => void;
    onEditOrder: (order: Order) => void;
    onDeleteOrder: (id: string) => void;
    onUpdateAttachments?: (orderId: string, attachments: Attachment[]) => void;
    totalCounter: number;
    onUpdatePaymentStatus?: (orderOrId: string | Order, status: 'pending' | 'contabilidade' | 'paid') => void;
    onUpdateOrderStatus?: (orderOrId: string | Order, status: Order['status'], justification?: string) => Promise<void>;
    onUpdatePurchaseStatus?: (orderOrId: string | Order, status: string, justification?: string, budgetFileUrl?: string, completionForecast?: string) => Promise<void>;
    onUpdateLicitacaoPhase?: (orderId: string, phase: string, payload?: any) => Promise<void>;
    onUpdateLicitacaoProtocol?: (orderId: string, protocol: string) => Promise<void>;
    showAllProcesses?: boolean;
    onViewOrder?: (order: Order) => void;
    sectors?: Sector[];
    onResetOrderFlow?: (order: Order) => Promise<void>;
}

export const TrackingScreen: React.FC<TrackingScreenProps> = ({
    onBack,
    currentUser,
    activeBlock,
    orders,
    onDownloadPdf,
    onClearAll,
    onEditOrder,
    onDeleteOrder,
    onUpdateAttachments,
    totalCounter,
    onUpdatePaymentStatus,
    onUpdateOrderStatus,
    onUpdatePurchaseStatus,
    onUpdateLicitacaoPhase,
    onUpdateLicitacaoProtocol,
    showAllProcesses = false,
    onViewOrder,
    sectors = [],
    onResetOrderFlow
}) => {
    const queryClient = useQueryClient();
    const updateAccountMutation = useUpdatePurchaseOrderAccount();
    const [localOptimisticUpdates, setLocalOptimisticUpdates] = useState<Record<string, Partial<Order>>>({});
    const [successOrderId, setSuccessOrderId] = useState<string | null>(null);
    const [resetFlowOrder, setResetFlowOrder] = useState<Order | null>(null);
    const [hoveredTooltip, setHoveredTooltip] = useState<{ text: string; type: 'licitacao' | 'compras' | 'diarias'; x: number; y: number } | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [purchaseStatusFilter, setPurchaseStatusFilter] = useState('all');
    const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [contabilidadeNotes, setContabilidadeNotes] = useState('');
    const [finalizadoCheckin, setFinalizadoCheckin] = useState<{ assinados: boolean, publicado: boolean, pasta: boolean } | null>(null);
    const [protocolEditOrder, setProtocolEditOrder] = useState<Order | null>(null);
    const [newProtocolValue, setNewProtocolValue] = useState('');
    const [auxPhaseForProtocol, setAuxPhaseForProtocol] = useState<string | null>(null);
    const [editingObjetoResumidoId, setEditingObjetoResumidoId] = useState<string | null>(null);
    const [editingObjetoResumidoValue, setEditingObjetoResumidoValue] = useState<string>('');
    const [isSavingObjetoResumido, setIsSavingObjetoResumido] = useState<boolean>(false);
    const [objetoResumidoMap, setObjetoResumidoMap] = useState<Record<string, string>>(() => {
        try {
            const saved = localStorage.getItem('licitacao_objeto_resumido_map');
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });
    const statusDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const loadMap = async () => {
            const map = await fetchObjetoResumidoMap();
            setObjetoResumidoMap(prev => JSON.stringify(prev) === JSON.stringify(map) ? prev : map);
        };
        loadMap();
        const interval = setInterval(loadMap, 30000);

        return () => {
            clearInterval(interval);
        };
    }, []);

    const handleSaveObjetoResumido = async (orderId: string, value: string) => {
        setIsSavingObjetoResumido(true);
        try {
            const trimmed = value.trim();
            const updatedMap = await saveObjetoResumidoMap(orderId, trimmed);
            setObjetoResumidoMap(updatedMap);

            // Atualizacao otimista local
            setLocalOptimisticUpdates(prev => ({
                ...prev,
                [orderId]: {
                    ...prev[orderId],
                    documentSnapshot: {
                        ...(prev[orderId]?.documentSnapshot || {}),
                        content: {
                            ...(prev[orderId]?.documentSnapshot?.content || {}),
                            objeto_resumido: trimmed
                        }
                    } as any
                }
            }));

            queryClient.invalidateQueries();
            setEditingObjetoResumidoId(null);
        } catch (err) {
            console.error('Erro ao salvar objeto resumido:', err);
        } finally {
            setIsSavingObjetoResumido(false);
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (statusDropdownRef.current && !statusDropdownRef.current.contains(event.target as Node)) {
                setIsStatusDropdownOpen(false);
            }
        };

        if (isStatusDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isStatusDropdownOpen]);

    const checkIsSemMovimentacao = (order: Order): boolean => {
        const status = order.status;
        const isEmAprovacao = !status || status === 'pending' || status === 'awaiting_approval' || status === 'payment_account' || status === 'awaiting_ficha';
        const isRecebido = status === 'approved' && (!order.purchaseStatus || order.purchaseStatus === 'recebido');
        
        if (!isEmAprovacao && !isRecebido) return false;

        const lastDateStr = order.statusHistory && order.statusHistory.length > 0
            ? order.statusHistory[order.statusHistory.length - 1].date
            : order.createdAt;
        
        const lastDate = new Date(lastDateStr);
        const now = new Date();
        const diffTime = now.getTime() - lastDate.getTime();
        const days = diffTime / (1000 * 60 * 60 * 24);
        
        return days >= 30;
    };

    // OFICIOS
    const {
        data: infiniteOficios,
        fetchNextPage: fetchNextOficios,
        hasNextPage: hasNextOficios,
        isFetchingNextPage: isFetchingStrictOficios,
        isLoading: isOficiosLoading,
        isError: isOficiosError
    } = useInfiniteOficios(15, searchTerm);

    const oficiosData = React.useMemo(() => {
        const remote = infiniteOficios?.pages.flat() || [];
        if (!orders || orders.length === 0) return remote;
        return remote.map(order => {
            const local = orders.find(o => o.id === order.id);
            return local ? { ...order, ...local } : order;
        });
    }, [infiniteOficios, orders]);

    // COMPRAS
    const isLocalFilter = purchaseStatusFilter === 'sem_movimentacao';
    const {
        data: infinitePurchaseOrders,
        fetchNextPage: fetchNextPurchaseOrders,
        hasNextPage: hasNextPurchaseOrders,
        isFetchingNextPage: isFetchingNextPurchaseOrders,
        isLoading: isLoadingPurchaseOrders,
        isError: isPurchaseError
    } = useInfinitePurchaseOrders(
        15,
        searchTerm,
        (purchaseStatusFilter === 'pending_approval' || purchaseStatusFilter === 'rejected' || purchaseStatusFilter === 'payment_account') ? purchaseStatusFilter : undefined,
        (purchaseStatusFilter !== 'all' && purchaseStatusFilter !== 'pending_approval' && purchaseStatusFilter !== 'rejected' && purchaseStatusFilter !== 'payment_account' && !isLocalFilter) ? purchaseStatusFilter : undefined
    );

    const { data: remoteAllPurchaseOrders } = usePurchaseOrders();
    const allPurchaseOrders = React.useMemo(() => {
        const remote = remoteAllPurchaseOrders || [];
        const purchaseOrdersFromState = orders.filter(o => o.blockType === 'compras');

        const mergedMap = new Map<string, Order>();
        purchaseOrdersFromState.forEach(o => mergedMap.set(o.id, o));
        remote.forEach(order => {
            const existing = mergedMap.get(order.id);
            if (existing) {
                mergedMap.set(order.id, { ...existing, ...order });
            } else {
                mergedMap.set(order.id, order);
            }
        });

        return Array.from(mergedMap.values());
    }, [remoteAllPurchaseOrders, orders]);

    const purchaseStatusCounts = React.useMemo(() => {
        const counts: Record<string, number> = { all: 0 };
        if (!allPurchaseOrders) return counts;

        counts.all = allPurchaseOrders.length;
        allPurchaseOrders.forEach(order => {
            const status = order.status;
            const isSemMov = checkIsSemMovimentacao(order);
            let pStatus: string | null = order.purchaseStatus || (status === 'approved' ? 'recebido' : null);

            if (isSemMov) {
                pStatus = 'sem_movimentacao';
            }

            if (status === 'pending' || status === 'awaiting_approval' || status === 'payment_account' || status === 'awaiting_ficha') {
                if (pStatus === 'sem_movimentacao') {
                    counts['sem_movimentacao'] = (counts['sem_movimentacao'] || 0) + 1;
                } else {
                    counts['pending_approval'] = (counts['pending_approval'] || 0) + 1;
                }
            } else if (status === 'rejected') {
                counts['rejected'] = (counts['rejected'] || 0) + 1;
            } else if (pStatus) {
                counts[pStatus] = (counts[pStatus] || 0) + 1;
            }
        });
        return counts;
    }, [allPurchaseOrders]);

    const purchaseOrdersData = React.useMemo(() => {
        const remote = infinitePurchaseOrders?.pages.flat() || [];
        const purchaseOrdersFromState = orders.filter(o => o.blockType === 'compras');
        
        // Mapeia todas as ordens garantindo atualização imediata em tempo real
        const mergedMap = new Map<string, Order>();
        purchaseOrdersFromState.forEach(o => mergedMap.set(o.id, o));
        remote.forEach(order => {
            const existing = mergedMap.get(order.id);
            if (existing) {
                mergedMap.set(order.id, { ...existing, ...order });
            } else {
                mergedMap.set(order.id, order);
            }
        });

        const baseList = Array.from(mergedMap.values()).sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        // Apply local overrides for absolute immediate feedback
        const withOverrides = baseList.map(order => {
            const override = localOptimisticUpdates[order.id];
            if (override) {
                return { ...order, ...override };
            }
            return order;
        });

        if (purchaseStatusFilter === 'sem_movimentacao') {
            return withOverrides.filter(order => checkIsSemMovimentacao(order));
        }

        if (purchaseStatusFilter !== 'all') {
            return withOverrides.filter(order => {
                const isSemMov = checkIsSemMovimentacao(order);
                if (isSemMov) return false;

                const status = order.status;
                const pStatus = order.purchaseStatus || (status === 'approved' ? 'recebido' : null);

                if (purchaseStatusFilter === 'pending_approval') {
                    return status === 'pending' || status === 'awaiting_approval' || status === 'payment_account' || status === 'awaiting_ficha';
                }
                if (purchaseStatusFilter === 'rejected') {
                    return status === 'rejected';
                }
                if (purchaseStatusFilter === 'recebido') {
                    return pStatus === 'recebido' || status === 'approved';
                }
                return pStatus === purchaseStatusFilter;
            });
        }

        return withOverrides;
    }, [infinitePurchaseOrders, orders, localOptimisticUpdates, purchaseStatusFilter]);

    // Listener Realtime nativo para Compras em TrackingScreen
    useEffect(() => {
        const handleRealtimeUpdate = (e: any) => {
            const detail = e.detail;
            if (detail?.orderId) {
                setLocalOptimisticUpdates(prev => {
                    if (!prev[detail.orderId]) return prev;
                    const next = { ...prev };
                    delete next[detail.orderId];
                    return next;
                });
            }
            queryClient.invalidateQueries({ queryKey: purchaseOrderKeys.all });
        };

        window.addEventListener('compras-realtime-update', handleRealtimeUpdate);
        return () => {
            window.removeEventListener('compras-realtime-update', handleRealtimeUpdate);
        };
    }, [queryClient]);


    // DIARIAS
    const {
        data: infiniteServiceRequests,
        fetchNextPage: fetchNextServiceRequests,
        hasNextPage: hasNextServiceRequests,
        isFetchingNextPage: isFetchingNextServiceRequests,
        isLoading: isLoadingServiceRequests,
        isError: isServiceRequestsError
    } = useInfiniteServiceRequests(15, searchTerm);

    const serviceRequestsData = React.useMemo(() => {
        const remote = infiniteServiceRequests?.pages.flatMap(page => page) || [];
        if (!orders || orders.length === 0) return remote;
        return remote.map(order => {
            const local = orders.find(o => o.id === order.id);
            return local ? { ...order, ...local } : order;
        });
    }, [infiniteServiceRequests, orders]);

    const isInfiniteLoading = isOficiosLoading || isLoadingPurchaseOrders || isLoadingServiceRequests;

    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [previewOrder, setPreviewOrder] = useState<Order | null>(null);

    // Dynamic hooks for full preview
    const { data: fullPurchaseOrder } = usePurchaseOrder(
        (activeBlock === 'compras' && previewOrder) ? previewOrder.id : null
    );
    const { data: fullServiceRequest } = useServiceRequest(
        (activeBlock === 'diarias' && previewOrder) ? previewOrder.id : null
    );
    const { data: fullOficio } = useOficio(
        (activeBlock === 'oficio' && previewOrder) ? previewOrder.id : null
    );

    const effectivePreviewOrder = (() => {
        if (activeBlock === 'compras' && fullPurchaseOrder) return fullPurchaseOrder;
        if (activeBlock === 'diarias' && fullServiceRequest) return fullServiceRequest;
        if (activeBlock === 'oficio' && fullOficio) return fullOficio;
        return previewOrder;
    })();

    const [historyOrder, setHistoryOrder] = useState<Order | null>(null);
    const [attachmentManagerOrder, setAttachmentManagerOrder] = useState<Order | null>(null);
    const [priorityJustificationOrder, setPriorityJustificationOrder] = useState<Order | null>(null);
    const [adminApprovalOrder, setAdminApprovalOrder] = useState<Order | null>(null);
    const [adminRejectionOrder, setAdminRejectionOrder] = useState<Order | null>(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [isPolishingAI, setIsPolishingAI] = useState(false);

    const handlePolishRejectionReason = async () => {
        if (!rejectionReason || !rejectionReason.trim()) return;
        setIsPolishingAI(true);
        try {
            const polishedText = await polishMotivoWithAI(rejectionReason);
            if (polishedText) {
                setRejectionReason(polishedText);
            }
        } catch (e) {
            console.warn('Erro ao lapidar a justificativa de rejeição:', e);
        } finally {
            setIsPolishingAI(false);
        }
    };

    const [statusSelectionOrder, setStatusSelectionOrder] = useState<Order | null>(null);
    const [licitacaoPhaseOrder, setLicitacaoPhaseOrder] = useState<Order | null>(null);
    const [accountSelectionOrder, setAccountSelectionOrder] = useState<Order | null>(null);
    const [forecastDate, setForecastDate] = useState('');
    const [pendingStatus, setPendingStatus] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    const [confirmModal, setConfirmModal] = useState<{ isOpen: boolean, title: string, message: string, onConfirm: () => void, type: 'danger' | 'warning' }>({
        isOpen: false, title: '', message: '', onConfirm: () => { }, type: 'warning'
    });
    const updateOficioDescription = useUpdateOficioDescription();

    const extractOficioNumber = (text: string | undefined) => {
        if (!text) return '---';
        const match = text.match(/(?:(?:n[º°o]|\W|^)\s*)(\d+\s*\/\s*\d{4})/i);
        return match ? match[1].replace(/\s/g, '') : '---';
    };

    const genericAttachmentRef = useRef<HTMLInputElement>(null);

    const isAdmin = currentUser.role === 'admin';
    const isComprasUser = currentUser.role === 'compras' || 
                          (currentUser.permissions as string[])?.includes('sub_compras_historico') ||
                          (currentUser.permissions as string[])?.includes('parent_compras') ||
                          (currentUser.permissions as string[])?.includes('compras') ||
                          currentUser.sector?.toLowerCase().includes('compras');
    const isLicitacaoUser = currentUser.role === 'licitacao' || (currentUser.permissions as string[])?.includes('parent_licitacao_processos') || (currentUser.permissions as string[])?.includes('parent_licitacao') || (currentUser.permissions as string[])?.includes('licitacao') || currentUser.sector?.toLowerCase().includes('licitação') || currentUser.sector?.toLowerCase().includes('licitacao');
    const isCompras = activeBlock === 'compras';

    const getStatusBadge = (status: Order['status'] | string, orderObj?: any) => {
        const normStatus = String(status || '').toLowerCase().trim();
        const isApproved = normStatus === 'approved' || normStatus === 'aprovado' || (orderObj && !!orderObj.aprovado_em);
        if (isApproved) {
            return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-black uppercase tracking-wider"><CheckCircle2 className="w-3 h-3" /> Aprovado</span>;
        }
        if (normStatus === 'finalized' || normStatus === 'finalizado') {
            return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-100 text-[9px] font-black uppercase tracking-wider"><CheckCheck className="w-3 h-3" /> Finalizado</span>;
        }
        if (normStatus === 'payment_account') {
            return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100 text-[9px] font-black uppercase tracking-wider"><RotateCcw className="w-3 h-3 animate-spin-slow" /> Aprovação</span>;
        }
        if (normStatus === 'rejected' || normStatus === 'rejeitado') {
            return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-100 text-[9px] font-black uppercase tracking-wider"><XCircle className="w-3 h-3" /> Rejeitado</span>;
        }
        if (normStatus === 'awaiting_ficha') {
            return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-100 text-[9px] font-black uppercase tracking-wider"><Clock className="w-3 h-3 animate-pulse" /> Aguardando Ficha</span>;
        }
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-100 text-[9px] font-black uppercase tracking-wider"><Clock className="w-3 h-3 animate-pulse" /> Em Aprovação</span>;
    };
    const isDiarias = activeBlock === 'diarias';
    const isLicitacao = activeBlock === 'licitacao';

    const getSourceOrders = () => {
        if (activeBlock === 'oficio') return oficiosData;
        if (activeBlock === 'compras') return purchaseOrdersData;
        if (activeBlock === 'diarias') return serviceRequestsData;
        return orders;
    };

    const filteredOrders = getSourceOrders().filter(order => {
        const matchesBlock = order.blockType === activeBlock;
        if (!matchesBlock) return false;

        let hasPermission = false;
        const isPurchasingManager = isAdmin || isComprasUser;

        if (isCompras) {
            const orderSector = order.documentSnapshot?.content?.requesterSector || order.requestingSector || '';
            const userSector = currentUser.sector || '';
            const isSameSector = userSector !== '' && orderSector.trim().toLowerCase() === userSector.trim().toLowerCase();
            const isCreator = order.userId === currentUser.id || order.userName === currentUser.name;

            if (isPurchasingManager) {
                hasPermission = true;
            } else {
                hasPermission = isSameSector || isCreator;
            }
        } else if (activeBlock === 'oficio' || activeBlock === 'diarias') {
            hasPermission = true; // Oficios e Diarias sao visiveis no historico para usuarios autorizados
        } else if (isLicitacao) {
            const orderSector = order.documentSnapshot?.content?.requesterSector || order.requestingSector || '';
            const userSector = currentUser.sector || '';
            const isSameSector = userSector !== '' && orderSector.trim().toLowerCase() === userSector.trim().toLowerCase();
            hasPermission = isAdmin || isLicitacaoUser || order.userId === currentUser.id || isSameSector;
        } else {
            hasPermission = isAdmin || order.userId === currentUser.id;
        }

        if (!hasPermission && !showAllProcesses) return false;

        // LICITACAO: Filter Logic for "Processos"
        if (isLicitacao) {
            const isCreator = order.userId === currentUser.id || order.userName === currentUser.name;
            const orderSector = order.documentSnapshot?.content?.requesterSector || order.requestingSector || '';
            const userSector = currentUser.sector || '';
            const isSameSector = userSector !== '' && orderSector.trim().toLowerCase() === userSector.trim().toLowerCase();
            
            // Para a equipe de Licitação (role === 'licitacao'):
            // Processos com status "Em Aprovação" ou "Rejeitado" não devem aparecer para a equipe de licitação
            if (isLicitacaoUser && !isAdmin && !isCreator && !isSameSector) {
                const st = (order.status || '').toString().trim().toLowerCase();
                const isEmAprovacaoOrRejeitado = 
                    st === 'pending' ||
                    st === 'awaiting_approval' ||
                    st === 'payment_account' ||
                    st === 'awaiting_ficha' ||
                    st === 'em aprovação' ||
                    st === 'em aprovacao' ||
                    st === 'rascunho' ||
                    st === 'aguardando assinatura' ||
                    st === 'rejected' ||
                    st === 'rejeitado';

                if (isEmAprovacaoOrRejeitado) {
                    return false;
                }
            }
        }

        const matchesSearch = true; // Handled Server-Side

        return matchesSearch;
    }).sort((a, b) => {
        if (activeBlock === 'diarias') {
            const getDepDate = (order: Order) => {
                const content = order.documentSnapshot?.content;
                if (content?.departureDateTime) return new Date(content.departureDateTime).getTime();
                return new Date(order.createdAt).getTime();
            };

            const payA = a.paymentStatus || 'pending';
            const payB = b.paymentStatus || 'pending';

            const pA = payA === 'pending' ? 1 : payA === 'contabilidade' ? 2 : payA === 'paid' ? 3 : 4;
            const pB = payB === 'pending' ? 1 : payB === 'contabilidade' ? 2 : payB === 'paid' ? 3 : 4;

            if (pA !== pB) return pA - pB;
            return getDepDate(a) - getDepDate(b); // Data mais antiga para mais recente
        }
        return 0; // Mantém a ordem original para compras, oficios, etc.
    });

    const handleDownload = (order: Order) => {
        setDownloadingId(order.id);
        let snapshotToDownload = order.documentSnapshot;

        // O PDF da Licitação agora é gerado com os dados completos do wizard, semelhante ao Compras

        onDownloadPdf(snapshotToDownload!, order.blockType, order);
        setTimeout(() => setDownloadingId(null), 2000);
    };

    const getDepartureDate = (order: Order) => {
        const content = order.documentSnapshot?.content;
        return formatLocalDate(content?.departureDateTime);
    };

    const handleGenericAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && attachmentManagerOrder) {
            setIsUploading(true);
            try {
                const publicUrl = await uploadFile(file, 'attachments', `user_upload_${attachmentManagerOrder.id}_${Date.now()}_${file.name}`);

                if (publicUrl) {
                    const newAttachment: Attachment = {
                        id: Date.now().toString(),
                        name: file.name,
                        url: publicUrl,
                        type: file.type,
                        date: new Date().toISOString()
                    };
                    const updatedList = [...(attachmentManagerOrder.attachments || []), newAttachment];
                    onUpdateAttachments?.(attachmentManagerOrder.id, updatedList);
                    setAttachmentManagerOrder({ ...attachmentManagerOrder, attachments: updatedList });
                } else {
                    alert('Erro ao fazer upload do arquivo.');
                }
            } catch (error) {
                console.error("Upload error:", error);
                alert("Erro ao enviar arquivo.");
            } finally {
                setIsUploading(false);
            }
        }
    };

    const removeAttachment = (attachmentId: string) => {
        if (attachmentManagerOrder) {
            const updatedList = (attachmentManagerOrder.attachments || []).filter(a => a.id !== attachmentId);
            onUpdateAttachments?.(attachmentManagerOrder.id, updatedList);
            setAttachmentManagerOrder({ ...attachmentManagerOrder, attachments: updatedList });
        }
    };

    const handleLoadMore = () => {
        if (activeBlock === 'oficio' && hasNextOficios) {
            fetchNextOficios();
        } else if (activeBlock === 'diarias' && hasNextServiceRequests) {
            fetchNextServiceRequests();
        }
    };

    const purchaseStatusMap = {
        recebido: { label: 'Pedido Recebido', icon: PackageCheck, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
        coletando_orcamento: { label: 'Orçamento', icon: FileSearch, color: 'text-amber-600 bg-amber-50 border-amber-100' },
        aprovacao_orcamento: { label: 'Aprovação do Orçamento', icon: Scale, color: 'text-purple-600 bg-purple-50 border-purple-100' },
        coletando_dotacao: { label: 'Contabilidade', icon: Landmark, color: 'text-teal-600 bg-teal-50 border-teal-100' },
        realizado: { label: 'Pedido Realizado', icon: ShoppingCart, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
        concluido: { label: 'Concluído', icon: CheckCircle, color: 'text-slate-600 bg-slate-50 border-slate-100' },
        cancelado: { label: 'Cancelado', icon: XCircle, color: 'text-rose-600 bg-rose-50 border-rose-100' },
        sem_movimentacao: { label: 'Sem Movimentação', icon: AlertTriangle, color: 'text-rose-700 bg-rose-50 border-rose-200 shadow-[0_0_8px_rgba(244,63,94,0.15)] animate-pulse' },
    };

    const licitacaoFasesMap = {
        'pendente': { label: 'Pendente', desc: 'Processos em triagem ou aguardando análise inicial.' },
        'objeto_cotacao': { label: 'Objeto e Cotação', desc: 'Elaboração de TR, ETP, Pesquisa de Preços e Cotação.' },
        'edital': { label: 'Edital', desc: 'Autuação oficial e publicação do edital.' },
        'sessao': { label: 'Sessão', desc: 'Propostas, Lances, Julgamento, Habilitação, Recursos e Homologação.' },
        'contrato_ata': { label: 'Contrato / ATA', desc: 'Processo concluído, contrato assinado ou ata registrada.' }
    };

    const getNormalizedLicitacaoPhaseKey = (fase?: string): keyof typeof licitacaoFasesMap => {
        if (!fase) return 'pendente';
        const raw = fase.toLowerCase().trim();
        if (raw === 'pendente' || raw === 'sem_fase' || raw === 'inicial' || raw === 'triagem') return 'pendente';
        if (raw === 'preparatoria' || raw === 'objeto_cotacao' || raw === 'cotacao' || raw === 'pesquisa_precos') return 'objeto_cotacao';
        if (raw === 'autuacao_divulgacao' || raw === 'autuacao' || raw === 'divulgacao' || raw === 'edital') return 'edital';
        if (
            raw === 'propostas' || raw === 'julgamento_habilitacao' || raw === 'julgamento' ||
            raw === 'habilitacao' || raw === 'recursos' || raw === 'homologacao_adjudicacao' ||
            raw === 'homologacao' || raw === 'adjudicacao' || raw === 'sessao' || raw === 'lances'
        ) return 'sessao';
        if (raw === 'contrato_ata' || raw === 'finalizado' || raw === 'concluido' || raw === 'contrato' || raw === 'ata') return 'contrato_ata';
        return 'pendente';
    };

    const PurchaseStatusSelector = ({ order }: { order: Order }) => {
        const isApproved = order.status === 'approved';
        const isEmAprovacao = !order.status || order.status === 'pending' || order.status === 'awaiting_approval' || order.status === 'payment_account' || order.status === 'awaiting_ficha';
        const isFinalized = order.status === 'rejected' || order.purchaseStatus === 'concluido' || order.purchaseStatus === 'cancelado';

        let currentStatus: string = order.purchaseStatus || 'recebido';

        const isSemMov = checkIsSemMovimentacao(order);
        if (isSemMov) {
            currentStatus = 'sem_movimentacao';
        }

        const isContabilidadeUser = currentUser?.role === 'contabilidade' || (currentUser as any)?.testRole === 'contabilidade' || isAdmin;
        const isContabRejected = (order.contabilidadeApproval?.status === 'rejected' || (order.documentSnapshot?.content?.contabilidadeApproval as any)?.status === 'rejected') && currentStatus === 'coletando_dotacao';

        const config = purchaseStatusMap[currentStatus as keyof typeof purchaseStatusMap] || purchaseStatusMap.recebido;

        const isLockedForUser = currentStatus === 'aprovacao_orcamento' && !isAdmin && !isComprasUser;
        const canClick = isAdmin || isContabilidadeUser || (isComprasUser && !isLockedForUser && isApproved);

        const handleClick = (e: React.MouseEvent) => {
            e.stopPropagation();

            if (isSemMov) {
                if (isAdmin || isComprasUser) {
                    setResetFlowOrder(order);
                }
                return;
            }

            if (!canClick) return;

            if (isAdmin && isEmAprovacao) {
                setAdminApprovalOrder(order);
            } else if ((isComprasUser || isContabilidadeUser || isAdmin) && isApproved) {
                setStatusSelectionOrder(order);
            }
        };

        if (isApproved || isSemMov) {
            const displayConfig = isContabRejected ? {
                label: 'Contabilidade (Recusado)',
                icon: XCircle,
                color: 'text-rose-700 bg-rose-50 border-rose-200 shadow-sm animate-pulse'
            } : config;
            const isClickable = (isSemMov && (isAdmin || isComprasUser)) || canClick;

            return (
                <button
                    onClick={handleClick}
                    disabled={isLockedForUser || (isSemMov ? (!isAdmin && !isComprasUser) : (!isApproved && !isAdmin && !isContabilidadeUser))}
                    className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-full border transition-all duration-300 group
                        ${isClickable ? 'cursor-pointer hover:shadow-md active:scale-95' : 'cursor-default'}
                        ${isLockedForUser ? 'bg-purple-50 text-purple-700 border-purple-200 opacity-80' : `${displayConfig.color}`}
                    `}
                >
                    <div className="flex items-center gap-1.5 min-w-0">
                        <displayConfig.icon className={`w-3.5 h-3.5 shrink-0 ${isSemMov ? 'animate-pulse' : isLockedForUser ? 'animate-pulse' : ''}`} />
                        <span className="text-[9px] font-black uppercase tracking-wider whitespace-nowrap overflow-hidden text-ellipsis">{displayConfig.label}</span>
                    </div>
                    {isLockedForUser ? (
                        <Lock className="w-2.5 h-2.5 text-purple-400 shrink-0" />
                    ) : isClickable ? (
                        <ChevronRight className="w-3 h-3 opacity-40 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    ) : null}
                </button>
            );
        }

        return (
            <button
                onClick={handleClick}
                className={`transition-all ${(isAdmin && order.status !== 'rejected') ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default'}`}
            >
                {getStatusBadge(order.status, order)}
            </button>
        );
    };

    const handleSelectAccount = (account: PurchaseAccount, advanceStatus: boolean = false) => {
        if (!accountSelectionOrder) return;
        
        const id = accountSelectionOrder.id;

        // 1. Optimistic status update for IMMEDIATE feedback in the list
        setLocalOptimisticUpdates(prev => ({
            ...prev,
            [id]: {
                status: advanceStatus ? 'approved' : accountSelectionOrder.status,
                documentSnapshot: {
                    ...accountSelectionOrder.documentSnapshot!,
                    content: {
                        ...accountSelectionOrder.documentSnapshot!.content,
                        selectedAccount: account.description
                    }
                }
            }
        }));

        // 2. Show Success State in Modal
        setSuccessOrderId(id);

        // 3. Perform mutation in background
        updateAccountMutation.mutate({
            id,
            description: account.description,
            userName: currentUser.name,
            advanceStatus,
            isAdmin
        });

        // 4. Delay closing to show "Pronto!"
        setTimeout(() => {
            setAccountSelectionOrder(null);
            setSuccessOrderId(null);
        }, 1200);
    };

    const priorityStyles = {
        'Normal': { icon: Info, color: 'text-slate-500 bg-slate-50 border-slate-200' },
        'Média': { icon: Zap, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
        'Alta': { icon: AlertTriangle, color: 'text-amber-600 bg-amber-50 border-amber-200' },
        'Urgência': { icon: ShieldAlert, color: 'text-rose-600 bg-rose-50 border-rose-200' },
    };

    const isCompactHeader = isDiarias || isCompras || isLicitacao || activeBlock === 'oficio';

    return (
        <>
            <div className="min-h-screen w-full bg-slate-100/50 backdrop-blur-sm font-sans flex items-center justify-center p-1 sm:p-2 overflow-hidden animate-fade-in">
                <div className="w-full max-w-[99%] mx-auto bg-white rounded-2xl sm:rounded-3xl shadow-[0_15px_50px_-15px_rgba(0,0,0,0.12)] border border-slate-200 overflow-hidden animate-slide-up flex flex-col h-full max-h-full">

                    <div className={`${isCompactHeader ? 'py-2.5 px-4 sm:px-6' : 'p-6'} border-b border-slate-100 shrink-0 bg-white transition-all`}>
                        <div className={`flex flex-col desktop:flex-row desktop:items-center justify-between ${isCompactHeader ? 'gap-3' : 'gap-5'}`}>
                            <div className={`${isCompactHeader ? 'flex items-center gap-4 flex-1 min-w-0' : ''}`}>
                                <div className={isCompactHeader ? "contents" : "block"}>
                                    <button
                                        onClick={() => {
                                            if ((activeBlock as any) === 'oficio' && onBack) {
                                                onBack();
                                            } else {
                                                onBack();
                                            }
                                        }}
                                        className={`flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-colors font-bold uppercase tracking-widest group ${isCompactHeader ? 'text-[10px] p-2 hover:bg-slate-50 rounded-lg -ml-2' : 'text-xs mb-2'}`}
                                        title="Voltar"
                                    >
                                        <ArrowLeft className={`transition-transform ${isCompactHeader ? 'w-3 h-3' : 'w-4 h-4 group-hover:-translate-x-1'}`} />
                                        {!isCompactHeader && ((activeBlock as any) === 'oficio' ? 'Voltar para Oficios' : 'Voltar ao Menu')}
                                    </button>

                                    <h2 className={`${isCompactHeader ? 'text-lg sm:text-xl' : 'text-2xl sm:text-3xl'} font-extrabold text-slate-900 tracking-tight flex items-center gap-3 shrink-0`}>
                                        <div className={`${isCompactHeader ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl'} bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30`}>
                                            <FileText className={`${isCompactHeader ? 'w-4 h-4' : 'w-6 h-6'} text-white`} />
                                        </div>
                                        <span className="truncate uppercase">
                                            {isLicitacao ? 'Meus Processos Licitatórios' : (activeBlock as any) === 'oficio' ? 'Histórico de Ofícios' : `Histórico: ${activeBlock?.toUpperCase()}`}
                                        </span>
                                    </h2>
                                </div>

                                {!isCompactHeader && (
                                    <p className="text-slate-500 text-sm mt-1 font-medium">
                                        {isAdmin ? 'Gerenciamento global de registros.' : isCompras ? 'Pedidos de compra autorizados para seu setor.' : 'Seus documentos gerados neste módulo.'}
                                    </p>
                                )}
                            </div>

                            <div className={`${isCompactHeader ? 'flex-1 max-w-lg flex items-center gap-2' : 'mt-4 flex items-center gap-3 w-full'}`}>
                                <div className="relative flex-1 group">
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder={isCompactHeader ? "Buscar por Setor, Objeto, Protocolo..." : "Buscar por Setor, Solicitante, Protocolo..."}
                                        className={`w-full bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all ${isCompactHeader ? 'pl-9 pr-3 py-1.5 text-xs' : 'pl-11 pr-4 py-3.5 text-sm'}`}
                                    />
                                    <Search className={`absolute top-1/2 -translate-y-1/2 text-slate-400 ${isCompactHeader ? 'left-3 w-3.5 h-3.5' : 'left-4 w-5 h-5'}`} />
                                </div>
                                {isCompras && (
                                    <div className="relative" ref={statusDropdownRef}>
                                        <button
                                            onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
                                            className="flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-slate-600 hover:text-indigo-600 hover:border-indigo-200 transition-all font-bold text-[10px] uppercase tracking-widest whitespace-nowrap active:scale-95 shadow-sm"
                                        >
                                            <Filter className="w-3.5 h-3.5 text-indigo-500" />
                                            {purchaseStatusFilter === 'all' ? 'Status' :
                                                [
                                                    { id: 'all', label: 'Todos' },
                                                    { id: 'pending_approval', label: 'Em Aprovação' },
                                                    { id: 'recebido', label: 'Pedido Recebido' },
                                                    { id: 'coletando_orcamento', label: 'Orçamento' },
                                                    { id: 'aprovacao_orcamento', label: 'Aprovação do Orçamento' },
                                                    { id: 'coletando_dotacao', label: 'Contabilidade' },
                                                    { id: 'realizado', label: 'Pedido Realizado' },
                                                    { id: 'concluido', label: 'Concluído' },
                                                    { id: 'sem_movimentacao', label: 'Sem Movimentação' },
                                                    { id: 'rejected', label: 'Rejeitado' },
                                                    { id: 'cancelado', label: 'Cancelado' },
                                                ].find(s => s.id === purchaseStatusFilter)?.label}
                                            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${isStatusDropdownOpen ? 'rotate-180' : ''}`} />
                                        </button>

                                        <AnimatePresence>
                                            {isStatusDropdownOpen && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                                    className="absolute right-0 mt-3 w-72 bg-white rounded-3xl shadow-[0_30px_90px_-20px_rgba(0,0,0,0.2)] border border-slate-100 py-3 z-[100] flex flex-col overflow-hidden"
                                                >
                                                    <div className="px-6 py-3 mb-1 border-b border-slate-50 flex items-center justify-between">
                                                        <span className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">Filtrar por Status</span>
                                                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></div>
                                                    </div>
                                                    <div className="max-h-[60vh] overflow-y-auto custom-scrollbar px-2 space-y-0.5">
                                                        {[
                                                            { id: 'all', label: 'Todos os Pedidos' },
                                                            { id: 'pending_approval', label: 'Em Aprovação' },
                                                            { id: 'recebido', label: 'Pedido Recebido' },
                                                            { id: 'coletando_orcamento', label: 'Orçamento' },
                                                            { id: 'aprovacao_orcamento', label: 'Aprovação do Orçamento' },
                                                            { id: 'coletando_dotacao', label: 'Contabilidade' },
                                                            { id: 'realizado', label: 'Pedido Realizado' },
                                                            { id: 'concluido', label: 'Concluído' },
                                                            { id: 'sem_movimentacao', label: 'Sem Movimentação' },
                                                            { id: 'rejected', label: 'Rejeitado' },
                                                            { id: 'cancelado', label: 'Cancelado' },
                                                        ].map(option => {
                                                            const count = purchaseStatusCounts[option.id] || 0;
                                                            const isActive = purchaseStatusFilter === option.id;
                                                            return (
                                                                <button
                                                                    key={option.id}
                                                                    onClick={() => {
                                                                        setPurchaseStatusFilter(option.id);
                                                                        setIsStatusDropdownOpen(false);
                                                                    }}
                                                                    className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all duration-300 group ${isActive ? 'bg-indigo-600 shadow-lg shadow-indigo-600/20' : 'hover:bg-slate-50'}`}
                                                                >
                                                                    <span className={`text-[11px] font-black uppercase tracking-widest whitespace-nowrap transition-colors ${isActive ? 'text-white' : 'text-slate-600 group-hover:text-indigo-600'}`}>
                                                                        {option.label}
                                                                    </span>
                                                                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black font-mono border-2 transition-all ${isActive ? 'bg-white/20 border-white/20 text-white' : 'bg-slate-50 border-slate-100 text-slate-400 group-hover:border-indigo-100 group-hover:text-indigo-500'}`}>
                                                                        {count.toString().padStart(2, '0')}
                                                                    </span>
                                                                </button>
                                                            );
                                                        })}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                )}
                                {isDiarias && (
                                    <button
                                        onClick={() => setShowReportModal(true)}
                                        className="p-2 bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-2xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm flex items-center gap-2 font-bold text-[10px] uppercase tracking-widest active:scale-95"
                                        title="Exportar Relatório"
                                    >
                                        <FileDown className="w-3.5 h-3.5" />
                                        <span className="hidden desktop:inline">Relatório</span>
                                    </button>
                                )}
                                {isAdmin && filteredOrders.length > 0 && !isCompras && (
                                    <button
                                        onClick={() => setConfirmModal({
                                            isOpen: true,
                                            title: "Limpar Histórico",
                                            message: "Deseja realmente apagar TODOS os registros deste bloco? Esta ação removerá os dados permanentemente.",
                                            type: 'danger',
                                            onConfirm: () => {
                                                onClearAll();
                                                setConfirmModal({ ...confirmModal, isOpen: false });
                                            }
                                        })}
                                        className={`${(isDiarias || isCompras || activeBlock === 'oficio') ? 'p-2' : 'p-3.5'} bg-red-50 text-red-500 border border-red-100 rounded-2xl hover:bg-red-500 hover:text-white transition-all shadow-sm flex items-center gap-2 font-bold text-xs uppercase`}
                                        title="Limpar Histórico"
                                    >
                                        <Trash2 className={(isDiarias || isCompras || activeBlock === 'oficio') ? 'w-3.5 h-3.5' : 'w-5 h-5'} />
                                        {!(isDiarias || isCompras || activeBlock === 'oficio') && <span className="hidden desktop:inline">Limpar Bloco</span>}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 overflow-auto custom-scrollbar">
                        {isInfiniteLoading ? (
                            <div className="h-full flex flex-col items-center justify-center space-y-4">
                                <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
                                <p className="text-slate-400 font-medium text-sm animate-pulse">Carregando histórico...</p>
                            </div>
                        ) : filteredOrders.length > 0 ? (
                            <div className="min-w-full">
                                    <div className="border-b border-slate-100 bg-slate-50 hidden desktop:grid desktop:grid-cols-12 gap-3 px-4 sm:px-6 py-2 sticky top-0 z-10">
                                        {isLicitacao ? (
                                            <>
                                                <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                    <HashIcon className="w-3 h-3" /> Protocolo
                                                </div>
                                                <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                    <Edit2 className="w-3 h-3" /> Objeto / Descrição
                                                </div>
                                                <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                    <Network className="w-3 h-3" /> Solicitante / Setor
                                                </div>
                                                <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                    <Info className="w-3 h-3" /> Fase
                                                </div>
                                                <div className="md:col-span-1 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                    <RotateCcw className="w-3 h-3" /> Status
                                                </div>
                                                <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2 whitespace-nowrap">
                                                    <Clock className="w-3 h-3" /> Prazo
                                                </div>
                                                <div className="md:col-span-1 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center whitespace-nowrap">
                                                    Ações
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                {isCompras && (
                                            <div className="desktop:col-span-1 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2 whitespace-nowrap">
                                                <Calendar className="w-3 h-3" /> Pedido
                                            </div>
                                        )}
                                        {isCompras && (
                                            <div className="md:col-span-1 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2 whitespace-nowrap">
                                                Prioridade
                                            </div>
                                        )}
                                        {activeBlock !== 'oficio' && (
                                            <div className={`${isCompras ? 'md:col-span-1' : 'md:col-span-2'} text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center ${isCompras ? 'justify-center' : 'gap-2'} whitespace-nowrap`}>
                                                <HashIcon className="w-3 h-3" /> {isCompras ? 'ID' : 'Protocolo'}
                                            </div>
                                        )}
                                        {activeBlock === 'oficio' && (
                                            <>
                                                <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                    <FileText className="w-3 h-3" /> Número do Ofício
                                                </div>
                                                <div className="md:col-span-3 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                    <Edit2 className="w-3 h-3" /> Descrição
                                                </div>
                                            </>
                                        )}
                                        <div className={`${isDiarias ? 'md:col-span-4' : isCompras ? 'md:col-span-3 text-center' : activeBlock === 'oficio' ? 'md:col-span-3' : 'md:col-span-6'} text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center ${isCompras ? 'justify-center' : 'gap-2'} whitespace-nowrap`}>
                                            {isDiarias ? <><FileText className="w-3 h-3" /> Solicitante + Destino</> : isCompras ? <><Network className="w-3 h-3" /> Setor / Solicitante</> : <><FileText className="w-3 h-3" /> Solicitante</>}
                                        </div>
                                        {isDiarias && (
                                            <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                <CalendarCheck className="w-3 h-3" /> Saída
                                            </div>
                                        )}
                                        {isCompras && (
                                            <>
                                                <div className="md:col-span-1 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2 whitespace-nowrap">
                                                    <Clock className="w-3 h-3" /> Previsão
                                                </div>
                                                <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center gap-2 whitespace-nowrap">
                                                    <RotateCcw className="w-3 h-3" /> Status
                                                </div>
                                            </>
                                        )}
                                        {!isCompras && (
                                            <div className="md:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                {isDiarias ? <><RotateCcw className="w-3 h-3" /> Pagamento</> : <><Calendar className="w-3 h-3" /> Criação</>}
                                            </div>
                                        )}
                                                <div className={`${isCompras ? 'md:col-span-3' : 'md:col-span-2'} text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center justify-center whitespace-nowrap`}>Ações</div>
                                            </>
                                        )}
                                     </div>

                                <div className="divide-y divide-slate-100">
                                    {filteredOrders.map((order) => {
                                        const content = order.documentSnapshot?.content;
                                        const isPaid = order.paymentStatus === 'paid';
                                        const purchaseStatus = order.purchaseStatus || (order.status === 'approved' ? 'recebido' : undefined);
                                        // Standard pStatus for Compras
                                        let pStatus = purchaseStatus ? purchaseStatusMap[purchaseStatus as keyof typeof purchaseStatusMap] : null;

                                        const isOverdue = order.completionForecast && new Date(order.completionForecast) < new Date();
                                        const priority = content?.priority || 'Normal';
                                        const pStyle = priorityStyles[priority as keyof typeof priorityStyles] || priorityStyles['Normal'];


                                        return (
                                            <div
                                                key={order.id}
                                                className="grid grid-cols-1 desktop:grid-cols-12 gap-3 px-4 sm:px-6 py-1.5 desktop:py-2 hover:bg-slate-50/80 transition-colors items-center"
                                            >
                                                {isLicitacao ? (
                                                    <>
                                                        <div className="md:col-span-2 flex flex-col justify-center gap-0.5">
                                                            {(() => {
                                                                const limitDate = new Date(2026, 6, 13, 23, 59, 59);
                                                                const isClickableProtocol = (isAdmin || isLicitacaoUser) && new Date() <= limitDate;
                                                                return (
                                                                    <span 
                                                                        onClick={() => {
                                                                            if (isClickableProtocol) {
                                                                                setProtocolEditOrder(order);
                                                                                setNewProtocolValue(order.protocol || '');
                                                                                setAuxPhaseForProtocol(null);
                                                                            }
                                                                        }}
                                                                        className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded border w-fit transition-all ${isClickableProtocol ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border-indigo-200 cursor-pointer active:scale-95' : 'text-indigo-600 bg-indigo-50/50 border-indigo-100/50'}`}
                                                                        title={isClickableProtocol ? "Clique para editar o protocolo (Disponível até 13/07/2026)" : undefined}
                                                                    >
                                                                        {order.protocol || '---'}
                                                                    </span>
                                                                );
                                                            })()}
                                                            <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                                                <Calendar className="w-2.5 h-2.5" />
                                                                {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                                                            </span>
                                                        </div>
                                                        {(() => {
                                                            const isLicitacaoOrAdmin = isLicitacaoUser || isAdmin;
                                                            const currentResumido = objetoResumidoMap[order.id] !== undefined
                                                                ? objetoResumidoMap[order.id]
                                                                : ((localOptimisticUpdates[order.id]?.documentSnapshot?.content as any)?.objeto_resumido !== undefined
                                                                    ? (localOptimisticUpdates[order.id]?.documentSnapshot?.content as any)?.objeto_resumido
                                                                    : ((content as any)?.objeto_resumido || (order as any).objeto_resumido || ''));

                                                            if (editingObjetoResumidoId === order.id) {
                                                                return (
                                                                    <div className="md:col-span-2 pr-2 flex items-center gap-1">
                                                                        <input
                                                                            type="text"
                                                                            autoFocus
                                                                            placeholder="Digite o título resumido..."
                                                                            value={editingObjetoResumidoValue}
                                                                            onChange={(e) => setEditingObjetoResumidoValue(e.target.value)}
                                                                            onKeyDown={(e) => {
                                                                                if (e.key === 'Enter') handleSaveObjetoResumido(order.id, editingObjetoResumidoValue);
                                                                                if (e.key === 'Escape') setEditingObjetoResumidoId(null);
                                                                            }}
                                                                            className="w-full text-xs font-bold text-slate-800 bg-white border border-indigo-300 rounded px-2 py-1 outline-none focus:ring-2 focus:ring-indigo-500"
                                                                        />
                                                                        <button
                                                                            onClick={() => handleSaveObjetoResumido(order.id, editingObjetoResumidoValue)}
                                                                            disabled={isSavingObjetoResumido}
                                                                            className="p-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer shrink-0"
                                                                            title="Salvar"
                                                                        >
                                                                            {isSavingObjetoResumido ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                                                        </button>
                                                                        <button
                                                                            onClick={() => setEditingObjetoResumidoId(null)}
                                                                            className="p-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-600 transition-colors cursor-pointer shrink-0"
                                                                            title="Cancelar"
                                                                        >
                                                                            <X className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    </div>
                                                                );
                                                            }

                                                            const realObjetoText = order.title || (content as any)?.objeto || content?.description;

                                                            return (
                                                                <div 
                                                                    className={`md:col-span-2 pr-4 flex items-center gap-1.5 ${isLicitacaoOrAdmin ? 'cursor-pointer group/resumido' : ''}`}
                                                                    onClick={() => {
                                                                        if (isLicitacaoOrAdmin) {
                                                                            setEditingObjetoResumidoId(order.id);
                                                                            setEditingObjetoResumidoValue(currentResumido || '');
                                                                        }
                                                                    }}
                                                                    onMouseEnter={(e) => {
                                                                        if (realObjetoText) {
                                                                            const rect = e.currentTarget.getBoundingClientRect();
                                                                            setHoveredTooltip({
                                                                                text: realObjetoText,
                                                                                type: 'licitacao',
                                                                                x: rect.left + rect.width / 2,
                                                                                y: rect.top - 12
                                                                            });
                                                                        }
                                                                    }}
                                                                    onMouseLeave={() => {
                                                                        setHoveredTooltip(null);
                                                                    }}
                                                                >
                                                                    {currentResumido ? (
                                                                        <span className="text-xs font-black text-slate-800 uppercase line-clamp-1 flex-1">
                                                                            {currentResumido}
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-[11px] font-medium italic text-slate-400 flex items-center gap-1 flex-1">
                                                                            {isLicitacaoOrAdmin ? (
                                                                                <>
                                                                                    <Edit2 className="w-3 h-3 text-indigo-400 group-hover/resumido:scale-110 transition-transform shrink-0" />
                                                                                    <span className="group-hover/resumido:text-indigo-600 transition-colors truncate">Em branco (Clique para preencher)</span>
                                                                                </>
                                                                            ) : (
                                                                                '---'
                                                                            )}
                                                                        </span>
                                                                    )}
                                                                    {isLicitacaoOrAdmin && currentResumido && (
                                                                        <Edit2 className="w-3 h-3 text-slate-300 group-hover/resumido:text-indigo-600 opacity-0 group-hover/resumido:opacity-100 transition-all shrink-0" />
                                                                    )}
                                                                </div>
                                                            );
                                                        })()}
                                                        <div className="md:col-span-2 flex flex-col justify-center pr-4">
                                                            <span className="text-xs font-bold text-slate-700 truncate">{content?.requesterName || order.userName || 'Sem Solicitante'}</span>
                                                            <span className="text-[9px] font-medium text-slate-400 uppercase tracking-wider truncate flex items-center gap-1">
                                                                <Network className="w-2.5 h-2.5" /> {content?.requesterSector || order.requestingSector || 'Sem Setor'}
                                                            </span>
                                                        </div>
                                                        <div className="md:col-span-2 flex flex-col justify-center gap-1 relative group cursor-pointer" onClick={() => (isLicitacaoUser || isAdmin) && setLicitacaoPhaseOrder(order)}>
                                                            {(() => {
                                                                const rawFase = ((content as any)?.fase) || (order as any)?.fase;
                                                                const normalizedKey = getNormalizedLicitacaoPhaseKey(rawFase);
                                                                const cfg = licitacaoFasesMap[normalizedKey] || licitacaoFasesMap['pendente'];
                                                                let isRed = false;
                                                                let titleText = cfg.desc;
                                                                let labelText = cfg.label;

                                                                if (normalizedKey === 'contrato_ata') {
                                                                    const checkin = (content as any)?.checkin_finalizado || {};
                                                                    const isAssinado = !!checkin.assinados;
                                                                    const isPublicado = !!checkin.publicado;
                                                                    const isPasta = !!checkin.pasta;
                                                                    const isAllChecked = isAssinado && isPublicado && isPasta;
                                                                    
                                                                    if (!isAllChecked) {
                                                                        isRed = true;
                                                                        const missing = [];
                                                                        if (!isAssinado) missing.push("Documentos Assinados");
                                                                        if (!isPublicado) missing.push("Documento Publicado");
                                                                        if (!isPasta) missing.push("Pasta Concluída");
                                                                        titleText = `Pendências:\n- ${missing.join('\n- ')}`;
                                                                    } else {
                                                                        labelText = 'Contrato / ATA';
                                                                        titleText = 'Processo concluído, contrato assinado ou ata registrada.';
                                                                    }
                                                                }
                                                                
                                                                let colorClass = 'bg-slate-100 text-slate-700 border border-slate-200';
                                                                if (normalizedKey === 'objeto_cotacao') colorClass = 'bg-indigo-50 text-indigo-700 border border-indigo-200';
                                                                if (normalizedKey === 'edital') colorClass = 'bg-blue-50 text-blue-700 border border-blue-200';
                                                                if (normalizedKey === 'sessao') colorClass = 'bg-amber-50 text-amber-700 border border-amber-200';
                                                                if (normalizedKey === 'contrato_ata') colorClass = 'bg-emerald-50 text-emerald-700 border border-emerald-200';

                                                                if (isRed) colorClass = 'bg-rose-50 text-rose-700 border border-rose-100';

                                                                return (
                                                                    <span className={`inline-flex items-center w-fit gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${colorClass}`} title={titleText}>
                                                                        <Info className="w-2.5 h-2.5" /> 
                                                                        {labelText}
                                                                    </span>
                                                                );
                                                            })()}
                                                        </div>
                                                        <div className={`md:col-span-1 flex items-center justify-start ${(isAdmin || isLicitacaoUser) ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`} onClick={() => (isAdmin || isLicitacaoUser) && setStatusSelectionOrder(order)} title={(isAdmin || isLicitacaoUser) ? 'Clique para alterar o status do processo' : undefined}>
                                                            {getStatusBadge(order.status, order)}
                                                        </div>
                                                        {(() => {
                                                            const checkin = (content as any)?.checkin_finalizado || {};
                                                            const rawFase = ((content as any)?.fase) || (order as any)?.fase;
                                                            const isFaseFinalizado = getNormalizedLicitacaoPhaseKey(rawFase) === 'contrato_ata';
                                                            const isAllChecked = isFaseFinalizado && !!checkin.assinados && !!checkin.publicado && !!checkin.pasta;
                                                            
                                                            const normStatus = String(order.status || '').toLowerCase().trim();
                                                            const isCompleted = normStatus === 'completed' || normStatus === 'concluído' || normStatus === 'concluido' || normStatus === 'finalized' || normStatus === 'finalizado';
                                                            const isRejected = normStatus === 'rejected' || normStatus === 'rejeitado';

                                                            // 1. Processo Concluído / Finalizado
                                                            if (isAllChecked || isCompleted) {
                                                                return (
                                                                    <div className="md:col-span-2 flex items-center justify-center">
                                                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                                                                            <CheckCircle2 className="w-3 h-3 text-slate-500" />
                                                                            Concluído
                                                                        </span>
                                                                    </div>
                                                                );
                                                            }

                                                            // 2. Processo Rejeitado
                                                            if (isRejected) {
                                                                return (
                                                                    <div className="md:col-span-2 flex items-center justify-center">
                                                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-rose-50 text-rose-500 border border-rose-200">
                                                                            ---
                                                                        </span>
                                                                    </div>
                                                                );
                                                            }

                                                            // 3. Processo Aprovado: Inicia contagem regressiva de 60 dias a partir da aprovação
                                                            const approvalDateRaw = (content as any)?.aprovado_em || (order as any)?.aprovado_em || (order as any)?.approvedAt || (content as any)?.approvedAt;
                                                            const isApproved = normStatus === 'approved' || normStatus === 'aprovado' || !!approvalDateRaw;

                                                            if (!isApproved) {
                                                                return (
                                                                    <div className="md:col-span-2 flex items-center justify-center">
                                                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-slate-100 text-slate-400 border border-slate-200">
                                                                            <Clock className="w-3 h-3 text-slate-400" />
                                                                            Aguardando Aprovação
                                                                        </span>
                                                                    </div>
                                                                );
                                                            }

                                                            const stripTime = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
                                                            const approvalDate = approvalDateRaw ? new Date(approvalDateRaw) : new Date(order.createdAt);
                                                            const startDate = stripTime(isNaN(approvalDate.getTime()) ? new Date(order.createdAt) : approvalDate);
                                                            const endDate = stripTime(new Date());
                                                            const diffTime = endDate.getTime() - startDate.getTime();
                                                            const daysElapsed = Math.max(0, Math.floor(diffTime / (1000 * 3600 * 24)));
                                                            const daysLeft = 60 - daysElapsed;
                                                            
                                                            const isLate = daysLeft < 0;

                                                            if (!isLate) {
                                                                const isWarning = daysLeft <= 15;
                                                                return (
                                                                    <div className="md:col-span-2 flex items-center justify-center">
                                                                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shadow-xs ${isWarning ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                                                                            <Clock className={`w-3 h-3 ${isWarning ? 'text-amber-600' : 'text-emerald-600'}`} />
                                                                            <span className="font-mono text-xs font-bold">{daysLeft}</span>
                                                                            <span className="text-[8px]">dias restantes</span>
                                                                        </span>
                                                                    </div>
                                                                );
                                                            }

                                                            return (
                                                                <div className="md:col-span-2 flex items-center justify-center">
                                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 shadow-xs" title={`${daysElapsed} dias corridos desde a aprovação`}>
                                                                        <AlertTriangle className="w-3 h-3 text-rose-600" />
                                                                        <span className="font-mono text-xs font-bold">{daysElapsed}d</span>
                                                                        <span className="text-[8px]">vencido</span>
                                                                    </span>
                                                                </div>
                                                            );
                                                        })()}
                                                        <div className="md:col-span-1 flex items-center justify-center gap-0.5">
                                                            <button
                                                                onClick={() => onViewOrder?.(order)}
                                                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all shadow-xs group"
                                                                title="Visualizar Processo"
                                                            >
                                                                <Eye className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDownload(order)}
                                                                disabled={downloadingId === order.id}
                                                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all shadow-xs group"
                                                                title="Download PDF do Pedido"
                                                            >
                                                                {downloadingId === order.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4 group-hover:scale-110 transition-transform" />}
                                                            </button>
                                                            {(order.documentSnapshot?.content as any)?.finalDocumentUrl && (
                                                                <a
                                                                    href={(order.documentSnapshot?.content as any)?.finalDocumentUrl}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all shadow-xs group"
                                                                    title="Baixar Documento Final"
                                                                >
                                                                    <Download className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                                                </a>
                                                            )}
                                                            <button
                                                                onClick={() => setConfirmModal({
                                                                    isOpen: true,
                                                                    title: "Excluir Registro",
                                                                    message: `Deseja realmente remover o processo "${order.protocol}" do histórico?`,
                                                                    type: 'danger',
                                                                    onConfirm: () => {
                                                                        onDeleteOrder(order.id);
                                                                        setConfirmModal({ ...confirmModal, isOpen: false });
                                                                    }
                                                                })}
                                                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shadow-xs group" title="Excluir"
                                                            >
                                                                <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                                            </button>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        {isCompras && (
                                                    <div className="md:col-span-1 flex justify-center">
                                                        <div className="w-11 h-11 bg-white rounded-xl border border-slate-200 flex flex-col items-center justify-center shadow-sm shrink-0">
                                                            <span className="text-[7px] font-black text-slate-400 uppercase">
                                                                {new Date(order.createdAt).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace(/ de /g, '/').replace('.', '')}
                                                            </span>
                                                            <span className="text-base font-black text-emerald-600 leading-none">{new Date(order.createdAt).getDate()}</span>
                                                        </div>
                                                    </div>
                                                )}

                                                {isCompras && (
                                                    <div className="md:col-span-1 flex justify-center">
                                                        {(priority === 'Alta' || priority === 'Urgência') ? (
                                                            <button
                                                                onClick={() => setPriorityJustificationOrder(order)}
                                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[8px] font-black uppercase tracking-tight transition-all hover:scale-105 active:scale-95 cursor-pointer hover:shadow-sm ${pStyle.color}`}
                                                                title="Clique para ver a justificativa"
                                                            >
                                                                <pStyle.icon className="w-2.5 h-2.5" />
                                                                {priority}
                                                            </button>
                                                        ) : (
                                                            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[8px] font-black uppercase tracking-tight ${pStyle.color}`} title={`Prioridade: ${priority}`}>
                                                                <pStyle.icon className="w-2.5 h-2.5" />
                                                                {priority}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {activeBlock !== 'oficio' && (
                                                    <div className={`${isCompras ? 'md:col-span-1' : 'md:col-span-2'} flex justify-center`}>
                                                        <span className="font-mono text-[10px] font-bold text-indigo-600 bg-indigo-50/50 px-2 py-1 rounded border border-indigo-100/50">
                                                            {order.protocol}
                                                        </span>
                                                    </div>
                                                )}

                                                {activeBlock === 'oficio' && (
                                                    <>
                                                        <div className="md:col-span-2 text-xs font-bold text-slate-700">
                                                            {order.protocol ? (order.protocol.startsWith('OFC-') ? order.protocol.replace('OFC-', 'Nº ') : order.protocol) : '---'}
                                                        </div>
                                                        <div className="md:col-span-3">
                                                            <input
                                                                type="text"
                                                                defaultValue={order.description || ''}
                                                                onBlur={(e) => {
                                                                    if ((order.description || '') !== e.target.value) {
                                                                        updateOficioDescription.mutate({ id: order.id, description: e.target.value });
                                                                    }
                                                                }}
                                                                placeholder="Adicionar descrição..."
                                                                className="w-full bg-transparent border-none text-xs text-slate-600 focus:ring-0 focus:bg-slate-50 rounded px-2 py-1 placeholder:text-slate-300 transition-colors"
                                                            />
                                                        </div>
                                                    </>
                                                )}

                                                <div
                                                    className={`${isDiarias ? 'md:col-span-4 cursor-help' : isCompras ? 'md:col-span-3 text-center cursor-help' : activeBlock === 'oficio' ? 'md:col-span-3' : 'md:col-span-6'}`}
                                                    onMouseEnter={(e) => {
                                                        const text = isDiarias
                                                            ? (order.documentSnapshot?.content as any)?.descriptionReason
                                                            : isCompras
                                                                ? order.title
                                                                : null;
                                                        if (text) {
                                                            const rect = e.currentTarget.getBoundingClientRect();
                                                            setHoveredTooltip({
                                                                text,
                                                                type: isCompras ? 'compras' : 'diarias',
                                                                x: rect.left + rect.width / 2,
                                                                y: rect.top - 8
                                                            });
                                                        }
                                                    }}
                                                    onMouseLeave={() => {
                                                        if (isDiarias || isCompras) {
                                                            setHoveredTooltip(null);
                                                        }
                                                    }}
                                                >
                                                    <h3 className="text-sm font-bold text-slate-800 leading-tight">
                                                        {isDiarias ? (
                                                            <div className="flex flex-col">
                                                                <span>{content?.requesterName || '---'}</span>
                                                                <span className="text-[10px] text-slate-500 font-medium uppercase tracking-wide flex items-center gap-1">
                                                                    <MapPin className="w-3 h-3" /> {content?.destination || 'Destino n/a'}
                                                                </span>
                                                            </div>
                                                        ) : isCompras ? (content?.requesterSector || order.requestingSector || 'Sem Setor') : (activeBlock === 'oficio' ? (
                                                            <span title={`De: ${order.userName}\nSetor: ${content?.requesterSector || content?.signatureSector || 'Não informado'}`} className="cursor-help decoration-dotted underline decoration-slate-300 underline-offset-2">
                                                                {order.userName.split(' ').slice(0, 2).join(' ')}
                                                            </span>
                                                        ) : order.userName)}
                                                    </h3>
                                                    {isCompras ? (
                                                        <div className="flex flex-col items-center">
                                                            <p className="text-[10px] text-slate-400 font-medium">
                                                                {order.userName}
                                                            </p>
                                                            <CienteParalisacaoBadge order={order} className="mt-1 items-center" />
                                                        </div>
                                                    ) : null}
                                                </div>

                                                {isDiarias && (
                                                    <div className="desktop:col-span-2 text-slate-600 text-xs font-bold flex flex-col">
                                                        <span>{getDepartureDate(order)}</span>
                                                        {content?.returnDateTime && (
                                                            <span className="text-[9px] text-slate-400 font-medium">Volta: {new Date(content.returnDateTime).toLocaleDateString('pt-BR')}</span>
                                                        )}
                                                    </div>
                                                )}

                                                {isCompras && (
                                                    <>
                                                        <div className="md:col-span-1 flex flex-col items-center">
                                                            {order.completionForecast ? (
                                                                <>
                                                                    <div className={`w-11 h-11 bg-white rounded-xl border flex flex-col items-center justify-center shadow-sm shrink-0 transition-colors ${isOverdue ? 'border-rose-200 shadow-rose-500/5' : 'border-slate-200'}`}>
                                                                        <span className="text-[7px] font-black text-slate-400 uppercase">
                                                                            {new Date(order.completionForecast).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace(/ de /g, '/').replace('.', '')}
                                                                        </span>
                                                                        <span className={`text-base font-black leading-none ${isOverdue ? 'text-rose-500' : 'text-indigo-600'}`}>
                                                                            {new Date(order.completionForecast).getDate()}
                                                                        </span>
                                                                    </div>
                                                                    <span className={`text-[7px] font-black uppercase px-1 mt-1 rounded w-fit ${isOverdue ? 'text-rose-500 bg-rose-50' : 'text-slate-400 bg-slate-50'}`}>
                                                                        {isOverdue ? 'Atrasado' : 'No Prazo'}
                                                                    </span>
                                                                </>
                                                            ) : (
                                                                <span className="text-[10px] text-slate-400 italic">---</span>
                                                            )}
                                                        </div>
                                                        <div className="md:col-span-2 flex justify-center">
                                                            <PurchaseStatusSelector order={order} />
                                                        </div>
                                                    </>
                                                )}

                                                {isDiarias ? (
                                                    <div className="md:col-span-2">
                                                        {(() => {
                                                            const getPaymentStatusDisplay = (status: Order['paymentStatus']) => {
                                                                switch (status) {
                                                                    case 'paid':
                                                                        return { label: 'Pago', icon: <CheckCircle2 className="w-4 h-4" />, style: 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-emerald-500/10' };
                                                                    case 'contabilidade':
                                                                        return { label: 'Contabilidade', icon: <FileSearch className="w-4 h-4" />, style: 'bg-blue-50 border-blue-200 text-blue-700 shadow-blue-500/10' };
                                                                    case 'pending':
                                                                    default:
                                                                        return { label: 'Pendente', icon: <Clock className="w-4 h-4 animate-pulse" />, style: 'bg-amber-50 border-amber-200 text-amber-700 shadow-amber-500/10' };
                                                                }
                                                            };

                                                            const getNextPaymentStatus = (status: Order['paymentStatus']) => {
                                                                if (status === 'pending' || !status) return 'contabilidade';
                                                                if (status === 'contabilidade') return 'paid';
                                                                return 'pending';
                                                            };

                                                            const currentPaymentStatus = order.paymentStatus || 'pending';
                                                            const paymentDisplay = getPaymentStatusDisplay(currentPaymentStatus);
                                                            const canAdvanceToPaid = currentUser.permissions?.includes('parent_diarias') || isAdmin;

                                                            if (isAdmin) {
                                                                return (
                                                                    <div className="flex flex-col gap-1">
                                                                        <button
                                                                            onClick={() => onUpdatePaymentStatus?.(order, getNextPaymentStatus(currentPaymentStatus))}
                                                                            className={`relative group flex items-center justify-between w-full max-w-[140px] px-3 py-2 rounded-xl border transition-all duration-300 active:scale-95 ${paymentDisplay.style}`}
                                                                        >
                                                                            <div className="flex items-center gap-2">
                                                                                {paymentDisplay.icon}
                                                                                <span className="text-[10px] font-black uppercase tracking-widest truncate">
                                                                                    {paymentDisplay.label}
                                                                                </span>
                                                                            </div>
                                                                            <div className="hidden group-hover:block transition-all ml-1 shrink-0">
                                                                                <Edit3 className="w-3 h-3 opacity-40" />
                                                                            </div>
                                                                        </button>
                                                                        {currentPaymentStatus === 'paid' && order.paymentDate && (
                                                                            <div className="flex flex-col ml-2 mt-0.5">
                                                                                <span className="text-[9px] font-bold text-emerald-600 flex items-center gap-1">
                                                                                    <Check className="w-2.5 h-2.5" />
                                                                                    {new Date(order.paymentDate).toLocaleDateString('pt-BR')} {new Date(order.paymentDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            } else {
                                                                return (
                                                                    <div className="flex flex-col gap-1">
                                                                        {canAdvanceToPaid && currentPaymentStatus !== 'paid' ? (
                                                                            <button
                                                                                onClick={() => onUpdatePaymentStatus?.(order, 'paid')}
                                                                                className={`relative group flex items-center justify-between w-full max-w-[140px] px-3 py-2 rounded-xl border transition-all duration-300 active:scale-95 ${paymentDisplay.style}`}
                                                                            >
                                                                                <div className="flex items-center gap-2">
                                                                                    {paymentDisplay.icon}
                                                                                    <span className="text-[10px] font-black uppercase tracking-widest truncate">
                                                                                        Avançar p/ Pago
                                                                                    </span>
                                                                                </div>
                                                                                <div className="hidden group-hover:block transition-all ml-1 shrink-0">
                                                                                    <CheckCircle2 className="w-3 h-3 opacity-40" />
                                                                                </div>
                                                                            </button>
                                                                        ) : (
                                                                            <div className={`inline-flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border w-full max-w-[140px] ${paymentDisplay.style}`}>
                                                                                {paymentDisplay.icon}
                                                                                <span className="truncate">{paymentDisplay.label}</span>
                                                                            </div>
                                                                        )}

                                                                        {currentPaymentStatus === 'paid' && order.paymentDate && (
                                                                            <div className="flex flex-col ml-2 mt-0.5">
                                                                                <span className="text-[9px] font-bold text-emerald-600 flex items-center gap-1">
                                                                                    <Check className="w-2.5 h-2.5" />
                                                                                    {new Date(order.paymentDate).toLocaleDateString('pt-BR')} {new Date(order.paymentDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                );
                                                            }
                                                        })()}
                                                    </div>
                                                ) : null}

                                                {!isCompras && !isDiarias && (
                                                    <div className="desktop:col-span-2 text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 whitespace-nowrap">
                                                        <Calendar className="w-3 h-3" />
                                                        {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                                                    </div>
                                                )}

                                                <div className={`${isCompras ? 'desktop:col-span-3' : 'desktop:col-span-2'} flex items-center justify-center gap-1`}>
                                                    {isCompras && (
                                                        <button
                                                            onClick={() => setAttachmentManagerOrder(order)}
                                                            className="p-2 rounded-xl border bg-white text-slate-400 border-slate-200 hover:text-emerald-600 hover:border-emerald-200 transition-all hover:bg-emerald-50/50 relative group"
                                                            title="Gerenciar Anexos"
                                                        >
                                                            <Paperclip className="w-5 h-5" />
                                                            {(order.attachments?.length || 0) > 0 && (
                                                                <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 text-white text-[8px] font-black flex items-center justify-center rounded-full shadow-sm ring-2 ring-white">
                                                                    {order.attachments?.length}
                                                                </span>
                                                            )}
                                                        </button>
                                                    )}



                                                    {isCompras && (
                                                        <button
                                                            onClick={() => setHistoryOrder(order)}
                                                            className="p-2 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition-all"
                                                            title="Histórico de Movimentação"
                                                        >
                                                            <History className="w-5 h-5" />
                                                        </button>
                                                    )}

                                                    {activeBlock === 'oficio' && (
                                                        <button
                                                            onClick={() => setPreviewOrder(order)}
                                                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                                            title="Visualizar"
                                                        >
                                                            <Eye className="w-5 h-5" />
                                                        </button>
                                                    )}

                                                    {activeBlock !== 'oficio' && (activeBlock !== 'diarias') && (
                                                        <button
                                                            onClick={() => onViewOrder?.(order)}
                                                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                                            title="Visualizar Pedido Completo"
                                                        >
                                                            <Eye className="w-5 h-5" />
                                                        </button>
                                                    )}

                                                    {activeBlock === 'diarias' && (
                                                        <button
                                                            onClick={() => setPreviewOrder(order)}
                                                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                                                            title="Visualizar Diária"
                                                        >
                                                            <Eye className="w-5 h-5" />
                                                        </button>
                                                    )}

                                                    {((activeBlock !== 'oficio' && (!isCompras || order.status === 'pending')) || activeBlock === 'oficio') && (
                                                        <button onClick={() => onEditOrder(order)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all" title={(order.status === 'pending' || activeBlock === 'oficio') ? "Editar" : "Visualizar"}>
                                                            {(order.status === 'pending' || activeBlock === 'oficio') ? <Edit3 className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                                        </button>
                                                    )}

                                                    {activeBlock !== 'oficio' && activeBlock !== 'diarias' && (
                                                        <button
                                                            onClick={() => handleDownload(order)}
                                                            disabled={downloadingId === order.id}
                                                            className={`p-2 rounded-xl transition-all ${downloadingId === order.id ? 'text-indigo-400 bg-indigo-50' : 'text-indigo-600 hover:bg-indigo-600 hover:text-white'}`}
                                                            title="Download PDF"
                                                        >
                                                            {downloadingId === order.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileDown className="w-5 h-5" />}
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => setConfirmModal({
                                                            isOpen: true,
                                                            title: "Excluir Registro",
                                                            message: `Deseja realmente remover o registro "${order.protocol}" do histórico?`,
                                                            type: 'danger',
                                                            onConfirm: () => {
                                                                onDeleteOrder(order.id);
                                                                setConfirmModal({ ...confirmModal, isOpen: false });
                                                            }
                                                        })}
                                                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all" title="Excluir"
                                                    >
                                                        <Trash2 className="w-5 h-5" />
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}

                                    {/* CONSOLIDATED LOAD MORE BUTTON */}
                                    {(hasNextOficios && activeBlock === 'oficio' ||
                                        hasNextPurchaseOrders && activeBlock === 'compras' ||
                                        
                                        hasNextServiceRequests && activeBlock === 'diarias') && (
                                            <div className="py-8 flex justify-center border-t border-slate-100 bg-slate-50/30">
                                                <button
                                                    onClick={() => {
                                                        if (activeBlock === 'oficio') fetchNextOficios();
                                                        else if (activeBlock === 'compras') fetchNextPurchaseOrders();
                                                        else if (activeBlock === 'diarias') fetchNextServiceRequests();
                                                    }}
                                                    disabled={isFetchingStrictOficios || isFetchingNextPurchaseOrders || isFetchingNextServiceRequests}
                                                    className="px-8 py-3 bg-white border border-slate-200 rounded-2xl text-slate-600 font-black text-[10px] uppercase tracking-[0.2em] hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-all shadow-sm flex items-center gap-3 group disabled:opacity-50 active:scale-95"
                                                >
                                                    {(isFetchingStrictOficios || isFetchingNextPurchaseOrders || isFetchingNextServiceRequests) ? (
                                                        <>
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                            Carregando...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                                                            Carregar Mais Registros
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        )}
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-12">
                                <PackageX className="w-12 h-12 opacity-30 mb-4" />
                                <p className="text-lg font-bold text-slate-500">Histórico Vazio</p>
                                <p className="text-sm text-slate-400 mt-1 text-center">Nenhum registro encontrado para seu setor ou módulo.</p>
                            </div>
                        )}
                    </div>

                    <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        <span>Exibindo {filteredOrders.length} registros</span>
                        <span>Sistema de Gestão Pública v1.2.0</span>
                    </div>
                </div>

                {
                    confirmModal.isOpen && createPortal(
                        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
                            <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden animate-slide-up border border-white/20">
                                <div className="p-8 text-center">
                                    <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl ${confirmModal.type === 'danger' ? 'bg-rose-50 text-rose-600 shadow-rose-500/10' :
                                        'bg-indigo-50 text-indigo-600 shadow-indigo-500/10'
                                        }`}>
                                        {confirmModal.type === 'danger' ? <Trash className="w-10 h-10" /> : <Info className="w-10 h-10" />}
                                    </div>
                                    <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-2 uppercase">{confirmModal.title}</h3>
                                    <p className="text-slate-500 text-sm font-medium leading-relaxed px-4">{confirmModal.message}</p>
                                </div>
                                <div className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col gap-3">
                                    <button
                                        onClick={confirmModal.onConfirm}
                                        className={`w-full py-4 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl transition-all active:scale-[0.98] ${confirmModal.type === 'danger' ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20' :
                                            'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
                                            }`}
                                    >
                                        Confirmar Ação
                                    </button>
                                    <button
                                        onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })}
                                        className="w-full py-4 bg-white text-slate-400 font-black text-xs uppercase tracking-[0.2em] rounded-2xl border border-slate-200 hover:bg-slate-50 hover:text-slate-600 transition-all"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        </div>,
                        document.body
                    )
                }



                {/* MODAL OFICIO/DOCUMENT PREVIEW - TRANSPARENT BLURRED OVERLAY */}
                {previewOrder && (
                    <div className="fixed inset-0 z-[1000] flex flex-col bg-black/10 backdrop-blur-xl animate-fade-in">

                        {/* Minimalist Floating Controls */}
                        <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start z-[1010] pointer-events-none">
                            <button
                                onClick={() => setPreviewOrder(null)}
                                className="pointer-events-auto group flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900 text-white shadow-xl hover:bg-slate-800 border border-slate-700 transition-all active:scale-95"
                            >
                                <div className="p-1 bg-white/10 rounded-full group-hover:bg-white/20 transition-colors">
                                    <X className="w-4 h-4" />
                                </div>
                                <span className="text-sm font-medium">Fechar</span>
                            </button>

                            {(effectivePreviewOrder?.documentSnapshot) && (
                                <button
                                    onClick={() => onDownloadPdf(effectivePreviewOrder.documentSnapshot!, activeBlock || undefined, effectivePreviewOrder || undefined)}
                                    className="pointer-events-auto group flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-500 shadow-xl shadow-emerald-600/20 transition-all active:scale-95 active:shadow-none font-bold text-sm tracking-wide uppercase border border-emerald-500"
                                >
                                    <Download className="w-4 h-4 text-white" />
                                    <span>Baixar</span>
                                </button>
                            )}
                        </div>

                        {/* Content Area */}
                        <div
                            className="flex-1 overflow-y-auto overflow-x-hidden flex items-start justify-center p-8 sm:py-20"
                            onClick={(e) => {
                                // Close if clicking on the backdrop (empty space)
                                if (e.target === e.currentTarget) setPreviewOrder(null);
                            }}
                        >
                            <div className="relative shadow-[0_20px_50px_rgba(0,0,0,0.3)] animate-scale-up origin-top">
                                {/* Show Loading if fetching full details for Lightweight modules */}
                                {((activeBlock === 'oficio' && previewOrder && (!fullOficio || (previewOrder.documentSnapshot as any)?.isLightweight)) ||
                                    (activeBlock === 'diarias' && previewOrder && (!fullServiceRequest || (previewOrder.documentSnapshot as any)?.isLightweight))) ? (
                                    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                                        <div className="relative">
                                            <div className="w-16 h-16 rounded-full border-4 border-slate-900/20 border-t-slate-900 animate-spin"></div>
                                        </div>
                                        <p className="text-sm font-bold text-slate-900 tracking-widest uppercase animate-pulse">Carregando...</p>
                                    </div>
                                ) : effectivePreviewOrder?.documentSnapshot ? (
                                    <DocumentPreview
                                        state={{
                                            ...effectivePreviewOrder.documentSnapshot,
                                            content: {
                                                ...(effectivePreviewOrder.documentSnapshot.content || {}),
                                                protocol: effectivePreviewOrder.protocol,
                                                leftBlockText: `Solicitação Nº: ${effectivePreviewOrder.protocol}`,
                                                requesterName: effectivePreviewOrder.documentSnapshot.content?.requesterName || effectivePreviewOrder.userName,
                                                requesterRole: effectivePreviewOrder.documentSnapshot.content?.requesterRole || '',
                                                authorizedBy: effectivePreviewOrder.documentSnapshot.content?.authorizedBy || '',
                                                descriptionReason: effectivePreviewOrder.documentSnapshot.content?.descriptionReason || '',
                                                requestedValue: effectivePreviewOrder.documentSnapshot.content?.requestedValue || '',
                                                distanceKm: effectivePreviewOrder.documentSnapshot.content?.distanceKm || 0,
                                                globalStatus: effectivePreviewOrder.status,
                                                paymentStatus: effectivePreviewOrder.paymentStatus,
                                                paymentDate: effectivePreviewOrder.paymentDate,
                                                createdAt: effectivePreviewOrder.createdAt
                                            }
                                        } as any}
                                        scale={1}
                                    />
                                ) : (
                                    <div className="flex flex-col items-center justify-center text-slate-400 h-[60vh] gap-4">
                                        <div className="w-24 h-24 rounded-3xl bg-slate-100 flex items-center justify-center">
                                            <PackageX className="w-10 h-10" />
                                        </div>
                                        <p className="text-lg font-bold text-slate-500">Visualização indisponível</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* MODAL ATTACHMENTS MANAGER */}
                {attachmentManagerOrder && (
                    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
                        <div className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden flex flex-col shadow-2xl">
                            <div className="p-6 border-b flex justify-between items-center">
                                <h3 className="font-bold text-slate-800 flex items-center gap-2"><Paperclip className="w-5 h-5" /> Gerenciar Anexos</h3>
                                <button onClick={() => setAttachmentManagerOrder(null)} className="p-2 hover:bg-slate-100 rounded-full"><X className="w-5 h-5" /></button>
                            </div>
                            <div className="p-6 flex-1 overflow-auto">
                                <div className="space-y-3 mb-6">
                                    {attachmentManagerOrder.attachments?.map(att => (
                                        <div key={att.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-white rounded-lg border border-slate-200 flex items-center justify-center">
                                                    <FileText className="w-4 h-4 text-slate-400" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{att.name}</span>
                                                    <span className="text-[10px] text-slate-400">{new Date(att.date).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <a href={att.url} target="_blank" rel="noreferrer" className="p-1.5 text-indigo-500 hover:bg-indigo-50 rounded-lg"><Eye className="w-4 h-4" /></a>
                                                <button onClick={() => removeAttachment(att.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                            </div>
                                        </div>
                                    ))}
                                    {(!attachmentManagerOrder.attachments || attachmentManagerOrder.attachments.length === 0) && (
                                        <p className="text-center text-slate-400 text-sm py-4">Nenhum anexo encontrado.</p>
                                    )}
                                </div>

                                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-2xl cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                        {isUploading ? <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-2" /> : <Upload className="w-8 h-8 text-slate-400 mb-2" />}
                                        <p className="text-xs text-slate-500 font-bold uppercase tracking-wide">Clique para adicionar</p>
                                    </div>
                                    <input ref={genericAttachmentRef} type="file" className="hidden" onChange={handleGenericAttachmentUpload} disabled={isUploading} />
                                </label>
                            </div>
                        </div>
                    </div>
                )}

                {/* MODAL JUSTIFICATION */}
                {priorityJustificationOrder && (
                    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
                        <div className="bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl relative">
                            <button onClick={() => setPriorityJustificationOrder(null)} className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-full"><X className="w-5 h-5 text-slate-400" /></button>
                            <div className="flex flex-col items-center text-center">
                                <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mb-4 text-amber-600 shadow-sm">
                                    <AlertTriangle className="w-8 h-8" />
                                </div>
                                <h3 className="text-xl font-black text-slate-800 uppercase mb-2">Justificativa de Prioridade</h3>
                                <p className="text-sm text-slate-500 font-medium leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100 w-full">
                                    {/* Accessing internal content for justification if available, assuming it is stored in content or history */}
                                    {/* For now displaying generic message as we dont have direct justification field in core Order type except in history usually */}
                                    Visualização da justificativa não implementada no modelo de dados atual.
                                </p>
                                <button onClick={() => setPriorityJustificationOrder(null)} className="mt-6 w-full py-3 bg-slate-900 text-white font-bold uppercase tracking-widest text-xs rounded-xl hover:bg-indigo-600 transition-colors">Fechar</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal de Auditoria de Histórico */}
                {historyOrder && createPortal(
                    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 desktop:p-6 bg-slate-900/60 backdrop-blur-md animate-fade-in">
                        <div className="w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-slide-up max-h-[85vh]">
                            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20"><History className="w-6 h-6 text-white" /></div>
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Auditoria de Movimentação</h3>
                                        <p className="text-xs font-bold text-indigo-600 font-mono">{historyOrder.protocol} • {historyOrder.title}</p>
                                        {historyOrder.blockType === 'compras' && (
                                            <CienteParalisacaoBadge order={historyOrder} showDetails className="mt-1.5" />
                                        )}
                                    </div>
                                </div>
                                <button onClick={() => setHistoryOrder(null)} className="p-3 hover:bg-white hover:shadow-md rounded-2xl text-slate-400 hover:text-slate-900 transition-all active:scale-90"><X className="w-6 h-6" /></button>
                            </div>
                            <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
                                <div className="relative">
                                    <div className="absolute left-[19px] top-4 bottom-4 w-1 bg-gradient-to-b from-indigo-500 via-indigo-200 to-slate-100 rounded-full"></div>
                                    <div className="space-y-10">
                                        {historyOrder.statusHistory && historyOrder.statusHistory.length > 0 ? (
                                            [...historyOrder.statusHistory].reverse().map((move, idx) => (
                                                <div key={idx} className="relative pl-14 group animate-fade-in" style={{ animationDelay: `${idx * 100}ms` }}>
                                                    <div className={`absolute left-0 top-0 w-10 h-10 rounded-2xl border-4 border-white shadow-md flex items-center justify-center z-10 transition-transform group-hover:scale-110 ${idx === 0 ? (move.statusLabel.includes('Cancela') || move.statusLabel.includes('Rejeição') ? 'bg-rose-600' : 'bg-indigo-600') + ' text-white ring-4 ring-indigo-100' : 'bg-white text-indigo-500 border-indigo-100'}`}>
                                                        {move.statusLabel.includes('Aprova') ? <CheckCircle2 className="w-5 h-5" /> : (move.statusLabel.includes('Cancela') || move.statusLabel.includes('Rejeição')) ? <XCircle className="w-5 h-5" /> : move.statusLabel.includes('Criação') ? <Sparkles className="w-5 h-5" /> : move.statusLabel.includes('Recebido') ? <PackageCheck className="w-5 h-5" /> : move.statusLabel.includes('Dotação') ? <Landmark className="w-5 h-5" /> : move.statusLabel.includes('Orçamento') ? <FileSearch className="w-5 h-5" /> : move.statusLabel.includes('Concluído') ? <CheckCircle className="w-5 h-5" /> : move.statusLabel.includes('Realizado') ? <ShoppingCart className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                                                    </div>
                                                    <div className={`p-6 rounded-[2rem] border transition-all ${idx === 0 ? (move.statusLabel.includes('Cancela') || move.statusLabel.includes('Rejeição') ? 'bg-rose-50/50 border-rose-100' : 'bg-indigo-50/50 border-indigo-100') + ' shadow-sm' : 'bg-white border-slate-100'}`}>
                                                        <div className="flex flex-col desktop:flex-row desktop:items-center justify-between gap-2 mb-3"><h4 className={`text-sm font-black uppercase tracking-wider ${idx === 0 ? (move.statusLabel.includes('Cancela') || move.statusLabel.includes('Rejeição') ? 'text-rose-900' : 'text-indigo-900') : 'text-slate-800'}`}>{move.statusLabel}</h4><div className="flex items-center gap-1.5 px-3 py-1 bg-white rounded-full border border-slate-100 text-[10px] font-bold text-slate-500 shadow-sm"><Calendar className="w-3.5 h-3.5 text-indigo-400" /> {new Date(move.date).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div></div>
                                                        {move.justification && <div className={`mb-4 p-4 rounded-2xl border flex items-start gap-3 ${move.statusLabel.includes('Cancela') || move.statusLabel.includes('Rejeição') ? 'bg-rose-100/50 border-rose-200 text-rose-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}><MessageCircle className="w-4 h-4 shrink-0 mt-0.5 opacity-60" /><div className="space-y-1"><p className="text-[8px] font-black uppercase tracking-widest opacity-60">Motivo informado:</p><p className="text-xs font-bold leading-relaxed">{move.justification}</p></div></div>}
                                                        <div className="flex items-center gap-2"><div className={`w-6 h-6 rounded-lg ${move.statusLabel.includes('Cancela') || move.statusLabel.includes('Rejeição') ? 'bg-rose-100 text-rose-600' : 'bg-indigo-100 text-indigo-600'} flex items-center justify-center`}><User className="w-3.5 h-3.5" /></div><p className="text-xs font-black text-slate-600">Responsável: <span className={`${move.statusLabel.includes('Cancela') || move.statusLabel.includes('Rejeição') ? 'text-rose-600' : 'text-indigo-600'} ml-1`}>{move.userName || 'Sistema'}</span></p></div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="py-20 text-center space-y-4"><div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto border-2 border-dashed border-slate-200"><Clock className="w-10 h-10 text-slate-300" /></div><div><p className="text-lg font-black text-slate-400 uppercase tracking-tighter">Nenhum histórico</p><p className="text-sm text-slate-400 font-medium">Este pedido ainda não possui movimentações registradas.</p></div></div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-center"><button onClick={() => setHistoryOrder(null)} className="px-8 py-3 bg-slate-900 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-slate-900/20 hover:bg-indigo-600 transition-all active:scale-95">Fechar Auditoria</button></div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* MODAL DE SELEÇÃO DE STATUS */}
                {statusSelectionOrder && createPortal(
                    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
                        <div className="w-full max-w-3xl bg-white rounded-[2rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-slide-up max-h-[90vh]">
                            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                                        <MousePointer2 className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase leading-none">Alterar Status</h3>
                                        <p className="text-xs font-bold text-indigo-600 font-mono mt-1 tracking-wider">{statusSelectionOrder.protocol}</p>
                                    </div>
                                </div>
                                <button onClick={() => setStatusSelectionOrder(null)} className="p-3 hover:bg-white hover:shadow-sm rounded-2xl text-slate-400 hover:text-slate-900 transition-all active:scale-90"><X className="w-6 h-6" /></button>
                            </div>
                            <div className="flex-1 overflow-y-auto custom-scrollbar relative">
                                <AnimatePresence mode="wait">
                                    {successOrderId === statusSelectionOrder.id ? (
                                        <motion.div
                                            key="success"
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="absolute inset-0 z-50 flex flex-col items-center justify-center p-12 text-center bg-white min-h-[400px]"
                                        >
                                            <motion.div
                                                initial={{ scale: 0, rotate: -45 }}
                                                animate={{ scale: 1, rotate: 0 }}
                                                transition={{ type: "spring", damping: 10 }}
                                                className="w-20 h-20 bg-emerald-500 rounded-3xl flex items-center justify-center mb-6 shadow-xl shadow-emerald-500/20"
                                            >
                                                <CheckCircle2 className="w-10 h-10 text-white" />
                                            </motion.div>
                                            <h4 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Pronto!</h4>
                                            <p className="text-slate-400 font-bold mt-2 uppercase tracking-widest text-[9px]">Histórico Atualizado com Sucesso</p>
                                        </motion.div>
                                    ) : (
                                        <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-8">
                                            {activeBlock === 'licitacao' ? (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {[
                                                        { key: 'awaiting_approval', label: 'Em Aprovação', icon: Clock, color: 'text-amber-600 bg-amber-50 border-amber-100' },
                                                        { key: 'approved', label: 'Aprovado', icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
                                                        { key: 'finalized', label: 'Finalizado', icon: CheckCheck, color: 'text-purple-600 bg-purple-50 border-purple-100' },
                                                        { key: 'rejected', label: 'Rejeitado', icon: XCircle, color: 'text-rose-600 bg-rose-50 border-rose-100' }
                                                    ].map((cfg) => {
                                                        const currentSt = statusSelectionOrder.status;
                                                        const isApprovedInOrder = currentSt === 'approved' || (currentSt as string) === 'aprovado' || !!(statusSelectionOrder as any).aprovado_em;
                                                        const isActive = currentSt === cfg.key || (
                                                            cfg.key === 'approved' ? isApprovedInOrder : (
                                                                cfg.key === 'awaiting_approval' ? (!isApprovedInOrder && currentSt !== 'finalized' && currentSt !== 'rejected') : false
                                                            )
                                                        );
                                                        return (
                                                            <button
                                                                key={cfg.key}
                                                                onClick={() => {
                                                                    const id = statusSelectionOrder.id;
                                                                    const isAppr = cfg.key === 'approved';
                                                                    const updatedAprovadoEm = isAppr ? new Date().toISOString() : null;

                                                                    setStatusSelectionOrder(prev => prev ? {
                                                                        ...prev,
                                                                        status: cfg.key as any,
                                                                        aprovado_em: updatedAprovadoEm
                                                                    } as any : null);

                                                                    setLocalOptimisticUpdates(prev => ({
                                                                        ...prev,
                                                                        [id]: {
                                                                            status: cfg.key as any,
                                                                            aprovado_em: updatedAprovadoEm
                                                                        }
                                                                    }));
                                                                    setSuccessOrderId(id);

                                                                    onUpdateOrderStatus?.(statusSelectionOrder, cfg.key as any, `Alteração de Status via Painel Admin por ${currentUser.name}`);
                                                                    
                                                                    setTimeout(() => {
                                                                        setStatusSelectionOrder(null);
                                                                        setSuccessOrderId(null);
                                                                    }, 1200);
                                                                }}
                                                                className={`p-6 rounded-[1.5rem] border-2 text-left transition-all relative group overflow-hidden ${isActive ? 'bg-indigo-50 border-indigo-600 text-indigo-900' : 'bg-white border-slate-100 text-slate-600 hover:border-indigo-300 hover:bg-slate-50 active:scale-[0.98]'}`}
                                                            >
                                                                <div className="flex items-start gap-4 h-full relative z-10">
                                                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'bg-slate-100 text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600'}`}>
                                                                        <cfg.icon className="w-6 h-6" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="font-black uppercase tracking-widest text-[11px] leading-none mb-1">{cfg.label}</span>
                                                                            {isActive && <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse" />}
                                                                        </div>
                                                                        <p className="text-xs font-medium leading-relaxed opacity-70">
                                                                            {cfg.key === statusSelectionOrder.status ? 'Status atual deste processo licitatório.' : 'Clique para atualizar o processo para este status.'}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : !pendingStatus ? (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {(Object.keys(purchaseStatusMap) as Array<keyof typeof purchaseStatusMap>).map((key) => {
                                                        const cfg = purchaseStatusMap[key];
                                                        const isActive = statusSelectionOrder.purchaseStatus === key;
                                                        const isDisabled = key === 'aprovacao_orcamento' && !isAdmin && !isComprasUser;

                                                        return (
                                                            <button
                                                                key={key}
                                                                onClick={() => {
                                                                    if (isDisabled) return;
                                                                    if (key === 'realizado') {
                                                                        setPendingStatus('realizado');
                                                                        setForecastDate(statusSelectionOrder.completionForecast || '');
                                                                        return;
                                                                    }
                                                                    const id = statusSelectionOrder.id;
                                                                    // Optimistic
                                                                    setLocalOptimisticUpdates(prev => ({ ...prev, [id]: { purchaseStatus: key as any } }));
                                                                    setSuccessOrderId(id);

                                                                    onUpdatePurchaseStatus?.(statusSelectionOrder, key, `Alteração via Histórico por ${currentUser.name}`);
                                                                    
                                                                    setTimeout(() => {
                                                                        setStatusSelectionOrder(null);
                                                                        setSuccessOrderId(null);
                                                                    }, 1500);
                                                                }}
                                                                disabled={isDisabled}
                                                                className={`p-6 rounded-[1.5rem] border-2 text-left transition-all relative group overflow-hidden ${isActive ? 'bg-indigo-50 border-indigo-600 text-indigo-900' :
                                                                    isDisabled ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed opacity-50' :
                                                                        'bg-white border-slate-100 text-slate-600 hover:border-indigo-300 hover:bg-slate-50 active:scale-[0.98]'
                                                                    }`}
                                                            >
                                                                <div className="flex items-start gap-4 h-full relative z-10">
                                                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' :
                                                                        isDisabled ? 'bg-slate-100 text-slate-300' : 'bg-slate-100 text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600'}`}>
                                                                        <cfg.icon className="w-6 h-6" />
                                                                    </div>
                                                                    <div>
                                                                        <div className="flex items-center gap-2">
                                                                            <span className="font-black uppercase tracking-widest text-[11px] leading-none mb-1">{cfg.label}</span>
                                                                            {isActive && <div className="w-2 h-2 bg-indigo-600 rounded-full animate-pulse" />}
                                                                            {isDisabled && <Lock className="w-3.5 h-3.5 text-slate-300" />}
                                                                        </div>
                                                                        <p className="text-xs font-medium leading-relaxed opacity-70">
                                                                            {isDisabled ? 'Requer autorização administrativa para prosseguir.' : (key === statusSelectionOrder.purchaseStatus ? 'Status atual deste processo de compra.' : 'Clique para atualizar o processo para esta etapa.')}
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="max-w-md mx-auto py-8">
                                                    <div className="text-center mb-8">
                                                        <div className="w-20 h-20 bg-emerald-50 text-emerald-600 rounded-[2rem] flex items-center justify-center mx-auto mb-4 border-2 border-emerald-100 shadow-xl shadow-emerald-500/10">
                                                            <CalendarCheck className="w-10 h-10" />
                                                        </div>
                                                        <h4 className="text-2xl font-black text-slate-900 uppercase">Previsão de Entrega</h4>
                                                        <p className="text-slate-500 font-medium mt-2">Informe a data prevista para a conclusão/entrega deste pedido para prosseguir.</p>
                                                    </div>

                                                    <div className="space-y-6">
                                                        <div className="relative group">
                                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block px-2">Data da Previsão (Obrigatório)</label>
                                                            <div className="relative">
                                                                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-600 transition-colors" />
                                                                <input
                                                                    type="date"
                                                                    value={forecastDate}
                                                                    onChange={(e) => setForecastDate(e.target.value)}
                                                                    className="w-full pl-12 pr-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:bg-white focus:border-emerald-500 transition-all font-bold text-slate-700"
                                                                />
                                                            </div>
                                                        </div>

                                                        <div className="flex flex-col gap-3 pt-4">
                                                            <button
                                                                disabled={!forecastDate}
                                                                onClick={() => {
                                                                    const id = statusSelectionOrder.id;
                                                                    // Optimistic
                                                                    setLocalOptimisticUpdates(prev => ({ 
                                                                        ...prev, 
                                                                        [id]: { purchaseStatus: 'realizado', completionForecast: forecastDate } 
                                                                    }));
                                                                    setSuccessOrderId(id);

                                                                    onUpdatePurchaseStatus?.(
                                                                        statusSelectionOrder,
                                                                        'realizado',
                                                                        `Pedido realizado com previsão para ${formatLocalDate(forecastDate)}`,
                                                                        undefined,
                                                                        forecastDate
                                                                    );
                                                                    
                                                                    setTimeout(() => {
                                                                        setStatusSelectionOrder(null);
                                                                        setPendingStatus(null);
                                                                        setForecastDate('');
                                                                        setSuccessOrderId(null);
                                                                    }, 1500);
                                                                }}
                                                                className="w-full py-5 bg-emerald-600 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                                                            >
                                                                <CheckCircle2 className="w-5 h-5" /> Confirmar Realização
                                                            </button>
                                                            <button
                                                                onClick={() => setPendingStatus(null)}
                                                                className="w-full py-4 text-slate-400 font-black text-[10px] uppercase tracking-widest hover:text-slate-900 transition-colors"
                                                            >
                                                                Voltar para a lista de status
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                            <div className="p-6 bg-slate-50 border-t border-slate-100 text-center">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                                    {pendingStatus ? 'Informação obrigatória para conformidade do processo' : 'Movimentação registrada auditada automaticamente'}
                                </p>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* MODAL DE DECISÃO ADMINISTRATIVA (APROVAR/REPROVAR) */}
                {adminApprovalOrder && createPortal(
                    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in text-slate-900">
                        <div className="w-full max-w-sm bg-white rounded-[2.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-slide-up relative">
                             <AnimatePresence mode="wait">
                                {successOrderId === adminApprovalOrder.id ? (
                                    <motion.div
                                        key="success"
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 1.1 }}
                                        className="p-12 text-center bg-white min-h-[300px] flex flex-col items-center justify-center"
                                    >
                                        <motion.div
                                            initial={{ scale: 0, rotate: -45 }}
                                            animate={{ scale: 1, rotate: 0 }}
                                            transition={{ type: "spring", damping: 12, stiffness: 200 }}
                                            className="w-20 h-20 bg-emerald-500 rounded-[2rem] flex items-center justify-center mb-6 shadow-2xl shadow-emerald-500/20"
                                        >
                                            <CheckCircle2 className="w-10 h-10 text-white" />
                                        </motion.div>
                                        <h4 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Pronto!</h4>
                                        <p className="text-slate-400 font-bold mt-2 uppercase tracking-widest text-[8px]">Status Atualizado Instantaneamente</p>
                                    </motion.div>
                                ) : (
                                    <motion.div key="form" exit={{ opacity: 0, scale: 0.95 }}>
                                        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                                                    <ShieldAlert className="w-5 h-5 text-white" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-black text-slate-900 tracking-tight uppercase">Decisão</h3>
                                                    <p className="text-[9px] font-bold text-indigo-600 font-mono tracking-widest uppercase">{adminApprovalOrder.protocol}</p>
                                                </div>
                                            </div>
                                            <button onClick={() => setAdminApprovalOrder(null)} className="p-2 hover:bg-white hover:shadow-md rounded-xl text-slate-400 transition-all">
                                                <X className="w-5 h-5" />
                                            </button>
                                        </div>

                                        <div className="p-8 text-center">
                                            <p className="text-slate-500 text-[11px] font-bold uppercase tracking-wide leading-relaxed mb-6 opacity-60">
                                                Selecione a ação definitiva para este pedido de compra.
                                            </p>

                                            <div className="grid grid-cols-2 gap-4">
                                                <button
                                                    onClick={() => {
                                                        const id = adminApprovalOrder.id;
                                                        // 1. Optimistic status update
                                                        setLocalOptimisticUpdates(prev => ({
                                                            ...prev,
                                                            [id]: { status: 'approved' }
                                                        }));
                                                        // 2. Show Success
                                                        setSuccessOrderId(id);
                                                        // 3. Trigger remote update
                                                        onUpdateOrderStatus?.(adminApprovalOrder, 'approved', 'Aprovação Administrativa via Histórico');
                                                        // 4. Delay close
                                                        setTimeout(() => {
                                                            setAdminApprovalOrder(null);
                                                            setSuccessOrderId(null);
                                                        }, 1500);
                                                    }}
                                                    className="flex flex-col items-center justify-center gap-3 p-6 bg-emerald-50 border border-emerald-100 rounded-3xl hover:bg-emerald-600 group transition-all"
                                                >
                                                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm group-hover:scale-110 transition-transform">
                                                        <CheckCircle2 className="w-5 h-5" />
                                                    </div>
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 group-hover:text-white text-center">Aprovar</span>
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        setAdminApprovalOrder(null);
                                                        setAdminRejectionOrder(adminApprovalOrder);
                                                        setRejectionReason('');
                                                    }}
                                                    className="flex flex-col items-center justify-center gap-3 p-6 bg-rose-50 border border-rose-100 rounded-3xl hover:bg-rose-600 group transition-all"
                                                >
                                                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-rose-600 shadow-sm group-hover:scale-110 transition-transform">
                                                        <XCircle className="w-5 h-5" />
                                                    </div>
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-rose-700 group-hover:text-white text-center">Reprovar</span>
                                                </button>
                                            </div>
                                        </div>
                                        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-center">
                                            <button onClick={() => setAdminApprovalOrder(null)} className="px-8 py-3 bg-white text-slate-400 font-black text-[10px] uppercase tracking-widest rounded-xl border border-slate-200 hover:bg-slate-100 transition-all opacity-50">Cancelar Operação</button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>,
                    document.body
                )}

                {/* MODAL DE JUSTIFICATIVA DE REJEIÇÃO ADMINISTRATIVA */}
                {adminRejectionOrder && createPortal(
                    <div className="fixed inset-0 z-[1300] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
                        <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-slide-up">
                            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-rose-600 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-600/20">
                                        <XCircle className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Justificar Rejeição</h3>
                                        <p className="text-[10px] font-bold text-rose-600 font-mono tracking-widest">{adminRejectionOrder.protocol}</p>
                                    </div>
                                </div>
                                <button onClick={() => setAdminRejectionOrder(null)} className="p-3 hover:bg-white hover:shadow-md rounded-2xl text-slate-400 transition-all">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <div className="p-8">
                                <div className="space-y-4">
                                    <p className="text-slate-500 text-sm font-medium leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100 italic">
                                        "A rejeição administrativa interrompe permanentemente o fluxo deste processo."
                                    </p>

                                    <div>
                                        <div className="flex items-center justify-between mb-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block select-none">Motivo do Descarte (Obrigatório)</label>
                                            <button
                                                type="button"
                                                onClick={handlePolishRejectionReason}
                                                disabled={isPolishingAI || !rejectionReason.trim()}
                                                className="px-2.5 py-1 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white rounded-lg text-[9px] font-black uppercase tracking-wider transition-all disabled:opacity-40 flex items-center justify-center gap-1 shadow-sm active:scale-95 shrink-0"
                                                title="Melhorar justificativa com IA Gemini"
                                            >
                                                {isPolishingAI ? (
                                                    <>
                                                        <Loader2 className="w-3 h-3 animate-spin text-white" />
                                                        <span>Lapidando...</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Sparkles className="w-3 h-3 text-amber-300" />
                                                        <span>Lapidar IA</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                        <textarea
                                            value={rejectionReason}
                                            onChange={(e) => setRejectionReason(e.target.value)}
                                            disabled={isPolishingAI}
                                            className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:bg-white focus:border-rose-500 transition-all resize-none font-medium text-sm disabled:opacity-60"
                                            placeholder="Descreva detalhadamente o motivo pelo qual este pedido não poderá ser atendido..."
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="p-6 bg-slate-50 border-t border-slate-100 flex flex-col gap-3">
                                <button
                                    disabled={!rejectionReason.trim()}
                                    onClick={() => {
                                        onUpdateOrderStatus?.(adminRejectionOrder, 'rejected', rejectionReason);
                                        setAdminRejectionOrder(null);
                                    }}
                                    className="w-full py-4 bg-rose-600 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-rose-600/20 hover:bg-rose-700 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    <XCircle className="w-4 h-4" /> Confirmar Rejeição
                                </button>
                                <button onClick={() => { setAdminRejectionOrder(null); setAdminApprovalOrder(adminRejectionOrder); }} className="w-full py-4 bg-white text-slate-400 font-black text-xs uppercase tracking-widest rounded-2xl border border-slate-200 hover:bg-slate-50 hover:text-slate-600 transition-all">Voltar</button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            </div>

                {/* MODAL DE SELEÇÃO DE FASE DA LICITAÇÃO */}
                {licitacaoPhaseOrder && createPortal(
                    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
                        <div className="w-full max-w-3xl bg-white rounded-[2rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-slide-up max-h-[90vh]">
                            <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                                        <Info className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase leading-none">Atualizar Fase</h3>
                                        <p className="text-xs font-bold text-indigo-600 font-mono mt-1 tracking-wider">{licitacaoPhaseOrder.protocol}</p>
                                    </div>
                                </div>
                                <button onClick={() => setLicitacaoPhaseOrder(null)} className="p-3 hover:bg-white hover:shadow-sm rounded-2xl text-slate-400 hover:text-slate-900 transition-all active:scale-90"><X className="w-6 h-6" /></button>
                            </div>
                            <div className="flex-1 overflow-y-auto custom-scrollbar relative p-8">
                                {finalizadoCheckin ? (
                                    <div className="flex flex-col gap-6">
                                        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-start gap-4">
                                            <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center shrink-0">
                                                <Info className="w-5 h-5" />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-amber-800 font-bold text-sm">Checklist de Finalização</span>
                                                <span className="text-amber-600/80 text-xs font-medium mt-1">Marque todos os itens para concluir o processo e pausar o cronômetro.</span>
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-4">
                                            {[
                                                { id: 'assinados', label: 'Documentos Assinados' },
                                                { id: 'publicado', label: 'Documento Publicado' },
                                                { id: 'pasta', label: 'Pasta Concluída' }
                                            ].map((item) => (
                                                <label key={item.id} className="flex items-center gap-4 p-4 rounded-2xl border-2 border-slate-100 hover:border-indigo-100 bg-white cursor-pointer transition-all">
                                                    <div className="relative flex items-center justify-center">
                                                        <input
                                                            type="checkbox"
                                                            checked={(finalizadoCheckin as any)[item.id]}
                                                            onChange={(e) => setFinalizadoCheckin({ ...finalizadoCheckin, [item.id]: e.target.checked })}
                                                            className="appearance-none w-6 h-6 rounded-lg border-2 border-slate-300 checked:border-indigo-600 checked:bg-indigo-600 transition-all cursor-pointer peer"
                                                        />
                                                        <Check className="w-4 h-4 text-white absolute pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity" />
                                                    </div>
                                                    <span className="text-sm font-black text-slate-700 uppercase tracking-widest">{item.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {(Object.keys(licitacaoFasesMap) as Array<keyof typeof licitacaoFasesMap>).map((key) => {
                                        const cfg = licitacaoFasesMap[key];
                                        const rawCurrent = (licitacaoPhaseOrder.documentSnapshot?.content as any)?.fase || (licitacaoPhaseOrder as any)?.fase;
                                        const currentPhase = getNormalizedLicitacaoPhaseKey(rawCurrent);
                                        const isActive = currentPhase === key;
                                        const k = key as string;
                                        
                                        const isDisabled = isActive;

                                        return (
                                            <button
                                                key={key}
                                                disabled={isDisabled}
                                                onClick={() => {
                                                    if (k === 'contrato_ata') {
                                                        const checkin = (licitacaoPhaseOrder.documentSnapshot?.content as any)?.checkin_finalizado || {};
                                                        setFinalizadoCheckin({
                                                            assinados: !!checkin.assinados,
                                                            publicado: !!checkin.publicado,
                                                            pasta: !!checkin.pasta
                                                        });
                                                    } else if (k === 'edital' || k === 'sessao') {
                                                        if (!licitacaoPhaseOrder.protocol || licitacaoPhaseOrder.protocol.startsWith('LIC-')) {
                                                            setAuxPhaseForProtocol(k);
                                                            setNewProtocolValue(licitacaoPhaseOrder.protocol || '');
                                                            setProtocolEditOrder(licitacaoPhaseOrder);
                                                            setLicitacaoPhaseOrder(null);
                                                        } else {
                                                            onUpdateLicitacaoPhase?.(licitacaoPhaseOrder.id, k);
                                                            setLicitacaoPhaseOrder(null);
                                                        }
                                                    } else {
                                                        onUpdateLicitacaoPhase?.(licitacaoPhaseOrder.id, k);
                                                        setLicitacaoPhaseOrder(null);
                                                    }
                                                }}
                                                className={`group flex items-start gap-4 p-5 rounded-[1.5rem] border-2 text-left transition-all ${isDisabled ? 'bg-indigo-50/50 border-indigo-200 cursor-not-allowed' : 'bg-white border-slate-100 hover:border-indigo-200 hover:shadow-md active:scale-[0.98]'}`}
                                            >
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors ${isActive ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600'}`}>
                                                    <Info className="w-6 h-6" />
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className={`font-black text-xs uppercase tracking-widest ${isActive ? 'text-indigo-900' : 'text-slate-700'}`}>{cfg.label}</span>
                                                        {isActive && <span className="px-2 py-0.5 rounded-full bg-indigo-200/50 text-indigo-700 text-[8px] font-black uppercase">Atual</span>}
                                                    </div>
                                                    <span className={`text-[10px] font-bold leading-relaxed ${isActive ? 'text-indigo-600/70' : 'text-slate-400'}`}>{cfg.desc}</span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                                )}
                            </div>
                            <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-center gap-4">
                                {finalizadoCheckin ? (
                                    <>
                                        <button onClick={() => setFinalizadoCheckin(null)} className="px-8 py-3 bg-white text-slate-400 font-black text-xs uppercase tracking-[0.2em] rounded-xl border border-slate-200 hover:bg-slate-100 transition-all">Voltar</button>
                                        <button 
                                            onClick={() => {
                                                onUpdateLicitacaoPhase?.(licitacaoPhaseOrder.id, 'contrato_ata', { checkin_finalizado: finalizadoCheckin });
                                                setFinalizadoCheckin(null);
                                                setLicitacaoPhaseOrder(null);
                                            }}
                                            className="px-8 py-3 bg-indigo-600 text-white font-black text-xs uppercase tracking-[0.2em] rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 transition-all"
                                        >
                                            Salvar Checklist
                                        </button>
                                    </>
                                ) : (
                                    <button onClick={() => setLicitacaoPhaseOrder(null)} className="px-8 py-3 bg-white text-slate-400 font-black text-xs uppercase tracking-[0.2em] rounded-xl border border-slate-200 hover:bg-slate-100 transition-all">Cancelar</button>
                                )}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            {accountSelectionOrder && createPortal(
                <AccountSelectionModal
                    isOpen={!!accountSelectionOrder}
                    onClose={() => setAccountSelectionOrder(null)}
                    onSelect={handleSelectAccount}
                    currentUser={currentUser}
                    sectors={sectors}
                    order={accountSelectionOrder || undefined}
                    isAdmin={isAdmin}
                    isSuccess={successOrderId === accountSelectionOrder?.id}
                />,
                document.body
            )}

            {protocolEditOrder && createPortal(
                <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
                    <div className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl border border-white/20 overflow-hidden flex flex-col animate-slide-up">
                        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
                                    <Hash className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase leading-none">Alterar Protocolo</h3>
                                    <p className="text-xs font-bold text-indigo-600 font-mono mt-1 tracking-wider">{auxPhaseForProtocol ? `Fase: ${auxPhaseForProtocol === 'autuacao' ? 'Autuação' : 'Propostas/Lances'}` : 'Edição Manual'}</p>
                                </div>
                            </div>
                            <button onClick={() => setProtocolEditOrder(null)} className="p-3 hover:bg-white hover:shadow-sm rounded-2xl text-slate-400 hover:text-slate-900 transition-all active:scale-90"><X className="w-6 h-6" /></button>
                        </div>
                        <div className="p-8 flex flex-col gap-6">
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Novo Número do Processo</label>
                                <input
                                    type="text"
                                    value={newProtocolValue}
                                    onChange={(e) => setNewProtocolValue(e.target.value)}
                                    placeholder="Ex: LIC-001/2026"
                                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all font-mono text-sm font-bold text-slate-700"
                                />
                            </div>
                            <button 
                                disabled={!newProtocolValue.trim()}
                                onClick={() => {
                                    if (!newProtocolValue.trim()) return;
                                    
                                    if (auxPhaseForProtocol) {
                                        onUpdateLicitacaoPhase?.(protocolEditOrder.id, auxPhaseForProtocol, { protocolo: newProtocolValue.trim() });
                                    } else {
                                        onUpdateLicitacaoProtocol?.(protocolEditOrder.id, newProtocolValue.trim());
                                    }
                                    setProtocolEditOrder(null);
                                    setAuxPhaseForProtocol(null);
                                }}
                                className="w-full py-4 bg-indigo-600 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                <Save className="w-4 h-4" /> Salvar Alteração
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {resetFlowOrder && createPortal(
                <div className="fixed inset-0 z-[1150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in text-slate-900">
                    <div className="w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl border border-slate-100/50 p-8 flex flex-col items-center text-center animate-scale-up relative overflow-hidden">
                        
                        {/* Ícone Lindo */}
                        <div className="w-16 h-16 bg-gradient-to-tr from-rose-600 to-amber-500 rounded-3xl flex items-center justify-center mb-6 shadow-xl shadow-rose-500/20 rotate-3 hover:rotate-0 transition-transform duration-300">
                            <AlertTriangle className="w-8 h-8 text-white" />
                        </div>

                        {/* Título e Protocolo */}
                        <h4 className="text-xl font-black text-slate-900 tracking-tight leading-tight uppercase">
                            Processo Sem Movimentação
                        </h4>
                        <p className="text-xs font-bold text-rose-600 font-mono mt-1 tracking-wider">{resetFlowOrder.protocol}</p>
                        
                        {/* Descrição */}
                        <p className="text-slate-500 font-medium mt-4 text-sm leading-relaxed">
                            Este pedido está inativo há mais de <span className="font-bold text-slate-800">30 dias</span>. Escolha a ação que deseja realizar:
                        </p>
                        
                        <div className="w-full mt-6 space-y-3">
                            {/* Botão Principal: Reiniciar do Zero */}
                            <button
                                onClick={async () => {
                                    const order = resetFlowOrder;
                                    setResetFlowOrder(null);
                                    await onResetOrderFlow?.(order);
                                }}
                                className="w-full py-4 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-rose-600/20 transition-all active:scale-[0.97] flex items-center justify-center gap-2"
                            >
                                <RotateCcw className="w-4 h-4" />
                                <span>Reiniciar Fluxo do Zero</span>
                            </button>

                            {/* Botão Secundário: Prosseguir com o Status atual (se for o caso) */}
                            <button
                                onClick={() => {
                                    const order = resetFlowOrder;
                                    setResetFlowOrder(null);
                                    if (order.status === 'approved') {
                                        setStatusSelectionOrder(order);
                                    } else {
                                        setAdminApprovalOrder(order);
                                    }
                                }}
                                className="w-full py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-[0.15em] rounded-2xl transition-all active:scale-[0.97]"
                            >
                                Prosseguir com Status Atual
                            </button>

                            {/* Botão Cancelar */}
                            <button
                                onClick={() => setResetFlowOrder(null)}
                                className="w-full py-3 bg-transparent text-slate-400 hover:text-slate-600 font-bold text-xs uppercase tracking-wider transition-colors"
                            >
                                Voltar
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {createPortal(
                <AnimatePresence>
                    {hoveredTooltip && (
                        <motion.div
                            initial={{ opacity: 0, y: 8, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.95 }}
                            transition={{ duration: 0.12, ease: 'easeOut' }}
                            style={{
                                position: 'fixed',
                                left: hoveredTooltip.x,
                                top: hoveredTooltip.y,
                                transform: 'translate(-50%, -100%)',
                                zIndex: 99999,
                                pointerEvents: 'none',
                            }}
                            className="bg-slate-900/95 backdrop-blur-md border border-slate-800 text-white text-xs px-4 py-3 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] max-w-sm text-center leading-relaxed flex flex-col gap-1 items-center font-sans"
                        >
                            <span className="text-[9px] text-indigo-400 uppercase tracking-widest font-black">
                                {hoveredTooltip.type === 'licitacao'
                                    ? 'Finalidade do Processo'
                                    : hoveredTooltip.type === 'compras'
                                        ? 'Objeto / Título do Pedido'
                                        : 'Justificativa Resumida'}
                            </span>
                            <span className="text-slate-100 font-bold leading-normal">{hoveredTooltip.text}</span>
                            {/* Tooltip arrow */}
                            <div className="w-2 h-2 bg-slate-900/95 border-r border-b border-slate-800 rotate-45 absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2" />
                        </motion.div>
                    )}
                </AnimatePresence>,
                document.body
            )}
            {/* Modal de Relatório de Diárias */}
            {isDiarias && (
                <DiariasReportModal
                    isOpen={showReportModal}
                    onClose={() => setShowReportModal(false)}
                    orders={serviceRequestsData}
                    onUpdatePaymentStatus={onUpdatePaymentStatus}
                />
            )}
        </>
    );
};
