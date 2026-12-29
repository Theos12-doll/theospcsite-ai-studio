import { jsPDF } from 'jspdf';
import type { CertificationRecord, ServiceRequest } from '../types/models';
import { formatINR } from './format';

export function downloadTspcCertificatePdf(cert: CertificationRecord): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  let y = 52;

  // Header bar
  doc.setFillColor(11, 18, 32);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('THEOS PC ENTERPRISES', margin, 46);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('TSPC INDEPENDENT HARDWARE INSPECTION RECORD', margin, 66);
  doc.text('Chennai, Tamil Nadu, India  |  theospcenterprises@gmail.com', margin, 82);

  // Accent strip
  doc.setFillColor(5, 150, 105);
  doc.rect(0, 108, pageWidth, 4, 'F');

  y = 148;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`Certificate ID: ${cert.certificateId}`, margin, y);

  doc.setFontSize(11);
  doc.setTextColor(
    cert.status === 'PASSED' ? 4 : cert.status === 'FAILED' ? 185 : 180,
    cert.status === 'PASSED' ? 120 : cert.status === 'FAILED' ? 28 : 83,
    cert.status === 'PASSED' ? 87 : cert.status === 'FAILED' ? 28 : 9
  );
  doc.text(`Status: ${cert.status}`, pageWidth - margin, y, { align: 'right' });

  y += 28;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  const addRow = (label: string, value?: string) => {
    const cleanVal = value && value.trim() ? value.trim() : 'Not recorded';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(cleanVal, pageWidth - margin * 2 - 165);
    doc.text(wrapped, margin + 165, y);
    y += Math.max(20, wrapped.length * 14 + 8);
  };

  addRow('Product Name', cert.productName);
  addRow('Brand / Model', `${cert.brand} / ${cert.model}`);
  addRow('Category', cert.category);
  addRow('Declared Condition', cert.condition);
  addRow('Inspection Date', cert.inspectionDate);
  addRow('Technician', cert.technicianName);
  if (cert.serialNumber) {
    addRow('Serial Number (Internal Copy)', cert.serialNumber);
  }

  y += 8;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  addRow('Physical Condition', cert.physicalCondition);
  addRow('Port Inspection', cert.portInspection);
  addRow('Functional Testing', cert.functionalTesting);
  addRow('Stress Testing', cert.stressTesting);
  addRow('Temperature Observations', cert.temperatureNotes);
  addRow('Component Verification', cert.componentVerification);
  addRow('Known Faults', cert.knownFaults);
  addRow('Repair History', cert.repairHistory);

  y += 14;
  doc.setFillColor(246, 247, 249);
  doc.rect(margin, y, pageWidth - margin * 2, 74, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('IMPORTANT DISCLOSURE', margin + 14, y + 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  const disclaimer =
    'This TSPC document records an independent hardware inspection performed by THEOS PC Enterprises on the stated date. It is not a government certification or manufacturer-authorised certificate, and it is not an unlimited guarantee of future product performance. Verify public status using the Certificate ID on the THEOS PC website.';
  const wrappedDisc = doc.splitTextToSize(disclaimer, pageWidth - margin * 2 - 28);
  doc.text(wrappedDisc, margin + 14, y + 36);

  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'THEOS PC Enterprises · MSME/Udyam Registered (Not GST Registered) · +91 88380 22016 / +91 82485 71022',
    margin,
    804
  );

  doc.save(`${cert.certificateId}.pdf`);
}

export function downloadServiceReportPdf(req: ServiceRequest): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  let y = 52;

  doc.setFillColor(11, 18, 32);
  doc.rect(0, 0, pageWidth, 96, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('THEOS PC ENTERPRISES', margin, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('SERVICE & DIAGNOSTIC SUMMARY REPORT', margin, 64);

  doc.setFillColor(5, 150, 105);
  doc.rect(0, 96, pageWidth, 4, 'F');

  y = 136;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Service Reference: ${req.refId}`, margin, y);
  doc.text(`Status: ${req.status}`, pageWidth - margin, y, { align: 'right' });

  y += 26;
  const addRow = (label: string, value?: string) => {
    const cleanVal = value && value.trim() ? value.trim() : '—';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    const wrapped = doc.splitTextToSize(cleanVal, pageWidth - margin * 2 - 160);
    doc.text(wrapped, margin + 160, y);
    y += Math.max(20, wrapped.length * 14 + 8);
  };

  addRow('Customer', req.customerName);
  addRow('Phone', req.phone);
  addRow('Device', `${req.deviceCategory} — ${req.brand} ${req.model}`);
  addRow('Serial Number', req.serialNumber);
  addRow('Service Type', req.serviceType);
  addRow('Mode / Location', `${req.modePreference} · ${req.location}`);
  addRow('Assigned Technician', req.technician);
  addRow('Reported Issue', req.issueDescription);
  addRow('Diagnosis Notes', req.diagnosis);
  addRow('Diagnosis Fee', req.diagnosisFee !== undefined ? formatINR(req.diagnosisFee) : 'Pending');
  addRow('Repair / Service Cost', req.repairCost !== undefined ? formatINR(req.repairCost) : 'Pending quotation');

  y += 20;
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Note: THEOS PC Enterprises is not GST registered. Prices shown do not include GST. Off-site shipping borne by customer unless stated otherwise.',
    margin,
    y
  );

  doc.save(`${req.refId}-report.pdf`);
}
