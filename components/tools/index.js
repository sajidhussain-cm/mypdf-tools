'use client';
import { MergePdf, SplitPdf, SmartSplit, OrganizePdf, RotatePdf, CropPdf, CompressPdf, RepairPdf } from './organize';
import {
  PdfToJpg, JpgToPdf, HeicToPdf, PdfToWord, WordToPdf, PdfToExcel, ExcelToPdf,
  PdfToPowerpoint, PowerpointToPdf, HtmlToPdf, ScanToPdf,
} from './convert';
import { EditPdf, WatermarkPdf, PageNumbers, SignPdf, PdfForms, RedactPdf } from './edit';
import { ProtectPdf, UnlockPdf } from './security';
import { OcrPdf, ComparePdf, PdfToMarkdown } from './intelligence';

export const TOOL_COMPONENTS = {
  'merge-pdf': MergePdf,
  'split-pdf': SplitPdf,
  'smart-split': SmartSplit,
  'organize-pdf': OrganizePdf,
  'rotate-pdf': RotatePdf,
  'crop-pdf': CropPdf,
  'compress-pdf': CompressPdf,
  'repair-pdf': RepairPdf,
  'pdf-to-jpg': PdfToJpg,
  'jpg-to-pdf': JpgToPdf,
  'heic-to-pdf': HeicToPdf,
  'pdf-to-word': PdfToWord,
  'word-to-pdf': WordToPdf,
  'pdf-to-excel': PdfToExcel,
  'excel-to-pdf': ExcelToPdf,
  'pdf-to-powerpoint': PdfToPowerpoint,
  'powerpoint-to-pdf': PowerpointToPdf,
  'html-to-pdf': HtmlToPdf,
  'scan-to-pdf': ScanToPdf,
  'edit-pdf': EditPdf,
  'watermark-pdf': WatermarkPdf,
  'page-numbers': PageNumbers,
  'sign-pdf': SignPdf,
  'pdf-forms': PdfForms,
  'redact-pdf': RedactPdf,
  'protect-pdf': ProtectPdf,
  'unlock-pdf': UnlockPdf,
  'ocr-pdf': OcrPdf,
  'compare-pdf': ComparePdf,
  'pdf-to-markdown': PdfToMarkdown,
};
