import React from 'react';
import { toast } from 'sonner';

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const PRINT_TOOLBAR_HTML = `
  <style>
    .midas-print-toolbar {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-bottom: 16px;
    }
    .midas-print-btn {
      background: #0f172a;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .midas-print-btn:hover {
      background: #1e293b;
    }
    @media print {
      .no-print {
        display: none !important;
      }
    }
  </style>
  <div class="midas-print-toolbar no-print">
    <button type="button" class="midas-print-btn" onclick="window.print()">
      Imprimir / Salvar PDF
    </button>
  </div>
`;

function withPrintToolbar(content: string): string {
  if (content.includes('midas-print-toolbar')) {
    return content;
  }
  if (content.includes('<body>')) {
    return content.replace('<body>', `<body>${PRINT_TOOLBAR_HTML}`);
  }
  return `${PRINT_TOOLBAR_HTML}${content}`;
}

/**
 * Abre o HTML formatado em uma nova guia do navegador, sem disparar a
 * caixa de impressão automaticamente. Inclui um botão de impressão opcional na guia.
 */
export function printHtmlDocument(content: string): void {
  const htmlWithToolbar = withPrintToolbar(content);
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlWithToolbar);
    printWindow.document.close();
    printWindow.focus();
    return;
  }

  const blob = new Blob([htmlWithToolbar], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 120000);

  const blobWindow = window.open(blobUrl, '_blank');
  if (blobWindow) {
    blobWindow.focus();
    return;
  }

  const link = document.createElement('a');
  link.href = blobUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  toast.custom(
    (t) =>
      React.createElement(
        'div',
        {
          className:
            'bg-white border border-slate-200 shadow-lg rounded-lg p-3 flex items-center justify-between gap-3 w-[360px] max-w-[92vw]',
        },
        React.createElement(
          'div',
          { className: 'text-xs text-slate-700' },
          React.createElement('div', { className: 'font-bold text-slate-900 mb-0.5' }, 'Abertura automática bloqueada'),
          React.createElement('div', null, 'Se a nova guia não abriu, clique em Abrir Guia.')
        ),
        React.createElement(
          'a',
          {
            href: blobUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
            onClick: () => toast.dismiss(t),
            className:
              'shrink-0 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3 py-1.5 rounded-md no-underline',
          },
          'Abrir Guia'
        )
      ),
    { duration: 15000 }
  );
}

export interface DriverOrderPrintDelivery {
  city: string;
  uf: string;
  type: string;
  weightFormatted: string;
}

export interface DriverOrderPrintParams {
  logoUrl: string;
  rota: string;
  driverName?: string;
  emissionDate: string;
  deliveries: DriverOrderPrintDelivery[];
  totalWeightFormatted: string;
  totalToPayFormatted: string;
}

/**
 * Gera o HTML da Ordem de Carregamento para motorista.
 */
