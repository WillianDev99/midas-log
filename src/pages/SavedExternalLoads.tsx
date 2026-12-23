"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { 
  ArrowLeft, 
  Trash2, 
  Printer, 
  Calendar, 
  Truck, 
  Loader2,
  Search,
  FileText,
  Eye,
  User,
  Bookmark
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { showSuccess, showError } from '@/utils/toast';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/components/AuthProvider';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { buildDriverOrderPrintHtml, printHtmlDocument } from '@/utils/printHtml';

const SavedExternalLoads = () => {
  const { user } = useAuth();
  const [loads, setLoads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchSavedLoads();
  }, []);

  const fetchSavedLoads = async () => {
    try {
      const { data, error } = await supabase
        .from('hidracor_saved_external_loads')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLoads(data || []);
    } catch (error: any) {
      showError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteLoad = async (id: string) => {
    if (!confirm("Excluir esta carga salva permanentemente?")) return;
    
    const { error } = await supabase.from('hidracor_saved_external_loads').delete().eq('id', id);
    if (error) showError(error.message);
    else {
      setLoads(loads.filter(l => l.id !== id));
      showSuccess("Carga excluída!");
    }
  };

  const formatCurrency = (val: number) => {
    return val.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const handlePrintMotorista = (load: any) => {
    const logoUrl = window.location.origin + "/logo.png";
    const totalWeight = load.deliveries?.reduce((acc: number, d: any) => acc + d.weight, 0) || 0;
    const totalToPayFormatted = formatCurrency(load.total_to_pay || 0);

    const content = buildDriverOrderPrintHtml({
      logoUrl,
      rota: load.rota,
      driverName: load.driver_name || 'NÃO INFORMADO',
      emissionDate: new Date(load.created_at).toLocaleDateString('pt-BR'),
      deliveries: (load.deliveries || []).map((d: any) => ({
        city: d.city,
        uf: d.uf,
        type: d.type,
        weightFormatted: formatCurrency(d.weight),
      })),
      totalWeightFormatted: formatCurrency(totalWeight),
      totalToPayFormatted,
    });

    printHtmlDocument(content);
  };

  const handlePrintCompleto = (load: any) => {
    const logoUrl = window.location.origin + "/logo.png";
    const totalWeight = load.deliveries?.reduce((acc: number, d: any) => acc + d.weight, 0) || 0;
    const baseFreight = load.deliveries?.reduce((acc: number, d: any) => acc + d.freight, 0) || 0;
    const complementaryVal = load.complementary_value || load.deliveries?.[0]?.complementary_value || 0;
    const totalFreight = baseFreight + complementaryVal;
    const totalToPay = load.total_to_pay || 0;
    const taxRate = load.deliveries?.[0]?.tax_rate ?? 0.0998;
    const tax = totalFreight * taxRate;
    const marginBefore = totalFreight - totalToPay;
    const marginAfter = totalFreight - totalToPay - tax;
    
    const marginBeforePct = totalFreight > 0 ? (marginBefore / totalFreight) * 100 : 0;
    const marginAfterPct = totalFreight > 0 ? (marginAfter / totalFreight) * 100 : 0;

    const content = `
      <html>
        <head>
          <title>Relatório Técnico de Carga - Midas Log</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #333; }
            .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #1e293b; padding-bottom: 20px; margin-bottom: 30px; }
            .logo { height: 60px; }
            .title { font-size: 24px; font-weight: bold; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: #1e293b; color: white; padding: 10px; font-size: 11px; text-transform: uppercase; }
            td { padding: 10px; border: 1px solid #e2e8f0; font-size: 12px; }
            .summary { margin-top: 30px; background: #f8fafc; padding: 20px; border-radius: 8px; }
            .summary-item { display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 14px; }
            .font-bold { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="header">
            <img src="${logoUrl}" class="logo" />
            <div class="title">Relatório Técnico de Carga</div>
          </div>
          <p><strong>Rota:</strong> ${load.rota}</p>
          <p><strong>Motorista:</strong> ${load.driver_name || 'NÃO INFORMADO'}</p>
          <p><strong>Data Salva:</strong> ${new Date(load.created_at).toLocaleString('pt-BR')}</p>
          
          <table>
            <thead>
              <tr>
                <th>Cidade</th>
                <th>UF</th>
                <th>Tipo</th>
                <th>Peso</th>
                <th>Alíquota</th>
                <th>Frete</th>
              </tr>
            </thead>
            <tbody>
              ${(load.deliveries || []).map((d: any) => `
                <tr>
                  <td>${d.city}</td>
                  <td style="text-align:center">${d.uf}</td>
                  <td style="text-align:center">${d.type}</td>
                  <td style="text-align:right">${formatCurrency(d.weight)}</td>
                  <td style="text-align:right">${d.aliquot}</td>
                  <td style="text-align:right">R$ ${formatCurrency(d.freight)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="summary">
            <div class="summary-item"><span>Peso Total:</span> <span class="font-bold">${formatCurrency(totalWeight)} KG</span></div>
            <div class="summary-item"><span>Frete Total Recebido:</span> <span class="font-bold">R$ ${formatCurrency(totalFreight)}</span></div>
            <div class="summary-item"><span>Total Pago ao Motorista:</span> <span class="font-bold">R$ ${formatCurrency(totalToPay)}</span></div>
            <div class="summary-item"><span>Imposto (${(taxRate * 100).toFixed(2)}%):</span> <span class="font-bold">R$ ${formatCurrency(tax)}</span></div>
            
            <div class="summary-item" style="border-top: 1px solid #ccc; padding-top: 10px; margin-top: 10px;">
              <span>Margem Bruta (Antes do Imposto):</span> 
              <span class="font-bold" style="color: ${marginBefore >= 0 ? 'green' : 'red'}">
                R$ ${formatCurrency(marginBefore)} (${marginBeforePct.toFixed(2)}%)
              </span>
            </div>
            <div class="summary-item">
              <span class="font-bold">Margem Líquida (Depois do Imposto):</span> 
              <span class="font-bold" style="color: ${marginAfter >= 0 ? 'green' : 'red'}">
                R$ ${formatCurrency(marginAfter)} (${marginAfterPct.toFixed(2)}%)
              </span>
            </div>
          </div>
        </body>
      </html>
    `;
    printHtmlDocument(content);
  };

  const sortedLoads = useMemo(() => {
    return [...loads].sort((a, b) => {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [loads]);

  const filteredLoads = sortedLoads.filter(l => 
    l.rota.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedLoads = useMemo(() => {
    const groups: Record<string, any[]> = {};
    filteredLoads.forEach(load => {
      const date = load.created_at ? new Date(load.created_at).toLocaleDateString('pt-BR') : "Data não informada";
      if (!groups[date]) groups[date] = [];
      groups[date].push(load);
    });
    return groups;
  }, [filteredLoads]);

  if (loading) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="min-h-[100dvh] bg-slate-50 flex flex-col">
      <header className="bg-white border-b px-3 py-3 sm:px-6 sm:py-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Link to="/admin/external-loads">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600"><ArrowLeft size={18} /></Button>
          </Link>
          <div>
            <h1 className="text-base sm:text-xl font-bold text-slate-900 leading-tight">Cargas Externas Salvas</h1>
            <p className="text-slate-500 text-[10px] sm:text-xs">Histórico de snapshots salvos do Google Sheets.</p>
          </div>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
          <Input 
            placeholder="Buscar por rota..." 
            className="pl-9 h-9 text-xs"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>

      <main className="flex-1 p-3 sm:p-6 lg:p-8">
        <div className="grid gap-6">
          {Object.entries(groupedLoads).map(([date, dateLoads]) => (
            <div key={date} className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2 mb-4">
                <Calendar className="text-slate-400" size={18} />
                <h2 className="text-sm font-black text-slate-500 uppercase tracking-widest">
                  Salvo em: {date}
                </h2>
                <Badge variant="outline" className="ml-2 text-[10px] text-slate-400 border-slate-200">
                  {dateLoads.length} {dateLoads.length === 1 ? 'carga' : 'cargas'}
                </Badge>
              </div>
              
              <div className="grid gap-3 sm:gap-4 mb-8">
                {dateLoads.map(load => (
                  <Card key={load.id} className="border-none shadow-2xs hover:shadow-md transition-all group">
                    <CardContent className="p-3.5 sm:p-6">
                      <div className="flex flex-col md:flex-row justify-between gap-3 sm:gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 text-amber-600 mb-1.5 flex-wrap">
                            <Calendar size={13} />
                            <span className="text-[10px] font-bold uppercase">
                              {load.data_original ? `Data: ${load.data_original}` : `Salvo em: ${new Date(load.created_at).toLocaleDateString('pt-BR')}`}
                            </span>
                            <span className="text-[10px] text-slate-300">|</span>
                            <span className="text-[10px] text-slate-400 font-medium">Snapshot: {new Date(load.created_at).toLocaleString('pt-BR')}</span>
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1 group-hover:text-amber-700 transition-colors break-words leading-snug">{load.rota}</h3>
                          <div className="flex flex-wrap gap-2.5 sm:gap-4 text-xs sm:text-sm text-slate-500">
                            <span className="flex items-center gap-1"><Truck size={14} /> {load.deliveries?.length} entregas</span>
                            <span className="flex items-center gap-1 font-bold text-slate-700">
                              R$ {formatCurrency(load.total_to_pay)} (Pago)
                            </span>
                            <span className="flex items-center gap-1 text-blue-600 font-medium">
                              <User size={14} /> {load.driver_name || 'Sem motorista'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-2 border-t md:border-t-0 flex-wrap sm:flex-nowrap">
                          <Button variant="outline" size="sm" onClick={() => handlePrintMotorista(load)} className="gap-1.5 h-8 text-xs flex-1 sm:flex-initial">
                            <Printer size={14} /> Motorista
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handlePrintCompleto(load)} className="gap-1.5 h-8 text-xs border-amber-200 text-amber-700 hover:bg-amber-50 flex-1 sm:flex-initial">
                            <FileText size={14} /> Completo
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteLoad(load.id)} className="text-red-400 hover:text-red-600 hover:bg-red-50 h-8 w-8 shrink-0">
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}

          {filteredLoads.length === 0 && (
            <div className="py-20 text-center bg-white rounded-xl border-2 border-dashed border-slate-200">
              <Bookmark className="mx-auto text-slate-300 mb-4" size={48} />
              <p className="text-slate-500">Nenhuma carga salva encontrada.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SavedExternalLoads;