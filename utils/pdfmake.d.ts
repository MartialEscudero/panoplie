declare module 'pdfmake' {
  interface PdfMake {
    addVirtualFileSystem: (files: Record<string, { data: Uint8Array }>) => void;
    setFonts: (fonts: Record<string, { normal: string; bold: string }>) => void;
    setTableLayouts: (layouts: Record<string, object>) => void;
    setUrlAccessPolicy: (isAllowed: (url: string) => boolean) => void;
    createPdf: (definition: object) => { getBlob: () => Promise<Blob> };
  }
  const pdfMake: PdfMake;
  export default pdfMake;
}