export function buildDriverOrderPrintHtml(params: DriverOrderPrintParams): string {
  const deliveriesRows = params.deliveries
    .map(
      (d, idx) => `
        <tr>
          <td style="text-align: center">${idx + 1}</td>
          <td style="text-transform: uppercase">${escapeHtml(d.city)}</td>
          <td style="text-align: center; font-weight: bold;">${escapeHtml(d.uf)}</td>
          <td style="text-align: center">${escapeHtml(d.type)}</td>
          <td style="text-align: right">${escapeHtml(d.weightFormatted)}</td>
        </tr>
      `
    )
    .join('');

  const driverBlock = params.driverName !== undefined
    ? `
      <div class="info-item">
        <div class="info-label">Motorista</div>
        <div style="font-size: 16px; font-weight: bold;">${escapeHtml(params.driverName || 'NÃO INFORMADO')}</div>
      </div>
    `
    : '';

  return `
    <html>
      <head>
        <title>Ordem de Carregamento - Midas Log</title>
        <style>
          body { font-family: sans-serif; padding: 40px; color: #333; line-height: 1.6; }
          .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #f59e0b; padding-bottom: 20px; margin-bottom: 30px; }
          .logo { height: 70px; }
          .title { font-size: 28px; font-weight: bold; color: #1e293b; }
          .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; background: #f8fafc; padding: 20px; border-radius: 8px; }
          .info-label { font-weight: bold; color: #64748b; text-transform: uppercase; font-size: 11px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #1e293b; color: white; text-align: left; padding: 12px; border: 1px solid #e2e8f0; font-size: 12px; text-transform: uppercase; }
          td { padding: 12px; border: 1px solid #e2e8f0; font-size: 13px; }
          .total-row { background: #f1f5f9; font-weight: bold; font-size: 16px; }
          .note { margin-top: 40px; padding: 20px; border: 2px dashed #cbd5e1; border-radius: 8px; text-align: left; font-size: 14px; }
          .note-title { font-weight: bold; color: #b91c1c; font-size: 16px; margin-bottom: 10px; display: block; }
          .footer { margin-top: 50px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${escapeHtml(params.logoUrl)}" class="logo" />
          <div class="title">Ordem de Carregamento</div>
        </div>
        <div class="info-grid">
          <div class="info-item">
            <div class="info-label">Rota</div>
            <div style="font-size: 16px; font-weight: bold;">${escapeHtml(params.rota)}</div>
          </div>
          ${driverBlock}
          <div class="info-item">
            <div class="info-label">Data de Emissão</div>
            <div>${escapeHtml(params.emissionDate)}</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 60px">Entr.</th>
              <th>Cidade</th>
              <th style="width: 60px">UF</th>
              <th style="width: 100px">Tipo</th>
              <th style="width: 120px">Peso (KG)</th>
            </tr>
          </thead>
          <tbody>
            ${deliveriesRows}
            <tr class="total-row">
              <td colspan="4" style="text-align: right">PESO TOTAL:</td>
              <td style="text-align: right;">${escapeHtml(params.totalWeightFormatted)} KG</td>
            </tr>
            <tr class="total-row">
              <td colspan="4" style="text-align: right">VALOR DO FRETE:</td>
              <td style="text-align: right; color: #15803d;">R$ ${escapeHtml(params.totalToPayFormatted)}</td>
            </tr>
          </tbody>
        </table>

        <div class="note">
          <span class="note-title">⚠️ INFORMAÇÕES IMPORTANTES:</span>
          <p>• O DESCARREGO SERÁ POR CONTA DO MOTORISTA.</p>
          <p>• QUANTIDADE DE CHAPATEX NECESSÁRIA:<br>
             &nbsp;&nbsp;- TRUCK: 16 CHAPATEX<br>
             &nbsp;&nbsp;- BITRUCK: 24 CHAPATEX<br>
             &nbsp;&nbsp;- CARRETA: 32 CHAPATEX</p>
          <p>• VESTIMENTA EXIGIDA PELA FÁBRICA: Usar calça e calçado fechado.</p>
          <p>• AO CHEGAR NA FÁBRICA: Apresentar-se na portaria e informar que está para retirar uma carga contratada com a <strong>Midas Logística</strong>.</p>
        </div>

        <div class="footer">Midas Logística - Eficiência em Movimento</div>
      </body>
    </html>
  `;
}

export interface AvailableLoadsPrintRow {
  rota: string;
  entregas: string | number;
  uf: string;
  pesoFormatted: string;
  veiculo: string;
  frete: string;
}

export interface AvailableLoadsPrintParams {
  logoUrl: string;
  vehicleColumnLabel: string;
  rows: AvailableLoadsPrintRow[];
}

/**
 * Gera o HTML da lista de Cargas Disponíveis para impressão.
 */
export function buildAvailableLoadsPrintHtml(params: AvailableLoadsPrintParams): string {
  const tableRows = params.rows
    .map(
      (load) => `
        <tr>
          <td class="rota-cell"><strong>${escapeHtml(load.rota)}</strong></td>
          <td style="text-align: center">${escapeHtml(load.entregas)}</td>
          <td style="text-align: center"><strong>${escapeHtml(load.uf)}</strong></td>
          <td style="text-align: right">${escapeHtml(load.pesoFormatted)}</td>
          <td style="text-align: center"><strong>${escapeHtml(load.veiculo)}</strong></td>
          <td style="text-align: center">${escapeHtml(load.frete)}</td>
        </tr>
      `
    )
    .join('');

  return `
    <html>
      <head>
        <title>Cargas Disponíveis - Midas Log</title>
        <style>
          body { font-family: sans-serif; padding: 20px; color: #333; }
          .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #f59e0b; padding-bottom: 10px; margin-bottom: 20px; }
          .logo { height: 60px; }
          .title { font-size: 24px; font-weight: bold; color: #1e293b; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background: #f8fafc; text-align: left; padding: 12px; border: 1px solid #e2e8f0; font-size: 12px; text-transform: uppercase; }
          td { padding: 12px; border: 1px solid #e2e8f0; font-size: 13px; }
          .rota-cell { max-width: 400px; word-wrap: break-word; }
          .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #64748b; }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${escapeHtml(params.logoUrl)}" class="logo" />
          <div class="title">Cargas Disponíveis</div>
          <div style="text-align: right">
            <div style="font-weight: bold">Midas Logística</div>
            <div style="font-size: 12px">${escapeHtml(new Date().toLocaleDateString('pt-BR'))}</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>Rota</th>
              <th>Entregas</th>
              <th>UF</th>
              <th>Peso Total</th>
              <th>${escapeHtml(params.vehicleColumnLabel)}</th>
              <th>Frete</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        <div class="footer">
          © ${new Date().getFullYear()} Midas Logística - Eficiência em Movimento
        </div>
      </body>
    </html>
  `;
}
